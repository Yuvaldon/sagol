// Names of the client environment variables. No imports, so `vite.config.ts` can read them
// for the production-build guard (OI-002) without resolving layer aliases.

/** Name of every client variable, by the key the rest of the code uses. */
export const ENV_VARIABLES = {
  authMode: 'VITE_AUTH_MODE',
  dataAdapter: 'VITE_DATA_ADAPTER',
  remoteUrl: 'VITE_REMOTE_URL',
  remoteAnonKey: 'VITE_REMOTE_ANON_KEY',
  appStage: 'VITE_APP_ENV',
  pushPublicKey: 'VITE_PUSH_PUBLIC_KEY',
  productScope: 'VITE_PRODUCT_SCOPE',
  appVersion: 'VITE_APP_VERSION',
} as const

export type EnvVariable = (typeof ENV_VARIABLES)[keyof typeof ENV_VARIABLES]

/**
 * The deploys that mark themselves (D-300). Unset means production, which looks as built; `staging` names itself in
 * the tab's title and installs as a black icon with a suffixed name (D-506). The build reads this too, for the icon and manifest.
 */
export const APP_STAGES = { staging: 'staging' } as const
export type AppStageName = (typeof APP_STAGES)[keyof typeof APP_STAGES]

/**
 * How much of the app a deploy shows (D-502). `pilot`: what is not part of the pilot is out of sight, and nothing is
 * deleted. `screens`: the pilot in its two screens, the calendar and the people (D-536). `full` brings every screen back.
 */
export const PRODUCT_SCOPES = { pilot: 'pilot', screens: 'screens', full: 'full' } as const
export type ProductScopeName = (typeof PRODUCT_SCOPES)[keyof typeof PRODUCT_SCOPES]
/** What a deploy that names no scope shows. */
export const DEFAULT_PRODUCT_SCOPE: ProductScopeName = PRODUCT_SCOPES.screens
