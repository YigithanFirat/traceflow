<script setup lang="ts">
import { computed, ref } from 'vue'
import type { TraceEvent } from '../types/trace'

const props = defineProps<{
  event: TraceEvent | null
  previousEvent?: TraceEvent | null
}>()

const emit = defineEmits<{
  replay: [event: TraceEvent]
}>()

const activeTab = ref<'response' | 'request' | 'headers' | 'diff'>('response')

interface DiffEntry {
  path: string
  kind: 'added' | 'removed' | 'changed'
  before: string
  after: string
}

function collectDiffs(
  base: unknown,
  next: unknown,
  prefix = '',
  out: DiffEntry[] = []
): DiffEntry[] {
  if (Object.is(base, next)) return out

  const isObjA = typeof base === 'object' && base !== null && !Array.isArray(base)
  const isObjB = typeof next === 'object' && next !== null && !Array.isArray(next)

  if (isObjA && isObjB) {
    const recA = base as Record<string, unknown>
    const recB = next as Record<string, unknown>
    const keys = new Set([...Object.keys(recA), ...Object.keys(recB)])
    for (const key of keys) {
      const nextPath = prefix ? `${prefix}.${key}` : key
      if (!(key in recA)) {
        out.push({
          path: nextPath,
          kind: 'added',
          before: '—',
          after: JSON.stringify(recB[key]),
        })
      } else if (!(key in recB)) {
        out.push({
          path: nextPath,
          kind: 'removed',
          before: JSON.stringify(recA[key]),
          after: '—',
        })
      } else {
        collectDiffs(recA[key], recB[key], nextPath, out)
      }
    }
    return out
  }

  out.push({
    path: prefix || '(root)',
    kind: base === undefined ? 'added' : next === undefined ? 'removed' : 'changed',
    before: base === undefined ? '—' : JSON.stringify(base),
    after: next === undefined ? '—' : JSON.stringify(next),
  })
  return out
}

const diffEntries = computed(() => {
  if (!props.event) return []
  const baseline = props.previousEvent ?? null
  if (!baseline) return []
  return collectDiffs(baseline.responseBody, props.event.responseBody)
})

const formattedJson = computed(() => {
  if (!props.event) return ''
  if (activeTab.value === 'request') {
    return JSON.stringify(props.event.requestBody, null, 2)
  }
  if (activeTab.value === 'headers') {
    return JSON.stringify(props.event.requestHeaders, null, 2)
  }
  return JSON.stringify(props.event.responseBody, null, 2)
})
</script>

<template>
  <section class="panel inspector-panel" aria-label="Trace Detay ve Replay">
    <div class="panel-header">
      <span>Payload Inspector</span>
      <button
        v-if="event"
        type="button"
        class="btn-replay"
        @click="emit('replay', event)"
      >
        Replay Tetikle
      </button>
    </div>

    <div v-if="!event" class="empty-state">
      İncelemek için soldaki listeden bir trace olayı seç.
    </div>

    <template v-else>
      <div class="meta-bar">
        <div>
          <div class="meta-title">{{ event.method }} {{ event.endpoint }}</div>
          <div class="meta-sub">ID: {{ event.id.slice(0, 8) }} · Süre: {{ event.durationMs }} ms</div>
        </div>
        <span class="status-pill">{{ event.status }}</span>
      </div>

      <div class="tags" v-if="event.tags.length">
        <span v-for="tag in event.tags" :key="tag" class="tag">#{{ tag }}</span>
      </div>

      <div class="tabs">
        <button
          type="button"
          class="tab"
          :class="{ active: activeTab === 'response' }"
          @click="activeTab = 'response'"
        >
          Response
        </button>
        <button
          type="button"
          class="tab"
          :class="{ active: activeTab === 'request' }"
          @click="activeTab = 'request'"
        >
          Request
        </button>
        <button
          type="button"
          class="tab"
          :class="{ active: activeTab === 'headers' }"
          @click="activeTab = 'headers'"
        >
          Headers
        </button>
        <button
          type="button"
          class="tab"
          :class="{ active: activeTab === 'diff' }"
          @click="activeTab = 'diff'"
        >
          Diff ({{ diffEntries.length }})
        </button>
      </div>

      <div v-if="activeTab === 'diff'" class="diff-box">
        <div v-if="!previousEvent" class="empty-state">
          Karşılaştırma için listede önceki bir olay bulunmuyor.
        </div>
        <div v-else-if="diffEntries.length === 0" class="empty-state">
          Önceki olaya göre response alanında fark tespit edilmedi.
        </div>
        <ul v-else class="diff-list">
          <li v-for="entry in diffEntries" :key="entry.path" class="diff-row">
            <span class="diff-path">{{ entry.path }}</span>
            <span class="diff-kind" :class="entry.kind">{{ entry.kind }}</span>
            <code class="diff-vals">{{ entry.before }} -> {{ entry.after }}</code>
          </li>
        </ul>
      </div>

      <pre v-else class="code-box"><code>{{ formattedJson }}</code></pre>
    </template>
  </section>
