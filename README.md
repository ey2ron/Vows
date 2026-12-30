# Vows

Vows is a Three.js portfolio for online wedding invitations. Open the envelope, travel through the chapel and try **The Chapel**, **Olive Grove** or **Nocturne**. The last stop explains how to inquire. Sample RSVP replies live only in the open demo. The site sends no messages and stores no guest data.

**[Create a custom client website](docs/custom-client-websites.md)** covers wedding folders, code, assets, testing and future subdomains.

## Run the showroom

Use Node.js 22.12 or newer with npm. Run these commands from the repository root. Use `npm ci` for a clean install from the lockfile.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. The default is `http://localhost:5173/`. A web server is required. All venue media, graphics and fonts come from this project.

| Command | Result |
| --- | --- |
| `npm run typecheck` | Check the showroom TypeScript |
| `npm run build` | Type-check and build only the showroom into `dist/showroom/` |
| `npm run preview` | Serve the last production build, normally at `http://localhost:4173/` |
| `npm test` | Validate site selection and build an isolated test wedding |
| `npm run test:e2e` | Exercise the built showroom in a headless browser |

Build before running the browser tests. On Windows the tests use installed Microsoft Edge. On other systems install Playwright Chromium with `npx playwright install chromium`. Set `BROWSER_CHANNEL` to select an installed channel. Set `TEST_DEV=1` to run the suite against the development server instead. Tests start and close their own local server.

## Explore the collection

- Select **Click to peel** (**Tap to peel** on touchscreens), scroll down once or swipe up to open the envelope and reach the chapel entrance. A new gesture interrupts the animation. Scroll or drag to explore, or use the keyboard arrow keys to move between stops. Scroll forward from **Nocturne** to snap to **How to inquire**.
- Jump to a design with **Invitations**. Select the paper or the **click to open** or **tap to open** cue to see the itinerary, dress code and sample RSVP. **Back to venue**, Escape and browser Back return to the previous viewpoint.
- Append `#collection`, `#chapel`, `#grove` or `#night` to start at a card. The Vows wordmark returns to the envelope.
- Reduced motion skips the animated zoom and freezes ambient motion. Devices without WebGL 2 use responsive photographs of all six stops. The demos still work.

## Project layout

| Location | Responsibility |
| --- | --- |
| `sites/showroom/` | Main portfolio, independent of future wedding sites |
| `sites/weddings/<slug>/` | One client-owned experience per directory |
| `shared/` | Reusable components or Three.js helpers, imported through `@shared/` |
| `templates/` | Reserved for reusable starting designs |
| `scripts/` and `vite.config.mjs` | Site selection, TypeScript checks, Vite, React and Tailwind CSS |
| `tools/` | Optional Blender export script, excluded from the web build |
| `dist/<site>/` | Generated static files for just that hostname |

## Editing the showroom

The source is the **Wax and Paper** version of the Petal Edition project. React and TypeScript own the controls, content and preview form. Native Three.js 0.180.0 renders the original venue. There is no separate precompiled player to maintain.

- `src/invitations/designs.ts` supplies the three sample couples and artwork to both the paper shader and the HTML fallback. Keep the printed initials, dates, text and still images in sync. The scene uses three specific stands, camera positions and color palettes. Adding a fourth sample requires matching scene and navigation work.
- `src/animations/tour.ts` coordinates gestures, transitions, history, focus and the fallback. It moves one live canvas into the demo cover and back. `src/scene/` holds the original geometry, shader, camera, lighting, drape, seal, garden and petal modules.
- `src/styles/` combines Tailwind utilities with the original responsive styling. The showroom skips Tailwind Preflight to preserve the original type, buttons and dialog. Keep the SVG artwork locally authored.
- `public/assets/` contains the exported chapel, sky, six sets of responsive stills, fonts and license notices. If visuals change, review the phone, standard and wide fallback views.

### Optional venue export

Normal development needs neither Blender nor the original OneDrive folder. The exported model is already included. To regenerate it with Blender 5.3, use the matching **Petal Edition** source file. This command overwrites `sites/showroom/public/assets/chapel.js`. Run it only when intentionally updating the venue.

```powershell
blender -b "C:\Users\aaron\OneDrive\Documents\ChatGPT\Wedding\Petal Edition\Vows in the Sky.blend" -P tools/export_venue.py
```

The original source archive, videos and Blender projects remain outside this repository. Production hosting, live bookings, custom domains and Google Sheets integration are future work.
