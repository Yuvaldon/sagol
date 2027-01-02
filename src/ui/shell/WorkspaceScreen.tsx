import { DEFAULT_TAB, FEATURE_IDS, FULL_SCREEN_PAGES, PAGE_TABS, TAB_IDS, TWO_SCREENS, type TabId } from '@config'
import type { AuthIdentity } from '@contracts'
import { t } from '@i18n'
import { useBoardWho, useCurrentOrganization, useFeature, useOverlayHistory, useShellAccess, useShellPlace } from '@logic'
import { useCallback, useMemo, useState } from 'react'
import { SheetIntentContext, useSheetIntentScope } from '../board/sheetIntent'
import { DayReportDialog } from '../modules/presence/DayReportDialog'
import { useAppliedAppearance } from './appearance'
import { AtEntry } from './AtEntry'
import { BoardPlace } from './BoardPlace'
import { useBoardShown, useNoBoard } from './boardShown'
import { BuilderOpenContext, type BuilderOpen, type BuilderTarget } from './builderOpen'
import { ShellChromeContext, useShellChromeScope } from './chrome'
import { PageMotionContext, usePageMotion } from './pageMotion'
import { FocusModeContext, useFocusModeScope } from './focusMode'
import { InstallInvitation } from './InstallInvitation'
import { LeaveDrawer } from './LeaveDrawer'
import { JoinDrawer } from './manage/JoinDrawer'
import { ManagePage } from './manage/ManagePage'
import { RuleDrawer } from './manage/RuleDrawer'
import { useManageAccess } from './manage/rows'
import { NoticeScope } from './NoticeScope'
import { NotificationsDrawer } from './NotificationsDrawer'
import { PersonDrawer } from './PersonDrawer'
import { MePage } from './me/MePage'
import { PreferencesPage } from './me/PreferencesPage'
import { ModuleDrawer } from './ModuleDrawer'
import { PreferenceFailureContext, usePreferenceFailureScope } from './preferenceFailure'
import { PreferenceFailureNotice } from './PreferenceFailureNotice'
import { SavedViewNoticeContext, useSavedViewNoticeScope } from './savedViewNotice'
import { PeopleScreen } from './people/PeopleScreen'
import { ConnectionLine } from './offline/ConnectionLine'
import { RefusalNotice } from './offline/RefusalNotice'
import { ScreensContext, type Screens } from './screens/screens'
import { ScreensDock } from './screens/ScreensDock'
import { WritingScope } from './screens/WritingScope'
import { FailureScreen, LoadingScreen } from './states'
import { SideRail, TabBar } from './TabBar'
import { useDeferredCode } from '../patterns/deferred'
import { useIsDesktop } from '../patterns/media'
import { TodayPage } from './today/TodayPage'

/**
 * The workspace (D-455): four destinations behind one floating tab bar, "היום", "לוח", "ניהול" and "אני", each for who
 * its permissions open it to. The destination lives in the URL; an address that names none, or one the actor does not
 * have, shows "היום". A module opens over any of them as a drawer. Everything sits inside the safe area; the canvas
 * paints under the cutout (D-191). On a wide screen the bar is the side rail on the inline start, and the content
 * narrows beside a side panel while one is open (D-460, D-491).
 *
 * The pilot has two screens in place of the four (D-536): the calendar, which opens at entry for everyone, and the people, for
 * who reads anyone else. The tools of whoever defines the unit open over them from the profile.
 */
