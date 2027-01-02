import { describe, expect, it } from 'vitest'
import { AuthMode, ColorKey, DASHBOARD_TEMPLATE_IDS, DataAdapterMode, IconKey, StrictDashboardModules } from '@contracts'
import {
  ADAPTER_OF_AUTH_MODE,
  BOARD,
  SWIPE_ROW,
  GESTURE,
  MOTION,
  NOTIFICATIONS,
  SHELL,
  BREAKPOINTS_PX,
  DASHBOARD,
  DASHBOARD_TEMPLATES,
  DATE_FORMATS,
  DATE_LOCALE,
  DEFAULT_VIEW_BY_DEVICE,
  FIRST_ROTATION_LEAVE_COLOR,
  LEAVE_TYPE_PALETTE_KEYS,
  ROTATION_LEAVE_PALETTE_KEYS,
  isLeaveTypePaletteKey,
  isRotationLeavePaletteKey,
  DARK_SCHEME_MEDIA_QUERY,
  DESKTOP_MEDIA_QUERY,
  HOVER_MEDIA_QUERY,
  SETUP_SECTIONS,
  WORK_SECTIONS,
  ENV_VARIABLES,
  FEATURE_IDS,
  HIDDEN_FEATURES,
  ICON_KEYS,
  INDEXED_DB_NAME,
  LEAVE_BATCH,
  LEAVE_ROUNDS,
  LEAVE_SHEET,
  PALETTE_KEYS,
  PANEL_IDS,
  SETUP_STEPS,
  PanelId,
  PWA,
  SEARCH_PARAMS,
  STORAGE_KEYS,
  TIMELINE_DRAG,
  UNIT_TEMPLATES,
  VIEW_IDS,
  ViewId,
  isIconKey,
  isPaletteKey,
  isStaging,
  parseEnv,
} from './index'

const LOCAL = {
  VITE_AUTH_MODE: 'local',
  VITE_DATA_ADAPTER: 'local',
  VITE_REMOTE_URL: '',
  VITE_REMOTE_ANON_KEY: '',
}
const REMOTE = {
  VITE_AUTH_MODE: 'google',
  VITE_DATA_ADAPTER: 'remote',
  VITE_REMOTE_URL: 'https://example.test',
  VITE_REMOTE_ANON_KEY: 'anon',
}
const DEV = { production: false }
const PROD = { production: true }

