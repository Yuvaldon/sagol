// Public entry point of the CONFIG layer.
// Every non-entity constant lives here: env schema, storage keys, view ids, URL parameter
// names, breakpoints, palette and icon keys, date formats. Nothing is hardcoded elsewhere.
export { ACCESS } from './access'
export { DEFERRED, DOM } from './dom'
export { ENTRY, GESTURE, MOTION, REDUCED_MOTION_MEDIA_QUERY } from './motion'
export { TOOLTIP } from './tooltip'
export { FOCUS_MODE } from './focus'
export { NAME_MATCH, PERSONAL_ID_DIGITS } from './accounts'
export {
  ADAPTER_OF_AUTH_MODE,
  APP_STAGES,
  AppStage,
  ENV_VARIABLES,
  EnvSchema,
  isStaging,
  parseEnv,
  PRODUCT_SCOPES,
  ProductScope,
  PushPublicKey,
  type AppStageName,
  type Env,
  type EnvIssue,
  type EnvIssueCode,
  type EnvOptions,
  type EnvResult,
  type EnvVariable,
  type ProductScopeName,
  type RawEnv,
} from './env'
export { FEATURE_IDS, HIDDEN_FEATURES, type FeatureId } from './features'
export { CHANGE_FEED_CHANNEL, DEVICE_KEYS, INDEXED_DB_NAME, LAST_KNOWN, OUTBOX, STORAGE_KEYS, WHOLE_DEVICE, type DeviceKey, type StorageKey } from './storage'
export { INBOX, MINE } from './inbox'
export { BOARD_WHO, BoardWho, DEFAULT_TAB, FULL_SCREEN_PAGES, MANAGE, PAGE_IDS, PAGE_PARENTS, PAGE_TABS, PageId, SHELL, TAB_IDS, TODAY, TWO_SCREENS, TabId, type PeopleListId } from './shell'
export { DASHBOARD, DASHBOARD_TEMPLATES } from './dashboard'
export { NOTIFICATIONS } from './notifications'
export { DAY_REPORT, DAY_REPORT_GROUPS, type DayReportGroup } from './report'
export { LEAVE_BATCH, LEAVE_REQUEST, LEAVE_ROUNDS, LEAVE_SHEET } from './leaves'
export { PWA } from './pwa'
export { REMOTE } from './remote'
export { ROUTES, type RoutePath } from './routes'
export { STARTUP_ERROR_CODES } from './startup'
export {
  BOARD,
  BOARD_GROUP_KEYS,
  BOARD_SORT_KEYS,
  OWN_RESTS,
  OwnRest,
  ROW_SIZES,
  RowSize,
  BoardGroupKey,
  BoardSortKey,
  DATE_WINDOW,
  DEFAULT_BOARD_SORT_KEY,
  DEFAULT_RANGE_KIND,
  DEFAULT_SORT_ORDER,
  DEFAULT_TABLE_SORT_ORDER,
  DEFAULT_VIEW_BY_DEVICE,
  DESKTOP_ONLY_VIEWS,
  RANGE_KINDS,
  RangeKind,
  WEEK_SPANS,
  type WeekSpanKind,
  SORT_ORDERS,
  SORTABLE_PROPERTY_TYPES,
  SortOrder,
  SWIPE_ROW,
  TABLE_SORT_KEYS,
  TableSortKey,
  TIMELINE_DRAG,
  VIEW_IDS,
  ViewId,
} from './views'
export {
  DRAG_ACTIVATION_PX,
  DROP_EDGE_FRACTION,
  NEW_ENTITY,
  QUICK_ENTRY,
  ARCHIVE_ENTITY,
  ROUND_ENTITY,
  LINKED_ENTITY,
  PANEL_IDS,
  SETUP_SECTIONS,
  SETUP_STEPS,
  type SetupPanel,
  type SetupSectionId,
  type SetupStepId,
  WORK_SECTIONS,
  type WorkSectionId,
  type WorkModule,
  PanelId,
  TRANSFER_FILES,
  UNIT_CHART_ZOOM,
  VIRTUAL_LIST,
} from './panels'
export { LIST_PLACE_KEY, OVERLAY_HISTORY_KEY, SEARCH_PARAMS, type SearchParamName } from './url'
export {
  BREAKPOINTS_PX,
  DESKTOP_BREAKPOINT,
  DESKTOP_MIN_HEIGHT_PX,
  DARK_SCHEME_MEDIA_QUERY,
  DESKTOP_MEDIA_QUERY,
  HOVER_MEDIA_QUERY,
  type Breakpoint,
} from './breakpoints'
export {
  FIRST_ROTATION_LEAVE_COLOR,
  IMPORTED_LEAVE_TYPE_STAND_IN,
  LEAVE_TYPE_PALETTE_KEYS,
  PALETTE_KEYS,
  PaletteKey,
  ROTATION_LEAVE_PALETTE_KEYS,
  isLeaveTypePaletteKey,
  isPaletteKey,
  isRotationLeavePaletteKey,
} from './palette'
export { ICON_KEYS, IconKeyName, isIconKey } from './icons'
export { isTagIconKey, TAG_ICONS, tagLookOf, type TagIconKey, type TagLook } from './tags'
export { CALENDAR_DATE_ZONE, DATE_FORMATS, DATE_LOCALE, FIRST_DAY_OF_WEEK, MAX_TIMER_DELAY_MS, WEEKEND_DAYS, type DateFormat } from './dates'
export {
  COMPANY_TEMPLATE,
  EMPTY_TEMPLATE,
  UNIT_TEMPLATE_IDS,
  UNIT_TEMPLATES,
  type TemplateBinding,
  type TemplateCount,
  type TemplateLeaveGroup,
  type TemplatePermissions,
  type TemplateRank,
  type TemplateRole,
  type TemplateRule,
  type TemplateStructure,
  type TemplateTagCategory,
  type UnitTemplate,
  type UnitTemplateId,
} from './templates'
export { COMPANY_SHEET } from './companySheet'
