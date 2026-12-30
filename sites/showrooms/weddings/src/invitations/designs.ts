export type DesignId = 'chapel' | 'grove' | 'night'

export interface Design {
  id: DesignId
  title: string
  a: string
  b: string
  date: string
  day: string
  venue: string
  place: string
  time: string
  after: string
  dinner: string
  feature: string
  occasion: [string, string, string]
  note: string
  dress: string
  by: string
}

export const designs: Design[] = [
  {
    id: 'chapel',
    title: 'The Chapel',
    a: 'Isla',
    b: 'Theo',
    date: '18 June 2028',
    day: 'Sunday',
    venue: 'Bellavista Chapel',
    place: 'Lake Como, Italy',
    time: '4:00 PM',
    after: '5:30 PM',
    dinner: '7:00 PM',
    feature: 'A chapel drawn in fine lines, a handwritten signature and a touch of burgundy.',
    occasion: ['Vows in the chapel', 'Aperitivo on the terrace', 'Dinner by the lake'],
    note: 'We’ll exchange our vows above the water, then celebrate with dinner under the stars.',
    dress: 'Black tie',
    by: '1 May',
  },
  {
    id: 'grove',
    title: 'Olive Grove',
    a: 'Clara',
    b: 'Julian',
    date: '9 September 2028',
    day: 'Saturday',
    venue: 'Villa Oliva',
    place: 'Tuscany, Italy',
    time: '3:30 PM',
    after: '5:00 PM',
    dinner: '6:30 PM',
    feature: 'Olive branches frame an intimate garden wedding in soft sage and warm ivory.',
    occasion: ['Ceremony in the grove', 'Drinks in the courtyard', 'A long-table supper'],
    note: 'Join us beneath the olive trees for an afternoon of promises, good food and dancing.',
    dress: 'Garden formal',
    by: '15 July',
  },
  {
    id: 'night',
    title: 'Nocturne',
    a: 'Luna',
    b: 'Elias',
    date: '16 December 2028',
    day: 'Saturday',
    venue: 'The Meridian',
    place: 'Paris, France',
    time: '5:00 PM',
    after: '6:00 PM',
    dinner: '8:00 PM',
    feature: 'A golden crescent and a night sky set the tone for a candlelit celebration.',
    occasion: ['Vows by candlelight', 'Champagne in the salon', 'Dinner and dancing'],
    note: 'As the winter lights come on across the city, we’ll say our vows and celebrate until midnight.',
    dress: 'Evening attire',
    by: '1 November',
  },
]

