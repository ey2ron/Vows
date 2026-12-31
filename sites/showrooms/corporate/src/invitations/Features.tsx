import { useEffect, useState } from 'react'
import { type Design, people } from './designs'

export function Clock({ d }: { d: Design }) {
  const [utc, setUtc] = useState(false)
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])
  const start = new Date(d.date + '+08:00')
  const seconds = Math.max(0, Math.floor((+start - now) / 1000))
  const values = [
    Math.floor(seconds / 86400),
    Math.floor(seconds / 3600) % 24,
    Math.floor(seconds / 60) % 60,
    seconds % 60,
  ]
  return (
    <div className="count">
      <button onClick={() => setUtc(!utc)} aria-label="Switch between Philippine time and UTC">
        {start.toLocaleTimeString('en-GB', {
          hour: '2-digit',
          minute: '2-digit',
          timeZone: utc ? 'UTC' : 'Asia/Manila',
        })}{' '}
        {utc ? 'UTC' : 'PHT'} ⇄
      </button>
      {seconds > 0 ? (
        <time dateTime={d.date + '+08:00'}>
          {values.map((n, i) => (
            <span key={i}>
              {String(n).padStart(2, '0')}
              <small>{['days', 'hours', 'min', 'sec'][i]}</small>
            </span>
          ))}
        </time>
      ) : (
        <p>Registration has opened.</p>
      )}
    </div>
  )
}

function Faculty({ studio }: { studio: boolean }) {
  const [person, setPerson] = useState(0)
  const i = person + (studio ? 2 : 0)
  return (
    <section className="faculty">
      <div
        className="headshot"
        role="img"
        aria-label={people[i][0]}
        style={{ backgroundPosition: (person ? '100%' : '0') + ' ' + (studio ? '100%' : '0') }}
      />
      <div>
        <div className="caps">{studio ? 'Your trainers' : 'Featured speakers'}</div>
        <h2>{people[i][0]}</h2>
        <strong>{people[i][1]}</strong>
        <p>{people[i][2]}</p>
        {people.slice(studio ? 2 : 0, studio ? 4 : 2).map(([name], j) => (
          <button aria-pressed={person === j} key={name} onClick={() => setPerson(j)}>
            {name}
          </button>
        ))}
      </div>
    </section>
  )
}

function Orbit() {
  const [angle, setAngle] = useState(-1)
  const labels = ['Anodised aluminium shell', '112 radial vents', 'Polished inner rim']
  return (
    <section className="listening">
      <div className={'speaker ' + (angle < 0 ? 'veiled' : 'revealed')}>
        <img
          src={'/assets/orbit-' + Math.max(0, angle) + '.jpg'}
          alt={angle < 0 ? 'A ring of light in shadow' : labels[angle]}
        />
      </div>
      <div className="caps">Sinta Audio · Private preview</div>
      <h2>{angle < 0 ? 'A new shape for sound.' : labels[angle]}</h2>
      {angle < 0 ? (
        <button className="action" onClick={() => setAngle(0)}>
          Unveil Orbit / 01
        </button>
      ) : (
        <div className="angles">
          {['Form', 'Driver', 'Finish'].map((name, i) => (
            <button key={name} aria-pressed={angle === i} onClick={() => setAngle(i)}>
              {name}
            </button>
          ))}
          <button onClick={() => setAngle(-1)}>Replay</button>
        </div>
      )}
    </section>
  )
}

export function Feature({ d }: { d: Design }) {
  switch (d.id) {
    case 'breakfast':
      return (
        <section className="salon">
          <div className="caps">At the table</div>
          <h2>Bring one question.</h2>
          <p>
            Which decisions would you trust to the next generation today? Over coffee, each guest
            has three minutes to share a turning point in their business.
          </p>
          <p className="signature">Luis Abad, your host</p>
        </section>
      )
    case 'keynote':
      return <Faculty studio={false} />
    case 'workshop':
      return (
        <>
          <section className="skills">
            <div className="caps">Learning objectives</div>
            <h2>By the end of the day</h2>
            {[
              'Interview a customer without leading the answer.',
              'Identify friction in a service journey.',
              'Build a paper prototype and test it with a peer.',
            ].map((s, i) => (
              <p key={s}>
                <span>0{i + 1}</span>
                {s}
              </p>
            ))}
          </section>
          <Faculty studio />
        </>
      )
    case 'unveil':
      return <Orbit />
    case 'legacy':
      return (
        <section className="heritage">
          <div className="caps">A letter from our founder</div>
          <blockquote>
            “Our first workbench seated six. Tonight, I see their children leading studios of their
            own. Thank you for making room at the table for one another.”
          </blockquote>
          <p>Elena de Vera · Chair</p>
          <h2>A shared history</h2>
          {[
            [2002, 'Six makers open Hiraya’s doors in Iloilo.'],
            [2010, 'Our first apprenticeship welcomes 24 students.'],
            [2019, 'The Cebu studio opens with a women-led weaving collective.'],
            [2027, 'We celebrate 25 years and our thousandth graduate.'],
          ].map(([year, line]) => (
            <p key={year} className="year">
              <strong>{year}</strong>
              {line}
            </p>
          ))}
        </section>
      )
  }
}

export function calendar(d: Design) {
  const utc = (s: string) => new Date(s + '+08:00').toISOString().replace(/[:-]|\.000/g, '')
  const start = utc(d.date)
  const data = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Choose Forever//Corporate Demo//EN',
    'BEGIN:VEVENT',
    'UID:' + d.id + '-001@example.invalid',
    'DTSTAMP:' + new Date().toISOString().replace(/[:-]|\.\d{3}/g, ''),
    'DTSTART:' + start,
    'DTEND:' + utc(d.date.slice(0, 11) + d.end),
    'SUMMARY:Sample - ' + d.name,
    'LOCATION:' + d.place + ' - ' + d.city,
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ].join('\r\n')
  return 'data:text/calendar;charset=utf-8,' + encodeURIComponent(data)
}
