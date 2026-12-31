# Still Waters

Start at the repository root with `npm run dev -- showroom baptism`. Open [the water garden](http://localhost:5177/). This is a local review build with `noindex`. The catalogue availability flag remains off.

## Route

The preloader shows the animated drop and the Still Waters wordmark. Wheel, keyboard and touch navigation unlock after the first rendered frame or the accessible still view is ready.

Touch the drop, swipe up or scroll forward once. Use the rail, invitation menu, arrow keys or Page Up and Page Down for individual stops. Drag the rail, swipe, or scroll to pause between stones. Select the paper or its open button to read a sample. Escape or browser Back reverses the visit. Home returns to the lily and End visits the clearing.

| Progress | Direct link | Shot |
| --- | --- | --- |
| 0 | [Opening](http://localhost:5177/) | The bead rolls, stretches at the tip of the bending petal and recoils in free fall before the crown splash. |
| 1 | [Garden](http://localhost:5177/#garden) | The camera rises beneath the willow to reveal the first brass stand. |
| 2 | [Dewdrop](http://localhost:5177/#dewdrop) | A gold drop picks up the light on the sage border. |
| 3 | [Water Lily](http://localhost:5177/#water-lily) | A folded cover swings away as a lily blooms. |
| 4 | [Living Water](http://localhost:5177/#living-water) | The camera looks across translucent lettering toward the waterfall. |
| 5 | [Little Dove](http://localhost:5177/#little-dove) | The porcelain wings open beside the portrait. |
| 6 | [The Blessing](http://localhost:5177/#the-blessing) | The camera passes the flowering columns and the pool settles. |
| 7 | [Clearing](http://localhost:5177/#inquiry) | Personalize and copy a message, or revisit the first invitation. |

The families are fictional and the dates and venues are illustrative. Directions open Google Maps. RSVP previews and prayers live only in the open React component. The inquiry copies an editable note to the clipboard when requested. No response service is configured.

## Editing and verification

- Edit the five family records and display coordinates in `src/invitations/designs.ts`. The positions also guide the path in `src/scene/path.js`. Review the nearby planting and water features when moving a stand.
- The local tour controller uses the same gesture and history conventions as the other showrooms. `world.js` is imported after the WebGL check. It reuses one canvas for the scene and the invitation cover. The shader in `print.js` compensates for the lens zoom as the paper fills the viewport.
- The pond uses a mirrored camera clipped at the waterline and a refracted pebble bed. The surface mesh is densest at the impact point. The ripple, pad motion and light on the stone share the same wave front. The falling drop, crown and jets follow the reversible playhead. The wind and waterfalls use elapsed scene time.
- The `botany.webp` texture holds the lily pad, petal, leaf and moss detail. The `mineral.webp` texture supplies limestone, granite, pebbles and bark. The generated `watercolour.webp` illustrations are shared between the stationery and the translucent fold. The background canopy, distant foliage and sample portraits also use generated textures. The concept board is never loaded at runtime.
- Rebuild the carved arch and articulated dove with Blender 5.3 using `blender --background --factory-startup --python-exit-code 1 --python sites/showrooms/baptism/tools/sanctuary.py`. The script writes `sanctuary.glb` and checks the export in a fresh scene.
- With the local server running, use `node sites/showrooms/baptism/tools/capture.mjs` after changes to the artwork, route or lighting. The capture tool checks the camera for abrupt changes in field of view and unexpected zoom during the splash. It overwrites the 24 clean WebGL stills and five print images in this site's assets directory. Review portrait, standard and wide frames before building.
- The four ledges, flow speeds and landing zones are defined in `src/scene/waterfalls.js`. Run `node sites/showrooms/baptism/tools/check-water.mjs` to check the drop's shape and contact at the petal and trace the waterfall meshes against the rocks. Review moving water in the browser as well, since the shaders add turbulence.
- Run `npm run typecheck -- showroom baptism`, `npm run build -- showroom baptism` and `npm run test:e2e -- tests/baptism.spec.ts`. The Playwright suite serves its own local build and covers WebGL, still mode, touch, keyboard, history and context loss.

