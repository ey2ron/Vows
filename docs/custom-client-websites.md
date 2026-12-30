# Create a custom client website

Use one project folder per client under `sites/clients/<category>/<slug>/`. Use the same approach for all six categories. This guide uses **Kent and Marie** as an example. The wedding showroom displays public demos. A client website opens directly into that couple’s experience and can use a completely different Three.js scene.

| Example address | Source | Publish only this folder |
| --- | --- | --- |
| `weddings.chooseforever.ph` | `sites/showrooms/weddings/` | `dist/showrooms/weddings/` |
| `kentandmarie.chooseforever.ph` | `sites/clients/weddings/kentandmarie/` | `dist/clients/weddings/kentandmarie/` |

These addresses illustrate the intended routing. Local builds do not reserve domains or publish anything.

## 1. Agree on the brief

Record the preferred spelling and order of names, date, time zone, venues, itinerary, dress code, design references, key interactions, accessibility needs, approved photos and publication date. Confirm which details can be publicly visible. Keep contact details, guest lists and private approvals outside the site's files.

Choose a unique lowercase hostname label with 1–63 letters, digits or hyphens. Start and end with a letter or digit. Reserve `showroom`, `client`, `landing`, `www` and all six category names. Client slugs must be unique across all categories. Use the same label for the folder, CLI argument and future subdomain. Confirm availability with the hosting setup before promising the address.

## 2. Create the site

From the repo root, create this structure. Use the existing npm installation, Vite configuration, TypeScript base and lockfile. No central client registry is needed.

```text
sites/clients/weddings/kentandmarie/
├── index.html
├── tsconfig.json
├── wedding.config.ts
├── public/
│   └── assets/
└── src/
    ├── main.tsx
    ├── styles.css
    └── scene/
```

The following five files give you a working first page for a layout review. Replace all example content with the approved copy. Add the custom 3D scene after checking this basic build.

### `index.html`

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
    <meta name="robots" content="noindex, nofollow" />
    <title>Kent &amp; Marie · Our wedding</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

### `tsconfig.json`

```json
{
  "extends": "../../../../tsconfig.base.json",
  "include": ["src", "wedding.config.ts"]
}
```

### `wedding.config.ts`

```ts
export const wedding = {
  names: ['Kent', 'Marie'],
  startsAt: '2028-06-18T16:00:00+08:00',
  timeZone: 'Asia/Manila',
  venue: 'Garden Chapel, Tagaytay',
  dressCode: 'Garden formal',
} as const
```

### `src/styles.css`

```css
@import "tailwindcss" source(none);
@source "./";
@source "../../../../../shared";
```

### `src/main.tsx`

```tsx
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { wedding } from '../wedding.config'
import './styles.css'

const date = new Intl.DateTimeFormat('en-PH', {
  timeZone: wedding.timeZone,
  dateStyle: 'full',
  timeStyle: 'short',
}).format(new Date(wedding.startsAt))

function Invitation() {
  return (
    <main className="grid min-h-dvh place-items-center bg-stone-50 px-6 text-center text-stone-900">
      <section className="space-y-5">
        <p className="text-xs uppercase tracking-widest">Join us for the wedding of</p>
        <h1 className="font-serif text-5xl md:text-7xl">{wedding.names.join(' & ')}</h1>
        <time className="block" dateTime={wedding.startsAt}>{date}</time>
        <p>{wedding.venue}</p>
        <p>{wedding.dressCode}</p>
      </section>
    </main>
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode><Invitation /></StrictMode>,
)
```

## 3. Develop independently

Run one command at a time from the repo root. Stop the dev server with Ctrl+C before using the same terminal for another command.

```sh
npm run dev -- client weddings kentandmarie
npm run typecheck -- client weddings kentandmarie
npm run build -- client weddings kentandmarie
npm run preview -- client weddings kentandmarie
```

The default commands without a name select the catalogue. A named build replaces only that site's output folder. Each site is served from the root of its own host, so `/assets/portrait.webp` refers to this wedding's `public/assets/portrait.webp`.

## 4. Build the custom experience

- Keep couple-specific models, textures, photos, fonts, artwork and fallback images in that site's assets. Keep source videos and working Blender files outside the public folder.
- Implement the scene inside `src/scene/`. A React effect can pass a canvas to a scene setup function and return its cleanup function. On cleanup, stop the frame loop, disconnect listeners and observers, and dispose of owned Three.js objects, textures, targets and renderer.
- Put the date, venue, itinerary and RSVP action in readable HTML. Offer a way to skip the intro. Test reduced motion, slow devices and a still cover without WebGL. A failed model download should leave the details accessible.
- Import truly reusable code through `@shared/`. Keep the showroom's sample data, portfolio navigation and inquiry prompts out of the client build. A shared change takes effect for a published wedding only when that wedding is rebuilt and republished.
- The showroom RSVP is a local preview. Leave the live RSVP action out until a real guest workflow is connected. The future Google Sheets flow should keep private credentials server-side and track pending, confirmed and declined responses per wedding. Never embed a guest list, credentials or a private sheet URL in a public build.

## 5. Review and publish

- [ ] Check every name, time zone, date, venue, link, image permission and social preview with the couple.
- [ ] Review a real phone and desktop. Test portrait, landscape, touch, keyboard, reduced motion, no WebGL and slow loading.
- [ ] Run the named build and preview. Check the browser console and network requests. Inspect `dist/clients/weddings/kentandmarie/` for any other client's files.
- [ ] Confirm the RSVP behavior with a synthetic response if enabled. Verify the destination wedding and prevent duplicate submissions.
- [ ] Record approval and retain the last approved build for rollback. Deploy only this wedding's output to the approved hostname.
- [ ] When hosting is configured, route the main domain to the catalogue and approved subdomains to their individual builds. Use HTTPS for both. Unknown hosts should show an unavailable page. Verify the public URL before sharing it.
- [ ] Agree on when to unpublish and remove guest data. A `noindex` tag discourages indexing. Private invitations need access control at the host or application.

See the [project README](../README.md) for the showroom controls, development environment and test commands.