describe('env', () => {
  it('names every variable once, with the VITE_ prefix', () => {
    const names = Object.values(ENV_VARIABLES)
    expect(new Set(names).size).toBe(names.length)
    for (const name of names) expect(name.startsWith('VITE_')).toBe(true)
  })

  it('parses the local development environment', () => {
    expect(parseEnv(LOCAL, DEV)).toEqual({
      ok: true,
      value: { authMode: 'local', dataAdapter: 'local', remote: null, pushPublicKey: null, productScope: 'screens', testingTools: false, version: null },
    })
  })

  it('parses a remote environment', () => {
    expect(parseEnv(REMOTE, PROD)).toEqual({
      ok: true,
      value: {
        authMode: 'google',
        dataAdapter: 'remote',
        remote: { url: 'https://example.test', anonKey: 'anon' },
        pushPublicKey: null,
        productScope: 'screens',
        testingTools: false,
        version: null,
      },
    })
  })

  it('ignores remote values while the adapter is local', () => {
    const result = parseEnv(
      { ...LOCAL, VITE_REMOTE_URL: 'https://example.test', VITE_REMOTE_ANON_KEY: 'k' },
      DEV,
    )
    expect(result).toEqual({
      ok: true,
      value: { authMode: 'local', dataAdapter: 'local', remote: null, pushPublicKey: null, productScope: 'screens', testingTools: false, version: null },
    })
  })

  it('reports missing and invalid variables', () => {
    expect(parseEnv({}, DEV)).toEqual({
      ok: false,
      issues: [
        { variable: 'VITE_AUTH_MODE', code: 'missing' },
        { variable: 'VITE_DATA_ADAPTER', code: 'missing' },
      ],
    })
    expect(parseEnv({ ...LOCAL, VITE_AUTH_MODE: 'github' }, DEV)).toEqual({
      ok: false,
      issues: [{ variable: 'VITE_AUTH_MODE', code: 'invalid' }],
    })
    expect(parseEnv({ ...REMOTE, VITE_REMOTE_URL: 'not a url' }, PROD)).toEqual({
      ok: false,
      issues: [{ variable: 'VITE_REMOTE_URL', code: 'invalid' }],
    })
  })

  it('requires the remote variables for the remote adapter', () => {
    expect(
      parseEnv({ ...REMOTE, VITE_REMOTE_URL: '', VITE_REMOTE_ANON_KEY: '  ' }, PROD),
    ).toEqual({
      ok: false,
      issues: [
        { variable: 'VITE_REMOTE_URL', code: 'required_for_remote' },
        { variable: 'VITE_REMOTE_ANON_KEY', code: 'required_for_remote' },
      ],
    })
  })

  it('reads the push public key when it is one, and nothing when blank (D-351)', () => {
    const key = `B${'a'.repeat(86)}`
    expect(parseEnv({ ...REMOTE, VITE_PUSH_PUBLIC_KEY: key }, PROD)).toMatchObject({ ok: true, value: { pushPublicKey: key } })
    expect(parseEnv({ ...LOCAL, VITE_PUSH_PUBLIC_KEY: ' ' }, DEV)).toMatchObject({ ok: true, value: { pushPublicKey: null } })
    expect(parseEnv({ ...REMOTE, VITE_PUSH_PUBLIC_KEY: 'short' }, PROD)).toEqual({
      ok: false,
      issues: [{ variable: 'VITE_PUSH_PUBLIC_KEY', code: 'invalid' }],
    })
  })

  it('knows the version the build tells, and nothing that is not one (D-507)', () => {
    expect(parseEnv({ ...REMOTE, VITE_APP_VERSION: '83be669' }, PROD)).toMatchObject({ ok: true, value: { version: '83be669' } })
    expect(parseEnv({ ...REMOTE, VITE_APP_VERSION: 'latest' }, PROD)).toEqual({
      ok: false,
      issues: [{ variable: 'VITE_APP_VERSION', code: 'invalid' }],
    })
  })

  it('offers the testing tools on staging, and nowhere without its mark (D-507)', () => {
    expect(parseEnv({ ...REMOTE, VITE_APP_ENV: 'staging' }, PROD)).toMatchObject({ ok: true, value: { testingTools: true } })
    expect(parseEnv(REMOTE, PROD)).toMatchObject({ ok: true, value: { testingTools: false, version: null } })
    expect(parseEnv({ ...REMOTE, VITE_APP_ENV: ' ' }, PROD)).toMatchObject({ ok: true, value: { testingTools: false, version: null } })
  })

  it('shows the pilot in its two screens unless the deploy asks for another scope (D-502, D-536)', () => {
    expect(parseEnv({ ...LOCAL, VITE_PRODUCT_SCOPE: 'full' }, DEV)).toMatchObject({ ok: true, value: { productScope: 'full' } })
    expect(parseEnv({ ...LOCAL, VITE_PRODUCT_SCOPE: 'pilot' }, DEV)).toMatchObject({ ok: true, value: { productScope: 'pilot' } })
    expect(parseEnv({ ...LOCAL, VITE_PRODUCT_SCOPE: ' ' }, DEV)).toMatchObject({ ok: true, value: { productScope: 'screens' } })
    expect(parseEnv({ ...LOCAL, VITE_PRODUCT_SCOPE: 'half' }, DEV)).toEqual({
      ok: false,
      issues: [{ variable: 'VITE_PRODUCT_SCOPE', code: 'invalid' }],
    })
    // The new board of a phone shows in the pilot first; the full app keeps the board of before until its own tests move.
    expect(HIDDEN_FEATURES.full).toEqual([FEATURE_IDS.phoneBoard, FEATURE_IDS.twoScreens, FEATURE_IDS.accessCentre])
    expect(HIDDEN_FEATURES.screens).toEqual([...HIDDEN_FEATURES.pilot.filter((id) => id !== FEATURE_IDS.twoScreens && id !== FEATURE_IDS.accessCentre), FEATURE_IDS.queueRows, FEATURE_IDS.ruleBuilder, FEATURE_IDS.approveChoice, FEATURE_IDS.rawAccess])
    expect(HIDDEN_FEATURES.pilot).toEqual(Object.values(FEATURE_IDS).filter((id) => ![FEATURE_IDS.phoneBoard, FEATURE_IDS.queueRows, FEATURE_IDS.ruleBuilder, FEATURE_IDS.approveChoice, FEATURE_IDS.rawAccess].some((shown) => shown === id)))
  })

  it('marks staging only for its exact stage name (D-300)', () => {
    expect(isStaging({ ...REMOTE, VITE_APP_ENV: 'staging' })).toBe(true)
    expect(isStaging(REMOTE)).toBe(false)
    expect(isStaging({ ...REMOTE, VITE_APP_ENV: 'Staging' })).toBe(false)
    expect(parseEnv({ ...REMOTE, VITE_APP_ENV: 'staging' }, PROD).ok).toBe(true)
    expect(parseEnv({ ...REMOTE, VITE_APP_ENV: '' }, PROD).ok).toBe(true)
    expect(parseEnv({ ...REMOTE, VITE_APP_ENV: 'prod' }, PROD)).toEqual({
      ok: false,
      issues: [{ variable: 'VITE_APP_ENV', code: 'invalid' }],
    })
  })

  it('refuses a development-only auth mode in production only', () => {
    expect(parseEnv(LOCAL, DEV).ok).toBe(true)
    expect(parseEnv(LOCAL, PROD)).toEqual({
      ok: false,
      issues: [{ variable: 'VITE_AUTH_MODE', code: 'development_only' }],
    })
  })

  it('accepts each auth mode with its own adapter only (D-207)', () => {
    for (const authMode of AuthMode.options) {
      for (const dataAdapter of DataAdapterMode.options) {
        const result = parseEnv(
          { ...REMOTE, VITE_AUTH_MODE: authMode, VITE_DATA_ADAPTER: dataAdapter },
          DEV,
        )
        expect(result).toEqual(
          ADAPTER_OF_AUTH_MODE[authMode] === dataAdapter
            ? expect.objectContaining({ ok: true })
            : { ok: false, issues: [{ variable: 'VITE_DATA_ADAPTER', code: 'unpaired' }] },
        )
      }
    }
  })
})

