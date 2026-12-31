import { useEffect, useState, useRef, type CSSProperties } from 'react'
import { dateLabel, guest, type Design } from './designs'
import { artwork } from './print'
import { calendar, Clock, Feature } from './Features'

function StillPrint({ design }: { design: Design }) {
  const [source, setSource] = useState('')
  useEffect(() => {
    let mounted = true
    void artwork(design, undefined, design.id === 'breakfast')
      .then((c) => {
        if (mounted) setSource(c.toDataURL())
      })
      .catch(() => {})
    return () => {
      mounted = false
    }
  }, [design])
  return source ? <img className="ink" alt="" src={source} /> : <strong>{design.name}</strong>
}

function Schedule({ d }: { d: Design }) {
  const [period, setPeriod] = useState('All')
  const [saved, setSaved] = useState<number[]>([])
  const tracks = d.id === 'keynote' || d.id === 'workshop'
  return (
    <section className="program" id="program" tabIndex={-1}>
      <div className="caps">{dateLabel(d)} · PHT</div>
      <h2>
        {d.id === 'breakfast'
          ? 'The morning'
          : d.id === 'legacy'
            ? 'Order of the evening'
            : d.id === 'unveil'
              ? 'Launch sequence'
              : 'Your agenda'}
      </h2>
      {tracks && (
        <div className="filters">
          {['All', 'Morning', 'Afternoon', 'Saved'].map((s) => (
            <button key={s} aria-pressed={s === period} onClick={() => setPeriod(s)}>
              {s}
            </button>
          ))}
        </div>
      )}
      {period === 'Saved' && !saved.length && (
        <p>Open a session and choose “Save session” to plan your day.</p>
      )}
      {d.agenda.map(([hour, name, description], i) => {
        if (
          period === 'Saved'
            ? !saved.includes(i)
            : period !== 'All' && (period === 'Morning') !== hour < '12:00'
        )
          return null
        return (
          <details key={hour}>
            <summary>
              <time>{hour}</time>
              {name}
              {saved.includes(i) && ' ✓'}
            </summary>
            <p>{description}</p>
            {tracks && (
              <button
                aria-pressed={saved.includes(i)}
                onClick={() =>
                  setSaved(saved.includes(i) ? saved.filter((n) => n !== i) : [...saved, i])
                }
              >
                {saved.includes(i) ? 'Remove session' : 'Save session'}
              </button>
            )}
          </details>
        )
      })}
    </section>
  )
}

function Reply({ d }: { d: Design }) {
  const [name, setName] = useState('')
  const [choice, setChoice] = useState(0)
  const [status, setStatus] = useState('Attending')
  const [confirmed, setConfirmed] = useState(false)
  const reply = useRef<HTMLElement>(null)
  function change(value: boolean) {
    setConfirmed(value)
    requestAnimationFrame(() => {
      reply.current?.focus({ preventScroll: true })
      reply.current?.scrollIntoView({ block: 'start' })
    })
  }
  const decline = status === 'Unable to attend'
  return (
    <section id="reply" ref={reply} tabIndex={-1}>
      <div className="caps">{d.brand} · Guest services</div>
      <h2>{confirmed ? (decline ? 'Reply received' : 'Registration confirmed') : d.action}</h2>
      <p>
        Sample only. Use a fictional name. Your choices stay in this invitation and disappear when
        you close it.
      </p>
      <form
        hidden={confirmed}
        autoComplete="off"
        onSubmit={(e) => {
          e.preventDefault()
          change(true)
        }}
      >
        <label>
          Guest name
          <input
            required
            maxLength={70}
            placeholder={guest}
            pattern=".*\S.*"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        <label>
          Attendance
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option>Attending</option>
            <option>Unable to attend</option>
          </select>
        </label>
        <fieldset hidden={decline} disabled={decline}>
          <legend>{d.question}</legend>
          {d.options.map((o, i) => (
            <label key={o} className="selection">
              <input
                type="radio"
                checked={choice === i}
                onChange={() => setChoice(i)}
                name="reservation"
              />
              <span>{o}</span>
              {(d.id === 'workshop' || d.id === 'unveil') && <small>{[6, 3, 1][i]} left</small>}
            </label>
          ))}
          <label>
            Dietary requirements
            <select>
              <option>No preference</option>
              <option>Vegetarian</option>
              <option>Vegan</option>
              <option>Halal</option>
              <option>Gluten-free</option>
              <option>Discuss with host</option>
            </select>
          </label>
          <label>
            Access or seating preferences
            <textarea rows={2} maxLength={180} />
          </label>
        </fieldset>
        <button className="action">
          {decline ? 'Send sample reply' : 'Confirm & view pass'} →
        </button>
      </form>
      {confirmed && (
        <div role="status">
          {decline ? (
            <p>
              Thank you, {name}. We’ll miss you at {d.name}.
            </p>
          ) : (
            <article className="ticket">
              <div className="caps">Sample access pass · 001</div>
              <h3>{d.name}</h3>
              <p>{name}</p>
              <span>{d.options[choice]}</span>
              <img
                src={'/assets/' + d.id + '-qr.svg'}
                alt="Sample QR code. No personal information or valid admission."
                width="132"
                height="132"
              />
              <p>
                {dateLabel(d)} · {d.date.slice(-5)} PHT
                <br />
                {d.place}, {d.city}
              </p>
            </article>
          )}
          <button className="edit" onClick={() => change(false)}>
            Edit response
          </button>
        </div>
      )}
    </section>
  )
}

