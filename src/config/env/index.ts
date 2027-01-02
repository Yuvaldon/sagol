import { z } from 'zod'
import { AuthMode, DataAdapterMode, DEVELOPMENT_ONLY_AUTH_MODES } from '@contracts'
import { APP_STAGES, DEFAULT_PRODUCT_SCOPE, ENV_VARIABLES, PRODUCT_SCOPES, type EnvVariable, type ProductScopeName } from './names'

// Environment contract (D-006, D-048). `app` parses `import.meta.env` through `parseEnv`
// at startup and fails fast on any issue. Only `VITE_` variables reach the client bundle;
// server-only secrets (`BOOTSTRAP_OWNER_EMAIL`, D-005) are never listed here.

export { APP_STAGES, ENV_VARIABLES, PRODUCT_SCOPES, type AppStageName, type EnvVariable, type ProductScopeName } from './names'

const EnvVariableName = z.enum([
  ENV_VARIABLES.authMode,
  ENV_VARIABLES.dataAdapter,
  ENV_VARIABLES.remoteUrl,
  ENV_VARIABLES.remoteAnonKey,
  ENV_VARIABLES.appStage,
  ENV_VARIABLES.pushPublicKey,
  ENV_VARIABLES.productScope,
  ENV_VARIABLES.appVersion,
])

/** The deploy's own marking (D-300): one of `APP_STAGES`, or unset for production. */
export const AppStage = z.enum([APP_STAGES.staging])

/** How much of the app the deploy shows (D-502): one of `PRODUCT_SCOPES`, or unset for the default one. */
export const ProductScope = z.enum([PRODUCT_SCOPES.pilot, PRODUCT_SCOPES.screens, PRODUCT_SCOPES.full])

