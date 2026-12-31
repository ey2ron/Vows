import { followScroll } from '@shared/animations/venue'
import { bindVenueDrag } from './drag'
import { designs } from '../invitations/designs'
export const stops = [
  'Ivory guest pass, brass clip and woven teal lanyard',
  'The auditorium',
  ...designs.map((t) => t.title),
  'Take the stage',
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
const cardExit = 0.11
const clamp = (x: number, low = 0, high = inquiryStop) => Math.max(low, Math.min(x, high))
const ease = (x: number) => x * x * x * (10 + x * (6 * x - 15))
const OPEN = 5400
function unfold(u: number) {
  // Lift the clasp promptly and coast into the wide shot.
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
  canvas.setAttribute('aria-label', stops[0])
  area.insertBefore(canvas, el('still'))
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  const arrivalDuration = reduced ? 0 : 520
  const loader = el('loader')
  const root = el('root')
  const entranceOffset = reduced ? 0 : 0.012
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
  const atDesk = () => !travel && current === 0 && target === 0
  function hold(p = current) {
    travel = null
    current = target = clamp(p)
    velocity = 0
    dirty = true
  }
  function move(to: number, opening = false) {
    if (!ready || visit) return
    hideMenu()
    hover = -1
    const destination = clamp(to),
      length = Math.abs(destination - current)
    if (reducedView() || length < 0.0001) {
      hold(destination)
      return
    }
    const intro = opening && destination === 1 && current < 1
    const duration = intro ? Math.max(700, OPEN * length) : Math.min(8400, 960 + 1660 * length)
    const linger = (destination === 6 && current === 5) || (destination === 5 && current === 6)
    travel = {
      from: current,
      to: destination,
      elapsed: 0,
      duration: linger ? 4200 : duration,
      intro,
    }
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
  // Let the lens dwell on the anniversary before closing in on the pedestal.
  // The two halves meet at the same velocity, in either direction.
  function travelPhase(u: number, from: number, to: number) {
    if (Math.min(from, to) !== 5 || Math.max(from, to) !== 6) return ease(u)
    const directed = from === 5 ? u : 1 - u
    const turn = 0.54
    const damped =
      directed < 0.5 ? turn * ease(2 * directed) : turn + (1 - turn) * ease(2 * directed - 1)
    const f = 0.22 * ease(directed) + 0.78 * damped
    return from === 5 ? f : 1 - f
  }
  function advance(delta: number) {
    if (travel) {
      travel.elapsed += Math.min(delta, 125)
      const f = clamp(travel.elapsed / travel.duration, 0, 1)
      const a = travel.intro ? unfold(f) : travelPhase(f, travel.from, travel.to)
      current = travel.from + (travel.to - travel.from) * a
      if (f === 1) hold(target)
      dirty = true
      return
    }
    if (current === target && velocity === 0) return
    ;[current, velocity] = followScroll(current, target, velocity, delta)
    dirty = true
  }
  function scrub(amount: number) {
    if (!amount || !ready || visit) return
    if (!menu.hidden) hideMenu()
    hover = -1
    if (travel) hold()
    if ((target - current) * amount < 0) hold()
    // Bound the lead so a fast wheel burst cannot queue an entire tour.
    target = clamp(current + clamp(target + amount - current, -1.15, 1.15))
    dirty = true
  }
  function scrollByPixels(pixels: number, stamp: number) {
    if (!ready || visit || !pixels) return
    if (reducedView()) {
      if (performance.now() > nextScroll) {
        move(mark + Math.sign(pixels))
        nextScroll = performance.now() + 420
      }
      return
    }
    // Treat the trackpad's momentum events as part of the opening gesture.
    // A reversal or a fresh gesture can still interrupt the animation.
    if (pixels > 0 && (stamp < openingWheelUntil || atDesk())) {
      if (atDesk()) move(1, true)
      openingWheelUntil = stamp + 250
      return
    }
    openingWheelUntil = 0
    if (pixels > 0 && current >= lastCard) {
      if (travel?.to !== inquiryStop) move(inquiryStop)
      return
    }
    const span = clamp(innerHeight * 1.32, 940, 1440)
    scrub(pixels / span)
  }
  function ui() {
    const nextMark = Math.round(current),
      near = current - nextMark
    const view =
      nextMark >= 2 && nextMark <= lastCard && near > -0.11 && near < cardExit ? nextMark - 2 : -1
    const midway =
      current >= 0.074 &&
      current <= 0.925 &&
      !travel &&
      !drag.active &&
      Math.abs(target - current) < 0.001
    const nextMode = midway
      ? 'resume'
      : current < 0.074 && !travel?.intro
        ? 'start'
        : current > 0.925 && current < 1.28
          ? 'walk'
          : view >= 0
            ? 'card'
            : current > inquiryStop - 0.19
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
          stops[mark] + (mark === inquiryStop ? ' ' + el('inquiry').textContent : '')
        canvas.setAttribute(
          'aria-label',
          view === -1
            ? stops[mark]
            : stops[mark] +
                ', invitation for ' +
                designs[view].occasion +
                ', ' +
                designs[view].name,
        )
      }
    }
    document.body.classList.toggle('opening', (travel?.intro || current > 0.075) && current < 0.86)
    canvas.style.cursor = drag.active
      ? 'grabbing'
      : current < 0.925 || hover >= 0
        ? 'pointer'
        : 'grab'
    const position = current.toFixed(5)
    if (document.body.dataset.position !== position) {
      document.body.dataset.position = position
      document.body.dataset.stop = String(mark)
      station.style.setProperty(
        '--progress',
        String(clamp((current - 1) / (inquiryStop - 1), 0, 1)),
      )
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
      const elapsed = reduced ? 1 : (now - arrivalStart) / arrivalDuration
      if (elapsed >= 1) {
        arrivalStart = undefined
        loader.hidden = true
        document.body.classList.remove('arriving')
        ready = true
        root.removeAttribute('aria-busy')
        root.inert = false
      } else if (!reduced) {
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
    drag.cancel()
    hover = -1
    hideMenu()
    hold()
    ui()
    const gap = Math.abs(index + 2 - current)
    const weight = phase(gap, 0.035, 0.14)
    const lead = weight * (360 + Math.min(gap, 3) * 600)
    visit = { index, from: current, lead, weight, time: 0, total: lead + 1810, dir: 1, zoom: 0 }
    if (push) {
      // Native hash navigation may target another display in this same document.
      // Tag the entry beneath each sample so Back can distinguish it from a jump.
      history.replaceState({ ...history.state, agendaOrigin: current }, '')
      history.pushState({ agenda: index, position: current }, '', '#' + designs[index].id)
    }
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
    const elapsed = Math.min(115, delta) * (v.dir < 0 ? 1.16 : 1)
    // Close from the letter or reply by gliding back to the cover first.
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
    const goBack = history.state?.agenda === visit.index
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
      const index = e.state?.agenda
      if (typeof index !== 'number') {
        if (visit) reverseVisit()
        else if (typeof e.state?.agendaOrigin === 'number') hold(e.state.agendaOrigin)
        else if (ready) move(linkedStop())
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
  // A trackpad gesture that began on the cover must not activate the pass.
  let pendingWheel = -Infinity
  let pendingDirection = 0
  loader.addEventListener(
    'wheel',
    (e) => {
      if (e.ctrlKey || e.metaKey) return
      e.preventDefault()
      pendingWheel = e.timeStamp
      pendingDirection = Math.sign(e.deltaY)
    },
    { passive: false, signal },
  )
  el('venue').addEventListener(
    'wheel',
    (e) => {
      if (
        e.ctrlKey ||
        e.metaKey ||
        (e.target instanceof Element && e.target.closest('textarea, #list'))
      )
        return
      e.preventDefault()
      if (e.timeStamp - pendingWheel < 150 && Math.sign(e.deltaY) === pendingDirection) {
        pendingWheel = e.timeStamp
        return
      }
      pendingWheel = -Infinity
      scrollByPixels(
        e.deltaY * (e.deltaMode === 1 ? 20 : e.deltaMode === 2 ? innerHeight : 1),
        e.timeStamp,
      )
    },
    { passive: false, signal },
  )
  const drag = bindVenueDrag(area, station, signal, {
    enabled: () => ready && !visit && !el('quote').hasAttribute('open'),
    discrete: reducedView,
    position: () => current,
    stop(p) {
      hover = -1
      openingWheelUntil = 0
      hold(p)
    },
    step: (d) => step(d, false),
    coast: scrub,
    hideMenu() {
      const open = !menu.hidden
      hideMenu()
      return open
    },
    hover(clientX, clientY, onCanvas) {
      pointerX = (clientX / innerWidth) * 2 - 1
      pointerY = (clientY / innerHeight) * 2 - 1
      hover = onCanvas ? engine.pick(clientX, clientY) : -1
      dirty = true
    },
    tap(clientX, clientY) {
      if (current < 0.925) {
        if (!travel) move(1, true)
        return
      }
      const card = engine.pick(clientX, clientY)
      if (card !== -1) openDemo(card)
    },
  })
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
      if (
        e.target instanceof Element &&
        e.target.closest('textarea, input, select') &&
        e.key !== 'Escape'
      )
        return
      if ((e.target as Element)?.closest('#quote') || !ready || e.altKey || e.metaKey || e.ctrlKey)
        return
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
        else if (e.key === 'End') move(inquiryStop)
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
    const urls = ['pass', 'hall', ...designs.map((d) => d.id), 'stage']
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
        return mark > 1 && mark < inquiryStop ? mark - 2 : -1
      },
    }
  }
  function linkedStop() {
    const index = designs.findIndex((d) => d.id === location.hash.slice(1))
    if (index !== -1) return index + 2
    if (location.hash === '#hall') return 1
    if (location.hash === '#collection') return 2
    if (location.hash === '#inquiry') return inquiryStop
    return 0
  }
  async function start() {
    current = target = linkedStop()

    await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
    if (signal.aborted) return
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
        // Switch to a still immediately if the context is lost while the
        // module or model is in flight, even on a stalled connection.
        const startup = new AbortController()
        const lost = new Promise<never>((_, reject) => {
          canvas.addEventListener(
            'webglcontextlost',
            (event) => {
              event.preventDefault()
              reject(new Error('Context lost during agenda setup'))
            },
            { once: true, signal: startup.signal },
          )
        })
        try {
          const { setup } = await Promise.race([import('../scene/world.js'), lost])
          if (signal.aborted) return

          engine = await Promise.race([setup(canvas, el('sky'), reduced, graphics.signal), lost])
          if (signal.aborted) return

          engine.draw(current, 0, 0, 0, -1, null, 0, current === 0 ? entranceOffset : 0)
        } finally {
          startup.abort()
        }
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
          dialog.style.setProperty('--still-cover', '1')
          area.insertBefore(canvas, el('still'))
          dialog.classList.remove('printed')
          showSample({ index: visit.index, printed: false })
        }
        hold(current)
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

    await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
    if (signal.aborted) return
    document.body.classList.replace('loading', 'arriving')
    arrivalStart = performance.now()
    frame = requestAnimationFrame(animate)
  }

  function dispose() {
    drag.cancel()
    listeners.abort()
    graphics.abort()
    cancelAnimationFrame(frame)
    canvas.remove()
    loader.hidden = false

    root.inert = true
    root.setAttribute('aria-busy', 'true')
    if (dialog.open) dialog.close()
    area.inert = false
    area.style.removeProperty('--chrome-opacity')

    el('still').hidden = true
    document.body.classList.remove('opening', 'arriving')
    document.body.classList.add('loading')
    for (const key of ['renderer', 'visit', 'position', 'stop']) delete document.body.dataset[key]
  }

  // An effect may be cleaned up immediately in development Strict Mode.
  queueMicrotask(() => {
    if (!signal.aborted) void start()
  })
  return { move, openDemo, closeDemo, dispose }
}
