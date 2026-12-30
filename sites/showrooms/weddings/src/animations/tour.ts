import { designs } from '../invitations/designs'
import { createBlanket } from './blanket'

// The Blender export is a classic script outside Vite's module graph.
// Load it once across remounts and only on devices with WebGL.
let model: Promise<void> | undefined
function loadChapel() {
  if (!model) {
    model = new Promise<void>((resolve, reject) => {
      const script = document.createElement('script')
      script.src = '/assets/chapel.js'
      script.onload = () => resolve()
      script.onerror = () => {
        model = undefined
        script.remove()
        reject(new Error('Unable to load the chapel model.'))
      }
      document.head.append(script)
    })
  }
  return model
}

export const stops = [
  'Envelope',
  'Chapel entrance',
  ...designs.map((t) => t.title),
  'How to inquire',
]
export interface TourView {
  mark: number
  card: number
  mode: 'start' | 'walk' | 'resume' | 'card' | 'moving' | 'end'
  showNav: boolean
}
export interface Sample {
  index: number
  printed: boolean
}
interface TourUI {
  update: (view: TourView) => void
  showSample: (sample: Sample | null) => void
  hideMenu: () => void
}
interface Visit {
  index: number
  from: number
  lead: number
  weight: number
  time: number
  total: number
  dir: number
  zoom: number
  filled?: boolean
  returning?: { y: number; time: number; duration: number } | null
}
interface Engine {
  draw(
    position: number,
    time: number,
    x: number,
    y: number,
    hover: number,
    visit: Visit | null,
    ambientOffset?: number,
    entrance?: number,
  ): void
  profile(delta: number): void
  pick(x: number, y: number): number
  size(): void
}

const inquiryStop = stops.length - 1
const lastCard = inquiryStop - 1
const cardExit = 0.218
const clamp = (x: number, low = 0, high = inquiryStop) => Math.max(low, Math.min(x, high))
const ease = (x: number) => x * x * x * (10 + x * (6 * x - 15))
const OPEN = 5000
function unfold(u: number) {
  // Peel quickly, then give the petal burst room to settle into the reveal.
  u += 0.6 * u * (1 - u) ** 3
  const coast = 0.07
  if (u < coast) return (u * u) / (2 * coast * (1 - coast))
  if (u > 1 - coast) return 1 - (1 - u) ** 2 / (2 * coast * (1 - coast))
  return (u - 0.5 * coast) / (1 - coast)
}

