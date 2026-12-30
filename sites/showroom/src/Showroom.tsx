import { useLayoutEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { startTour, stops, type TourView, type Sample } from './animations/tour'
import { designs } from './invitations/designs'
import { Invitation } from './invitations/Invitation'

export function Showroom() {
  const tour = useRef<ReturnType<typeof startTour> | null>(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const [sample, setSample] = useState<Sample | null>(null)
  const [view, setView] = useState<TourView>({
    mark: 0,
    mode: 'start',
    card: -1,
    showNav: false,
  })

  useLayoutEffect(() => {
    const controller = startTour({
      update: setView,
      hideMenu: () => setMenuOpen(false),
      // The paper zoom moves the existing canvas into the cover on this frame.
      showSample: (value) => flushSync(() => setSample(value)),
    })
    tour.current = controller
    return () => {
      controller.dispose()
      tour.current = null
    }
  }, [])

  const { mark, mode, card, showNav } = view
  const close = () => tour.current?.closeDemo()

  return (
    <>
      <main id="venue">
        <div id="sky" aria-hidden="true" />
        <div id="still" role="img" hidden />
        <div id="shade" />
        <header id="head" className="flex items-center justify-between">
          <button
            id="home"
            aria-label="Vows, return to the envelope"
            onClick={() => tour.current?.move(0)}
          >
            Vows
          </button>
          <button
            id="jump"
            aria-controls="list"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
          >
            Invitations
            <svg aria-hidden="true" viewBox="0 0 16 10" width="14">
              <path d="m2 2 6 6 6-6" stroke="currentColor" strokeWidth="1.3" fill="none" />
            </svg>
          </button>
          <nav id="list" aria-label="Jump to an invitation" hidden={!menuOpen}>
            {designs.map((design, i) => (
              <button
                key={design.id}
                aria-current={mark === i + 2}
                data-num={String(i + 1).padStart(2, '0')}
                onClick={() => tour.current?.move(i + 2)}
              >
                {design.title}
              </button>
            ))}
          </nav>
        </header>
        <div id="loader" role="status" className="flex-col items-center justify-center">
          <div>Vows</div>
          <span></span>
        </div>
        <nav id="route" aria-label="Venue navigation" hidden={!showNav}>
          {stops.slice(1).map((label, i) => (
            <button
              key={label}
              aria-current={mark === i + 1}
              aria-label={label}
              onClick={() => tour.current?.move(i + 1)}
            >
              <span>{label}</span>
            </button>
          ))}
        </nav>
        <section
          id="inquiry"
          className="flex-col items-center justify-center text-center"
          aria-labelledby="inquiryHeading"
          hidden={mode !== 'end'}
        >
          <div className="smallcap">Invitation inquiries</div>
          <h1 id="inquiryHeading">
            Tell us about <em>your day</em>
          </h1>
          <div className="flourish" aria-hidden="true">
            ✦
          </div>
          <p>
            Send us a direct message with your names, wedding date and favorite design. Include when
            you’d like to send your invitations so we can confirm availability, timing and pricing.
          </p>
        </section>
        <div id="controls">
          <button id="break" hidden={mode !== 'start'} onClick={() => tour.current?.move(1, true)}>
            <span className="pointer-cue">Click to peel</span>
            <span className="touch-cue">Tap to peel</span>
            <span className="sr-only"> the wax seal</span>
          </button>
          <button
            id="walk"
            hidden={mode !== 'walk' && mode !== 'resume'}
            onClick={() => tour.current?.move(mode === 'resume' ? 1 : 2, mode === 'resume')}
          >
            {mode === 'resume' ? (
              <>
                continue<span className="sr-only"> opening the envelope</span>
              </>
            ) : (
              <>
                <span className="pointer-cue">scroll</span>
                <span className="touch-cue">swipe up</span>
                <span className="sr-only"> to explore invitations</span>
              </>
            )}
          </button>
          <button id="preview" hidden={card === -1} onClick={() => tour.current?.openDemo(card)}>
            <span className="pointer-cue">click to open</span>
            <span className="touch-cue">tap to open</span>
            <span id="design" className="sr-only">
              {designs[card]?.title}
            </span>
          </button>
          <button id="revisit" hidden={mode !== 'end'} onClick={() => tour.current?.move(2)}>
            revisit invitations
          </button>
        </div>
        <div id="announce" aria-live="polite" className="sr-only" />
      </main>
      <dialog id="demo" aria-label="Sample wedding website">
        {sample && (
          <Invitation
            key={sample.index}
            design={designs[sample.index]}
            printed={sample.printed}
            close={close}
          />
        )}
      </dialog>
    </>
  )
}
