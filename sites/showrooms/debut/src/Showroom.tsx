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
        <div id="still" role="img" hidden />
        <div id="shade" />
        <header id="head" className="flex items-center justify-between">
          <button
            id="home"
            aria-label="Eighteen Roses, return to the ribbon"
            onClick={() => tour.current?.move(0)}
          >
            Eighteen Roses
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
                onClick={() => tour.current?.move(i + 2)}
              >
                {design.title}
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
          <h1 id="inquiryHeading">
            Eighteen years of becoming.
            <br />
            <em>One unforgettable evening.</em>
          </h1>
          <p>Let us create an invitation worthy of your story.</p>
          {mode === 'end' && <Inquiry />}
        </section>
        <div id="chapter" hidden={!showNav || mode === 'end'} aria-hidden="true">
          {['Childhood', 'Growing up', 'Becoming eighteen'][mark <= 2 ? 0 : mark <= 4 ? 1 : 2]}
          <span id="lights" />
        </div>
        <div id="controls">
          <button id="break" hidden={mode !== 'start'} onClick={() => tour.current?.move(1, true)}>
            Untie the ribbon
          </button>
          <button
            id="walk"
            hidden={mode !== 'walk' && mode !== 'resume'}
            onClick={() => tour.current?.move(mode === 'resume' ? 1 : 2, mode === 'resume')}
          >
            {mode === 'resume' ? (
              <>
                continue<span className="sr-only"> through the garden</span>
              </>
            ) : (
              <>
                <span className="pointer-cue">Explore the garden</span>
                <span className="touch-cue">Swipe up</span>
                <span className="sr-only"> to explore invitations</span>
              </>
            )}
          </button>
          <button id="preview" hidden={card === -1} onClick={() => tour.current?.openDemo(card)}>
            <span className="pointer-cue">Open </span>
            <span className="touch-cue">Tap to open </span>
            <span id="design">{designs[card]?.title}</span>
          </button>
          <button id="revisit" hidden={mode !== 'end'} onClick={() => tour.current?.move(2)}>
            Revisit the collection
          </button>
        </div>
        <div id="announce" aria-live="polite" className="sr-only" />
      </main>
      <dialog id="demo" aria-label="Sample debut invitation">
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
  const [active, setActive] = useState(false)
  const [name, setName] = useState('')
  const [date, setDate] = useState('')
  const [choice, setChoice] = useState('Blush')
  const [status, setStatus] = useState('')
  const message =
    'Hello Choose Forever! I’m ' +
    (name.trim() || 'planning a debut') +
    '. I love ' +
    choice +
    ' from Eighteen Roses. Could you share pricing and availability for ' +
    (date || 'my debut') +
    ' and how soon my invitations could be ready?'
  if (!active)
    return (
      <button className="action" onClick={() => setActive(true)}>
        Personalize an inquiry
      </button>
    )
  return (
    <div className="request">
      <input
        aria-label="Your name"
        placeholder="Your name"
        value={name}
        onChange={(e) => {
          setName(e.target.value)
          setStatus('')
        }}
      />
      <input
        aria-label="Debut date"
        placeholder="Debut date"
        value={date}
        onChange={(e) => {
          setDate(e.target.value)
          setStatus('')
        }}
      />
      <select
        aria-label="Favorite invitation"
        value={choice}
        onChange={(e) => {
          setChoice(e.target.value)
          setStatus('')
        }}
      >
        {designs.map((d) => (
          <option key={d.id}>{d.title}</option>
        ))}
      </select>
      <textarea
        aria-label="Your inquiry"
        readOnly
        value={message}
        onFocus={(e) => e.target.select()}
      />
      <small>Send this by direct message to Choose Forever.</small>
      <button
        className="action"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(message)
            setStatus('Inquiry copied')
          } catch {
            setStatus('Select the message to copy')
          }
        }}
      >
        {status || 'Copy inquiry'}
      </button>
      <button onClick={() => setActive(false)}>Close</button>
    </div>
  )
}
