<script setup lang="ts">
import type { TraceEvent } from '../types/trace'

defineProps<{
  events: TraceEvent[]
  selectedId: string | null
}>()

const emit = defineEmits<{
  select: [id: string]
}>()

function formatTime(ts: number): string {
  return new Date(ts).toLocaleTimeString('tr-TR', {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
}

function barWidth(durationMs: number): string {
  const pct = Math.min(100, Math.max(8, Math.round((durationMs / 1200) * 100)))
  return `${pct}%`
}

function statusClass(status: number): string {
  if (status >= 500) return 'badge-err'
  if (status >= 400) return 'badge-warn'
  return 'badge-ok'
}
</script>

<template>
  <section class="panel timeline-panel" aria-label="Canlı Trace Akışı">
    <div class="panel-header">
      <span>Olay Akışı</span>
      <span class="muted">{{ events.length }} kayıt</span>
    </div>

    <div v-if="events.length === 0" class="empty-state">
      Filtreye uygun olay bulunamadı veya akış boş.
    </div>

    <ul v-else class="event-list">
      <li
        v-for="item in events"
        :key="item.id"
        class="event-row"
        :class="{ active: item.id === selectedId, slow: item.durationMs >= 500 }"
        @click="emit('select', item.id)"
      >
        <div class="row-top">
          <span class="proto">{{ item.protocol }}</span>
          <span class="method">{{ item.method }}</span>
          <span class="endpoint" :title="item.endpoint">{{ item.endpoint }}</span>
          <span class="badge" :class="statusClass(item.status)">{{ item.status }}</span>
        </div>

        <div class="row-bottom">
          <span class="time">{{ formatTime(item.timestamp) }}</span>
          <div class="bar-track">
            <div
              class="bar-fill"
              :class="{ slow: item.durationMs >= 500, err: item.status >= 400 }"
              :style="{ width: barWidth(item.durationMs) }"
            />
          </div>
          <span class="duration">{{ item.durationMs }} ms</span>
        </div>
      </li>
    </ul>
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

.muted {
  color: #8c95ad;
  font-weight: 400;
  font-size: 12px;
}

.empty-state {
  padding: 32px 16px;
  text-align: center;
  color: #8c95ad;
  font-size: 13px;
}

.event-list {
  list-style: none;
  margin: 0;
  padding: 6px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.event-row {
  padding: 9px 11px;
  border-radius: 8px;
  border: 1px solid transparent;
  cursor: pointer;
  transition: background 0.14s ease, border-color 0.14s ease;
}

.event-row:hover {
  background: #1b2030;
}

.event-row.active {
  background: #1e253b;
  border-color: #5762ff;
}

.row-top {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12.5px;
}

.proto {
  font-size: 10px;
  font-weight: 700;
  padding: 2px 6px;
  border-radius: 4px;
  background: #242a3d;
  color: #9aa6ff;
}

.method {
  font-weight: 700;
  color: #e2e8f0;
  font-size: 11.5px;
}

.endpoint {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: #cbd5e1;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 12px;
}

.badge {
  font-size: 11px;
  font-weight: 700;
  padding: 2px 7px;
  border-radius: 999px;
}

.badge-ok {
  background: rgba(34, 197, 94, 0.15);
  color: #4ade80;
}

.badge-warn {
  background: rgba(250, 204, 21, 0.15);
  color: #facc15;
}

.badge-err {
  background: rgba(239, 68, 68, 0.18);
  color: #f87171;
}

.row-bottom {
  margin-top: 7px;
  display: grid;
  grid-template-columns: 64px 1fr 62px;
  align-items: center;
  gap: 10px;
  font-size: 11px;
  color: #8c95ad;
}

.bar-track {
  height: 5px;
  background: #232838;
  border-radius: 999px;
  overflow: hidden;
}

.bar-fill {
  height: 100%;
  background: #5762ff;
  border-radius: 999px;
}

.bar-fill.slow {
  background: #f59e0b;
}

.bar-fill.err {
  background: #ef4444;
}

.duration {
  text-align: right;
  font-variant-numeric: tabular-nums;
  color: #b5beD4;
}
</style>
