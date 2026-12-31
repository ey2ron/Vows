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
  const [revealed, reveal] = useState(false)
  const [saved, setSaved] = useState(false)
  const [coming, attend] = useState('yes')
  const [guest, setGuest] = useState('')
  const [message, setMessage] = useState('')
  const [count, setCount] = useState('1')
  const announcement = !!d.weight
  const scroll = (id: string) =>
    document.getElementById(id)?.scrollIntoView({
      behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'instant' : 'smooth',
    })
  return (
    <article style={{ '--stock': d.paper, '--ink': d.ink } as CSSProperties}>
      <div className="demobar flex justify-between items-center">
        <button id="back" onClick={close}>
          ← Back to nursery
        </button>
        <span>{d.title}</span>
        <button onClick={() => scroll('reply')}>{announcement ? 'Write a note' : 'RSVP'} ↓</button>
      </div>
      <header className="cover flex flex-col items-center justify-center text-center">
        <h1 className={printed ? 'sr-only' : ''}>{d.name}</h1>
        {!printed && (
          <>
            <p>{d.sub}</p>
            <p>{dateLabel(d)}</p>
            {announcement && <img src="/assets/luca.webp" alt="Luca asleep in his ivory swaddle" />}
          </>
        )}
        <button className="details" onClick={() => scroll('story')}>
          {announcement ? 'Meet Luca' : 'The celebration'} ↓
        </button>
      </header>
      <div className="letter text-center" id="story">
        <div className="ornament" aria-hidden="true">
          {d.motif}
        </div>
        <div className="smallcap">{d.occasion}</div>
        <h2>{d.id === 'little-star' ? 'Our little secret' : d.sub}</h2>
        {announcement && (
          <figure>
            <img alt="Newborn Luca sleeping in an ivory knit wrap" src="/assets/luca.webp" />
            <figcaption>
              {d.weight} · {d.height} · {dateLabel(d, true)}
            </figcaption>
          </figure>
        )}
        <p>{d.message}</p>
        <p className="signature">{d.from}</p>
        {d.id === 'little-star' && (
          <div className={'secret ' + (revealed ? 'revealed' : '')}>
            {revealed ? (
              <p role="status">
                It’s a girl!
                <br />
                <i>We can’t wait to meet you, little star.</i>
              </p>
            ) : (
              <button onClick={() => reveal(true)}>
                ✦<br />
                Open the secret
              </button>
            )}
          </div>
        )}
        <div className="divider">✦</div>
        <h2>{dateLabel(d)}</h2>
        {!announcement && (
          <>
            <p>{dateLabel(d, true)} · Philippine time</p>
            <Countdown date={d.date} />
          </>
        )}
        <p>
          {d.venue} · {d.city}
        </p>
        {!announcement && (
          <>
            <a
              className="action"
              target="_blank"
              rel="noreferrer"
              href={
                'https://www.google.com/maps/dir/?api=1&destination=' +
                encodeURIComponent(d.venue + ', ' + d.city + ', Philippines')
              }
            >
              Get directions ↗
            </a>
            <details>
              <summary>Gift suggestions</summary>
              <p>{d.gift}</p>
            </details>
          </>
        )}
        <form
          id="reply"
          onSubmit={(e) => {
            e.preventDefault()
            setSaved(true)
          }}
          onChange={() => setSaved(false)}
        >
          <div className="divider">✦</div>
          <h2>{announcement ? 'A note for Luca' : 'Will you join us?'}</h2>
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
          {!announcement && (
            <>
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
            </>
          )}
          <label>
            {d.id === 'a-little-wish' ? 'A wish for the growing family' : 'Your message'}
            <textarea
              autoComplete="off"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              required={announcement}
              maxLength={600}
            />
          </label>
          <button className="action">{saved ? 'Update sample reply' : 'Preview reply'}</button>
          {saved && (
            <div className="sample-reply" role="status">
              <span className="smallcap">Thank you, {guest}!</span>
              {!announcement && (
                <p>
                  {coming === 'yes'
                    ? 'Attending · ' + count + (count === '1' ? ' guest' : ' guests')
                    : 'Celebrating from afar'}
                </p>
              )}
              {message && <blockquote>{message}</blockquote>}
              <small>Preview only · You can still edit this reply.</small>
            </div>
          )}
        </form>
        <button className="return" onClick={close}>
          ← Back to nursery
        </button>
      </div>
    </article>
  )
}
