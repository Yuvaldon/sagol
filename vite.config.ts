import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { minimal2023Preset } from '@vite-pwa/assets-generator/config'
import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { loadEnv, type Plugin } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vitest/config'
import { DEVELOPMENT_ONLY_AUTH_MODES } from './src/contracts/auth/development-modes.ts'
import { APP_STAGES, DEFAULT_PRODUCT_SCOPE, ENV_VARIABLES } from './src/config/env/names.ts'
import { DARK_SCHEME_MEDIA_QUERY } from './src/config/breakpoints/index.ts'
import { PWA } from './src/config/pwa/index.ts'
import { DEVICE_KEYS, WHOLE_DEVICE } from './src/config/storage/index.ts'
import { paintFirst, type FirstPaint } from './src/data/device/firstPaint.ts'
import { dictionary } from './src/i18n/he/dictionary.ts'

const DEVELOPMENT_ONLY: readonly string[] = DEVELOPMENT_ONLY_AUTH_MODES

/** Refuses a production build whose auth mode is a development-only mode (D-006, OI-002). */
function productionEnvGuard(): Plugin {
  return {
    name: 'sagol:production-env-guard',
    apply: 'build',
    config(_config, { mode }) {
      if (mode !== 'production') return
      const env = loadEnv(mode, process.cwd(), 'VITE_')
      const authMode = env[ENV_VARIABLES.authMode]
      if (authMode !== undefined && DEVELOPMENT_ONLY.includes(authMode)) {
        throw new Error(
          `${ENV_VARIABLES.authMode}=${authMode} is development-only and is refused in a production build (D-006).`,
        )
      }
    },
  }
}

/** The theme's values of a color token, in their order: the light set in the @theme block, then the dark one (D-181, D-182). */
function tokenValues(name: string): readonly string[] {
  const css = readFileSync(resolve(import.meta.dirname, 'src/ui/theme/tailwind.css'), 'utf8')
  return [...css.matchAll(new RegExp(`--color-${name}:\\s*(#[0-9a-fA-F]{3,8})\\s*;`, 'g'))].flatMap(([, value]) => value ?? [])
}

function token(name: string, set: 'light' | 'dark'): string {
  const value = tokenValues(name)[set === 'light' ? 0 : 1]
  if (value === undefined) throw new Error(`The theme has no ${set} --color-${name} value (D-182).`)
  return value
}

const lightToken = (name: string): string => token(name, 'light')

const THEME_DIR = resolve(import.meta.dirname, 'src/ui/theme')
const APP_ICON = 'app-icon.svg'
const CANVAS = lightToken('canvas')
/** The phone's bar until the app is open (D-583). */
const OPENING_BAR = lightToken('opening-bar')
/** What the page is opened in before the app runs (D-581). */
const FIRST_PAINT: FirstPaint = {
  key: `${DEVICE_KEYS.appearance}.${WHOLE_DEVICE}`,
  dark: DARK_SCHEME_MEDIA_QUERY,
  canvas: token('canvas', 'dark'),
}
const ICON_GROUND = lightToken('surface')
const ICON_BRAND = [lightToken('brand-light'), lightToken('brand'), lightToken('brand-deep')]
const ICON_COLORS = [ICON_GROUND, ...ICON_BRAND]
const STAGE_ICON_DIR = resolve(import.meta.dirname, 'node_modules/.cache/sagol/stage-icon')

/** The installed app as this build presents it: its name and the folder of its icon (D-182, D-300). */
interface AppIdentity {
  readonly name: string
  readonly iconDir: string
}

/**
 * The commit this was built from: what Vercel says it builds, or git's own answer on a computer. The testing tools show it
 * (D-507), and what a phone keeps is read only by the build that kept it (D-543). Undefined where neither knows; the app
 * then shows no version and keeps nothing.
 */
