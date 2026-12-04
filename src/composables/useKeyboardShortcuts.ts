import { onMounted, onUnmounted, type Ref } from 'vue'
import type { TraceEvent } from '../types/trace'

interface ShortcutOptions {
  searchInput: Ref<HTMLInputElement | null>
  filteredEvents: Ref<TraceEvent[]>
  selectedId: Ref<string | null>
  onSelect: (id: string | null) => void
}

export function useKeyboardShortcuts(options: ShortcutOptions) {
  function handleKeydown(e: KeyboardEvent) {
    const target = e.target as HTMLElement | null
    const isTyping =
      target?.tagName === 'INPUT' ||
      target?.tagName === 'TEXTAREA' ||
      target?.tagName === 'SELECT' ||
      target?.isContentEditable

    if (e.key === '/' && !isTyping) {
      e.preventDefault()
      options.searchInput.value?.focus()
      return
    }

    if (e.key === 'Escape') {
      if (isTyping && target instanceof HTMLElement) {
        target.blur()
      } else {
        options.onSelect(null)
      }
      return
    }

    if (!isTyping && (e.key === 'ArrowDown' || e.key === 'j')) {
      const list = options.filteredEvents.value
      if (list.length === 0) return
      e.preventDefault()
      const idx = list.findIndex((item) => item.id === options.selectedId.value)
      const next = list[Math.min(list.length - 1, idx + 1)] ?? list[0]!
      options.onSelect(next.id)
      return
    }

    if (!isTyping && (e.key === 'ArrowUp' || e.key === 'k')) {
      const list = options.filteredEvents.value
      if (list.length === 0) return
      e.preventDefault()
      const idx = list.findIndex((item) => item.id === options.selectedId.value)
      const prev = list[Math.max(0, idx - 1)] ?? list[0]!
      options.onSelect(prev.id)
    }
  }

  onMounted(() => window.addEventListener('keydown', handleKeydown))
  onUnmounted(() => window.removeEventListener('keydown', handleKeydown))
}
