import { defineConfig, devices } from '@playwright/test'
import { APP_STAGES, ENV_VARIABLES, PRODUCT_SCOPES } from './src/config/env/names.ts'

// The slice demos, in a real browser (D-075): desktop and mobile, RTL, with axe. They run against
// the dev server, because a production build refuses the local identity (D-006). The installed app (D-182, D-183)
// exists only in a production build, so its spec runs alone against `vite preview` of one.

const BASE_URL = 'http://localhost:5173'
/** A sample P-256 public key, test data: the dev server offers phone notifications with it (D-356). */
const SAMPLE_PUSH_PUBLIC_KEY = 'BNcRdreALRFXTkOOUHK1EtK2wtaz5Ry4YfYCA_0QTpQtUbVlUls0VJXg7A8u-Ts1XbjhazAkj7I99e8QcYP7DkM'
/** The same app as the testing deploy shows it: the pilot's scope (D-502) and the testing tools (D-507), checked by their own specs alone. */
const PILOT_URL = 'http://localhost:5174'
const PILOT_ONLY = /pilot\.spec\.ts/
/** And the pilot in two screens (D-536), as the testing deploy shows it once it is the default. */
const SCREENS_URL = 'http://localhost:5175'
const SCREENS_ONLY = /\.screens\.spec\.ts/
/** And a production build of it that has a server, for a phone whose network comes and goes (D-578): `e2e/support/server.ts` answers it. */
const OFFLINE_URL = 'http://localhost:4174'
const OFFLINE_ONLY = /\.offline\.spec\.ts/
const OFFLINE_SERVER = 'http://127.0.0.1:4180'
const PREVIEW_URL = 'http://localhost:4173'
const PRODUCTION_ONLY = /pwa\.spec\.ts/
/** A phone on its side gets the layout checks only: the demos already walk the same bars upright (D-190). */
const LAYOUT = /layout\.spec\.ts/
const onCi = process.env.CI !== undefined
// A slice demo walks the whole slice in one test, with axe after each step. The longest (V4's leaves, V5's
// approval) take 22 s with two workers here, each of their 7-8 steps 1.5-5 s, and cross Playwright's default
// 30 s on a slower CI runner. No step waits on a race; the budget is for a demo's length, and still ends a hang.
const DEMO_TIMEOUT_MS = 60_000

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  timeout: DEMO_TIMEOUT_MS,
  // Every worker loads the app from the one dev server, which serves unbundled modules. Past two workers the
  // longest demos slow down more than threefold and cross the timeout, with no race behind it (OI-061). CI
  // runs two as well, so a local run is the run CI makes.
  workers: 2,
  forbidOnly: onCi,
  reporter: onCi ? 'github' : 'list',
  use: {
    baseURL: BASE_URL,
    locale: 'he-IL',
    timezoneId: 'Asia/Jerusalem',
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] }, testIgnore: [PRODUCTION_ONLY, PILOT_ONLY, SCREENS_ONLY, OFFLINE_ONLY] },
    { name: 'mobile', use: { ...devices['Pixel 7'] }, testIgnore: [PRODUCTION_ONLY, PILOT_ONLY, SCREENS_ONLY, OFFLINE_ONLY] },
    { name: 'landscape', use: { ...devices['Pixel 7 landscape'] }, testMatch: LAYOUT },
    { name: 'pilot', use: { ...devices['Pixel 7'], baseURL: PILOT_URL }, testMatch: PILOT_ONLY },
    { name: 'screens', use: { ...devices['Pixel 7'], baseURL: SCREENS_URL }, testMatch: SCREENS_ONLY },
    { name: 'offline', use: { ...devices['Pixel 7'], baseURL: OFFLINE_URL }, testMatch: OFFLINE_ONLY },
    { name: 'installable', use: { ...devices['Pixel 7'], baseURL: PREVIEW_URL }, testMatch: PRODUCTION_ONLY },
  ],
  webServer: [
    {
      command: 'npm run dev',
      url: BASE_URL,
      // A sample public key, so the profile offers phone notifications where a spec stubs the push manager (D-356).
      // The dev server has no service worker, so every other spec still sees no group.
      env: { [ENV_VARIABLES.pushPublicKey]: SAMPLE_PUSH_PUBLIC_KEY, [ENV_VARIABLES.productScope]: PRODUCT_SCOPES.full },
      reuseExistingServer: !onCi,
    },
    {
      command: 'npm run dev -- --port 5174 --strictPort',
      url: PILOT_URL,
      env: { [ENV_VARIABLES.productScope]: PRODUCT_SCOPES.pilot, [ENV_VARIABLES.appStage]: APP_STAGES.staging },
      reuseExistingServer: !onCi,
    },
    {
      command: 'npm run dev -- --port 5175 --strictPort',
      url: SCREENS_URL,
      env: { [ENV_VARIABLES.pushPublicKey]: SAMPLE_PUSH_PUBLIC_KEY, [ENV_VARIABLES.productScope]: PRODUCT_SCOPES.screens, [ENV_VARIABLES.appStage]: APP_STAGES.staging },
      reuseExistingServer: !onCi,
    },
    {
      command: 'npm run build && npm run preview -- --port 4173 --strictPort',
      url: PREVIEW_URL,
      reuseExistingServer: !onCi,
    },
    {
      command: 'npx vite build --outDir node_modules/.cache/sagol/offline && npx vite preview --outDir node_modules/.cache/sagol/offline --port 4174 --strictPort',
      url: OFFLINE_URL,
      env: {
        [ENV_VARIABLES.authMode]: 'google',
        [ENV_VARIABLES.dataAdapter]: 'remote',
        [ENV_VARIABLES.remoteUrl]: OFFLINE_SERVER,
        [ENV_VARIABLES.remoteAnonKey]: 'sample',
        [ENV_VARIABLES.productScope]: PRODUCT_SCOPES.screens,
      },
      reuseExistingServer: !onCi,
    },
  ],
})