describe('palette', () => {
  it('has 12 unique keys that satisfy the contract', () => {
    expect(PALETTE_KEYS).toHaveLength(12)
    expect(new Set(PALETTE_KEYS).size).toBe(12)
    for (const key of PALETTE_KEYS) expect(ColorKey.safeParse(key).success).toBe(true)
  })

  it('tells members from other strings', () => {
    expect(isPaletteKey('teal')).toBe(true)
    expect(isPaletteKey('Teal')).toBe(false)
    expect(isPaletteKey('')).toBe(false)
  })

  it('gives every template leave type a key a leave type may take (D-290)', () => {
    for (const template of Object.values(UNIT_TEMPLATES))
      for (const group of template.leaveGroups) for (const type of group.types) expect(isLeaveTypePaletteKey(type.color)).toBe(true)
  })
})

describe('icons (D-113)', () => {
  it('has unique keys that satisfy the contract', () => {
    expect(new Set(ICON_KEYS).size).toBe(ICON_KEYS.length)
    for (const key of ICON_KEYS) expect(IconKey.safeParse(key).success).toBe(true)
  })

  it('tells members from other strings', () => {
    expect(isIconKey('exam')).toBe(true)
    expect(isIconKey('Exam')).toBe(false)
    expect(isIconKey('')).toBe(false)
  })
})

