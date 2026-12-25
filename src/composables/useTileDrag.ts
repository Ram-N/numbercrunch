// Drag a tile with mouse or touch (pointer events; HTML5 drag-and-drop doesn't fire on phones).
// Drop targets are marked in the DOM: data-drop="slot:2" or data-drop="tray".
import { onBeforeUnmount, ref } from 'vue'

export type DragSource = { kind: 'tile' | 'slot'; index: number; digit: number }
export type DropTarget = { kind: 'slot'; index: number } | { kind: 'tray' } | null

const THRESHOLD = 6 // px of movement before a press becomes a drag (less is a tap)

function targetAt(x: number, y: number): DropTarget {
  const el = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-drop]')
  const drop = el?.dataset.drop
  if (drop === 'tray') return { kind: 'tray' }
  if (drop?.startsWith('slot:')) return { kind: 'slot', index: Number(drop.slice(5)) }
  return null
}

export function useTileDrag(onDrop: (source: DragSource, target: DropTarget) => void) {
  /** The tile under the finger while dragging. */
  const ghost = ref<{ source: DragSource; x: number; y: number } | null>(null)
  const hover = ref<DropTarget>(null)
  let press: { x: number; y: number; source: DragSource; pointerId: number } | null = null
  let justDragged = false

  function onPointerDown(e: PointerEvent, source: DragSource) {
    if (e.button !== 0 || press) return
    press = { x: e.clientX, y: e.clientY, source, pointerId: e.pointerId }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', stop)
  }

  function onMove(e: PointerEvent) {
    if (!press || e.pointerId !== press.pointerId) return
    if (!ghost.value && Math.hypot(e.clientX - press.x, e.clientY - press.y) < THRESHOLD) return
    ghost.value = { source: press.source, x: e.clientX, y: e.clientY }
    hover.value = targetAt(e.clientX, e.clientY)
  }

  function onUp(e: PointerEvent) {
    if (!press || e.pointerId !== press.pointerId) return
    if (ghost.value) {
      onDrop(press.source, targetAt(e.clientX, e.clientY))
      // The click that follows pointerup belongs to the drag, not a tap
      justDragged = true
      setTimeout(() => (justDragged = false), 0)
    }
    stop()
  }

  function stop() {
    press = null
    ghost.value = null
    hover.value = null
    window.removeEventListener('pointermove', onMove)
    window.removeEventListener('pointerup', onUp)
    window.removeEventListener('pointercancel', stop)
  }

  onBeforeUnmount(stop)

  /** Call at the start of a click handler: true when the click ends a drag and should be ignored. */
  const wasDrag = () => justDragged

  return { ghost, hover, onPointerDown, wasDrag }
}
