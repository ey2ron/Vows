# Over the Moon

Run `npm run dev -- showroom baby` from the repository root. The local site uses port 5178 and retains `noindex` for review. The catalogue availability flag is unchanged. There is no order or guest-response service. A visitor can edit and copy an inquiry, then send it through their own conversation with Choose Forever.

## Tour

The gold mobile appears while the nursery loads. The showroom stays inert until the reveal. Reduced motion skips the swing and fade. If WebGL fails during startup, the loader waits for the still image at the requested stop.

The key starts the pullback. After the opening, scroll, swipe or drag the rail to pause between displays. Tap a marker or use the arrow or Page keys for exact stops. Use Home for the key and End for the last lantern. Pick the paper or use Enter at a display. Escape and Back return to the saved viewpoint.

| Position | Link | Subject |
| --- | --- | --- |
| 0 | / | Brass winding key |
| 1 | #mobile | Teddy and moon above the lantern path |
| 2 | #moon-shower or #collection | Isabel's baby shower |
| 3 | #little-star | Folded gender reveal with a separate secret |
| 4 | #cloud-nine | Luca's birth announcement |
| 5 | #beary-loved | Teddy's welcome picnic |
| 6 | #a-little-wish | Elena's sprinkle |
| 7 | #inquiry | Personalized inquiry draft |

`src/invitations/designs.ts` holds sample content and display centers, in Three.js coordinates. The sample parties are fictional. The portrait and wool surface are generated assets. The cover print and guest pages share these records. `src/scene/path.js` interpolates camera angles, lens and focus between reading positions. `src/animations/tour.ts` controls input, the reversible paper approach, history and the still fallback.

## Rebuild and check

- Blender 5.3 can regenerate the crescent and knitted bear with `blender -b --factory-startup --python-exit-code 1 -P sites/showrooms/baby/tools/mobile.py`. This replaces only the Baby GLB and reimports it for bounds and UV checks. The runtime assigns the named material slots and animates the linked suspension.
- After a scene or print change, run `node sites/showrooms/baby/tools/stills.mjs` with the Baby dev server running. It checks for WebGL and browser errors, then writes the 24 clean JPEGs to this site's assets. The loader and the fallback use the same views.
- Run `npm run typecheck -- showroom baby`, `npm run build -- showroom baby` and `npm run test:e2e -- tests/baby.spec.ts`. The production browser tests need the current build. Set `BROWSER_CHANNEL` to override the Playwright browser channel.
