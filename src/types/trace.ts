export type TraceProtocol = 'HTTP' | 'WS' | 'QUEUE'
export type TraceStatusCategory = 'all' | 'success' | 'slow' | 'error'

export interface TraceEvent {
  id: string
  timestamp: number
  protocol: TraceProtocol
  method: string
  endpoint: string
  status: number
  durationMs: number
  requestHeaders: Record<string, string>
  requestBody: unknown
  responseBody: unknown
  tags: string[]
}

export interface TraceFilterState {
  search: string
  protocol: TraceProtocol | 'ALL'
  statusCategory: TraceStatusCategory
  minDurationMs: number
}