describe('views, url, storage, breakpoints, dates', () => {
  it('keeps the handles of a bar apart from its body (D-143)', () => {
    // A day at its narrowest keeps its handles apart from its body; a narrower bar shrinks them (drag.ts).
    expect(TIMELINE_DRAG.handlePx * 3).toBeLessThanOrEqual(BOARD.timeline.minDayPx)
    expect(TIMELINE_DRAG.holdTolerancePx).toBeGreaterThan(0)
  })

  it('has a default view per device that is a view id (D-290)', () => {
    expect(VIEW_IDS).toContain(DEFAULT_VIEW_BY_DEVICE.desktop)
    expect(VIEW_IDS).toContain(DEFAULT_VIEW_BY_DEVICE.phone)
    expect(ViewId.safeParse('gantt').success).toBe(false)
  })

  it('offers a leave type no green, so green never means away (D-268, D-290)', () => {
    expect(LEAVE_TYPE_PALETTE_KEYS).not.toContain('green')
    expect(LEAVE_TYPE_PALETTE_KEYS).not.toContain('lime')
    expect(LEAVE_TYPE_PALETTE_KEYS).toContain('red')
    expect(isLeaveTypePaletteKey('green')).toBe(false)
    expect(isLeaveTypePaletteKey('blue')).toBe(true)
    expect(isLeaveTypePaletteKey('nope')).toBe(false)
  })

  it('offers the built-in group calm leave colors only, blue first (D-347)', () => {
    expect(ROTATION_LEAVE_PALETTE_KEYS[0]).toBe(FIRST_ROTATION_LEAVE_COLOR)
    for (const key of ROTATION_LEAVE_PALETTE_KEYS) expect(isLeaveTypePaletteKey(key)).toBe(true)
    expect(isRotationLeavePaletteKey('cyan')).toBe(true)
    expect(isRotationLeavePaletteKey('red')).toBe(false)
    expect(isRotationLeavePaletteKey('nope')).toBe(false)
  })

  it('has unique URL parameter names', () => {
    const names = Object.values(SEARCH_PARAMS)
    expect(new Set(names).size).toBe(names.length)
  })

  it('has unique, namespaced storage keys', () => {
    const keys = Object.values(STORAGE_KEYS)
    expect(new Set(keys).size).toBe(keys.length)
    for (const key of keys) expect(key.startsWith(`${INDEXED_DB_NAME}.`)).toBe(true)
  })

  it('orders breakpoints and derives the desktop query', () => {
    const widths = Object.values(BREAKPOINTS_PX)
    expect([...widths].sort((a, b) => a - b)).toEqual(widths)
    expect(DESKTOP_MEDIA_QUERY).toBe('(min-width: 768px) and (min-height: 512px)')
    expect(DARK_SCHEME_MEDIA_QUERY).toBe('(prefers-color-scheme: dark)')
    expect(HOVER_MEDIA_QUERY).toBe('(hover: hover) and (pointer: fine)')
  })

  it('keeps the feel of a swipe row in one place: half of the room, or a flick, opens it (D-516)', () => {
    expect(SWIPE_ROW.openShare).toBe(0.5)
    expect(SWIPE_ROW.flickPxPerMs).toBeLessThan(GESTURE.flingPxPerMs)
    expect(SWIPE_ROW.slopPx).toBeLessThan(SWIPE_ROW.edgePx)
    expect(SWIPE_ROW.give).toBeGreaterThan(0)
    expect(SWIPE_ROW.give).toBeLessThan(1)
  })

  it('times motion by the artboard, and a surface gives less than the finger goes (D-500)', () => {
    expect([MOTION.tapMs, MOTION.uiMs, MOTION.drawerMs, MOTION.rollMs]).toEqual([120, 200, 320, 500])
    expect(MOTION.reducedMs).toBeLessThan(MOTION.uiMs)
    expect(MOTION.exitMs).toBeLessThan(MOTION.uiMs)
    expect(GESTURE.rubberBand).toBeGreaterThan(0)
    expect(GESTURE.rubberBand).toBeLessThan(1)
  })

  it('builds a formatter for every date format in the locale', () => {
    for (const options of Object.values(DATE_FORMATS)) {
      const formatter = new Intl.DateTimeFormat(DATE_LOCALE, options)
      expect(formatter.resolvedOptions().locale).toBe(DATE_LOCALE)
    }
  })
})

