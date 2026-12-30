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
} as const
export type FeatureId = (typeof FEATURE_IDS)[keyof typeof FEATURE_IDS]

/** What the pilot shows before the full app does: its new screens, one at a time (D-512). */
const PILOT_FIRST: readonly FeatureId[] = [FEATURE_IDS.phoneBoard]

export const HIDDEN_FEATURES: Readonly<Record<ProductScopeName, readonly FeatureId[]>> = {
  [PRODUCT_SCOPES.pilot]: Object.values(FEATURE_IDS).filter((id) => !PILOT_FIRST.includes(id)),
  [PRODUCT_SCOPES.full]: PILOT_FIRST,
}
