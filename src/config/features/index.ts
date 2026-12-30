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
  /** The definitions, for who may only read them. Who may add to them still opens them. */
  readOnlyDefinitions: 'read_only_definitions',
  /** The new board of a phone (D-511), out of sight until it is whole; without it the board of before shows. */
  phoneBoard: 'phone_board',
} as const
export type FeatureId = (typeof FEATURE_IDS)[keyof typeof FEATURE_IDS]

/** Built step by step and not yet whole: out of sight in every scope. */
const UNFINISHED: readonly FeatureId[] = [FEATURE_IDS.phoneBoard]

export const HIDDEN_FEATURES: Readonly<Record<ProductScopeName, readonly FeatureId[]>> = {
  [PRODUCT_SCOPES.pilot]: Object.values(FEATURE_IDS),
  [PRODUCT_SCOPES.full]: UNFINISHED,
}