/** A blank value (`VAR=`) counts as not set. */
function optional<T extends z.ZodType>(schema: T) {
  return z.preprocess(
    (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
    schema.optional(),
  )
}

/**
 * The VAPID public key (D-351): an uncompressed P-256 point, 65 bytes in unpadded base64url. Unset, the app offers no
 * phone notifications (D-076).
 */
export const PushPublicKey = z.string().trim().regex(/^[A-Za-z0-9_-]{87}$/)

/** The commit the build was made from, as git shortens it; the build sets it by itself on a deploy marked staging (D-507). */
export const AppVersion = z.string().trim().regex(/^[0-9a-f]{7,40}$/)

export const EnvSchema = z.object({
  [ENV_VARIABLES.authMode]: AuthMode,
  [ENV_VARIABLES.dataAdapter]: DataAdapterMode,
  [ENV_VARIABLES.remoteUrl]: optional(z.url()),
  [ENV_VARIABLES.remoteAnonKey]: optional(z.string().trim().min(1)),
  [ENV_VARIABLES.appStage]: optional(AppStage),
  [ENV_VARIABLES.pushPublicKey]: optional(PushPublicKey),
  [ENV_VARIABLES.productScope]: optional(ProductScope),
  [ENV_VARIABLES.appVersion]: optional(AppVersion),
})

/** The parsed environment, in the shape the app uses: one of the two pairs (D-207), the push key (D-351), the scope (D-502) and the testing tools (D-507). */
export type Env = (
  | { readonly authMode: 'local'; readonly dataAdapter: 'local'; readonly remote: null }
  | {
      readonly authMode: 'google'
      readonly dataAdapter: 'remote'
      readonly remote: { readonly url: string; readonly anonKey: string }
    }
) & {
  readonly pushPublicKey: string | null
  readonly productScope: ProductScopeName
  /** The testing tools, "view as" among them: on a deploy marked staging, and nowhere else (D-507). */
  readonly testingTools: boolean
  /** The commit this was built from (D-507, D-543); NULL where the build could not tell. */
  readonly version: string | null
}

export type EnvIssueCode =
  /** The variable is not set. */
  | 'missing'
  /** The value is not allowed (wrong enum member, malformed URL). */
  | 'invalid'
  /** A production build refuses this auth mode (D-006). */
  | 'development_only'
  /** The remote adapter needs this variable. */
  | 'required_for_remote'
  /** The data adapter does not pair with the auth mode (D-207). */
  | 'unpaired'

export interface EnvIssue {
  readonly variable: EnvVariable
  readonly code: EnvIssueCode
}

export type EnvResult =
  | { readonly ok: true; readonly value: Env }
  | { readonly ok: false; readonly issues: readonly EnvIssue[] }

export interface EnvOptions {
  /** True in a production build. */
  readonly production: boolean
}

export type RawEnv = Readonly<Record<string, unknown>>

/**
 * The one data adapter each auth mode runs with (D-207): local identities write the local
 * database (D-006), and a Google session is what the command gateway verifies (D-204).
 */
export const ADAPTER_OF_AUTH_MODE: Readonly<Record<AuthMode, DataAdapterMode>> = {
  local: 'local',
  google: 'remote',
}

function isDevelopmentOnly(mode: AuthMode): boolean {
  return DEVELOPMENT_ONLY_AUTH_MODES.some((candidate) => candidate === mode)
}

/** Validates a raw environment. Never throws; every problem is returned. */
export function parseEnv(raw: RawEnv, options: EnvOptions): EnvResult {
  const parsed = EnvSchema.safeParse(raw)
  if (!parsed.success) {
    const issues: EnvIssue[] = []
    for (const issue of parsed.error.issues) {
      const variable = EnvVariableName.safeParse(issue.path[0])
      if (!variable.success) continue
      const blank = raw[variable.data] === undefined || raw[variable.data] === ''
      issues.push({ variable: variable.data, code: blank ? 'missing' : 'invalid' })
    }
    return { ok: false, issues }
  }
  const data = parsed.data
  const authMode = data[ENV_VARIABLES.authMode]
  const dataAdapter = data[ENV_VARIABLES.dataAdapter]
  const url = data[ENV_VARIABLES.remoteUrl]
  const anonKey = data[ENV_VARIABLES.remoteAnonKey]
  const pushPublicKey = data[ENV_VARIABLES.pushPublicKey] ?? null
  const productScope = data[ENV_VARIABLES.productScope] ?? DEFAULT_PRODUCT_SCOPE
  const testingTools = data[ENV_VARIABLES.appStage] === APP_STAGES.staging
  const version = data[ENV_VARIABLES.appVersion] ?? null
  const issues: EnvIssue[] = []
  if (options.production && isDevelopmentOnly(authMode)) {
    issues.push({ variable: ENV_VARIABLES.authMode, code: 'development_only' })
  }
  if (ADAPTER_OF_AUTH_MODE[authMode] !== dataAdapter) {
    issues.push({ variable: ENV_VARIABLES.dataAdapter, code: 'unpaired' })
  }
  if (dataAdapter === 'remote') {
    if (url === undefined) issues.push({ variable: ENV_VARIABLES.remoteUrl, code: 'required_for_remote' })
    if (anonKey === undefined) {
      issues.push({ variable: ENV_VARIABLES.remoteAnonKey, code: 'required_for_remote' })
    }
  }
  if (issues.length > 0) return { ok: false, issues }
  if (authMode === 'local') return { ok: true, value: { authMode, dataAdapter: 'local', remote: null, pushPublicKey, productScope, testingTools, version } }
  if (url === undefined || anonKey === undefined) return { ok: false, issues }
  return { ok: true, value: { authMode, dataAdapter: 'remote', remote: { url, anonKey }, pushPublicKey, productScope, testingTools, version } }
}

/**
 * Whether this deploy is staging (D-300). Read apart from `parseEnv`, so the marker shows on the startup failure screen
 * too; a value that is not a stage reads as production here and fails startup through `parseEnv`.
 */
export function isStaging(raw: RawEnv): boolean {
  return raw[ENV_VARIABLES.appStage] === APP_STAGES.staging
}
