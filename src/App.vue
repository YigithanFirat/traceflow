<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import TraceInspector from './components/TraceInspector.vue'
import TraceTimeline from './components/TraceTimeline.vue'
import { useKeyboardShortcuts } from './composables/useKeyboardShortcuts'
import { useTraceStream } from './composables/useTraceStream'
import { useTraceStore } from './stores/traceStore'
import type { TraceEvent, TraceProtocol, TraceStatusCategory } from './types/trace'

const store = useTraceStore()
const stream = useTraceStream(950)

const searchInput = ref<HTMLInputElement | null>(null)
const fileInput = ref<HTMLInputElement | null>(null)
const wsUrl = ref('ws://localhost:8080/traces')

const filteredRef = computed(() => store.filteredEvents)
const selectedRef = computed({
  get: () => store.selectedId,
  set: (val: string | null) => {
    store.selectedId = val
  },
})

const previousSelectedEvent = computed(() => {
  if (!store.selectedId) return null
  const idx = store.events.findIndex((item) => item.id === store.selectedId)
  return idx >= 0 && idx + 1 < store.events.length ? store.events[idx + 1]! : null
})

useKeyboardShortcuts({
  searchInput,
  filteredEvents: filteredRef,
  selectedId: selectedRef,
  onSelect: (id) => {
    store.selectedId = id
  },
})

onMounted(() => {
  stream.start()
})

function toggleStream() {
  if (stream.isRunning.value) {
    stream.stop()
  } else {
    stream.start()
  }
}

function toggleWsConnection() {
  if (stream.socket.value) {
    stream.disconnectWebSocket()
  } else if (wsUrl.value.trim()) {
    stream.connectWebSocket(wsUrl.value.trim())
  }
}