export function WorkspaceScreen({ identity }: { readonly identity: AuthIdentity }) {
  const organization = useCurrentOrganization()
  const place = useShellPlace()
  const pageMotion = usePageMotion(place)
  const answered = useShellAccess()
  // The answers are asked again whenever the soldiers in sight change. Until the new ones arrive the last ones stand,
  // so the screen and what is open over it never give way to a loading screen in the middle of work.
  const [settled, setSettled] = useState(answered)
  const moved = answered.board !== settled.board || answered.requestsForSelf !== settled.requestsForSelf || answered.approvals !== settled.approvals
  if (answered.ready && (!settled.ready || moved)) {
    setSettled(answered)
  }
  const access = answered.ready ? answered : settled
  const manages = useManageAccess()
  const boardShown = useBoardShown()
  const noBoard = useNoBoard()
  const sheetIntent = useSheetIntentScope()
  const preferenceFailure = usePreferenceFailureScope()
  const savedViewNotice = useSavedViewNoticeScope()
  const chrome = useShellChromeScope()
  // What of "filter and sort" is open (D-312); the builder exists only with the board.
  const [building, setBuilding] = useState<BuilderTarget | null>(null)
  const builder = useMemo<BuilderOpen>(() => ({ open: setBuilding }), [])
  const [boardStarted, setBoardStarted] = useState(false)
  const startBoard = useCallback(() => {
    setBoardStarted(true)
  }, [])
  const paired = useFeature(FEATURE_IDS.twoScreens)
  const whose = useBoardWho(access.board)
  const screens = useMemo((): Screens | null => (paired ? { identity, whose, requests: access.requestsForSelf } : null), [paired, identity, whose, access.requestsForSelf])
  const tabs = useMemo(
    (): readonly TabId[] =>
      paired
        ? TWO_SCREENS.tabs.filter((tab) => tab === TWO_SCREENS.home || access.board)
        : TAB_IDS.filter((tab) => (tab === 'board' ? access.board : tab === 'manage' ? manages : true)),
    [paired, access.board, manages],
  )
  const tab: TabId = tabs.includes(place.tab) ? place.tab : paired ? TWO_SCREENS.home : DEFAULT_TAB
  // A tool's page stands over whichever of the two screens is in sight.
  const over = paired && place.page !== null && place.page !== TWO_SCREENS.list
  const onBoard = tab === 'board' && !over
  const desktop = useIsDesktop()
  // On a phone of the two screens there is none: on its side the board has a way of its own (D-565).
  const focusMode = useFocusModeScope(onBoard && boardShown && !noBoard && !(paired && (!desktop || whose.who === 'me')))
  useOverlayHistory()
  useDeferredCode()
  useAppliedAppearance()
  if (organization.status === 'loading' || !access.ready) return <LoadingScreen />
  if (organization.status === 'failed') return <FailureScreen error={organization.error} />
  const name = organization.value?.name ?? t('app.name')
  // Focus mode hides the bar, and a temporary full screen has none (the handoff's placement map).
  // Only a page the destination in sight holds counts: a page the actor may not reach falls back with its destination.
  const fullScreen = place.page !== null && PAGE_TABS[place.page] === tab && FULL_SCREEN_PAGES.includes(place.page)
  const barShown = !(onBoard && focusMode.on) && !fullScreen && !over
  // On a wide screen who has the calendar alone has no rail, and on their own calendar the capsule stands at its foot.
  const railed = desktop && tabs.length > 1

  return (
    <SheetIntentContext value={sheetIntent}>
      <BuilderOpenContext value={builder}>
      <ScreensContext value={screens}>
      <PreferenceFailureContext value={preferenceFailure}>
      <SavedViewNoticeContext value={savedViewNotice}>
      <FocusModeContext value={focusMode}>
      <ShellChromeContext value={chrome}>
      <NoticeScope>
      <WritingScope>
      <div
        data-focus-mode={focusMode.on ? 'on' : undefined}
        className={`relative flex h-dvh bg-canvas ${screens === null ? '' : 'dock-room'}`}
      >
        {railed && barShown ? <SideRail tabs={tabs} current={tab} action={access.requestsForSelf} /> : null}
        <div className="relative h-full min-w-none flex-1 md:panel-open:me-panel-room">
          {onBoard ? (
            <BoardPlace
              name={name}
              started={boardStarted}
              onStarted={startBoard}
              building={building}
              onBuilt={() => {
                setBuilding(null)
              }}
            />
          ) : (
            <>
              <PageMotionContext value={pageMotion}>
              {tab === 'today' ? <TodayPage name={name} commands={access.board} requests={access.requestsForSelf} approvals={access.approvals} /> : null}
              {over ? place.page === 'preferences' ? <PreferencesPage identity={identity} /> : <ManagePage name={name} /> : null}
              {tab === 'manage' && !over ? screens === null ? <ManagePage name={name} /> : <PeopleScreen /> : null}
              {tab === 'me' ? <MePage identity={identity} commands={access.board} requests={access.requestsForSelf} /> : null}
              </PageMotionContext>
            </>
          )}
          {screens !== null && barShown && (!desktop || (onBoard && whose.who === 'me')) ? (
            <div className="pointer-events-none absolute inset-safe">
              <ScreensDock current={tab} pair={!desktop && tabs.length > 1} />
            </div>
          ) : screens === null && !desktop && barShown ? (
            <div className="pointer-events-none absolute inset-safe">
              <TabBar tabs={tabs} current={tab} action={access.requestsForSelf} />
            </div>
          ) : null}
          <div className="pointer-events-none absolute inset-safe">
            <ConnectionLine dock={!desktop && barShown} onBoard={onBoard} />
          </div>
        </div>
        <ModuleDrawer />
        <LeaveDrawer />
        <PersonDrawer />
        <RuleDrawer />
        <JoinDrawer />
        <NotificationsDrawer />
        <DayReportDialog />
        <PreferenceFailureNotice />
        <RefusalNotice />
        {screens === null ? <InstallInvitation /> : <AtEntry invites={!over} />}
      </div>
      </WritingScope>
      </NoticeScope>
      </ShellChromeContext>
      </FocusModeContext>
      </SavedViewNoticeContext>
      </PreferenceFailureContext>
      </ScreensContext>
      </BuilderOpenContext>
    </SheetIntentContext>
  )
}
