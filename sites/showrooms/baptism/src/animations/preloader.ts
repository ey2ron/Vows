const navigationKeys = new Set([
  'ArrowDown',
  'ArrowUp',
  'ArrowRight',
  'ArrowLeft',
  'PageDown',
  'PageUp',
  'Home',
  'End',
  ' ',
])

// The HTML has already put the showroom behind an inert cover. Capture
// document-level navigation as well, including synthetic wheel events and
// trackpad momentum. This controller lives only until the first frame fades in.
export function prepareGarden(signal: AbortSignal, reduced: boolean) {
  const root = document.getElementById('root')!
  const cover = document.getElementById('loader')!
  const lock = new AbortController()
  const options = { capture: true, passive: false, signal: lock.signal }
  let fade: Animation | undefined
  let lastWheel = -Infinity
  let wheelSign = 0
  root.inert = true
  root.setAttribute('aria-busy', 'true')
  cover.hidden = false
  window.addEventListener(
    'wheel',
    (e) => {
      if (e.ctrlKey || e.metaKey) return
      lastWheel = e.timeStamp
      wheelSign = Math.sign(e.deltaY)
      e.preventDefault()
    },
    options,
  )
  window.addEventListener(
    'touchmove',
    (e) => {
      if (e.touches.length === 1) e.preventDefault()
    },
    options,
  )
  window.addEventListener(
    'keydown',
    (e) => {
      if (!e.metaKey && !e.altKey && !e.ctrlKey && navigationKeys.has(e.key)) e.preventDefault()
    },
    options,
  )

  function restore() {
    lock.abort()
    fade?.cancel()
    root.inert = true
    root.setAttribute('aria-busy', 'true')
    document.body.classList.remove('arriving')
    document.body.classList.add('loading')
    cover.hidden = false
  }
  signal.addEventListener('abort', restore, { once: true })

  return {
    async reveal() {
      // Yield to the compositor before fading out, especially after a cold
      // shader compile. There is no minimum loading time.
      await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
      if (signal.aborted) return
      document.body.classList.replace('loading', 'arriving')
      if (!reduced) {
        fade = cover.animate([{ opacity: 1 }, { opacity: 0 }], {
          duration: 420,
          easing: 'ease-in-out',
          fill: 'forwards',
        })
        await fade.finished.catch(() => {})
      }
      if (signal.aborted) return
      cover.hidden = true
      fade?.cancel()
      cover.getAnimations({ subtree: true }).forEach((a) => a.cancel())
      document.body.classList.remove('arriving')
      lock.abort()
      root.removeAttribute('aria-busy')
      root.inert = false
    },
    isMomentum(e: WheelEvent) {
      const continuing = e.timeStamp - lastWheel < 150 && Math.sign(e.deltaY) === wheelSign
      lastWheel = continuing ? e.timeStamp : -Infinity
      return continuing
    },
  }
}