export function startTour({ update, hideMenu, showSample }: TourUI) {
  const listeners = new AbortController()
  const { signal } = listeners
  const graphics = new AbortController()
  const el = (id: string) => document.getElementById(id)!
  const area = el('venue'),
    dialog = el('demo') as HTMLDialogElement,
    menu = el('list'),
    station = el('route')
  const canvas = document.createElement('canvas')
  canvas.id = 'room'
  canvas.setAttribute('aria-label', 'A red wax seal embossed with two gold wedding rings')
  area.insertBefore(canvas, el('still'))
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  const arrivalDuration = reduced ? 180 : 1350
  const loader = el('loader')
  const root = el('root')
  let blanket: Awaited<ReturnType<typeof createBlanket>> = null
  const entranceOffset = reduced ? 0 : 0.55
  let arrivalStart: number | undefined
  let firstStill: Promise<void> | undefined
  let frame = 0
  let engine: Engine
  let lastView: TourView | undefined
  let visit: Visit | null = null
  let travel: {
    from: number
    to: number
    elapsed: number
    duration: number
    intro: boolean
  } | null = null
  let drag: {
    x: number
    y: number
    id: number
    stamp: number
    last: number
    speed: number
    axis: string
    touch: boolean
    moved: boolean
  } | null = null
  let nextScroll = 0
  let openingWheelUntil = 0
  // After the opening gesture, scrolling scrubs from the displayed pose.
  let current = 0,
    target = 0,
    velocity = 0,
    t = 0,
    prev = 0,
    mark = -1,
    hover = -1
  let pointerX = 0,
    pointerY = 0,
    x = 0,
    y = 0,
    ready = false,
    dirty = true
  let stationary = false,
    keyboard = false,
    ambientOffset = 0
  addEventListener(
    'pointerdown',
    () => {
      keyboard = false
    },
    { capture: true, passive: true, signal },
  )
  addEventListener(
    'keydown',
    () => {
      keyboard = true
    },
    { capture: true, signal },
  )
  const reducedView = () => reduced || stationary
  const atEnvelope = () => !travel && current === 0 && target === 0
  function hold(p = current) {
    travel = null
    current = target = clamp(p)
    velocity = 0
    dirty = true
  }
  function move(to: number, opening = false) {
    if (!ready) return
    hideMenu()
    hover = -1
    const destination = clamp(to),
      length = Math.abs(destination - current)
    if (reducedView() || length < 0.0001) {
      hold(destination)
      return
    }
    const intro = opening && destination === 1 && current < 1
    const duration = intro ? Math.max(700, OPEN * length) : Math.min(6700, 720 + 1170 * length)
    travel = { from: current, to: destination, elapsed: 0, duration, intro }
    target = destination
    velocity = 0
    dirty = true
  }
  function step(d: number, wrap = true) {
    const p = travel ? target : current
    if (d > 0 && p >= inquiryStop - 0.005) {
      if (wrap) move(2)
      return
    }
    const next = d > 0 ? Math.floor(p + 0.005) + 1 : Math.ceil(p - 0.005) - 1
    move(next, next === 1 && p < 1)
  }
  function advance(delta: number) {
    if (travel) {
      travel.elapsed += Math.min(delta, 66)
      const f = clamp(travel.elapsed / travel.duration, 0, 1)
      const a = travel.intro ? unfold(f) : ease(f)
      current = travel.from + (travel.to - travel.from) * a
      if (f === 1) hold(target)
      dirty = true
      return
    }
    if (current === target && velocity === 0) return
    // Closed-form critically damped response. The calculation is time-based, so
    // touch, high-refresh displays and slower GPUs follow the same curve.
    const dt = Math.min(65, delta) / 1000
    const k = drag ? 18 : 9.4
    const lead = (1.33 / k) * 2
    const offset = clamp(current - target, -lead, lead)
    const decay = Math.exp(-k * dt),
      u = velocity + k * offset
    const step = (offset + u * dt) * decay - offset
    velocity = clamp((velocity - k * u * dt) * decay, -1.33, 1.33)
    current = clamp(current + clamp(step, -1.33 * dt, 1.33 * dt))
    dirty = true
    if (Math.abs(current - target) < 0.000015 && Math.abs(velocity) < 0.0002) hold(target)
  }
  function scrub(amount: number) {
    if (!amount || !ready || visit) return
    if (!menu.hidden) hideMenu()
    hover = -1
    if (travel) hold()
    // A new gesture can brake a fast throw without having to undo unseen travel.
    if ((target - current) * amount < 0 && Math.abs(target - current) > 0.018) {
      target = current
      velocity *= 0.38
    }
    target = clamp(target + amount)
    // Finish the last leg on a forward gesture from the card or a swipe
    // beyond its preview. Keep reverse scrolling under direct control.
    if (amount > 0 && (current >= lastCard || target >= lastCard + cardExit)) {
      target = inquiryStop
    }
    if (reduced) hold(target)
    dirty = true
  }
  function scrollByPixels(pixels: number, stamp: number) {
    if (!ready || visit || !pixels) return
    if (stationary) {
      if (performance.now() > nextScroll) {
        move(current + Math.sign(pixels))
        nextScroll = performance.now() + 420
      }
      return
    }
    // Treat the trackpad's momentum events as part of the opening gesture.
    // A reversal or a fresh gesture can still interrupt the animation.
    if (pixels > 0 && (stamp < openingWheelUntil || atEnvelope())) {
      if (atEnvelope()) move(1, true)
      openingWheelUntil = stamp + 250
      return
    }
    openingWheelUntil = 0
    const span = clamp(innerHeight * 1.58, 1080, 1740)
    scrub(pixels / span)
  }
  function ui() {
    const nextMark = Math.round(current),
      near = current - nextMark
    const view =
      nextMark >= 2 && nextMark <= lastCard && near > -0.27 && near < cardExit ? nextMark - 2 : -1
    const midway =
      current >= 0.074 && current <= 0.925 && !travel && !drag && Math.abs(target - current) < 0.001
    const nextMode = midway
      ? 'resume'
      : current < 0.074 && !travel?.intro
        ? 'start'
        : current > 0.925 && current < 1.28
          ? 'walk'
          : view >= 0
            ? 'card'
            : current > 4.73
              ? 'end'
              : 'moving'
    const showNav = current >= 0.86
    mark = nextMark
    if (
      !lastView ||
      lastView.mark !== mark ||
      lastView.mode !== nextMode ||
      lastView.card !== view ||
      lastView.showNav !== showNav
    ) {
      lastView = { mark, mode: nextMode, card: view, showNav }
      update(lastView)
      if (nextMode !== 'moving') {
        el('announce').textContent =
          stops[mark] + (mark === 5 ? ' ' + el('inquiry').textContent : '')
        canvas.setAttribute(
          'aria-label',
          view === -1
            ? stops[mark]
            : stops[mark] + ', invitation for ' + designs[view].a + ' and ' + designs[view].b,
        )
      }
    }
    document.body.classList.toggle('opening', (travel?.intro || current > 0.075) && current < 0.86)
    canvas.style.cursor = drag ? 'grabbing' : current < 0.925 || hover >= 0 ? 'pointer' : 'grab'
    const position = current.toFixed(5)
    if (document.body.dataset.position !== position) {
      document.body.dataset.position = position
      document.body.dataset.stop = String(mark)
      station.style.setProperty('--progress', String(clamp((current - 1) / 4, 0, 1)))
    }
  }
  function animate(now: number) {
    if (signal.aborted) return
    const delta = prev ? Math.min(160, now - prev) : 16
    prev = now
    if (document.hidden) {
      frame = requestAnimationFrame(animate)
      return
    }
    let entrance = 0
    if (arrivalStart !== undefined) {
      const elapsed = (now - arrivalStart) / arrivalDuration
      if (elapsed >= 1) {
        document.body.classList.remove('arriving')
        blanket?.dispose()
        blanket = null
        arrivalStart = undefined
        ready = true
        root.inert = false
      } else if (!reduced) {
        blanket?.draw(Math.max(0, elapsed))
        entrance = entranceOffset * (1 - phase(elapsed, 0.18, 0.82)) * (1 - phase(current, 0, 0.1))
      }
    }
    if (visit) {
      runVisit(delta)
      frame = requestAnimationFrame(animate)
      return
    }
    advance(delta)
    if (dirty || (!reduced && !stationary)) {
      if (!reduced) {
        t += delta * 0.001
        x += (pointerX - x) * (1 - Math.exp(-delta / 240))
        y += (pointerY - y) * (1 - Math.exp(-delta / 240))
      }
      ui()
      engine.draw(current, t, x, y, hover, null, ambientOffset, entrance)
      engine.profile(delta)
      dirty = false
    }
    frame = requestAnimationFrame(animate)
  }
  // Preserve the fractional tour position and parallax. A single playhead
  // drives the trip both ways, so Back can also interrupt a move in progress.
  const phase = (time: number, start: number, span: number) =>
    ease(clamp((time - start) / span, 0, 1))
  function openDemo(index: number, push = true) {
    if (!ready || visit || index < 0 || index >= designs.length) return
    drag = null
    hover = -1
    hideMenu()
    hold()
    ui()
    const gap = Math.abs(index + 2 - current)
    const weight = phase(gap, 0.1, 0.32)
    const lead = weight * (360 + Math.min(gap, 3) * 600)
    visit = { index, from: current, lead, weight, time: 0, total: lead + 1810, dir: 1, zoom: 0 }
    if (push) history.pushState({ vows: index, position: current }, '', '#' + designs[index].id)
    area.inert = true
    document.body.dataset.visit = 'entering'
    runVisit(0)
  }
  function mountCover(v: Visit) {
    dialog.className = designs[v.index].id
    dialog.classList.toggle('printed', !stationary)
    showSample({ index: v.index, printed: !stationary })
    dialog.showModal()
    dialog.scrollTop = 0
    if (!stationary) {
      // Move the live WebGL surface into the scrollable cover. The same
      // mesh, lighting and ink stay visible. Nothing is redrawn in HTML.
      dialog.querySelector('.cover')!.prepend(canvas)
      canvas.setAttribute('aria-hidden', 'true')
    }
    if (keyboard) el('back').focus({ preventScroll: true })
    else dialog.focus({ preventScroll: true })
  }
  function unmountCover() {
    if (area !== canvas.parentElement) {
      area.insertBefore(canvas, el('still'))
      canvas.removeAttribute('aria-hidden')
    }
    dialog.close()
    showSample(null)
  }
  function runVisit(delta: number) {
    const v = visit!
    if (!v.dir && !dirty) return
    const elapsed = Math.min(64, delta) * (v.dir < 0 ? 1.16 : 1)
    // Close from an itinerary or RSVP by gliding back to the cover first.
    // This keeps the same printed heading in view when the camera pulls away.
    if (v.returning) {
      const home = v.returning
      home.time += elapsed
      const end = phase(home.time, 0, home.duration)
      dialog.scrollTo({ top: home.y * (1 - end), behavior: 'instant' })
      if (end < 1) return
      v.returning = null
    }
    // A settled cover has dir === 0. Resizing it or losing the GPU context
    // must repaint the open invitation without rewinding it or losing the form.
    v.time = reduced ? (v.dir < 0 ? 0 : v.total) : clamp(v.time + v.dir * elapsed, 0, v.total)
    const local = v.time - v.lead
    const position = v.from + (v.index + 2 - v.from) * v.weight * phase(v.time, 0, v.lead + 440)
    v.zoom = phase(local, 0, 1260)
    area.style.setProperty('--chrome-opacity', String(1 - phase(v.time, 0, 250)))
    if (local >= 800 && !dialog.open) mountCover(v)
    if (local < 800 && dialog.open) unmountCover()
    if (dialog.open) {
      const progress = (name: string, start: number, span: number) =>
        dialog.style.setProperty('--' + name, String(phase(local, start, span)))
      progress('rule', 1010, 685)
      progress('kicker', 1080, 445)
      progress('date', 1110, 495)
      progress('place', 1190, 475)
      progress('nav', 1160, 510)
      progress('more', 1300, 510)
      if (stationary) progress('still-cover', 875, 315)
    }
    if (stationary) {
      engine.draw(current, t, x, y, -1, null)
      el('still').style.transform = 'scale(' + Math.pow(3.6, v.zoom) + ')'
    } else if (v.zoom < 1 || !v.filled || dirty) {
      // Once the full-size print has settled, keep its pixels untouched while
      // the independent details arrive. Redraw on resize, even while open.
      ambientOffset += elapsed * 0.001
      engine.draw(position, t, x, y, -1, v, ambientOffset)
      v.filled = v.zoom === 1
    }
    dirty = false
    if (v.dir > 0 && v.time === v.total) {
      v.dir = 0
      document.body.dataset.visit = 'open'
    } else if (v.dir < 0 && v.time === 0) {
      if (dialog.open) unmountCover()
      area.inert = false
      area.style.removeProperty('--chrome-opacity')
      el('still').style.removeProperty('transform')
      document.body.dataset.visit = 'venue'
      visit = null
      prev = 0
      dirty = true
      ui()
      if (keyboard)
        (el('preview').hidden
          ? (station.children[v.index + 1] as HTMLElement)
          : el('preview')
        ).focus({ preventScroll: true })
    }
  }
  dialog.addEventListener(
    'scroll',
    () => dialog.classList.toggle('reading', dialog.scrollTop > 2),
    { passive: true, signal },
  )
  function reverseVisit() {
    if (!visit || visit.dir < 0) return
    visit.dir = -1
    if (dialog.open) {
      dialog.focus({ preventScroll: true })
      const y = dialog.scrollTop
      if (!reduced && y > 0)
        visit.returning = { y, time: 0, duration: Math.min(665, 265 + (400 * y) / innerHeight) }
    }
    document.body.dataset.visit = 'leaving'
    runVisit(0)
  }
  function closeDemo() {
    if (!visit || visit.dir < 0) return
    const goBack = history.state?.vows === visit.index
    reverseVisit()
    if (goBack) history.back()
  }
  dialog.addEventListener(
    'cancel',
    (e) => {
      e.preventDefault()
      closeDemo()
    },
    { signal },
  )
  addEventListener(
    'popstate',
    (e) => {
      const index = e.state?.vows
      if (typeof index !== 'number') {
        reverseVisit()
        return
      }
      if (visit?.index === index && visit.dir < 0) {
        visit.dir = 1
        visit.returning = null
        document.body.dataset.visit = 'entering'
        runVisit(0)
      } else if (!visit) {
        hold(e.state.position ?? index + 2)
        openDemo(index, false)
      }
    },
    { signal },
  )
  el('venue').addEventListener(
    'wheel',
    (e) => {
      if (e.ctrlKey) return
      e.preventDefault()
      scrollByPixels(
        e.deltaY * (e.deltaMode === 1 ? 20 : e.deltaMode === 2 ? innerHeight : 1),
        e.timeStamp,
      )
    },
    { passive: false, signal },
  )
  area.addEventListener(
    'pointerdown',
    (e) => {
      if (!ready || visit || e.button !== 0 || !e.isPrimary) return
      const button = e.target instanceof Element && e.target.closest('button, a')
      if (button && (e.pointerType !== 'touch' || !button.closest('#controls'))) return
      const had = !menu.hidden
      hideMenu()
      drag = {
        x: e.clientX,
        y: e.clientY,
        last: 0,
        moved: had,
        id: e.pointerId,
        stamp: e.timeStamp,
        speed: 0,
        axis: '',
        touch: e.pointerType === 'touch',
      }
      // Let the cue receive a native tap until the finger starts a swipe.
      if (!button) area.setPointerCapture(e.pointerId)
    },
    { signal },
  )
  area.addEventListener(
    'pointermove',
    (e) => {
      if (!ready || visit) return
      if (!drag && e.pointerType === 'mouse') {
        pointerX = (e.clientX / innerWidth) * 2 - 1
        pointerY = (e.clientY / innerHeight) * 2 - 1
        hover = e.target === canvas ? engine.pick(e.clientX, e.clientY) : -1
        dirty = true
      }
      if (!drag || drag.id !== e.pointerId) return
      const dx = drag.x - e.clientX,
        dy = drag.y - e.clientY
      if (!drag.axis) {
        if (Math.hypot(dx, dy) < 5) return
        area.setPointerCapture(e.pointerId)
        drag.axis = Math.abs(dy) >= Math.abs(dx) ? 'y' : 'x'
        drag.moved = true
        if (!drag.touch || drag.axis === 'x') hold()
      }
      if (drag.touch && drag.axis === 'y') {
        // Commit once per swipe. The rest of the drag and its release cannot
        // add momentum or carry the camera past the next invitation.
        if (Math.abs(dy) < 32) return
        drag = null
        if (!travel || (target - current) * dy < 0) step(Math.sign(dy), false)
        return
      }
      const distance = drag.axis === 'y' ? dy : dx
      const span =
        drag.axis === 'y' ? Math.max(400, innerHeight * 0.96) : Math.max(380, innerWidth * 0.77)
      const amount = (distance - drag.last) / span
      const dt = clamp(e.timeStamp - drag.stamp, 4, 110)
      const blend = 1 - Math.exp(-dt / 52)
      drag.speed += (clamp((amount * 1000) / dt, -2.2, 2.2) - drag.speed) * blend
      drag.last = distance
      drag.stamp = e.timeStamp
      if (!stationary) scrub(amount)
    },
    { signal },
  )
  area.addEventListener(
    'pointerup',
    (e) => {
      if (!drag || drag.id !== e.pointerId) return
      const gesture = drag
      drag = null
      if (e.target instanceof Element && e.target.closest('button, a')) return
      if (gesture.moved) {
        if (stationary && Math.abs(gesture.last) > 32) move(mark + Math.sign(gesture.last))
        else if (gesture.touch && !reduced && !stationary && e.timeStamp - gesture.stamp < 85) {
          // Horizontal flicks keep their free movement.
          scrub(gesture.speed * 0.13 * Math.exp(-(e.timeStamp - gesture.stamp) / 60))
        }
        return
      }
      if (current < 0.925) {
        if (!travel) move(1, true)
        return
      }
      const card = engine.pick(e.clientX, e.clientY)
      if (card !== -1) openDemo(card)
    },
    { signal },
  )
  area.addEventListener(
    'pointercancel',
    () => {
      drag = null
    },
    { signal },
  )
  area.addEventListener(
    'pointerleave',
    () => {
      pointerX = pointerY = 0
      hover = -1
    },
    { signal },
  )
  addEventListener(
    'keydown',
    (e) => {
      if (!ready || e.altKey || e.metaKey || e.ctrlKey) return
      if (visit) {
        if (e.key === 'Escape') {
          e.preventDefault()
          closeDemo()
        } else if (visit.dir) e.preventDefault()
        return
      }
      if (e.key === 'Escape') {
        if (!menu.hidden) el('jump').focus()
        hideMenu()
        return
      }
      if (
        e.target instanceof Element &&
        e.target.closest('button, a') &&
        [' ', 'Enter'].includes(e.key)
      )
        return
      if (e.key === 'Enter') {
        if (!el('preview').hidden) el('preview').click()
        else step(1)
        return
      }
      if (
        [
          'ArrowLeft',
          'ArrowDown',
          'PageDown',
          'ArrowUp',
          'ArrowRight',
          'PageUp',
          ' ',
          'Home',
          'End',
        ].includes(e.key)
      ) {
        e.preventDefault()
        if (e.key === 'Home') move(0)
        else if (e.key === 'End') move(5)
        else step(['ArrowUp', 'ArrowLeft', 'PageUp'].includes(e.key) ? -1 : 1)
      }
    },
    { signal },
  )
  function accessibleFallback(): Engine {
    const still = el('still')
    stationary = true
    still.hidden = false
    canvas.hidden = true
    const urls = ['envelope', 'aisle', 'chapel', 'grove', 'night', 'inquire']
    let old = -1
    return {
      size() {
        old = -1
      },
      profile() {},
      draw(p) {
        let k = Math.round(p)
        if (k !== old) {
          old = k
          document.body.classList.toggle('evening', k === 4)
          const shape = innerWidth / innerHeight
          const postfix = shape < 0.77 ? '-phone' : shape > 1.98 ? '-wide' : ''
          const url = '/assets/' + urls[k] + postfix + '.jpg'
          still.style.backgroundImage = 'url(' + url + ')'
          if (!ready) {
            const image = new Image()
            image.src = url
            firstStill = image.decode().catch(() => {})
          }
          still.setAttribute('aria-label', stops[k])
        }
      },
      pick() {
        return mark > 1 && mark < 5 ? mark - 2 : -1
      },
    }
  }
  async function start() {
    const fabricReady = createBlanket(loader, signal)
      .then((fabric) => {
        if (signal.aborted) fabric?.dispose()
        else blanket = fabric
      })
      .catch(() => {
        // Keep the initial silk image if the cloth renderer is unavailable.
      })
    const index = designs.findIndex((d) => d.id === location.hash.slice(1))
    if (index !== -1) current = target = index + 2
    if (location.hash === '#collection') current = target = 2
    try {
      if (
        !window.WebGL2RenderingContext ||
        !canvas.getContext('webgl2', {
          alpha: true,
          antialias: false,
          powerPreference: 'high-performance',
        })
      ) {
        engine = accessibleFallback()
      } else {
        const [{ setup }] = await Promise.all([import('../scene/world.js'), loadChapel()])
        if (signal.aborted) return
        engine = await setup(canvas, el('sky'), reduced, graphics.signal)
        if (signal.aborted) return
        engine.draw(current, 0, 0, 0, -1, null, 0, current === 0 ? entranceOffset : 0)
      }
    } catch (error) {
      if (signal.aborted) return
      graphics.abort()
      console.warn('WebGL unavailable. Showing still views.', error)
      engine = accessibleFallback()
    }
    if (stationary) {
      engine.draw(current, 0, 0, 0, -1, null)
      await firstStill
      if (signal.aborted) return
    }
    await fabricReady
    if (signal.aborted) return
    document.body.dataset.renderer = stationary ? 'still' : 'three'
    document.body.dataset.visit = 'venue'
    canvas.addEventListener(
      'webglcontextlost',
      (e) => {
        e.preventDefault()
        if (stationary) return
        graphics.abort()
        engine = accessibleFallback()
        document.body.dataset.renderer = 'still'
        if (visit && dialog.open) {
          area.insertBefore(canvas, el('still'))
          dialog.classList.remove('printed')
          showSample({ index: visit.index, printed: false })
        }
        hold(Math.round(current))
      },
      { signal },
    )
    addEventListener(
      'resize',
      () => {
        engine.size()
        dirty = true
      },
      { signal },
    )
    ui()
    area.style.setProperty('--arrival', arrivalDuration + 'ms')
    document.body.classList.replace('loading', 'arriving')
    if (reduced || !blanket)
      loader.animate({ opacity: [1, 0] }, { duration: arrivalDuration, fill: 'forwards' })
    arrivalStart = performance.now()
    frame = requestAnimationFrame(animate)
  }

  function dispose() {
    listeners.abort()
    graphics.abort()
    cancelAnimationFrame(frame)
    canvas.remove()
    root.inert = true
    if (dialog.open) dialog.close()
    area.inert = false
    area.style.removeProperty('--chrome-opacity')
    area.style.removeProperty('--arrival')
    blanket?.dispose()
    el('still').hidden = true
    document.body.classList.remove('evening', 'opening', 'arriving')
    document.body.classList.add('loading')
    for (const key of ['renderer', 'visit', 'position', 'stop']) delete document.body.dataset[key]
  }

  // An effect may be cleaned up immediately in development Strict Mode.
  queueMicrotask(() => {
    if (!signal.aborted) void start()
  })
  return { move, openDemo, closeDemo, dispose }
}
