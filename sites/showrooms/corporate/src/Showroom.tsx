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

  const quote = useRef<HTMLDialogElement>(null)
  const [brief, setBrief] = useState('')
  const [copied, setCopied] = useState(false)
  return (
    <>
      <main id="venue">
        <div id="sky" />
        <div id="still" role="img" hidden />
        <div id="shade" />
        <header id="head" className="flex items-center justify-between">
          <button
            id="home"
            aria-label="On the Agenda, return to registration"
            onClick={() => tour.current?.move(0)}
          >
            <svg width="29" height="29" viewBox="0 0 32 32" fill="none" aria-hidden="true">
              {[2, 7, 12, 17, 22].map((x) => (
                <path
                  key={x}
                  d={`M${x} 30 A${30 - x} ${30 - x} 0 0 1 30 ${x}`}
                  stroke="currentColor"
                  strokeWidth="2"
                />
              ))}
            </svg>
            <span>
              On the Agenda<small>Choose Forever</small>
            </span>
          </button>
          <button
            id="jump"
            aria-controls="list"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen(!menuOpen)}
          >
            Invitations <span aria-hidden="true">{menuOpen ? '−' : '＋'}</span>
          </button>
          <nav id="list" aria-label="Jump to an invitation" hidden={!menuOpen}>
            {designs.map((d, i) => (
              <button
                key={d.id}
                aria-current={mark === i + 2}
                onClick={() => tour.current?.move(i + 2)}
              >
                <small>0{i + 1}</small>
                {d.title}
              </button>
            ))}
            <a href={siteUrl() + '#collections'}>
              All collections <span aria-hidden="true">↗</span>
            </a>
          </nav>
        </header>
        <nav id="route" aria-label="Venue navigation" hidden={!showNav || menuOpen}>
          {stops.slice(1).map((s, i) => (
            <button
              key={s}
              aria-label={s}
              aria-current={mark === i + 1}
              onClick={() => tour.current?.move(i + 1)}
            >
              <span>{s}</span>
            </button>
          ))}
        </nav>
        <section id="inquiry" hidden={mode !== 'end'} aria-labelledby="closing">
          <div className="caps">Choose Forever</div>
          <h1 id="closing">
            Every great event begins
            <br />
            with an <em>invitation.</em>
          </h1>
          <p>Create a branded experience for your next event.</p>
          <button className="action" onClick={() => quote.current?.showModal()}>
            Request a quotation ↗
          </button>
          <button id="revisit" onClick={() => tour.current?.move(2)}>
            Revisit the collection
          </button>
        </section>
        <div id="controls">
          <button id="break" hidden={mode !== 'start'} onClick={() => tour.current?.move(1, true)}>
            Clip your pass <span aria-hidden="true">↗</span>
          </button>
          <button
            id="walk"
            hidden={mode !== 'walk' && mode !== 'resume'}
            onClick={() => tour.current?.move(mode === 'resume' ? 1 : 2, mode === 'resume')}
          >
            {mode === 'resume' ? 'Continue' : 'Explore invitations'} ↓
          </button>
          <button id="preview" hidden={card === -1} onClick={() => tour.current?.openDemo(card)}>
            Open {designs[card]?.title} ↗
          </button>
        </div>
        {card >= 0 && (
          <button
            id="next"
            aria-label={'Next, ' + stops[card + 3]}
            onClick={() => tour.current?.move(card + 3)}
          >
            ↓
          </button>
        )}
        <div className="sr-only" aria-live="polite" id="announce" />
      </main>
      <dialog id="quote" ref={quote} aria-labelledby="organizer">
        <button className="close" aria-label="Close inquiry" onClick={() => quote.current?.close()}>
          ×
        </button>
        <div className="caps">Choose Forever</div>
        <h2 id="organizer">Request a quotation</h2>
        <form
          hidden={!!brief}
          onSubmit={(e) => {
            e.preventDefault()
            const fields = new FormData(e.currentTarget)
            setCopied(false)
            setBrief(
              'Please quote a branded digital invitation.\n' +
                Array.from(fields, ([name, v]) => name + ' — ' + v).join('\n'),
            )
          }}
        >
          <label>
            Company name
            <input name="Company" required />
          </label>
          <label>
            Event type
            <select name="Event">
              {designs.map((d) => (
                <option key={d.id}>{d.occasion}</option>
              ))}
              <option>Other corporate event</option>
            </select>
          </label>
          <label>
            Preferred event date
            <input type="date" name="Date" required />
          </label>
          <label>
            Estimated number of attendees
            <input name="Attendees" type="number" min="1" required />
          </label>
          <label>
            Branding requirements
            <textarea name="Branding" placeholder="Logo, brand colors or other details" />
          </label>
          <button className="action">Prepare request →</button>
        </form>
        {brief && (
          <>
            <p>
              Send this brief to Choose Forever by direct message for timing and pricing. Nothing
              has been sent.
            </p>
            <textarea readOnly aria-label="Quotation request" value={brief} rows={9} />
            <button
              className="action"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(brief)
                  setCopied(true)
                } catch {
                  quote.current?.querySelector<HTMLTextAreaElement>('textarea[readonly]')?.select()
                }
              }}
            >
              {copied ? 'Copied' : 'Copy request'}
            </button>
            <button onClick={() => setBrief('')}>Edit request</button>
          </>
        )}
      </dialog>
      <dialog id="demo" aria-label="Sample corporate website">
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
