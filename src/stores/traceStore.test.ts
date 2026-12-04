import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useTraceStore } from './traceStore'
import type { TraceEvent } from '../types/trace'

function makeEvent(overrides: Partial<TraceEvent> = {}): TraceEvent {
  return {
    id: overrides.id ?? crypto.randomUUID(),
    timestamp: overrides.timestamp ?? Date.now(),
    protocol: overrides.protocol ?? 'HTTP',
    method: overrides.method ?? 'GET',
    endpoint: overrides.endpoint ?? '/api/v1/health',
    status: overrides.status ?? 200,
    durationMs: overrides.durationMs ?? 80,
    requestHeaders: overrides.requestHeaders ?? { 'content-type': 'application/json' },
    requestBody: overrides.requestBody ?? null,
    responseBody: overrides.responseBody ?? { ok: true },
    tags: overrides.tags ?? ['test'],
  }
}

describe('useTraceStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    localStorage.clear()
  })

  it('filters events by protocol, status category, and search query', () => {
    const store = useTraceStore()
    store.pushEvent(makeEvent({ id: '1', protocol: 'HTTP', status: 200, durationMs: 60, endpoint: '/api/users' }))
    store.pushEvent(makeEvent({ id: '2', protocol: 'WS', status: 200, durationMs: 700, endpoint: 'ws://metrics' }))
    store.pushEvent(makeEvent({ id: '3', protocol: 'HTTP', status: 502, durationMs: 900, endpoint: '/api/checkout' }))

    store.filters.protocol = 'HTTP'
    store.filters.statusCategory = 'error'
    expect(store.filteredEvents.map((e) => e.id)).toEqual(['3'])

    store.filters.protocol = 'ALL'
    store.filters.statusCategory = 'all'
    store.filters.search = 'metrics'
    expect(store.filteredEvents.map((e) => e.id)).toEqual(['2'])
  })

  it('creates a distinct replayed event with replayed tag', () => {
    const store = useTraceStore()
    const original = makeEvent({ id: 'orig-1', endpoint: '/api/orders', tags: ['billing'] })
    store.pushEvent(original)

    store.replayEvent(original)

    expect(store.events.length).toBe(2)
    const latest = store.events[0]!
    expect(latest.id).not.toBe('orig-1')
    expect(latest.endpoint).toBe('/api/orders')
    expect(latest.tags).toContain('replayed')
  })

  it('filters out invalid items during importEvents', () => {
    const store = useTraceStore()
    const valid = makeEvent({ id: 'valid-1', endpoint: '/api/v1/items' })
    const malformed = { foo: 'bar' } as unknown as TraceEvent

    store.importEvents([malformed, valid])

    expect(store.events.length).toBe(1)
    expect(store.events[0]!.id).toBe('valid-1')
  })
})