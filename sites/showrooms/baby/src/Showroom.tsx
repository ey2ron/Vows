import { useLayoutEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { siteUrl } from '@shared/config/links'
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
            aria-label="Over the Moon, return to the winding key"
            onClick={() => tour.current?.move(0)}
          >
            Over the Moon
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
                onClick={() => {
                  document.getElementById('jump')?.focus()
                  tour.current?.move(i + 2)
                }}
              >
                {design.title}
                <small>{design.occasion}</small>
              </button>
            ))}
            <a href={siteUrl() + '#collections'}>All collections</a>
          </nav>
        </header>
        <nav id="route" aria-label="Venue navigation" hidden={!showNav || menuOpen}>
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
          <div className="smallcap">A personal invitation</div>
          <h1 id="inquiryHeading">
            Every little beginning deserves <em>a beautiful story.</em>
          </h1>
          <p>
            Message Choose Forever with your celebration, date and favorite design. We’ll help
            personalize the words, colors and illustrations.
          </p>
          {mode === 'end' && <Inquiry />}
        </section>
        <div id="controls">
          <button id="break" hidden={mode !== 'start'} onClick={() => tour.current?.move(1, true)}>
            <span aria-hidden="true">↻</span> Wind the mobile
          </button>
          <button
            id="walk"
            hidden={mode !== 'walk' && mode !== 'resume'}
            onClick={() => tour.current?.move(mode === 'resume' ? 1 : 2, mode === 'resume')}
          >
            {mode === 'resume' ? (
              <>
                continue<span className="sr-only"> winding the mobile</span>
              </>
            ) : (
              <>
                <span className="pointer-cue">Follow the lanterns ↓</span>
                <span className="touch-cue">Swipe up to explore ↑</span>
              </>
            )}
          </button>
          <button id="preview" hidden={card === -1} onClick={() => tour.current?.openDemo(card)}>
            <span className="pointer-cue">Open invitation</span>
            <span className="touch-cue">Tap to open</span>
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
      <dialog id="demo" aria-label="Sample baby invitation">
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

function Inquiry() {
  const [draft, setDraft] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  if (draft === null)
    return (
      <button
        className="action"
        onClick={() =>
          setDraft(
            'Hi Choose Forever! I’d love a personalized [design] invitation for our [occasion] on [date]. Could you share pricing and timing?',
          )
        }
      >
        Prepare an inquiry
      </button>
    )
  return (
    <div className="draft">
      <textarea
        autoFocus
        aria-label="Personalize your inquiry"
        value={draft}
        onChange={(e) => {
          setCopied(false)
          setDraft(e.target.value)
        }}
      />
      <button
        className="action"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(draft)
            setCopied(true)
          } catch {
            document.querySelector<HTMLTextAreaElement>('.draft textarea')?.select()
          }
        }}
      >
        {copied ? 'Copied for your message' : 'Copy message'}
      </button>
      <button
        onClick={() => {
          setCopied(false)
          setDraft(null)
        }}
      >
        Close
      </button>
    </div>
  )
}
