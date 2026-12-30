import { siteUrl } from '../config/links'
import './brand.css'

export function Brand() {
  return (
    <a className="brand" href={siteUrl()} aria-label="Choose Forever home">
      <svg
        viewBox="0 0 48 42"
        width="48"
        height="42"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinejoin="round"
        strokeLinecap="round"
        aria-hidden="true"
      >
        <path d="M4 15v23h40V15L24 29zM4 38l15-12m25 12L29 26M4 15l7-5v10m33-5-7-5v10" />
        <path d="M24 24Q26 14 21 6M24 21q-1-8 9-12m-9 14q-2-7-9-8M22 10q-7-2-6-8 6 2 6 8Zm3 7q1-8 8-9-1 6-8 9Zm-4 2q-6 1-7-5 5 0 7 5Z" />
        <path
          d="m29 1 .7 2.3L32 4l-2.3.7L29 7l-.7-2.3L26 4l2.3-.7Z"
          fill="currentColor"
          stroke="none"
        />
      </svg>
      <span>
        Choose <em>Forever</em>
      </span>
    </a>
  )
}

export function Arrow({
  direction = 'right',
}: {
  direction?: 'down' | 'right' | 'left' | 'up' | 'diagonal'
}) {
  return (
    <svg
      className={'arrow ' + direction}
      width="21"
      height="21"
      viewBox="0 0 24 24"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.45"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M3 12h18m-7-7 7 7-7 7" />
    </svg>
  )
}
