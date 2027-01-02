import { PRODUCT_SCOPES, type ProductScopeName } from '../env/names'

// What a deploy keeps out of sight (D-502). Hiding is a setting: no code, no table and no row is removed for it, and
// the server's permission checks are the same in both scopes.

export const FEATURE_IDS = {
  /** The commander's dashboard and its door from a rotation. */
  dashboard: 'dashboard',
  /** Custom fields. */
  properties: 'properties',
  /** Managing the categories of tags, and choosing one: a tag is made in the first category there is. */
  tagCategories: 'tag_categories',
  /** "תכנון סבב יציאות": the leave-round planner, its row and its card. */
  roundPlanner: 'round_planner',
  /** The confirmation of the day report by each unit, and who gathers it. The report itself stays. */
  reportConfirmations: 'report_confirmations',
  /** The day report of several days at once. The report of one day stays (D-504). */
  reportSpan: 'report_span',
  /** What people write about a leave, and the note beside a step (D-526). What was written stays stored. */
  leaveComments: 'leave_comments',
  /** The definitions, for who may only read them. Who may add to them still opens them. */
  readOnlyDefinitions: 'read_only_definitions',
  /** The new board of a phone (D-511, D-512); where it is hidden the board of before shows. */
  phoneBoard: 'phone_board',
  /** The pilot's two screens (D-536), the calendar and the people, in place of the four destinations. */
  twoScreens: 'two_screens',
  /** The rows of "ניהול" that lead to what the people's screen holds itself: requests, and requests to join (D-551). */
  queueRows: 'queue_rows',
  /** The builder of conditions and of several sorts. Where it is hidden a board's options are ready made choices alone (D-558). */
  ruleBuilder: 'rule_builder',
  /** The switch of who approves, whether what they enter is approved at once. Where it is hidden, it is (D-589). */
  approveChoice: 'approve_choice',
  /** "הרשאות" of "ניהול" (D-611): the people and what each holds, and the templates they hold it by. */
  accessCentre: 'access_centre',
  /** The screens of roles and of personal grants it stands in place of, pair by pair (D-165). */
  rawAccess: 'raw_access',
} as const
export type FeatureId = (typeof FEATURE_IDS)[keyof typeof FEATURE_IDS]

/** What the pilot shows before the full app does: its new screens, one at a time (D-512). */
const PILOT_FIRST: readonly FeatureId[] = [FEATURE_IDS.phoneBoard]
/** The pilot in its two screens (D-536): its boards, put together anew. */
const SCREENS_FIRST: readonly FeatureId[] = [...PILOT_FIRST, FEATURE_IDS.twoScreens, FEATURE_IDS.accessCentre]
const allBut = (shown: readonly FeatureId[]) => Object.values(FEATURE_IDS).filter((id) => !shown.includes(id))

export const HIDDEN_FEATURES: Readonly<Record<ProductScopeName, readonly FeatureId[]>> = {
  [PRODUCT_SCOPES.pilot]: allBut([...PILOT_FIRST, FEATURE_IDS.queueRows, FEATURE_IDS.ruleBuilder, FEATURE_IDS.approveChoice, FEATURE_IDS.rawAccess]),
  [PRODUCT_SCOPES.screens]: allBut(SCREENS_FIRST),
  [PRODUCT_SCOPES.full]: SCREENS_FIRST,
}
