import { RouterProvider, createMemoryHistory, createRootRoute, createRoute, createRouter } from '@tanstack/react-router'
import { act, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { wrapperOf, fakePorts } from '../testing/ports'
import { useBoardFilters, useLeaveConditions, useSortRules, type BoardFiltersState, type LeaveConditionsState, type SortRulesState } from './board'
import { usePeopleView, type PeopleViewState } from './people'
import { WorkspaceSearch, useChangeSearch, useWorkspaceSearch } from './search'

// Two URL writes in one gesture both land: each is written over the router's search as it is then (OI-330, D-440).

interface Handles {
  change: ReturnType<typeof useChangeSearch>
  leaves: LeaveConditionsState
  sorts: SortRulesState
  filters: BoardFiltersState
  people: PeopleViewState
}

async function renderAt(url: string) {
  const handles: Partial<Handles> = {}
  function Probe() {
    handles.change = useChangeSearch()
    handles.leaves = useLeaveConditions()
    handles.sorts = useSortRules()
    handles.filters = useBoardFilters()
    handles.people = usePeopleView()
    return <div data-testid="search">{JSON.stringify(useWorkspaceSearch())}</div>
  }
  const rootRoute = createRootRoute()
  const route = createRoute({ getParentRoute: () => rootRoute, path: '/', component: Probe, validateSearch: WorkspaceSearch })
  const history = createMemoryHistory({ initialEntries: [url] })
  const router = createRouter({ routeTree: rootRoute.addChildren([route]), history })
  render(<RouterProvider router={router as never} />, { wrapper: wrapperOf(fakePorts()) })
  await screen.findByTestId('search')
  return handles as Handles
}

const shown = () => JSON.parse(screen.getByTestId('search').textContent) as WorkspaceSearch

describe('URL writes in one gesture (OI-330)', () => {
  it('a leave condition and a sort set in one step both land', async () => {
    const handles = await renderAt('/?view=table')
    await act(async () => {
      handles.leaves.setStatuses(['approved'])
      handles.sorts.set([{ key: 'seniority', order: 'desc' }])
      await Promise.resolve()
    })
    expect(shown()).toMatchObject({ view: 'table', leaves: { statuses: ['approved'] }, sorts: [{ key: 'seniority', order: 'desc' }] })
  })

  it('two parts of the leave conditions set in one step keep each other', async () => {
    const handles = await renderAt('/?view=table')
    await act(async () => {
      handles.leaves.setStatuses(['pending'])
      handles.leaves.setProperties([])
      handles.change({ from: '2026-11-15' })
      await Promise.resolve()
    })
    expect(shown()).toMatchObject({ leaves: { statuses: ['pending'] }, from: '2026-11-15' })
  })

  it('a change given as a function reads the search as the previous change left it', async () => {
    const handles = await renderAt('/?view=table')
    await act(async () => {
      handles.change({ from: '2026-11-15' })
      handles.change((current) => ({ to: current.from }))
      await Promise.resolve()
    })
    expect(shown()).toMatchObject({ from: '2026-11-15', to: '2026-11-15' })
  })
})

describe('back to what a screen starts with (D-577)', () => {
  it('the board lets go of its conditions, its order and its groups at once, and of nothing else', async () => {
    const handles = await renderAt('/?view=timeline&day=2026-11-15&presence=away')
    await act(async () => {
      handles.leaves.setStatuses(['approved'])
      handles.sorts.set([{ key: 'rank', order: 'desc' }])
      handles.change({ group: { key: 'rank' } })
      await Promise.resolve()
    })
    expect(shown()).toMatchObject({ presence: 'away', group: { key: 'rank' } })
    await act(async () => {
      handles.filters.startOver()
      await Promise.resolve()
    })
    expect(shown()).toEqual({ view: 'timeline', day: '2026-11-15' })
  })

  it('the people say which options are not their own, put one back alone, and then all of them', async () => {
    const handles = await renderAt('/')
    expect([...handles.people.changed]).toEqual([])
    await act(async () => {
      handles.people.setReport(true)
      handles.people.setInactive(true)
      handles.people.setGroup({ key: 'rank' })
      await Promise.resolve()
    })
    expect([...handles.people.changed].sort()).toEqual(['group', 'inactive', 'sort'])
    await act(async () => {
      handles.people.reset('sort')
      await Promise.resolve()
    })
    expect([...handles.people.changed].sort()).toEqual(['group', 'inactive'])
    await act(async () => {
      handles.people.setGroup({ key: 'none' })
      await Promise.resolve()
    })
    expect([...handles.people.changed]).toEqual(['inactive'])
    await act(async () => {
      handles.people.startOver()
      await Promise.resolve()
    })
    expect(shown()).toEqual({})
  })
})
