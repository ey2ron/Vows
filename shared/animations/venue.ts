// The live camera follows pointer displacement. The still version and
// reduced-motion tours have one view per stop, so keep their discrete steps.
interface VenueInput {
  enabled(): boolean
  discrete(): boolean
  position(): number
  stop(position: number): void
  step(direction: number): void
  coast(distance: number): void
  tap(x: number, y: number): void
  hideMenu(): boolean
  hover(x: number, y: number, canvas: boolean): void
}
interface Gesture {
  id: number
  x: number
  y: number
  start: number
  rail: boolean
  moved: boolean
  axis?: 'x' | 'y'
  distance: number
  speed: number
  time: number
}

export function bindVenueDrag(
  area: HTMLElement,
  rail: HTMLElement,
  signal: AbortSignal,
  input: VenueInput,
) {
  let drag: Gesture | undefined
  function cancel() {
    if (drag && area.hasPointerCapture(drag.id)) area.releasePointerCapture(drag.id)
    drag = undefined
    rail.classList.remove('dragging')
  }
  area.addEventListener(
    'pointerdown',
    (e) => {
      if (!input.enabled() || !e.isPrimary || e.button !== 0 || !(e.target instanceof Element))
        return
      if (e.target.closest('textarea, input, select, #list')) return
      const button = e.target.closest('button, a')
      const onRail = rail.contains(e.target)
      if (button && !onRail && (e.pointerType !== 'touch' || !button.closest('#controls'))) return
      const hadMenu = input.hideMenu()
      drag = {
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        start: input.position(),
        rail: onRail,
        moved: hadMenu,
        distance: 0,
        speed: 0,
        time: e.timeStamp,
      }
      // A press on a button is a native click until it becomes a drag.
      if (!button) area.setPointerCapture(e.pointerId)
    },
    { signal },
  )
  area.addEventListener(
    'pointermove',
    (e) => {
      if (!input.enabled()) return
      if (!drag && e.pointerType === 'mouse')
        input.hover(e.clientX, e.clientY, e.target instanceof HTMLCanvasElement)
      if (!drag || drag.id !== e.pointerId) return
      const dx = drag.x - e.clientX,
        dy = drag.y - e.clientY
      if (!drag.axis) {
        if (Math.hypot(dx, dy) < 5) return
        area.setPointerCapture(e.pointerId)
        drag.axis = drag.rail || Math.abs(dy) >= Math.abs(dx) ? 'y' : 'x'
        drag.moved = true
        if (drag.rail) rail.classList.add('dragging')
        drag.start = input.position()
      }
      if (drag.rail) {
        const rect = rail.getBoundingClientRect()
        const count = rail.childElementCount
        const p = Math.max(1, Math.min(count, 0.5 + ((e.clientY - rect.top) * count) / rect.height))
        input.stop(input.discrete() ? Math.round(p) : p)
        return
      }
      const vertical = drag.axis === 'y'
      const distance = vertical ? dy : dx
      const span = vertical ? Math.max(380, innerHeight * 0.79) : Math.max(380, innerWidth * 0.77)
      const dt = Math.max(4, e.timeStamp - drag.time)
      const speed = ((distance - drag.distance) * 1000) / (span * dt)
      drag.speed += (Math.max(-2.6, Math.min(2.6, speed)) - drag.speed) * (1 - Math.exp(-dt / 45))
      drag.time = e.timeStamp
      drag.distance = distance
      if (!input.discrete()) input.stop(drag.start + distance / span)
    },
    { signal },
  )
  area.addEventListener(
    'pointerup',
    (e) => {
      if (!drag || drag.id !== e.pointerId) return
      const g = drag
      cancel()
      if (g.rail || (e.target instanceof Element && e.target.closest('button, a'))) return
      if (!g.moved) {
        input.tap(e.clientX, e.clientY)
        return
      }
      if (input.discrete()) {
        if (Math.abs(g.distance) > 32) input.step(Math.sign(g.distance))
      } else if (g.start === 0 && g.axis === 'y' && g.distance >= 32 && input.position() < 1) {
        // Finish the opening vignette from the frame reached by the swipe.
        input.step(1)
      } else if (e.pointerType === 'touch') {
        // A paused finger stops the camera. A flick decays from its release
        // speed, without rounding its destination to a display.
        input.coast(g.speed * 0.16 * Math.exp(-(e.timeStamp - g.time) / 58))
      }
    },
    { signal },
  )
  area.addEventListener('pointercancel', cancel, { signal })
  return {
    get active() {
      return !!drag
    },
    cancel,
  }
}

// Exact critically damped integration for a wheel target, in stops/second.
// Limit long frame gaps and discard excess queued movement on reversal.
export function followScroll(current: number, target: number, velocity: number, ms: number) {
  const dt = Math.min(80, ms) / 1000
  const rate = 14
  const offset = current - target
  const decay = Math.exp(-rate * dt)
  const u = velocity + rate * offset
  const step = (offset + u * dt) * decay - offset
  const limit = 1.85
  const next = current + Math.max(-limit * dt, Math.min(limit * dt, step))
  const speed = Math.max(-limit, Math.min(limit, (velocity - rate * u * dt) * decay))
  if (
    (next - target) * offset <= 0 ||
    (Math.abs(next - target) < 0.0001 && Math.abs(speed) < 0.002)
  )
    return [target, 0]
  return [next, speed]
}
