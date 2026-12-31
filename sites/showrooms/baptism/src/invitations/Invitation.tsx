import { useState, useEffect, type CSSProperties } from 'react'
import { dateLabel, type Design } from './designs'

function Countdown({ date }: { date: string }) {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const clock = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(clock)
  }, [])
  const seconds = Math.max(0, Math.floor((Date.parse(date) - now) / 1000))
  return seconds > 0 ? (
    <div className="count flex justify-center">
      {[
        Math.floor(seconds / 86400),
        Math.floor(seconds / 3600) % 24,
        Math.floor(seconds / 60) % 60,
        seconds % 60,
      ].map((n, i) => (
        <span key={i}>
          {String(n).padStart(2, '0')}
          <small>{['Days', 'Hours', 'Min', 'Sec'][i]}</small>
        </span>
      ))}
    </div>
  ) : (
    <p>Thank you for celebrating with us.</p>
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
  const [moment, setMoment] = useState(0)
  const [saved, setSaved] = useState(false)
  const [coming, attend] = useState('yes')
  const [guest, setGuest] = useState('')
  const [message, setMessage] = useState('')
  const [count, setCount] = useState('1')
  const scroll = (id: string) =>
    document.getElementById(id)?.scrollIntoView({
      behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'instant' : 'smooth',
    })
  return (
    <article style={{ '--stock': d.paper, '--ink': d.ink } as CSSProperties}>
      <div className="demobar flex justify-between items-center">
        <button id="back" onClick={close}>
          ← Back to garden
        </button>
        <span>{d.title}</span>
        <button onClick={() => scroll('reply')}>RSVP ↓</button>
      </div>
      <header className="cover flex flex-col items-center justify-center text-center">
        <h1 className="sr-only">{d.name}</h1>
        {!printed && (
          <img
            className="facsimile"
            alt={d.occasion + ' · ' + dateLabel(d)}
            src={'/assets/' + d.id + '-print.webp'}
          />
        )}
        <button className="details" onClick={() => scroll('story')}>
          The celebration ↓
        </button>
      </header>
      <div className="letter text-center" id="story">
        <div className="smallcap">{d.occasion}</div>
        <h2>
          {d.name} {d.family}
        </h2>
        {d.id === 'the-blessing' && <p className="prayer">“{d.blessing}”</p>}
        <div className="gallery flex items-center justify-center">
          <button aria-label="Previous photograph" onClick={() => setMoment((moment + 2) % 3)}>
            ←
          </button>
          <div
            role="img"
            aria-label={d.name + ', family moment ' + (moment + 1)}
            style={{ backgroundPosition: d.photo * 25 + '% ' + moment * 50 + '%' }}
          />
          <button aria-label="Next photograph" onClick={() => setMoment((moment + 1) % 3)}>
            →
          </button>
        </div>
        <p>{d.message}</p>
        <p className="signature">{d.parents}</p>
        <div className="divider">✧</div>
        <h2>{dateLabel(d)}</h2>
        <Countdown date={d.date} />
        <div className="note">All times in the Philippines</div>
        <div className="gathering">
          {[d.church + ', ' + d.city, d.reception].map((place, i) => (
            <section key={place}>
              <div className="smallcap">
                {i ? 'Reception' : 'Ceremony'} · {i ? d.meal : dateLabel(d, true)}
              </div>
              <p>{place}</p>
              <a
                target="_blank"
                rel="noreferrer"
                href={
                  'https://www.google.com/maps/dir/?api=1&destination=' +
                  encodeURIComponent(place + ', Philippines')
                }
              >
                Directions to {i ? 'reception' : 'church'} ↗
              </a>
            </section>
          ))}
        </div>
        <h2>Ninongs & Ninangs</h2>
        <p className="family">
          {d.sponsors.map((pair) => (
            <span key={pair}>{pair}</span>
          ))}
        </p>
        <details>
          <summary>What to wear</summary>
          <p>{d.dress}</p>
          {d.palette.map((color) => (
            <span className="swatch" style={{ background: color }} key={color} />
          ))}
        </details>
        {d.id !== 'the-blessing' && <p className="prayer">“{d.blessing}”</p>}
        <form
          id="reply"
          onSubmit={(e) => {
            e.preventDefault()
            setSaved(true)
          }}
          onChange={() => setSaved(false)}
        >
          <div className="divider">✦</div>
          <h2>Will you join us?</h2>
          <p className="note">Sample only. Your reply stays here until you close the invitation.</p>
          <label>
            Your name
            <input
              value={guest}
              onChange={(e) => setGuest(e.target.value)}
              required
              autoComplete="off"
              maxLength={80}
            />
          </label>
          <label>
            RSVP
            <select value={coming} onChange={(e) => attend(e.target.value)}>
              <option value="yes">I’ll be there</option>
              <option value="no">I can’t make it</option>
            </select>
          </label>
          {coming === 'yes' && (
            <label>
              Guests, including you
              <input
                type="number"
                min="1"
                max="6"
                value={count}
                onChange={(e) => setCount(e.target.value)}
                required
              />
            </label>
          )}
          <label>
            Your wishes or prayers for {d.name}
            <textarea
              autoComplete="off"
              value={message}
              onChange={(e) => setMessage(e.target.value)}

              maxLength={600}
            />
          </label>
          <button className="action">{saved ? 'Update sample reply' : 'Preview reply'}</button>
          {saved && (
            <div className="sample-reply" role="status">
              <span className="smallcap">Thank you, {guest}!</span>
              <p>
                {coming === 'yes'
                  ? 'Attending · ' + count + (count === '1' ? ' guest' : ' guests')
                  : 'Celebrating from afar'}
              </p>
              {message && <blockquote>{message}</blockquote>}
              <small>Preview only · You can still edit this reply.</small>
            </div>
          )}
        </form>
        <button className="return" onClick={close}>
          ← Back to garden
        </button>
      </div>
    </article>
  )
}
