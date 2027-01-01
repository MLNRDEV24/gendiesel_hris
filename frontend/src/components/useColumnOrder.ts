import { useState, type DragEvent, type KeyboardEvent } from 'react'

/** Lets the user rearrange columns by dragging a header, or with the arrow keys. Remembered per table. */
export function useColumnOrder<C extends { header: string }>(columns: C[], tableName: string) {
  const storageKey = `columns:${tableName}`
  const [saved, setSaved] = useState<string[]>(() => {
    try {
      const value: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '[]')
      return Array.isArray(value) ? value.map(String) : []
    } catch {
      return []
    }
  })
  const [dragged, setDragged] = useState<string | null>(null)

  // Columns the saved order does not know about stay at the end, in their usual order.
  const rank = (column: C) => {
    const index = saved.indexOf(column.header)
    return index === -1 ? saved.length + columns.indexOf(column) : index
  }
  const ordered = [...columns].sort((a, b) => rank(a) - rank(b))
  const headers = ordered.map((column) => column.header)

  /** Puts one column where another one is. */
  const move = (header: string, target: string) => {
    const from = headers.indexOf(header)
    const to = headers.indexOf(target)
    if (from === -1 || to === -1 || from === to) return

    const next = [...headers]
    next.splice(from, 1)
    next.splice(to, 0, header)
    setSaved(next)
    localStorage.setItem(storageKey, JSON.stringify(next))
  }

  const headerProps = (header: string) => ({
    draggable: true,
    tabIndex: 0,
    title: 'Drag, or use the arrow keys, to move this column',
    onDragStart: (event: DragEvent) => {
      // Firefox does not start a drag without data.
      event.dataTransfer.setData('text/plain', header)
      setDragged(header)
    },
    onDragOver: (event: DragEvent) => {
      if (dragged !== null) event.preventDefault()
    },
    onDrop: (event: DragEvent) => {
      event.preventDefault()
      if (dragged !== null) move(dragged, header)
    },
    onDragEnd: () => setDragged(null),
    onKeyDown: (event: KeyboardEvent) => {
      const step = event.key === 'ArrowLeft' ? -1 : event.key === 'ArrowRight' ? 1 : 0
      const target = headers[headers.indexOf(header) + step]
      if (step !== 0 && target !== undefined) {
        event.preventDefault()
        move(header, target)
      }
    },
  })

  return { ordered, dragged, headerProps }
}
