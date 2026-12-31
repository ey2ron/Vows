# On the Agenda

A local review build for Choose Forever Corporate. Run `npm run dev -- showroom corporate` from the repository root, then open [the registration counter](http://localhost:5179/). The catalogue availability flag is still false and the page retains `noindex`.

## Visit the collection

Clip the pass, scroll, swipe vertically, drag horizontally or use the arrow and page keys. The wordmark returns to registration. Home and End visit the first and last stops. Picking the paper or selecting its Open control enters the guest website. Escape, Back to venue and browser Back reverse the same movement.

| Stop | Subject | Sample interaction |
| --- | --- | --- |
| 0 | [Registration](http://localhost:5179/) | The clasp rises, grips the moving pass and activates the floor lights. |
| 1 | [Auditorium](http://localhost:5179/#hall) | Follow the light to the circular screen. |
| 2 | [First Light](http://localhost:5179/#breakfast) | Find the lobby desk and choose a hosted table in Makati. |
| 3 | [Next Current](http://localhost:5179/#keynote) | Meet the speakers and save sessions in Pasay. |
| 4 | [Field Notes](http://localhost:5179/#workshop) | Meet the trainers and book a practical lab in Cebu City. |
| 5 | [Orbit / 01](http://localhost:5179/#unveil) | Reveal the speaker, inspect its construction and reserve a listening room. |
| 6 | [Silver Jubilee](http://localhost:5179/#legacy) | Explore the company history and confirm gala seats in Taguig. |
| 7 | [Take the stage](http://localhost:5179/#inquiry) | Prepare a quotation request or return to Breakfast. |

Each design hash lands at the physical display. Registration is an in-memory example. The form unmounts on exit, and each QR code encodes only a fixed demo label, template ID and serial number. The directions link opens an external map for the venue. The calendar file is assembled locally. Contact addresses use a reserved invalid domain.

The organizer dialog independently prepares a copyable message. It does not send or store the brief. Choose Forever’s direct-message instructions are the only contact method supplied in the reference showroom.

## Maintenance

- Edit event copy, theme colors and display coordinates in `src/invitations/designs.ts`. The local canvas artwork in `print.ts` drives both the printed shader and the fallback cover. Match custom artwork, LED text and event-specific content when renaming a brand.
- The React shell owns the UI and sample. The tour owns history, hotkeys, input, transitions and the render loop. Three.js loads after the WebGL 2 check. The scene uses metres, Y up, with the stage toward negative Z.
- The registration strap uses a deforming strip and a constrained clasp. The LEDs combine a procedural fragment shader with a local typography atlas. The printed surface adjusts its UV scale while the camera follows the surface normal. The same canvas moves inside the scrollable dialog.
- Rebuild the lounge chair with Blender 5.3 using `blender -b -t 2 --python-exit-code 1 -P sites/showrooms/corporate/chair.py`. The script exports `public/assets/salon.glb` and checks the bounds after reimport. The product close-ups in `public/assets/orbit-*.jpg` are renders of the Orbit group from `src/scene/stations.js`.
- While the dev server is running, use `node sites/showrooms/corporate/capture.mjs` to regenerate the 24 clean stills for eight stops at three aspects.
- Run `npm run typecheck -- showroom corporate`, `npm run build -- showroom corporate` and `npm run test:e2e -- tests/corporate.spec.ts` for the independent build. Playwright uses Edge on Windows.

## Portraits

The built-in image generation tool created [faculty.png](public/assets/faculty.png). The four portraits are fictional. The generation prompt follows.

> A photographic contact sheet, square, exactly 2 by 2 equal square edge-to-edge individual portraits. No gutters, text, graphics or borders. Four different fictional Filipino professionals photographed for a prestigious international design and business leadership conference in Manila. Rich editorial black and white medium format photography, intimate shoulder-up portraits against softly lit simple mid grey seamless studio backdrops with soft side lighting, subtle film grain, genuine warm confident expressions. Distinct personalities and poses, natural skin texture and features. Faces centered in their respective quadrants, heads entirely in frame. Top left a Filipina woman executive in her late 40s, neat chin length bob, modern sculptural collar on white blazer and pearl earrings, three quarter smile. Top right a Filipino man in his early 50s with silvering swept-back hair, fine round glasses and a dark blazer with open neck shirt. Bottom left a female Filipina design educator aged 35 with tied-back hair, minimalist dark turtleneck and striking earrings. Bottom right a male Filipino architect aged 38 with light stubble, short textured hair, casual white shirt. All four are fictional, no celebrities.
