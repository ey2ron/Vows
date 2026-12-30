import { useRef, useState, type FormEvent } from 'react'
import { art, type Design } from './designs'

function jumpTo(id: string) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  document
    .getElementById(id)
    ?.scrollIntoView({ block: 'start', behavior: reduced ? 'instant' : 'smooth' })
}

interface InvitationProps {
  design: Design
  printed: boolean
  close: () => void
}

export function Invitation({ design, printed, close }: InvitationProps) {
  const {
    title,
    id,
    a,
    b,
    day,
    date,
    place,
    venue,
    note,
    time,
    after,
    dinner,
    occasion,
    dress,
    by,
  } = design
  return (
    <>
      <nav className="demobar flex items-center justify-between">
        <button id="back" onClick={close}>
          ← <span>Back to venue</span>
        </button>
        <strong id="demoLabel">{title}</strong>
        <button id="goRSVP" onClick={() => jumpTo('reply')}>
          RSVP <span>↓</span>
        </button>
      </nav>
      <article id="site" className={id}>
        <div className="cover">
          <div className="micro kicker">The wedding of</div>
          {!printed && <div aria-hidden="true" dangerouslySetInnerHTML={{ __html: art(id) }} />}
          <h1 className={printed ? 'sr' : undefined}>{`${a} & ${b}`}</h1>
          <p className="date-line">{`${day}, ${date}`}</p>
          <p className="micro location">{place}</p>
          <button className="down" id="details" onClick={() => jumpTo('plan')}>
            Our wedding day ↓
          </button>
        </div>
        <div id="plan" className="events relative flex flex-col items-center">
          <p className="micro">{place}</p>
          <h2>{venue}</h2>
          <p className="copy">{note}</p>
          <div className="times w-full">
            {[time, after, dinner].map((when, i) => (
              <div key={when}>
                <small className="micro">{when}</small>
                {occasion[i]}
              </div>
            ))}
          </div>
          <p className="micro">Dress code &nbsp; · &nbsp; {dress}</p>
        </div>
        <div id="reply" className="reply relative flex flex-col items-center">
          <p className="micro">Kindly respond by {by}</p>
          <h2>Will you join us?</h2>
          <SampleReply />
          <p className="scope">Sample invitation. Your reply stays on this screen.</p>
          <button id="returnToVenue" onClick={close}>
            ← Return to the venue
          </button>
        </div>
      </article>
    </>
  )
}

function SampleReply() {
  const [attendance, setAttendance] = useState('')
  const [response, setResponse] = useState('')
  const guest = useRef<HTMLInputElement>(null)
  const edit = useRef<HTMLButtonElement>(null)

  function preview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const name = guest.current?.value.trim()
    if (!name) {
      guest.current?.focus()
      return
    }
    const two = new FormData(event.currentTarget).get('total') === '2'
    const message =
      attendance === 'no'
        ? 'We’ll miss you on the day.'
        : two
          ? 'We can’t wait to see you both!'
          : 'We can’t wait to celebrate with you!'
    setResponse(`Thank you, ${name}. ${message}`)
    requestAnimationFrame(() => edit.current?.focus({ preventScroll: true }))
  }

  return (
    <>
      <form id="form" autoComplete="off" onSubmit={preview} hidden={!!response}>
        <label htmlFor="guest">Your name</label>
        <input
          ref={guest}
          id="guest"
          required
          maxLength={60}
          placeholder="Enter a sample name"
          pattern=".*[^ ].*"
        />
        <label htmlFor="attendance">Attendance</label>
        <select
          id="attendance"
          required
          value={attendance}
          onChange={(event) => setAttendance(event.target.value)}
        >
          <option value="">Choose a response</option>
          <option value="yes">Joyfully accept</option>
          <option value="no">Regretfully decline</option>
        </select>
        <div id="party" hidden={attendance !== 'yes'}>
          <label htmlFor="total">Party size</label>
          <select id="total" name="total">
            <option value="1">Just me</option>
            <option value="2">Me and a guest</option>
          </select>
        </div>
        <button type="submit" className="action">
          Preview RSVP <i>↗</i>
        </button>
      </form>
      <div className="thanks" id="thanks" hidden={!response}>
        <p id="response" role="status" className="copy">
          {response}
        </p>
        <button
          ref={edit}
          className="action"
          id="change"
          onClick={() => {
            setResponse('')
            requestAnimationFrame(() => guest.current?.focus())
          }}
        >
          Edit response
        </button>
      </div>
    </>
  )
}
