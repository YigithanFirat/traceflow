import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'
import type { TraceEvent, TraceFilterState } from '../types/trace'

const MAX_EVENTS = 250
const STORAGE_KEY = 'traceflow:filters:v1'

function loadInitialFilters(): TraceFilterState {
  const fallback: TraceFilterState = {
    search: '',
    protocol: 'ALL',
    statusCategory: 'all',
    minDurationMs: 0,
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return fallback
    const parsed = JSON.parse(raw) as Partial<TraceFilterState>
    return {
      search: typeof parsed.search === 'string' ? parsed.search : fallback.search,
      protocol:
        parsed.protocol === 'HTTP' ||
        parsed.protocol === 'WS' ||
        parsed.protocol === 'QUEUE' ||
        parsed.protocol === 'ALL'
          ? parsed.protocol
          : fallback.protocol,
      statusCategory:
        parsed.statusCategory === 'all' ||
        parsed.statusCategory === 'success' ||
        parsed.statusCategory === 'slow' ||
        parsed.statusCategory === 'error'
          ? parsed.statusCategory
          : fallback.statusCategory,
      minDurationMs:
        typeof parsed.minDurationMs === 'number' && parsed.minDurationMs >= 0
          ? parsed.minDurationMs
          : fallback.minDurationMs,
    }
  } catch {
    return fallback
  }
}

export const useTraceStore = defineStore('trace', () => {
  const events = ref<TraceEvent[]>([])
  const selectedId = ref<string | null>(null)
  const isPaused = ref(false)

  const filters = ref<TraceFilterState>(loadInitialFilters())

  watch(
    filters,
    (next) => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
      } catch {
        // Depolama kotası veya kısıtlı ortam hatalarını yoksay
      }
    },
    { deep: true }
  )

  const filteredEvents = computed(() => {
    const query = filters.value.search.trim().toLowerCase()

    return events.value.filter((item) => {
      if (filters.value.protocol !== 'ALL' && item.protocol !== filters.value.protocol) {
        return false
      }

      if (filters.value.statusCategory === 'error' && item.status < 400) return false
      if (filters.value.statusCategory === 'slow' && item.durationMs < 500) return false
      if (filters.value.statusCategory === 'success' && (item.status >= 400 || item.durationMs >= 500)) {
        return false
      }

      if (item.durationMs < filters.value.minDurationMs) return false

      if (!query) return true

      return (
        item.endpoint.toLowerCase().includes(query) ||
        item.method.toLowerCase().includes(query) ||
        String(item.status).includes(query) ||
        item.tags.some((tag) => tag.toLowerCase().includes(query))
      )
    })
  })

  const selectedEvent = computed(() =>
    events.value.find((item) => item.id === selectedId.value) ?? null
  )

  const stats = computed(() => {
    const total = events.value.length
    const errors = events.value.filter((e) => e.status >= 400).length
    const slow = events.value.filter((e) => e.durationMs >= 500).length
    const avgMs = total
      ? Math.round(events.value.reduce((acc, e) => acc + e.durationMs, 0) / total)
      : 0

    return { total, errors, slow, avgMs }
  })

  function pushEvent(event: TraceEvent) {
    if (isPaused.value) return
    events.value.unshift(event)
    if (events.value.length > MAX_EVENTS) {
      events.value.length = MAX_EVENTS
    }
    if (!selectedId.value) {
      selectedId.value = event.id
    }
  }

  function replayEvent(event: TraceEvent) {
    const replayed: TraceEvent = {
      ...event,
      id: crypto.randomUUID(),
      timestamp: Date.now(),
      durationMs: Math.max(12, Math.round(event.durationMs * (0.7 + Math.random() * 0.5))),
      tags: Array.from(new Set([...event.tags, 'replayed'])),
    }
    events.value.unshift(replayed)
    selectedId.value = replayed.id
  }

  function importEvents(imported: TraceEvent[]) {
    if (!Array.isArray(imported) || imported.length === 0) return
    const valid = imported.filter(
      (item): item is TraceEvent =>
        typeof item === 'object' &&
        item !== null &&
        typeof item.id === 'string' &&
        typeof item.timestamp === 'number' &&
        typeof item.endpoint === 'string' &&
        typeof item.status === 'number' &&
        typeof item.durationMs === 'number'
    )
    const merged = [...valid, ...events.value].slice(0, MAX_EVENTS)
    events.value = merged
    if (merged.length > 0 && !selectedId.value) {
      selectedId.value = merged[0]!.id
    }
  }

  function clearEvents() {
    events.value = []
    selectedId.value = null
  }

  return {
    events,
    selectedId,
    isPaused,
    filters,
    filteredEvents,
    selectedEvent,
    stats,
    pushEvent,
    replayEvent,
    importEvents,
    clearEvents,
  }
})