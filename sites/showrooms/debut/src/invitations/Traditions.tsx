import { useState } from 'react'
import { designs, type Design } from './designs'

const gents =
  'Paolo Luis Diego Joaquin Enzo Andrei Miguel Seb Miko Carlo Javi Gab Rafael Nico Anton Ramon Iñigo Marco'.split(
    ' ',
  )
const friends =
  'Bea Iya Katrina Dani Trisha Camille Nikki Angel Cheska Sam Ysa Andrea Bianca Ria Ines Kaye Faith Alyssa'.split(
    ' ',
  )
const kin =
  'Tita_Lorna Tito_Edgar Ninang_Jo Ninong_Ben Ate_Lia Tita_Cathy Tito_Noel Tita_Joy Ninang_Grace Ninong_Romy Kuya_Alex Tita_Beth Tito_Allan Ate_Lara Ninang_Pia Kuya_Jules Lolo_Jose Lola_Ester'.split(
    ' ',
  )
const families =
  'Garcia Bautista Ramos Cabral Aquino Tan Abad Lim Castillo Soriano Cruz Sy Flores Santiago Gonzales Mercado Navarro Salazar'.split(
    ' ',
  )
const songs = [
  [
    'Roses',
    'Eighteen dances',
    'One rose and one turn on the dance floor with each of the men who helped raise me.',
  ],
  [
    'Candles',
    'Eighteen wishes',
    'Please light a candle and share a wish for the woman I’m learning to be.',
  ],
  [
    'Treasures',
    'Eighteen keepsakes',
    'Bring a small reminder of us and tell the story behind your gift.',
  ],
  [
    'Blue Bills',
    'Eighteen beginnings',
    'My godparents and relatives will share a blue bill and advice for my first year of college.',
  ],
]
export function traditions(d: Design) {
  return songs.slice(0, d.id === 'scarlet' || d.id === 'midnight-rose' ? 4 : 3)
}
function participant(d: Design, group: number, i: number) {
  const k = designs.indexOf(d)
  if (!group && i === 0)
    return [
      'Papa Ramon Reyes',
      'Dad Martin Villanueva',
      'Papa Luis de Leon',
      'Tatay Ariel Mendoza',
      'Dad Gabriel Santos',
    ][k]
  if (!group && i === 17)
    return [
      'Kuya Rafael Reyes',
      'Lolo Nestor Cruz',
      'Lolo Manuel de Leon',
      'Kuya Nico Mendoza',
      'Kuya Eli Santos',
    ][k]
  if (group === 1 && i === 0)
    return [
      'Lola Mila Reyes',
      'Ate Nina Villanueva',
      'Mama Carmen de Leon',
      'Mama Ana Mendoza',
      'Mama Celia Santos',
    ][k]
  const a = group === 0 ? gents : group === 1 ? friends : group === 2 ? kin : [...kin].reverse()
  return a[(i + k * 5) % 18].replace('_', ' ') + ' ' + families[(i + group * 5 + 7 * k) % 18]
}

// Points in four connected arcs. Every star remains a keyboard button.
const stars = [
  [6, 24],
  [22, 12],
  [41, 25],
  [56, 12],
  [74, 19],
  [92, 10],
  [88, 39],
  [72, 48],
  [59, 39],
  [44, 56],
  [28, 41],
  [9, 54],
  [13, 83],
  [30, 72],
  [46, 90],
  [62, 70],
  [78, 81],
  [93, 68],
]
export function Traditions({ d }: { d: Design }) {
  const [group, setGroup] = useState(0)
  const [active, setActive] = useState(0)
  const sections = traditions(d)
  const [, heading, body] = sections[group]
  const style = designs.indexOf(d)
  return (
    <section className="honors">
      <div className="traditionTabs flex justify-center flex-wrap">
        {sections.map(([label], i) => (
          <button
            key={label}
            aria-pressed={group === i}
            onClick={() => {
              setGroup(i)
              setActive(0)
            }}
          >
            18 {label}
          </button>
        ))}
      </div>
      <h2>{heading}</h2>
      <p>{body}</p>
      <div className="dedication" aria-live="polite">
        <button aria-label="Previous participant" onClick={() => setActive((active + 17) % 18)}>
          ←
        </button>
        <div>
          <small>
            {['Dance', 'Wish', 'Gift', 'Blessing'][group]} {String(active + 1).padStart(2, '0')}
          </small>
          <strong>{participant(d, group, active)}</strong>
        </div>
        <button aria-label="Next participant" onClick={() => setActive((active + 1) % 18)}>
          →
        </button>
      </div>
      <div className="eighteen">
        {style === 3 && (
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            <polyline
              fill="none"
              stroke="currentColor"
              strokeWidth=".3"
              points={stars.map((p) => p.join(',')).join(' ')}
            />
          </svg>
        )}
        {Array.from({ length: 18 }, (_, i) => (
          <button
            key={i}
            style={style === 3 ? { left: stars[i][0] + '%', top: stars[i][1] + '%' } : undefined}
            title={participant(d, group, i)}
            aria-label={String(i + 1) + ' ' + participant(d, group, i)}
            aria-pressed={active === i}
            onClick={() => setActive(i)}
          >
            {['❧', String(i + 1).padStart(2, '0'), '♦', '✦', '◆'][style]}
          </button>
        ))}
      </div>
    </section>
  )
}
