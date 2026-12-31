export interface Design {
  id: 'breakfast' | 'keynote' | 'workshop' | 'unveil' | 'legacy'
  title: string
  name: string
  occasion: string
  brand: string
  stock: string
  ink: string
  accent: string
  // Centre of the stationery and bearing in metres and radians.
  mount: [number, number, number, number]
  date: string
  end: string
  place: string
  city: string
  arrival: string
  intro: string
  dress: string
  contact: string
  action: string
  question: string
  options: string[]
  agenda: [string, string, string][]
}
export const guest = 'Alex Rivera'
export const designs: Design[] = [
  {
    id: 'breakfast',
    title: 'Breakfast',
    name: 'First Light',
    occasion: 'Executive breakfast',
    brand: 'Amihan Capital',
    stock: '#fff4df',
    ink: '#14383b',
    accent: '#906328',
    mount: [-2.35, 1.298, 8.35, 0.43],
    date: '2027-03-18T07:30',
    end: '10:00',
    place: 'The Peninsula Manila',
    city: 'Makati',
    arrival:
      'Enter from Ayala Avenue. Collect your name card at the lobby desk, then join table 04 in the sunlit lounge.',
    intro:
      'Before the markets open, join twelve founders for coffee and a conversation about passing a family business to its next generation.',
    dress: 'Business casual. Jackets are optional.',
    contact: 'Celia Ramos',
    action: 'Confirm attendance',
    question: 'Choose a breakfast table',
    options: ['Family enterprises', 'New markets', 'Patient capital'],
    agenda: [
      [
        '07:30',
        'Coffee & introductions',
        'Meet your table host over Benguet pour-over and warm pandesal.',
      ],
      ['08:00', 'Breakfast is served', 'A plated Filipino breakfast with fruit from nearby farms.'],
      [
        '08:30',
        'The second generation',
        'Amihan partner Luis Abad hosts a confidential conversation on succession.',
      ],
      ['09:15', 'One more cup', 'Exchange introductions on the terrace before a 10 AM close.'],
    ],
  },
  {
    id: 'keynote',
    title: 'Keynote',
    name: 'Next Current',
    occasion: 'Leadership summit',
    brand: 'Tideway Group',
    stock: '#052f36',
    ink: '#e9fff9',
    accent: '#67edcf',
    mount: [1.6, 1.32, 3.5, -0.43],
    date: '2027-06-24T09:00',
    end: '17:00',
    place: 'SMX Convention Center Manila',
    city: 'Pasay',
    arrival:
      'Use the Mall of Asia side entrance. Follow the teal signs to the delegate desk at the ground floor lobby from 8 AM.',
    intro:
      'Who will build the next Philippine growth corridor? Hear two different answers from the people connecting ports, towns and small businesses.',
    dress: 'Business attire. Wear your delegate pass during all sessions.',
    contact: 'Nico Co',
    action: 'Register as a delegate',
    question: 'Reserve a roundtable',
    options: ['Port cities', 'Inclusive finance', 'Clean energy'],
    agenda: [
      [
        '09:00',
        'Opening keynote',
        'Mara Villon on the small suppliers behind large infrastructure projects.',
      ],
      [
        '10:15',
        'Capital across islands',
        'TomÃ¡s Legaspi maps the cost of moving products from Cebu to Mindanao.',
      ],
      [
        '11:30',
        'Leadership panel',
        'Both speakers take questions from three regional founders. Lunch follows.',
      ],
      [
        '13:30',
        'Delegate roundtables',
        'Join the working group on your pass for a facilitated discussion.',
      ],
      [
        '15:30',
        'The closing debate',
        'The panel considers competing investment proposals, followed by networking.',
      ],
    ],
  },
  {
    id: 'workshop',
    title: 'Workshop',
    name: 'Field Notes',
    occasion: 'Service design workshop',
    brand: 'Bukas Studio',
    stock: '#f0f1e3',
    ink: '#123d39',
    accent: '#994327',
    mount: [-4.15, 1.105, -4.45, 0.62],
    date: '2027-08-12T08:30',
    end: '16:30',
    place: 'Cebu IT Park',
    city: 'Cebu City',
    arrival:
      'Meet at the Garden Bloc entrance by 8:30 AM. A studio host will guide you to the glass meeting room. Bring your laptop.',
    intro:
      'Spend a day redesigning an everyday service in Cebu. Work in groups of four and take home a prototype you can test with your team.',
    dress: 'Comfortable clothes and walking shoes for fieldwork.',
    contact: 'Lira Tan',
    action: 'Confirm my studio seat',
    question: 'Select an afternoon lab',
    options: ['01 / Journey mapping', '02 / Paper prototypes', '03 / Usability interviews'],
    agenda: [
      ['08:30', 'Studio check-in', 'Pick up a field notebook, name tag and a local service brief.'],
      ['09:00', 'Observe in pairs', 'Learn how to write a neutral research question with Pia.'],
      [
        '10:30',
        'Map the moments',
        'Turn your notes into a customer journey with IÃ±igo. Lunch at noon.',
      ],
      [
        '13:00',
        'Choose a practical lab',
        'Map handoffs, build a paper interface or practice a usability interview.',
      ],
      [
        '15:30',
        'Critique circle',
        'Test an idea with another group and record your next experiment.',
      ],
    ],
  },
  {
    id: 'unveil',
    title: 'Unveil',
    name: 'Orbit / 01',
    occasion: 'Private product launch',
    brand: 'Sinta Audio',
    stock: '#14191e',
    ink: '#f2f5f8',
    accent: '#accfed',
    mount: [4.35, 1.24, -4.95, -0.7],
    date: '2027-10-15T18:00',
    end: '21:00',
    place: 'The Fifth at Rockwell',
    city: 'Makati',
    arrival:
      'Enter Power Plant Mall through the driveway on Rockwell Drive. Take the lift to level five and show your VIP pass.',
    intro:
      'One unbroken loop of sound. Hear our first spatial speaker at a private listening session with the engineers who shaped it.',
    dress: 'Smart casual. Please leave recording devices in your bag until the reveal.',
    contact: 'Emil Yap',
    action: 'Reserve VIP access',
    question: 'Book a listening room',
    options: ['19:00 / Studio A', '19:30 / Studio B', '20:00 / Studio A'],
    agenda: [
      ['18:00', 'Gallery opens', 'Drinks and early access to material studies.'],
      [
        '18:30',
        'First listening',
        'Lights down for the unveiling and a live acoustic demonstration.',
      ],
      [
        '19:00',
        'Private demonstrations',
        'Bring your pass to the studio indicated on your reservation.',
      ],
      ['20:30', 'Engineer Q&A', 'Discuss the ring driver with Sintaâ€™s acoustic design team.'],
    ],
  },
  {
    id: 'legacy',
    title: 'Legacy',
    name: 'Silver Jubilee',
    occasion: '25th anniversary gala',
    brand: 'Hiraya Holdings',
    stock: '#062627',
    ink: '#ffedce',
    accent: '#edbe72',
    mount: [0, 1.985, -8.15, 0.05],
    date: '2027-11-27T18:00',
    end: '23:00',
    place: 'Grand Hyatt Manila',
    city: 'Taguig',
    arrival:
      'Arrive via the 8th Avenue entrance in Bonifacio Global City. The ballroom concierge will escort you to table 12, seat B.',
    intro:
      'Twenty-five years ago we opened a single workshop in Iloilo. Tonight we welcome back the people who turned that small beginning into a national craft industry.',
    dress: 'Black tie or formal Filipiniana. Barong Tagalog is welcome.',
    contact: 'Bea Sison',
    action: 'Send sample RSVP',
    question: 'Your party',
    options: ['One seat Â· 12B', 'Two seats Â· 12B and 12C'],
    agenda: [
      ['18:00', 'Champagne reception', 'See the archive exhibition and meet the founding team.'],
      [
        '19:00',
        'A toast to twenty-five',
        'Welcome by founder Elena de Vera, followed by a four-course dinner.',
      ],
      [
        '20:15',
        'The Hiraya honours',
        'Recognising our original makers, community partners and artisan of the year.',
      ],
      ['21:00', 'The anniversary ball', 'The first dance opens the floor until 11 PM.'],
    ],
  },
]
export const people = [
  [
    'Mara Villon',
    'CEO, Dalisay Freight',
    'Mara built a cold-chain cooperative linking Panay growers with city markets. She now leads a network of forty depots.',
  ],
  [
    'TomÃ¡s Legaspi',
    'Chair, Habagat Ventures',
    'An economist from Davao, TomÃ¡s has spent two decades financing transport links for island businesses.',
  ],
  [
    'Pia Ledesma',
    'Research lead',
    'Pia trains public service teams in observation, interviewing and mapping the parts of a service that visitors rarely see.',
  ],
  [
    'IÃ±igo Flores',
    'Design director',
    'IÃ±igo brings an architectâ€™s eye to rapid models. He teaches teams how to test a difficult idea with paper and tape.',
  ],
]
export const dateLabel = (d: Design) =>
  new Date(d.date + '+08:00').toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Manila',
  })