function builtVersion(): string | undefined {
  const built = process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7)
  if (built !== undefined && built !== '') return built
  try {
    return execFileSync('git', ['rev-parse', '--short=7', 'HEAD'], { cwd: import.meta.dirname, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()
  } catch {
    return undefined
  }
}

/**
 * Production keeps the source icon and the app's name. Staging (D-300) derives the bison in the stage color from the
 * same source, so the installed app on the home screen is told apart at a glance, and its name carries the suffix.
 */
function appIdentity(mode: string): AppIdentity {
  const stage = loadEnv(mode, process.cwd(), 'VITE_')[ENV_VARIABLES.appStage]
  if (stage !== APP_STAGES.staging) return { name: dictionary.app.name, iconDir: THEME_DIR }
  const black = lightToken('stage')
  let icon = readFileSync(resolve(THEME_DIR, APP_ICON), 'utf8')
  for (const color of ICON_BRAND) {
    const pattern = new RegExp(color, 'gi')
    if (!pattern.test(icon)) throw new Error(`${APP_ICON} has no ${color} to turn into the stage color (D-300).`)
    icon = icon.replace(pattern, black)
  }
  mkdirSync(STAGE_ICON_DIR, { recursive: true })
  writeFileSync(resolve(STAGE_ICON_DIR, APP_ICON), icon)
  return { name: dictionary.app.stagingName, iconDir: STAGE_ICON_DIR }
}

/**
 * The installed app's head (D-182): its bar color, its name and standalone mode on Apple devices. The icon is the
 * company's bison in the brand gradient on the surface, and the build refuses one that drifted from those tokens.
 */
function installedAppHead({ name, iconDir }: AppIdentity): Plugin {
  return {
    name: 'sagol:installed-app-head',
    buildStart() {
      const icon = readFileSync(resolve(THEME_DIR, APP_ICON), 'utf8').toLowerCase()
      const drawn = new Set(icon.match(/#[0-9a-f]{6}\b/g))
      const expected = new Set(ICON_COLORS.map((color) => color.toLowerCase()))
      if (drawn.size !== expected.size || [...drawn].some((color) => !expected.has(color))) {
        throw new Error(`${APP_ICON} must use exactly the theme's surface and brand colors ${ICON_COLORS.join(', ')} (D-182).`)
      }
    },
    generateBundle() {
      // The page links this build's icon as its scalable favicon.
      this.emitFile({ type: 'asset', fileName: APP_ICON, source: readFileSync(resolve(iconDir, APP_ICON)) })
    },
    transformIndexHtml: () => [
      { tag: 'meta', attrs: { name: 'theme-color', content: OPENING_BAR }, injectTo: 'head' },
      // The blank page is dark on a dark device, before any style arrives.
      { tag: 'meta', attrs: { name: 'color-scheme', content: 'light dark' }, injectTo: 'head' },
      { tag: 'script', children: `(${paintFirst.toString()})(${JSON.stringify(FIRST_PAINT)})`, injectTo: 'head' },
      { tag: 'meta', attrs: { name: 'mobile-web-app-capable', content: 'yes' }, injectTo: 'head' },
      { tag: 'meta', attrs: { name: 'apple-mobile-web-app-capable', content: 'yes' }, injectTo: 'head' },
      { tag: 'meta', attrs: { name: 'apple-mobile-web-app-status-bar-style', content: 'default' }, injectTo: 'head' },
      { tag: 'meta', attrs: { name: 'apple-mobile-web-app-title', content: name }, injectTo: 'head' },
    ],
  }
}

/**
 * The service worker (D-183, D-356): the app shell only, and only in a production build. It is built from
 * `src/app/worker/sw.ts`, which routes navigations and shows the phone's notifications. No data is cached.
 */
const installedApp = ({ name, iconDir }: AppIdentity): ReturnType<typeof VitePWA> =>
  VitePWA({
    registerType: 'prompt',
    injectRegister: false,
    filename: PWA.serviceWorkerPath.slice(1).replace(/\.js$/, '.ts'),
    devOptions: { enabled: false },
    pwaAssets: {
      image: resolve(iconDir, APP_ICON),
      integration: { publicDir: iconDir, baseUrl: '/' },
      htmlPreset: '2023',
      injectThemeColor: false,
      overrideManifestIcons: true,
      config: false,
      preset: {
        ...minimal2023Preset,
        maskable: { ...minimal2023Preset.maskable, resizeOptions: { background: ICON_GROUND } },
        apple: { ...minimal2023Preset.apple, resizeOptions: { background: ICON_GROUND } },
      },
    },
    manifest: {
      name,
      short_name: name,
      lang: PWA.language,
      dir: PWA.direction,
      display: 'standalone',
      start_url: '/',
      scope: '/',
      theme_color: OPENING_BAR,
      background_color: CANVAS,
    },
    // The worker is the app's own (D-356): it caches and routes as before (D-183) and shows the notifications.
    strategies: 'injectManifest',
    srcDir: 'src/app/worker',
    injectManifest: {
      globPatterns: ['**/*.{js,css,html,woff2,png,svg,ico}'],
    },
  })

/**
 * Libraries in chunks of their own (D-210): they change only on an upgrade, so a deploy of the app's
 * code leaves them cached, and no chunk passes Vite's 500 kB warning.
 */
const VENDOR_CHUNKS: readonly { readonly name: string; readonly packages: readonly string[] }[] = [
  { name: 'react', packages: ['react', 'react-dom', 'scheduler'] },
  { name: 'aria', packages: ['react-aria', 'react-aria-components', 'react-stately', '@react-aria', '@react-stately', '@react-types', '@internationalized'] },
  { name: 'tanstack', packages: ['@tanstack'] },
  { name: 'motion', packages: ['motion', 'motion-dom', 'motion-utils', 'framer-motion'] },
  { name: 'zod', packages: ['zod'] },
  { name: 'workbox', packages: ['workbox-window'] },
]

function vendorTest(packages: readonly string[]): RegExp {
  const names = packages.map((name) => name.replace('/', '[\\/]')).join('|')
  return new RegExp(`[\\/]node_modules[\\/](${names})[\\/]`)
}

// Path aliases are read from tsconfig.app.json ("paths") so that the
// layer map is defined in exactly one place.
export default defineConfig(({ mode }) => {
  const identity = appIdentity(mode)
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  const scope = env[ENV_VARIABLES.productScope] ?? DEFAULT_PRODUCT_SCOPE
  // Vite hands the app every `VITE_` variable of the process, so the version travels the way the others do.
  const version = builtVersion()
  if (version !== undefined) process.env[ENV_VARIABLES.appVersion] ??= version
  return {
    // The browser tests run a dev server per scope (D-502): two servers never write one cache of dependencies.
    cacheDir: `node_modules/.vite/${scope}`,
    plugins: [productionEnvGuard(), react(), tailwindcss(), installedAppHead(identity), installedApp(identity)],
    resolve: {
      tsconfigPaths: true,
    },
    build: {
      rolldownOptions: {
        output: {
          codeSplitting: { groups: VENDOR_CHUNKS.map(({ name, packages }) => ({ name, test: vendorTest(packages) })) },
        },
      },
    },
    test: {
      projects: [
        {
          extends: true,
          test: { name: 'unit', environment: 'node', include: ['src/**/*.test.ts'] },
        },
        {
          extends: true,
          test: {
            name: 'dom',
            environment: 'jsdom',
            include: ['src/**/*.test.tsx'],
            setupFiles: ['./vitest.setup.ts'],
          },
        },
        {
          // The gateway over a migrated Postgres (D-201): `npm run test:db`, never part of `check`.
          extends: true,
          test: { name: 'db', environment: 'node', include: ['src/**/*.dbtest.ts'], fileParallelism: false },
        },
        {
          // The public Data API in front of that database (D-203): `npm run test:rest`, in CI after `test:db`.
          extends: true,
          test: { name: 'rest', environment: 'node', include: ['src/**/*.resttest.ts'] },
        },
      ],
    },
  }
})