describe('leave rounds (D-316)', () => {
  it('starts at a rhythm the planner accepts, and plans no more than a sheet allows per soldier', () => {
    for (const days of [LEAVE_ROUNDS.defaultDaysIn, LEAVE_ROUNDS.defaultDaysHome]) {
      expect(Number.isInteger(days)).toBe(true)
      expect(days).toBeGreaterThanOrEqual(1)
      expect(days).toBeLessThanOrEqual(LEAVE_ROUNDS.maxDays)
    }
    expect(LEAVE_ROUNDS.maxLeaves).toBeGreaterThanOrEqual(LEAVE_SHEET.maxLeaves)
  })

  it('plans no more than one batch creates (D-302)', () => {
    expect(LEAVE_ROUNDS.maxLeaves).toBeLessThanOrEqual(LEAVE_BATCH.maxLeaves)
  })
})

describe('panels (D-092)', () => {
  it('lists every panel id in the schema', () => {
    expect([...PanelId.options].sort()).toEqual(Object.values(PANEL_IDS).sort())
    expect(PanelId.safeParse('nothing').success).toBe(false)
  })

  it('places each panel once, across work and setup (D-285, OI-252)', () => {
    const work: readonly PanelId[] = WORK_SECTIONS.flatMap((section) => section.modules)
    const setup: readonly PanelId[] = SETUP_SECTIONS.flatMap((section) => section.panels)
    const placed = [...work, ...setup]
    expect(new Set(placed).size).toBe(placed.length)
  })

  it('gives each setup step its own panel (D-180)', () => {
    expect(new Set(SETUP_STEPS.map((step) => step.id)).size).toBe(SETUP_STEPS.length)
    expect(new Set(SETUP_STEPS.map((step) => step.panel)).size).toBe(SETUP_STEPS.length)
  })

  it('keeps the command gateway and auth out of the worker (D-183)', () => {
    expect(PWA.networkOnlyPaths).toEqual(['/functions/v1/commands', '/auth/v1'])
    expect(PWA.iosUserAgent.test('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)')).toBe(true)
    expect(PWA.iosUserAgent.test('Mozilla/5.0 (Linux; Android 15; Pixel 7)')).toBe(false)
  })
})

describe('dashboard (D-349)', () => {
  it('gives every template a valid, unique set of modules', () => {
    expect(Object.keys(DASHBOARD_TEMPLATES).sort()).toEqual([...DASHBOARD_TEMPLATE_IDS].sort())
    for (const modules of Object.values(DASHBOARD_TEMPLATES)) {
      expect(StrictDashboardModules.safeParse(modules).success).toBe(true)
    }
  })

  it('keeps the thresholds positive', () => {
    for (const value of Object.values(DASHBOARD)) expect(value).toBeGreaterThan(0)
  })
})

describe('an answer that can be taken back (D-529)', () => {
  it('is news only once its "ביטול" is gone from the screen and had time to arrive', () => {
    expect(NOTIFICATIONS.answerHoldMs).toBeGreaterThan(SHELL.toastMs)
  })
})
