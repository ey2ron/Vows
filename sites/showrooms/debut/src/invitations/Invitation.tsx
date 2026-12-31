import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { dateLabel, designs, portraits, start, timeLabel, type Design } from './designs'
import { Traditions, traditions } from './Traditions'
import { engrave } from './print'

function StillCover({ d }: { d: Design }) {
  const host = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const image = new Image()
    let closed = false
    async function prepare() {
      if (d.id === 'petal-pearl') image.src = portraits(d)
      await Promise.all([
        document.fonts.ready,
        image.src ? image.decode().catch(() => {}) : undefined,
      ])
      if (!closed) host.current?.replaceChildren(engrave(d, image.naturalWidth ? image : undefined))
    }
    void prepare()
    return () => {
      closed = true
    }
  }, [d])
  return <div className="facsimile" ref={host} aria-hidden="true" />
}
function Countdown({ d }: { d: Design }) {
  const [now, set] = useState(Date.now)
  useEffect(() => {
    const id = setInterval(() => set(Date.now()), 1000)
    return () => clearInterval(id)
  }, [])
  const seconds = Math.floor((+start(d) - now) / 1000)
  if (seconds <= 0) return <p>Here’s to eighteen!</p>
  return (
    <div className="countdown flex justify-center" aria-label="Countdown to eighteen">
      {[86400, 3600, 60, 1].map((n, i) => (
        <div key={n}>
          {String(Math.floor(seconds / n) % (i === 0 ? Infinity : i === 1 ? 24 : 60)).padStart(
            2,
            '0',
          )}
          <small>{['days', 'hours', 'minutes', 'seconds'][i]}</small>
        </div>
      ))}
    </div>
  )
}
function Portrait({ d, index = 0 }: { d: Design; index?: number }) {
  const alt = ['in her debut gown', 'at her pre-debut shoot', 'smiling in profile'][index]
  return (
    <div
      className="photo"
      role="img"
      aria-label={d.short + ' ' + alt}
      style={{
        backgroundImage: 'url(' + portraits(d) + ')',
        backgroundPosition: index * 50 + '% center',
      }}
    />
  )
}
function Gallery({ d }: { d: Design }) {
  const [index, set] = useState(1)
  const finger = useRef(0)
  return (
    <section className="gallery">
      <div>
        <small>Pre-debut portraits</small>
        <h2>{d.gallery}</h2>
        <p>{d.note}</p>
        {d.id === 'petal-pearl' && (
          <div className="proofs flex items-center justify-center" aria-label="Contact sheet">
            {[0, 1, 2].map((frame) => (
              <button
                key={frame}
                aria-pressed={index === frame}
                aria-label={'Portrait ' + (frame + 1)}
                onClick={() => set(frame)}
              >
                <Portrait d={d} index={frame} />
              </button>
            ))}
          </div>
        )}
        <div className="filmnav flex items-center justify-center">
          <button aria-label="Previous photograph" onClick={() => set((index + 2) % 3)}>
            ←
          </button>
          <span aria-live="polite">0{index + 1} / 03</span>
          <button aria-label="Next photograph" onClick={() => set((index + 1) % 3)}>
            →
          </button>
        </div>
      </div>
      <button
        className="frame"
        aria-label="Show next portrait"
        onClick={() => set((index + 1) % 3)}
        onTouchStart={(e) => (finger.current = e.touches[0].clientX)}
        onTouchEnd={(e) => {
          const dx = e.changedTouches[0].clientX - finger.current
          if (Math.abs(dx) > 48) set((index + (dx < 0 ? 1 : 2)) % 3)
        }}
      >
        <Portrait d={d} index={index} />
      </button>
    </section>
  )
}
function Program({ d }: { d: Design }) {
  const [part, set] = useState(0)
  const [shade, setShade] = useState(-1)
  const events: [number, string][] = [
    [0, 'Welcome drinks & portraits'],
    [30, 'Grand entrance'],
    [45, d.feature],
    [60, 'Dinner with the family'],
    ...traditions(d).map(([label], i): [number, string] => [105 + 25 * i, '18 ' + label]),
    [210, 'Birthday toast & cake'],
    [225, 'Dancing'],
  ]
  const destination = encodeURIComponent(d.place + ', ' + d.city + ', Philippines')
  return (
    <section id="plan">
      <div className="place">
        <small>Join me on {dateLabel(d)}</small>
        <h2>{d.place}</h2>
        <p>
          {d.room} · {d.city}
          <br />
          {timeLabel(d)} · Philippine time
        </p>
        <a
          href={'https://www.google.com/maps/dir/?api=1&destination=' + destination}
          target="_blank"
          rel="noreferrer"
        >
          Get directions ↗
        </a>
      </div>
      <div className="program">
        <div className="flex justify-center gap-6">
          {['Program', 'What to wear'].map((label, i) => (
            <button key={i} aria-pressed={part === i} onClick={() => set(i)}>
              {label}
            </button>
          ))}
        </div>
        {part === 0 ? (
          <ol>
            {events.map(([offset, title]) => (
              <li key={offset}>
                <time>{timeLabel(d, offset)}</time>
                {title}
              </li>
            ))}
          </ol>
        ) : (
          <div className="wardrobe">
            <h3>{d.dress}</h3>
            <p>
              Choose a shade from the evening palette. Please leave{' '}
              {['blush pink', 'ivory', 'crimson', 'lavender', 'gold'][designs.indexOf(d)]} for the
              debutante.
            </p>
            <div className="flex justify-center gap-2">
              {d.palette.map((c, i) => (
                <button
                  key={c}
                  aria-label={'Select color ' + c}
                  aria-pressed={shade === i}
                  style={{ background: c }}
                  onClick={() => setShade(i)}
                />
              ))}
            </div>
            <small aria-live="polite">{shade === -1 ? 'Select a color' : d.palette[shade]}</small>
          </div>
        )}
      </div>
    </section>
  )
}
function GalaPortraits({ d }: { d: Design }) {
  const [scene, setScene] = useState(0)
  return (
    <button
      className="gala"
      onClick={() => setScene((scene + 1) % 3)}
      aria-label="Turn the portrait page"
    >
      <Portrait d={d} index={scene} />
      <span aria-live="polite">Portrait 0{scene + 1} / 03 &nbsp; →</span>
    </button>
  )
}
function Letter({ d }: { d: Design }) {
  const [open, set] = useState(d.id === 'midnight-rose')
  const i = designs.indexOf(d)
  return (
    <section className="letter" id="letter">
      {i === 4 ? <GalaPortraits d={d} /> : <Portrait d={d} />}
      <div className="words">
        <small>
          {dateLabel(d)} · {d.city}
        </small>
        <h1>{d.name}</h1>
        {i === 1 ? (
          <p>{d.letter}</p>
        ) : (
          <>
            <button
              className={i === 2 ? 'unfold crest' : 'unfold'}
              aria-expanded={open}
              onClick={() => set(!open)}
            >
              {
                ['A letter for you', '', 'Break the seal', 'Follow my star', 'Read the dedication'][
                  i
                ]
              }{' '}
              {open ? '−' : '+'}
            </button>
            {open && (
              <div className="personal">
                <p>{d.letter}</p>
                {i === 0 && <span>With love, {d.short}</span>}
                {i === 2 && <small>With the de Leon family</small>}
              </div>
            )}
          </>
        )}
        <Countdown d={d} />
      </div>
    </section>
  )
}
function Reply({ d, close }: { d: Design; close: () => void }) {
  const [guest, setGuest] = useState('')
  const [yes, setYes] = useState('')
  const [wish, setWish] = useState('')
  const [answer, setAnswer] = useState('')
  const [done, setDone] = useState(false)
  const i = designs.indexOf(d)
  const prompt = [
    'Which song should we dance to?',
    'Which photo are you bringing?',
    'How do you know Sofia?',
    'Name a star for Tala',
    'A request for the pianist',
  ][i]
  return (
    <section id="reply">
      <small>#{d.short}AtEighteen</small>
      <h2>RSVP</h2>
      <p>Sample invitation. Your reply stays here until you close it.</p>
      {done ? (
        <div id="response" role="status">
          <h3>
            {yes === 'yes' ? 'See you there, ' : 'We’ll miss you, '}
            {guest.trim()}.
          </h3>
          {yes === 'yes' && answer && <p>{answer}</p>}
          {wish && <blockquote>“{wish}”</blockquote>}
          <button id="change" onClick={() => setDone(false)}>
            Edit my reply
          </button>
        </div>
      ) : (
        <form
          id="form"
          onSubmit={(e) => {
            e.preventDefault()
            if (guest.trim()) setDone(true)
          }}
        >
          <label>
            Your name
            <input
              required
              id="guest"
              maxLength={80}
              pattern=".*\S.*"
              autoComplete="off"
              value={guest}
              onChange={(e) => setGuest(e.target.value)}
            />
          </label>
          <label>
            Attendance
            <select required value={yes} onChange={(e) => setYes(e.target.value)}>
              <option value="">Choose your reply</option>
              <option value="yes">I’ll be there</option>
              <option value="no">I can’t make it</option>
            </select>
          </label>
          {yes === 'yes' && (
            <label>
              {prompt}
              <input value={answer} maxLength={140} onChange={(e) => setAnswer(e.target.value)} />
            </label>
          )}
          <label>
            Birthday wish for {d.short}
            <textarea
              maxLength={500}
              value={wish}
              rows={3}
              onChange={(e) => setWish(e.target.value)}
            />
          </label>
          <button>{d.reply}</button>
        </form>
      )}
      <button id="returnToVenue" onClick={close}>
        ← Return to the garden
      </button>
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
  const theme = { '--paper': d.stock, '--ink': d.ink, '--foil': d.foil } as CSSProperties
  const style = designs.indexOf(d)
  const more = [
    'Read my letter',
    'Inside the issue',
    'Enter the ball',
    'Into the garden',
    'The gala',
  ][style]
  function go(id: string) {
    document.getElementById(id)?.scrollIntoView({
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    })
  }
  return (
    <article id="site" style={theme}>
      <header className="guestHead flex items-center justify-between">
        <button id="back" onClick={close}>
          ← Back to garden
        </button>
        <em>{d.title}</em>
        <button id="goRSVP" onClick={() => go('reply')}>
          RSVP ↓
        </button>
      </header>
      <div className="cover">
        {!printed && <StillCover d={d} />}
        <button className="more" onClick={() => go('letter')}>
          {more} ↓
        </button>
      </div>
      <div className="story">
        <Letter d={d} />
        {style === 1 && <Gallery d={d} />}
        {style === 3 && <Traditions d={d} />}
        <Program d={d} />
        {style !== 3 && <Traditions d={d} />}
        {style !== 1 && style !== 4 && <Gallery d={d} />}
        {style === 4 && (
          <section className="toast">
            <small>From Amara</small>
            <blockquote>{d.note}</blockquote>
          </section>
        )}
        <Reply d={d} close={close} />
      </div>
    </article>
  )
}