export function Invitation({
  design: d,
  printed,
  close,
}: {
  design: Design
  printed: boolean
  close: () => void
}) {
  function go(id: string) {
    const target = document.getElementById(id)!
    target.focus({ preventScroll: true })
    target.scrollIntoView({
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    })
  }
  return (
    <article
      className="invitation"
      style={{ '--stock': d.stock, '--ink': d.ink, '--accent': d.accent } as CSSProperties}
    >
      <nav className="guest-nav flex items-center justify-between" aria-label="Invitation controls">
        <button id="back" onClick={close}>
          ← Back to venue
        </button>
        <span className="caps">{d.occasion}</span>
        <button onClick={() => go('reply')}>
          {d.id === 'legacy' || d.id === 'breakfast' ? 'RSVP' : 'Register'} ↓
        </button>
      </nav>
      <div className="cover">
        {!printed && <StillPrint design={d} />}
        <h1 className="sr-only">
          {d.name} · {d.occasion}
        </h1>
        <aside className="margin-note day">
          <span className="caps">{d.date.slice(-5)} PHT</span>
          <span>{dateLabel(d)}</span>
          <button onClick={() => go('program')}>View schedule ↓</button>
        </aside>
        <aside className="margin-note location">
          <span className="caps">{d.city}, PH</span>
          <span>{d.place}</span>
          <button onClick={() => go('directions')}>Getting there ↓</button>
        </aside>
        <button className="more" onClick={() => go('welcome')}>
          Event details ↓
        </button>
      </div>
      <div className="pages">
        <section id="welcome" tabIndex={-1}>
          <div className="caps">
            {d.occasion} · {d.city}
          </div>
          <h2>
            {d.id === 'legacy' ? 'Dear ' : d.id === 'workshop' ? 'Hello, ' : 'Welcome, '}
            {guest.split(' ')[0]}
            {d.id === 'legacy' ? ',' : '.'}
          </h2>
          <p>{d.intro}</p>
          <div className="when">
            <div>
              <h3>{dateLabel(d)}</h3>
              <a download={d.id + '.ics'} href={calendar(d)}>
                Add to calendar ↗
              </a>
            </div>
            <Clock d={d} />
          </div>
        </section>
        {d.id === 'workshop' ? (
          <>
            <Schedule d={d} />
            <Feature d={d} />
          </>
        ) : (
          <>
            <Feature d={d} />
            <Schedule d={d} />
          </>
        )}
        <section id="directions" className="details" tabIndex={-1}>
          <div className="caps">Getting there · Philippines</div>
          <h2>{d.place}</h2>
          <p>{d.arrival}</p>
          <a
            href={
              'https://www.google.com/maps/search/?api=1&query=' +
              encodeURIComponent(d.place + ', ' + d.city + ', Philippines')
            }
            target="_blank"
            rel="noreferrer"
          >
            View directions ↗
          </a>
          <h3>Guest questions</h3>
          <details>
            <summary>What should I wear?</summary>
            <p>{d.dress}</p>
          </details>
          <details>
            <summary>
              {d.id === 'legacy' ? 'Where will I sit?' : 'What do I need at check-in?'}
            </summary>
            <p>
              {d.id === 'legacy'
                ? 'Table 12, seat B is reserved for you. Your companion will sit beside you in seat C.'
                : 'Present the QR pass from your confirmation along with a photo ID at the guest desk.'}
            </p>
          </details>
          <details>
            <summary>Who can help with my visit?</summary>
            <p>
              Contact {d.contact} at the {d.brand} events desk for schedule or accessibility
              requests.
            </p>
            <p>{d.id}@events.example.invalid · Demo contact</p>
          </details>
        </section>
        <Reply d={d} />
        <footer>
          <button onClick={close}>← Return to the conference hall</button>
        </footer>
      </div>
    </article>
  )
}
