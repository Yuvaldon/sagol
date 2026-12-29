import type { AppError, SoldierId } from '@contracts'
import { t } from '@i18n'
import { fullName, useShellPlace, useSoldiers, useTestingToolsPlace, useViewAs, type ViewAs } from '@logic'
import { Undo2, UserCog, Users } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Button as AriaButton, Dialog } from 'react-aria-components'
import { InfoDialog } from '../../patterns/Dialogs'
import { Popover } from '../../primitives/overlays'
import { placeOf, placeText, useFloating } from './floating'
import { ViewAsDrawer } from './ViewAsDrawer'

// The administrator's testing tools (D-507): one small button that floats over every screen of a testing deploy, stays
// where it is dragged, and opens a menu of actions. It stands above the workspace, whoever is looked as, so the way back
// is always on the screen; under a drawer or a dialog, which take the whole screen, it steps aside. While the
// administrator looks as someone else it is amber and says their first name. An action is a row of `actions`.

const FIRST_PLACE = { x: 0, y: 0.5 } as const
const ICON = 18

interface Tool {
  readonly id: string
  readonly label: string
  readonly icon: ReactNode
  readonly onPress: () => void
}

/** The soldier looked as, by name; nothing where they may not read even their own record. */
function useViewedName(viewed: SoldierId | null): { readonly first: string; readonly full: string } | null {
  const soldiers = useSoldiers()
  if (viewed === null) return null
  const soldier = soldiers.status === 'ready' ? soldiers.value.find((candidate) => candidate.id === viewed) : undefined
  return soldier === undefined ? { first: t('testingTools.someone'), full: t('testingTools.someone') } : { first: soldier.first_name, full: fullName(soldier) }
}

export function TestingTools() {
  const viewAs = useViewAs()
  return viewAs === null ? null : <Tools viewAs={viewAs} />
}

function Tools({ viewAs }: { readonly viewAs: ViewAs }) {
  const { administratorId, viewed, version, start, stop } = viewAs
  const { startOver } = useShellPlace()
  const kept = useTestingToolsPlace(administratorId)
  const frame = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  const floating = useFloating(frame, button, placeOf(kept.value, FIRST_PLACE), (dropped) => {
    kept.set(placeText(dropped))
  })
  const [open, setOpen] = useState(false)
  const [choosing, setChoosing] = useState(false)
  const [refused, setRefused] = useState<AppError | null>(null)
  const name = useViewedName(viewed)

  // The next person starts where they would: on "היום", with nothing open that the one before had opened.
  const last = useRef(viewed)
  useEffect(() => {
    if (last.current === viewed) return
    last.current = viewed
    startOver()
  }, [viewed, startOver])
  const choose = async (soldierId: SoldierId) => {
    setChoosing(false)
    const result = await start(soldierId)
    if (!result.ok) setRefused(result.error)
  }
  const tools: readonly Tool[] = [
    ...(viewed === null ? [] : [{ id: 'back', label: t('testingTools.back'), icon: <Undo2 aria-hidden size={ICON} />, onPress: stop }]),
    {
      id: 'view_as',
      label: t('testingTools.viewAs'),
      icon: <Users aria-hidden size={ICON} />,
      onPress: () => {
        // The list of soldiers is the administrator's to read, so they are themself while they choose.
        if (viewed !== null) stop()
        setChoosing(true)
      },
    },
  ]
  const label = name === null ? t('testingTools.open') : [t('testingTools.viewing'), name.full].join(' ')

  return (
    <>
      <aside ref={frame} aria-label={t('testingTools.open')} className="under-dialogs pointer-events-none fixed inset-safe z-10 m-sm">
        <div className="pointer-events-auto absolute w-max touch-none" style={floating.style} onPointerDownCapture={floating.onPointerDownCapture}>
          <AriaButton
            ref={button}
            aria-label={label}
            aria-haspopup="dialog"
            aria-expanded={open}
            onPress={() => {
              if (!floating.wasDrag()) setOpen(!open)
            }}
            className={`inline-flex min-h-touch min-w-touch cursor-grab items-center justify-center gap-xs rounded-full border text-small font-bold outline-focus outline-offset-2 data-focus-visible:outline-2 ${
              name === null ? 'glass-menu border-divider-strong text-text' : 'border-status-pending-line bg-status-pending-bg px-md text-status-pending-text shadow-menu'
            }`}
          >
            <UserCog aria-hidden size={ICON} />
            {name === null ? null : <span className="max-w-menu truncate">{name.first}</span>}
          </AriaButton>
        </div>
      </aside>
      <Popover triggerRef={button} isOpen={open} onOpenChange={setOpen} className="glass-menu rounded-panel p-xs">
        <Dialog aria-label={t('testingTools.open')} className="flex max-w-menu flex-col gap-2xs outline-none">
          {name === null ? null : <p className="px-md pt-xs text-small text-text-muted">{label}</p>}
          {tools.map((tool) => (
            <AriaButton
              key={tool.id}
              onPress={() => {
                setOpen(false)
                tool.onPress()
              }}
              className="flex min-h-touch w-full cursor-pointer items-center gap-sm rounded-control px-md text-start text-control whitespace-nowrap outline-focus -outline-offset-2 data-focus-visible:outline-2 data-hovered:bg-inner"
            >
              {tool.icon}
              {tool.label}
            </AriaButton>
          ))}
          {version === null ? null : (
            <p className="px-md pb-xs text-small text-text-muted">
              {t('testingTools.version')} <bdi className="tabular-nums select-text">{version}</bdi>
            </p>
          )}
        </Dialog>
      </Popover>
      {choosing ? (
        <ViewAsDrawer
          self={administratorId}
          onChoose={(soldierId) => {
            void choose(soldierId)
          }}
          onClose={() => {
            setChoosing(false)
          }}
        />
      ) : null}
      {refused === null ? null : (
        <InfoDialog
          titleKey="testingTools.refusedTitle"
          hintKey="testingTools.refusedHint"
          onClose={() => {
            setRefused(null)
          }}
        />
      )}
    </>
  )
}
