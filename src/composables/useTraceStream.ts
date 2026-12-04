import { onUnmounted, ref } from 'vue'
import { useTraceStore } from '../stores/traceStore'
import type { TraceEvent, TraceProtocol } from '../types/trace'

const SAMPLE_ROUTES: Array<{
  protocol: TraceProtocol
  method: string
  endpoint: string
  tags: string[]
}> = [
  { protocol: 'HTTP', method: 'POST', endpoint: '/api/v1/auth/session', tags: ['auth', 'jwt'] },
  { protocol: 'HTTP', method: 'GET', endpoint: '/api/v1/users/profile', tags: ['users', 'cache-hit'] },
  { protocol: 'HTTP', method: 'PATCH', endpoint: '/api/v1/orders/checkout', tags: ['billing', 'critical'] },
  { protocol: 'WS', method: 'EMIT', endpoint: 'ws://telemetry.stream/metrics', tags: ['realtime', 'socket'] },
  { protocol: 'QUEUE', method: 'JOB', endpoint: 'queue:webhook.dispatch', tags: ['worker', 'retryable'] },
]

function createMockEvent(): TraceEvent {
  const sample = SAMPLE_ROUTES[Math.floor(Math.random() * SAMPLE_ROUTES.length)]!
  const roll = Math.random()

  let status = 200
  let durationMs = Math.floor(25 + Math.random() * 140)

  if (roll > 0.86) {
    status = 502
    durationMs = Math.floor(650 + Math.random() * 900)
  } else if (roll > 0.70) {
    status = 200
    durationMs = Math.floor(520 + Math.random() * 650)
  } else if (roll > 0.62) {
    status = 422
    durationMs = Math.floor(80 + Math.random() * 120)
  }

  return {
    id: crypto.randomUUID(),
    timestamp: Date.now(),
    protocol: sample.protocol,
    method: sample.method,
    endpoint: sample.endpoint,
    status,
    durationMs,
    requestHeaders: {
      'x-request-id': crypto.randomUUID().slice(0, 8),
      'content-type': 'application/json',
    },
    requestBody: {
      traceSample: true,
      attempt: status >= 500 ? 3 : 1,
      payloadSizeBytes: Math.floor(128 + Math.random() * 2048),
    },
    responseBody:
      status >= 400
        ? { ok: false, error: status === 502 ? 'Upstream gateway timeout' : 'Validation failed' }
        : { ok: true, processedAt: new Date().toISOString() },
    tags: sample.tags,
  }
}

export function useTraceStream(intervalMs = 950) {
  const store = useTraceStore()
  const isRunning = ref(false)
  let timer: number | null = null

  const socket = ref<WebSocket | null>(null)
  const wsError = ref<string | null>(null)

  function start() {
    if (timer !== null) return
    disconnectWebSocket()
    wsError.value = null
    isRunning.value = true
    for (let i = 0; i < 6; i++) {
      store.pushEvent(createMockEvent())
    }
    timer = window.setInterval(() => {
      store.pushEvent(createMockEvent())
    }, intervalMs)
  }

  function stop() {
    if (timer !== null) {
      clearInterval(timer)
      timer = null
    }
    isRunning.value = false
  }

  function injectBurst(count = 15) {
    for (let i = 0; i < count; i++) {
      store.pushEvent(createMockEvent())
    }
  }

  function connectWebSocket(url: string) {
    stop()
    disconnectWebSocket()
    wsError.value = null

    try {
      const ws = new WebSocket(url)
      socket.value = ws

      ws.onmessage = (msg) => {
        try {
          const parsed = JSON.parse(String(msg.data)) as Partial<TraceEvent>
          if (!parsed.endpoint) return
          store.pushEvent({
            id: typeof parsed.id === 'string' ? parsed.id : crypto.randomUUID(),
            timestamp: typeof parsed.timestamp === 'number' ? parsed.timestamp : Date.now(),
            protocol: parsed.protocol ?? 'WS',
            method: parsed.method ?? 'EVENT',
            endpoint: parsed.endpoint,
            status: typeof parsed.status === 'number' ? parsed.status : 200,
            durationMs: typeof parsed.durationMs === 'number' ? parsed.durationMs : 15,
            requestHeaders: parsed.requestHeaders ?? {},
            requestBody: parsed.requestBody ?? null,
            responseBody: parsed.responseBody ?? parsed,
            tags: Array.isArray(parsed.tags) ? parsed.tags : ['ws-live'],
          })
        } catch {
          wsError.value = 'Gelen WebSocket mesajı geçerli JSON değil.'
        }
      }

      ws.onerror = () => {
        wsError.value = 'WebSocket bağlantısında hata oluştu.'
      }

      ws.onclose = () => {
        socket.value = null
      }
    } catch {
      wsError.value = 'Geçersiz WebSocket adresi.'
    }
  }

  function disconnectWebSocket() {
    if (socket.value) {
      socket.value.close()
      socket.value = null
    }
  }

  onUnmounted(() => {
    stop()
    disconnectWebSocket()
  })

  return {
    isRunning,
    start,
    stop,
    injectBurst,
    socket,
    wsError,
    connectWebSocket,
    disconnectWebSocket,
  }
}
