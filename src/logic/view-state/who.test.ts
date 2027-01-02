import { SoldierId } from '@contracts'
import { describe, expect, it } from 'vitest'
import { DESTINATIONS, SCREENS_PLACE, listInSight } from '../shell/place'
import { viewOpened, whoseCalendar } from './who'

const PERSON = SoldierId.parse('00000000-0000-4000-8000-000000000001')

describe('whose calendar shows (D-536)', () => {
  it('is always the own one of who reads nobody else, whatever the address says', () => {
    expect(whoseCalendar({ who: 'all', person: PERSON }, false)).toEqual({ who: 'me', person: null })
  })

  it("is everyone's for a commander until they choose their own", () => {
    expect(whoseCalendar({}, true)).toEqual({ who: 'all', person: null })
    expect(whoseCalendar({ who: 'me' }, true)).toEqual({ who: 'me', person: null })
  })

  it("stays everyone's while it is on one soldier", () => {
    expect(whoseCalendar({ who: 'me', person: PERSON }, true)).toEqual({ who: 'all', person: PERSON })
  })
})

describe('a view opened from any screen (D-566)', () => {
  it("leaves the calendar whose it was, and shows everyone's rows in the others", () => {
    expect(viewOpened('calendar')).toEqual({ tab: undefined, page: undefined, people: undefined, view: 'calendar' })
    expect('who' in viewOpened('timeline') && 'person' in viewOpened('timeline')).toBe(true)
  })
})

describe('the two screens by their address (D-536)', () => {
  it('opens on the calendar, and on it for a destination or a page that is no more', () => {
    expect(SCREENS_PLACE.read({})).toEqual({ tab: 'board', page: null })
    expect(SCREENS_PLACE.read({ tab: 'today' })).toEqual({ tab: 'board', page: null })
    expect(SCREENS_PLACE.read({ page: 'my_requests' })).toEqual({ tab: 'board', page: null })
    expect(SCREENS_PLACE.toPage('notifications', { tab: 'manage' })).toEqual({ tab: undefined, page: undefined })
  })

  it('reads what waits as a list of the people, whoever links to it', () => {
    expect(SCREENS_PLACE.read({ page: 'requests' })).toEqual({ tab: 'manage', page: 'requests' })
    expect(SCREENS_PLACE.toPage('requests', {})).toEqual({ tab: 'manage', page: 'requests' })
  })

  it('opens a tool over the screen in sight, and closes back to it', () => {
    expect(SCREENS_PLACE.read({ page: 'tools' })).toEqual({ tab: 'board', page: 'tools' })
    expect(SCREENS_PLACE.read({ tab: 'manage', page: 'rules' })).toEqual({ tab: 'manage', page: 'rules' })
    expect(SCREENS_PLACE.toPage('settings', { tab: 'manage' })).toEqual({ page: 'settings' })
    expect(SCREENS_PLACE.parentOf('settings')).toBe('tools')
    expect(SCREENS_PLACE.parentOf('tools')).toBeUndefined()
  })

  it('leaves the calendar out of the address', () => {
    expect(SCREENS_PLACE.toTab('board', { view: 'timeline' })).toEqual({ tab: undefined, page: undefined })
  })

  it('opens the people on what waits, whichever list was in sight before (D-540)', () => {
    expect(SCREENS_PLACE.toTab('manage', {})).toEqual({ tab: 'manage', page: 'requests' })
    expect(SCREENS_PLACE.toTab('manage', { tab: 'manage' })).toEqual({ tab: 'manage', page: 'requests' })
  })

  it('shows the list an address names, and everyone to who has nothing to answer', () => {
    expect(listInSight('requests', ['requests', 'people'])).toBe('requests')
    expect(listInSight(null, ['requests', 'people'])).toBe('people')
    expect(listInSight('requests', ['people'])).toBe('people')
  })

  it('leaves the destinations of before as they were', () => {
    expect(DESTINATIONS.read({})).toEqual({ tab: 'today', page: null })
    expect(DESTINATIONS.read({ view: 'calendar' })).toEqual({ tab: 'board', page: null })
    expect(DESTINATIONS.read({ page: 'requests' })).toEqual({ tab: 'today', page: 'requests' })
    expect(DESTINATIONS.toTab('board', { view: 'calendar' })).toEqual({ tab: 'board', page: undefined })
  })
})
