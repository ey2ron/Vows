# Choose Forever

A digital invitation catalogue and six independent showrooms built with Vite, React, TypeScript and Tailwind. **Vows** is the live Three.js wedding collection. Birthdays, Debut, Baptism, Baby and Corporate have their own coming soon pages. No guest data is saved or sent.

[Create a client website](docs/custom-client-websites.md) · [Hosting guide](docs/hosting.md) · [Artwork and prompts](docs/artwork.md)

## Start locally

Use Node.js 22.12 or newer and npm. From the repository root, install locked dependencies with `npm ci`, then run `npm run dev:all`. Open [the catalogue](http://localhost:5173/) and follow any link. Ctrl+C stops the servers. The fixed ports below must be available.

| Target | Development | Build preview |
| --- | --- | --- |
| landing (default) | 5173 | 4173 |
| showroom weddings | 5174 | 4174 |
| showroom birthdays | 5175 | 4175 |
| showroom debut | 5176 | 4176 |
| showroom baptism | 5177 | 4177 |
| showroom baby | 5178 | 4178 |
| showroom corporate | 5179 | 4179 |
| client &lt;category&gt; &lt;slug&gt; | 5180 | 4180 |

## Commands

```sh
npm run dev
npm run dev -- showroom weddings
npm run build -- showroom debut
npm run preview -- showroom debut
npm run typecheck -- client weddings kentandmarie
```

Each command works with any one target. Single-site commands serve or build only the selected site. Start both ends of a cross-site link or use the all-site commands. A client's directory must exist before using its name. The legacy arguments `showroom` and `kentandmarie` still select the wedding showroom and that wedding client respectively. No arguments now select the catalogue.

- `npm run typecheck:all` checks all seven public TypeScript projects.
- `npm run build:all` checks and builds each public site separately. Client builds stay untouched.
- `npm run preview:all` serves those builds starting at [localhost:4173](http://localhost:4173/).
- `npm test` checks test types, resolves targets and builds a disposable client from the guide.
- After building, stop preview servers and run `npm run test:e2e`. Playwright starts its own servers. Windows uses installed Edge. Elsewhere install Chromium with `npx playwright install chromium`. Set `BROWSER_CHANNEL` to choose an installed browser channel. For a development run, stop dev servers first and set `TEST_DEV=1`.

## Project layout

| Location | Purpose |
| --- | --- |
| `sites/landing/` | Catalogue with responsive WebP thumbnails and hero |
| `sites/showrooms/<category>/` | Each public showroom owns its HTML, source and public assets |
| `sites/clients/<category>/<slug>/` | One independent client delivery |
| `templates/<category>/` | Starting designs for future client work |
| `shared/` | Components, fonts, category metadata and reusable utilities via `@shared/` |
| `scripts/` and `vite.config.mjs` | Site selection, separate caches, serving and builds |
| `dist/` | Generated site directories mirroring the structure under `sites/` |

To launch a collection, replace its teaser entry point, keep scene assets in its own project, update its title and description, and remove the teaser's `noindex` tag. Update availability in `shared/config/collections.json`, adjust the browser tests for the new experience and rebuild the catalogue. Use the same registry to add a category with a unique hostname and development port, plus matching thumbnail sizes and a site directory. Keep the port mapping, client reservation rules and tests in sync.

## Explore Vows

- Select **Click to peel** (**Tap to peel** on touchscreens), scroll down once or swipe up to open the envelope and reach the chapel entrance. A new gesture interrupts the animation. Scroll or drag to explore, or use the keyboard arrow keys to move between stops. Scroll forward from **Nocturne** to snap to **How to inquire**.
- Jump to a design with **Invitations**. Select the paper or the **click to open** or **tap to open** cue to see the itinerary, dress code and sample RSVP. **Back to venue**, Escape and browser Back return to the previous viewpoint.
- Append `#collection`, `#chapel`, `#grove` or `#night` to start at a card. The Vows wordmark returns to the envelope. Choose **All collections** from the Invitations menu to return to the main catalogue.
- Reduced motion skips the animated zoom and freezes ambient motion. Devices without WebGL 2 use responsive photographs of all six stops. The demos still work.

### Editing Vows

Paths below are relative to `sites/showrooms/weddings/`.

The source is the **Wax and Paper** version of the Petal Edition project. React and TypeScript own the controls, content and preview form. Native Three.js 0.180.0 renders the original venue. There is no separate precompiled player to maintain.

- `src/invitations/designs.ts` supplies the three sample couples and artwork to both the paper shader and the HTML fallback. Keep the printed initials, dates, text and still images in sync. The scene uses three specific stands, camera positions and color palettes. Adding a fourth sample requires matching scene and navigation work.
- `src/animations/tour.ts` coordinates gestures, transitions, history, focus and the fallback. It moves one live canvas into the demo cover and back. `src/scene/` holds the original geometry, shader, camera, lighting, drape, seal, garden and petal modules.
- `src/styles/` combines Tailwind utilities with the original responsive styling. The showroom skips Tailwind Preflight to preserve the original type, buttons and dialog. Keep the SVG artwork locally authored.
- `public/assets/` contains the exported chapel, sky, six sets of responsive stills, fonts and license notices. If visuals change, review the phone, standard and wide fallback views.

### Optional venue export

Normal development needs neither Blender nor the original OneDrive folder. The exported model is already included. To regenerate it with Blender 5.3, use the matching **Petal Edition** source file. This command overwrites `sites/showrooms/weddings/public/assets/chapel.js`. Run it only when intentionally updating the venue.

```powershell
blender -b "C:\Users\aaron\OneDrive\Documents\ChatGPT\Wedding\Petal Edition\Vows in the Sky.blend" -P tools/export_venue.py
```

The original source archive, videos and Blender projects remain outside this repository. Production hosting, live bookings, custom domains and Google Sheets integration are future work.