// Only static, locally authored SVG is used by both the print shader and the still cover.
export function art(id: DesignId) {
  const group = (n: number, f: (i: number) => string) =>
    Array.from({ length: n }, (_, i) => f(i)).join('')
  const svg = (body: string) =>
    '<svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 200" fill="none" stroke="currentColor" stroke-width="1.08" stroke-linejoin="round" stroke-linecap="round">' +
    body +
    '</svg>'
  const star = (x: number, y: number, r: number) =>
    '<path transform="translate(' +
    x +
    ' ' +
    y +
    ') scale(' +
    r / 12 +
    ')" d="M0-12Q.6-.9 8 0Q.6.8 0 12Q-.6.8-8 0Q-.6-.9 0-12" fill="currentColor"/>'
  if (id === 'chapel') {
    let spire = (x: number, y: number, h: number) =>
      `<g transform="translate(${x} ${y}) scale(${h / 98})"><path d="M0 98V27M0 0Q-5 21-7 37Q-13 60-8 73Q0 92 9 73Q12 59 8 45Q6 23 0 0Z"/>${group(17, (i) => '<path stroke-width=".84" d="M0 ' + (28 + 3.1 * i) + 'l' + (3 + 4 * Math.sin(i * 0.18)) + ' -8M-1 ' + (31 + 3 * i) + 'l-' + (2 + 4 * Math.sin(i * 0.18)) + ' -9"/>')}</g>`
    return svg(`
 <path d="M15 173H345M36 177h78M246 177h64M61 181h42M266 182h29M111 170v-65l69-36 69 36v65M104 104l76-40 76 40-2 4-74-38-74 38z M119 112h122l-61-32z M121 115h118m-117 5h116M116 170h128M109 174h142M104 179h152M99 184h162M94 189h172"/>
 <circle cx="180" cy="99" r="8"/><circle cx="180" cy="99" r="5"/><path d="M161 73V35H199V73M157 35h46l-23-19zM162 39h36M166 68V42h4v25M190 67V42h4v27M174 65V51a6 6 0 0 1 12 0V65M180 16V4M175 9h10M180 49v4l-3 5h6l-3-5"/>
 <path d="M157 170v-23a23 23 0 0 1 46 0v23M163 170v-23a17 17 0 0 1 34 0v23M165 170v-22h30v22M180 148v22M165 148l5 -10 10 10v-16M180 148l12-11"/>
 ${group(4, (i) => `<g transform="translate(${[117, 141, 208, 232][i]} 120)"><path d="M-3 0h14l-2 4H-1zM0 4h8v41H0zM-2 45h12v5H-2zM2 4v41M5 4v41"/></g>`)}
 ${group(7, (i) => '<path d="M' + (166 + 4 * i) + ' 150v19" opacity=".55"/>')}
 ${group(2, (i) => `<g transform="${i ? 'translate(360) scale(-1 1)' : ''}"><path d="M111 108l-27 17 2 2 25-14M89 127v45M95 161v-22a5 5 0 0 1 10 0v22zM96 145h8M100 138v22"/>${spire(69, 56, 117)}${spire(45, 92, 81)}${spire(25, 130, 43)}<path d="M81 172q-11-11-16-3-8-18-16-4-9-9-16 5-8-6-14 1"/></g>`)}
 <path d="M133 92l47-23 47 23M116 187H245M3 173h7m340 0h7"/>`)
  }
  if (id === 'grove') {
    let branch = (
      sg: number,
    ) => `<g transform="${sg ? 'translate(360 0) scale(-1 1)' : ''}"><path d="M214 186C112 169 65 125 79 45Q86 23 108 14M185 183C129 175 76 148 59 106"/>
   ${group(16, (i) => {
     let a = i / 15,
       x = 186 - 124 * Math.sin(a * 1.97) + 24 * a * a * 1.23,
       y = 180 - 154 * Math.pow(a, 1.5)
     return `<g transform="translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${-68 + a * 93 + (i % 2 ? 30 : -37)}) scale(${0.82 - 0.21 * a})"><path fill="currentColor" fill-opacity=".12" d="M0 0Q-16-20 1-52Q16-21 0 0Z"/><path d="M0 2Q4-23 1-50M0-13l-5-9M2-17l4-8M1-26l-4-7"/>${i % 4 == 0 ? '<ellipse cx="7" cy="-4" rx="5" ry="8" fill="currentColor"/><path stroke="#e8eadb" d="M5-6l1-2"/>' : ''}</g>`
   })}
  </g>`
    return svg(
      branch(0) +
        branch(1) +
        `<g transform="translate(180 95)"><circle r="44" stroke-width=".6"/><circle r="40" stroke-width=".6"/><text stroke="none" fill="currentColor" x="-24" y="8" font-family="Script" font-size="38">C</text><text stroke="none" fill="currentColor" x="0" y="18" font-family="Script" font-size="36">J</text></g>` +
        star(180, 25, 9),
    )
  }
  return svg(
    `<circle cx="180" cy="100" r="78" stroke-width=".65" stroke-dasharray="1 5"/><ellipse cx="180" cy="100" rx="128" ry="45" transform="rotate(-22 180 100)" stroke-width=".65"/><path fill="currentColor" fill-opacity=".68" d="M205 42A62 62 0 1 0 236 132A56 56 0 0 1 205 42Z"/>${star(200, 81, 24)}${star(217, 94, 9)}${star(142, 37, 10)}${star(313, 62, 8)}${star(62, 119, 9)}${group(60, (i) => '<circle cx="' + (25 + ((i * 147) % 312)) + '" cy="' + (15 + ((i * 83) % 170)) + '" fill="currentColor" stroke="none" r="' + (0.36 + (i % 4) * 0.26) + '"/>')}`,
  )
}