</template>

<style scoped>
.panel {
  background: #141720;
  border: 1px solid #232838;
  border-radius: 10px;
  display: flex;
  flex-direction: column;
  min-height: 0;
  overflow: hidden;
}

.panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 14px;
  border-bottom: 1px solid #232838;
  font-size: 13px;
  font-weight: 600;
  color: #e6e9f2;
  background: #181c27;
}

.btn-replay {
  background: #5762ff;
  color: #ffffff;
  border: none;
  border-radius: 6px;
  padding: 5px 10px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}

.btn-replay:hover {
  background: #4651f0;
}

.empty-state {
  padding: 32px 16px;
  text-align: center;
  color: #8c95ad;
  font-size: 13px;
}

.meta-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 14px;
  border-bottom: 1px solid #232838;
  gap: 12px;
}

.meta-title {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 13px;
  font-weight: 600;
  color: #f1f5f9;
  word-break: break-all;
}

.meta-sub {
  margin-top: 3px;
  font-size: 11.5px;
  color: #8c95ad;
}

.status-pill {
  font-size: 12px;
  font-weight: 700;
  padding: 4px 10px;
  border-radius: 6px;
  background: #202638;
  color: #e2e8f0;
}

.tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  padding: 8px 14px;
  border-bottom: 1px solid #232838;
}

.tag {
  font-size: 11px;
  color: #a5b4fc;
  background: rgba(87, 98, 255, 0.14);
  padding: 2px 8px;
  border-radius: 999px;
}

.tabs {
  display: flex;
  gap: 4px;
  padding: 8px 14px 0;
  border-bottom: 1px solid #232838;
}

.tab {
  background: transparent;
  border: none;
  border-bottom: 2px solid transparent;
  color: #8c95ad;
  padding: 6px 10px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}

.tab.active {
  color: #ffffff;
  border-bottom-color: #5762ff;
}

.diff-box {
  flex: 1;
  overflow: auto;
  padding: 12px 14px;
  background: #0f1219;
}

.diff-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.diff-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  padding: 8px 10px;
  border-radius: 6px;
  background: #161b28;
  border: 1px solid #232838;
  font-size: 12px;
}

.diff-path {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  color: #e2e8f0;
  font-weight: 600;
}

.diff-kind {
  font-size: 10.5px;
  font-weight: 700;
  padding: 2px 6px;
  border-radius: 4px;
  text-transform: uppercase;
}

.diff-kind.added {
  background: rgba(34, 197, 94, 0.16);
  color: #4ade80;
}

.diff-kind.removed {
  background: rgba(239, 68, 68, 0.18);
  color: #f87171;
}

.diff-kind.changed {
  background: rgba(250, 204, 21, 0.16);
  color: #facc15;
}

.diff-vals {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  color: #94a3b8;
  word-break: break-all;
}

.code-box {
  margin: 0;
  padding: 14px;
  overflow: auto;
  flex: 1;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 12px;
  line-height: 1.5;
  color: #cbd5e1;
  background: #0f1219;
}
</style>