function exportJson() {
  const payload = JSON.stringify(store.filteredEvents, null, 2)
  const blob = new Blob([payload], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `traceflow-${Date.now()}.json`
  link.click()
  URL.revokeObjectURL(url)
}

function triggerImport() {
  fileInput.value?.click()
}

async function handleFileImport(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  try {
    const text = await file.text()
    const parsed = JSON.parse(text) as TraceEvent[]
    store.importEvents(parsed)
  } catch {
    alert('JSON dosyası okunamadı veya formatı geçersiz.')
  } finally {
    input.value = ''
  }
}
</script>

<template>
  <div class="app-shell">
    <header class="topbar">
      <div class="brand">
        <span class="dot" :class="{ live: (stream.isRunning.value || !!stream.socket.value) && !store.isPaused }" />
        <h1>TraceFlow</h1>
        <span class="subtitle">Live Event &amp; Payload Debugger</span>
      </div>

      <div class="stats">
        <span>Toplam: <strong>{{ store.stats.total }}</strong></span>
        <span>Yavaş (500ms+): <strong>{{ store.stats.slow }}</strong></span>
        <span>Hata (4xx/5xx): <strong>{{ store.stats.errors }}</strong></span>
        <span>Ort: <strong>{{ store.stats.avgMs }} ms</strong></span>
      </div>

      <div class="actions">
        <button type="button" class="btn" @click="toggleStream">
          {{ stream.isRunning.value ? 'Akışı Durdur' : 'Akışı Başlat' }}
        </button>
        <button type="button" class="btn" @click="stream.injectBurst(15)">
          +15 Burst
        </button>
        <button type="button" class="btn" @click="exportJson">
          JSON Export
        </button>
        <button type="button" class="btn" @click="triggerImport">
          JSON Import
        </button>
        <input
          ref="fileInput"
          type="file"
          accept="application/json"
          hidden
          @change="handleFileImport"
        />
        <button type="button" class="btn danger" @click="store.clearEvents()">
          Temizle
        </button>
      </div>
    </header>

    <div class="filterbar">
      <input
        ref="searchInput"
        v-model="store.filters.search"
        type="search"
        class="search-input"
        placeholder="Endpoint, metod, durum kodu veya #tag ara... (/ ile odaklan)"
      />

      <select
        :value="store.filters.protocol"
        class="select"
        @change="store.filters.protocol = ($event.target as HTMLSelectElement).value as TraceProtocol | 'ALL'"
      >
        <option value="ALL">Tüm Protokoller</option>
        <option value="HTTP">HTTP</option>
        <option value="WS">WebSocket</option>
        <option value="QUEUE">Queue</option>
      </select>

      <select
        :value="store.filters.statusCategory"
        class="select"
        @change="store.filters.statusCategory = ($event.target as HTMLSelectElement).value as TraceStatusCategory"
      >
        <option value="all">Tüm Durumlar</option>
        <option value="success">Başarılı (durum 400 altı ve süre 500ms altı)</option>
        <option value="slow">Yavaş (500ms+)</option>
        <option value="error">Hatalı (400+)</option>
      </select>
    </div>

    <div class="ws-bar">
      <input
        v-model="wsUrl"
        type="text"
        class="ws-input"
        placeholder="ws://localhost:8080/traces"
      />
      <button type="button" class="btn" @click="toggleWsConnection">
        {{ stream.socket.value ? 'WS Bağlantısını Kes' : 'WS Bağlan' }}
      </button>
      <span v-if="stream.wsError.value" class="ws-error">{{ stream.wsError.value }}</span>
      <span v-else-if="stream.socket.value" class="ws-ok">WS bağlı</span>
    </div>

    <main class="workspace">
      <TraceTimeline
        :events="store.filteredEvents"
        :selected-id="store.selectedId"
        @select="(id) => (store.selectedId = id)"
      />
      <TraceInspector
        :event="store.selectedEvent"
        :previous-event="previousSelectedEvent"
        @replay="(ev) => store.replayEvent(ev)"
      />
    </main>
  </div>
</template>

<style scoped>
:global(body) {
  margin: 0;
  background: #0c0f16;
  color: #e6e9f2;
  font-family: Inter, system-ui, -apple-system, sans-serif;
}

.app-shell {
  height: 100vh;
  display: flex;
  flex-direction: column;
  padding: 14px 18px;
  gap: 10px;
  box-sizing: border-box;
}

.topbar {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
  background: #141720;
  border: 1px solid #232838;
  border-radius: 10px;
}

.brand {
  display: flex;
  align-items: center;
  gap: 10px;
}

.brand h1 {
  margin: 0;
  font-size: 17px;
  font-weight: 700;
}

.subtitle {
  font-size: 12px;
  color: #8c95ad;
}

.dot {
  width: 9px;
  height: 9px;
  border-radius: 50%;
  background: #64748b;
}

.dot.live {
  background: #22c55e;
  box-shadow: 0 0 10px rgba(34, 197, 94, 0.75);
}

.stats {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  font-size: 12.5px;
  color: #9aa4bc;
}

.stats strong {
  color: #f8fafc;
  font-variant-numeric: tabular-nums;
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.btn {
  background: #1d2233;
  color: #e2e8f0;
  border: 1px solid #2e364d;
  border-radius: 7px;
  padding: 6px 12px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}

.btn:hover {
  background: #262d44;
}

.btn.danger {
  border-color: rgba(239, 68, 68, 0.4);
  color: #fca5a5;
}

.filterbar {
  display: grid;
  grid-template-columns: 1fr 180px 230px;
  gap: 10px;
}

.ws-bar {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 12px;
  background: #141720;
  border: 1px solid #232838;
  border-radius: 8px;
}

.ws-input {
  flex: 1;
  min-width: 180px;
  background: #0f1219;
  color: #e6e9f2;
  border: 1px solid #232838;
  border-radius: 6px;
  padding: 6px 10px;
  font-size: 12.5px;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
}

.ws-error {
  font-size: 12px;
  color: #f87171;
}

.ws-ok {
  font-size: 12px;
  color: #4ade80;
  font-weight: 600;
}

.search-input,
.select {
  background: #141720;
  color: #e6e9f2;
  border: 1px solid #232838;
  border-radius: 8px;
  padding: 8px 12px;
  font-size: 13px;
}

.workspace {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: 1.15fr 1fr;
  gap: 12px;
}

@media (max-width: 900px) {
  .workspace,
  .filterbar {
    grid-template-columns: 1fr;
  }
}
</style>