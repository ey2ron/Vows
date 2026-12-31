# Eighteen Roses

Local review build of the Choose Forever Debut showroom. The catalogue flag stays off and the page keeps `noindex`. No deployment is part of this build.

Run these from the repository root with the workspace dependencies installed.

```sh
npm run dev -- showroom debut
```

Open [the garden](http://localhost:5176/). Click the ribbon or scroll to begin. Use the wheel, a vertical swipe, arrow keys, Page Up and Page Down, or the right-hand markers to move. Home returns to the rose. End goes to the overlook. Pick a sheet or use its labeled button. Escape or browser Back reverses the visit and restores the original view.

## Route

A fresh design link lands at the physical display. Selecting the sheet opens the guest invitation. `#collection` also leads to Blush.

| Stop | Link                                                   | Scene and action                                                                        |
| ---- | ------------------------------------------------------ | --------------------------------------------------------------------------------------- |
| 0    | [Opening](http://localhost:5176/)                      | Release the knot and follow the loose petal down to the flagstones.                     |
| 1    | [Childhood](http://localhost:5176/#garden)             | The lens pulls back through the first lights to reveal the trellis tunnel.              |
| 2    | [Blush](http://localhost:5176/#blush)                  | Six lanterns light Isabella's rose-gold invitation. Unfold her letter.                  |
| 3    | [Petal & Pearl](http://localhost:5176/#petal-pearl)    | Pass the champagne roses. Lift Mia's pearl-trimmed vellum and browse her contact sheet. |
| 4    | [Scarlet](http://localhost:5176/#scarlet)              | The next six lights lead to Sofia's velvet case and family crest. Break her seal.       |
| 5    | [Moonlit Bloom](http://localhost:5176/#moonlit-bloom)  | Round the fountain. Select the stars in Tala's constellation of guests.                 |
| 6    | [Midnight Rose](http://localhost:5176/#midnight-rose)  | The last six lanterns lead to the pavilion. Turn through Amara's gala portraits.        |
| 7    | [The eighteenth light](http://localhost:5176/#inquiry) | Rise above the pavilion. Compose an inquiry or return to Blush.                         |

All five celebrations, dates and guest lists are samples. Times are in Philippine time. The gallery images are generated portraits of fictional debutantes. Directions open Google Maps when selected. Replies and wishes live in the open preview only. The inquiry prepares a message to copy and send by direct message to Choose Forever. There is no automatic submission.

## Rendering

- `src/animations/tour.ts` owns route progress, ambient time, navigation, history and the reversible invitation visit. `src/scene/path.js` sets camera framing. `src/invitations/lights.ts` pairs the nine arches with eighteen ignition cues.
- `src/scene/world.js` loads the scene on WebGL2 devices. Flowers and foliage share instanced geometry. Distant clusters use simpler petals and leaves. An overlap at the switching distance keeps plants from changing detail repeatedly during small camera movements. Each flower has a tapered stem and a five-pointed calyx. The shaders sample petal color inside each visible triangle to keep distant metallic details from flashing under multisampling. A fixed-step ribbon simulation and a driven pendulum use a shared timeline for forward and reverse playback. The fountain jets follow gravity. During the fountain turn, the pool uses a mirrored camera when the device supports floating-point render targets. Lower settings retain the animated water surface, spray and moonlight. The renderer lowers resolution and can skip the lens pass on slow devices.
- `src/scene/displays.js` aligns the camera with the picked sheet. The same canvas moves into the dialog and stays under its HTML controls. The still renderer draws a printable facsimile from the same artwork. Reduced motion uses discrete stops. WebGL failure switches to the local stills and keeps an open reply intact.
- See [artwork and asset paths](ARTWORK.md) for the source of the portraits, material atlas and carved pedestal.

## Reproduce the review

With the Debut dev server running at port 5176, regenerate the eight stops in three aspect ratios after changing the scene. The portrait finale has extra horizontal room to crop on tablets. The capture script uses Edge on Windows. Set `BROWSER_CHANNEL` to override the browser channel.

```sh
node sites/showrooms/debut/capture.mjs
```

To rebuild the carved pedestal with Blender, run the following with Blender on the path. The mesh uses meters, a base origin and glTF Y-up on export.

```sh
blender --background --factory-startup --python-exit-code 1 -P sites/showrooms/debut/stone.py
```

To check this build and its catalogue round trips, keep the preview ports free. Playwright starts the preview servers.

```sh
npm run typecheck -- showroom debut
npm test
npm run build:all
npm run test:e2e -- tests/debut.spec.ts tests/catalogue.spec.ts
```

The browser checks include ordinary and reduced motion, touch emulation, keyboard and history reversal, the five designs, local reply editing and reset, WebGL loss, the still fallback, and a fractional camera return. Physical mobile GPU performance and Safari require separate device review.

