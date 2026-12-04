<script setup lang="ts">
import { computed, ref } from 'vue'
import type { TraceEvent } from '../types/trace'

const props = defineProps<{
  event: TraceEvent | null
}>()

const emit = defineEmits<{
  replay: [event: TraceEvent]
}>()

const activeTab = ref<'response' | 'request' | 'headers'>('response')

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
      </div>

      <pre class="code-box"><code>{{ formattedJson }}</code></pre>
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
