# Eighteen Roses artwork

The garden, roses, paper surfaces, foil, illumination and camera movement run in Three.js. The concept image is a visual reference only. The stills in `public/assets` are local captures from this scene. Two generated material atlases supply surface detail. Mia’s printed invitation uses an inset portrait from the pre-debut shoot.

## Pre-debut photography

The portraits were generated with ImageGen for these fictional sample celebrations. Each JPEG contains one triptych. The gallery and print renderer crop it at thirds. To reproduce a prompt, append the paragraph below the corresponding file path to the following shared direction, with one space between them.

> An exquisite wide landscape photographic triptych, one high-end pre-debut birthday portrait shoot for a fictional Filipina woman aged 18 in Manila. Three equal vertical panels in one image edge to edge, no borders, no margins or text. Each portrait must center the face and body within its third and keep the head fully inside the frame. SAME woman and gown across all three photographs. LEFT THIRD: striking half-length formal portrait, gaze directly into the camera, beautiful natural expression. MIDDLE THIRD: wide full dress candid, serene in motion. RIGHT THIRD: luminous intimate close-up in profile smiling with joy. Cinematic editorial photography, real skin, film grain, expertly framed fashion story, modest refined formalwear.

### `public/assets/blush-portraits.jpg`

> Romantic blush tulle ballgown, tiny floral embroidery, a subtle tiara, long black wavy hair. Dreamy old rose garden with warm pink blooms and soft sunset light.

### `public/assets/petal-pearl-portraits.jpg`

> Chic minimalist ivory couture dress and pearl earrings, sleek short straight black bob haircut and warm tan skin. Luminous cream art gallery with tall windows and sunlit linen curtains, soft directional daylight.

### `public/assets/scarlet-portraits.jpg`

> Regal crimson Filipiniana gown with dramatic butterfly sleeves and gold embroidery, dark hair in a tall traditional bun, a heritage wood paneled salon, gold chiaroscuro lighting.

### `public/assets/moonlit-bloom-portraits.jpg`

> Soft lavender gown with silver star embroidery, long curly dark hair with delicate silver hair ornaments, dusky blue hydrangea garden at blue hour, fairy lights.

### `public/assets/midnight-rose-portraits.jpg`

> Black satin gala gown, sleek polished sculptural updo, rich morena skin and diamond drop earrings. Cinematic dramatically lit black studio with amber spotlights and dark dramatic negative space.

## Garden surfaces

The ImageGen prompt for `public/assets/materials.jpg` follows. The renderer samples its quadrants separately.

> A square PBR seamless MATERIAL TEXTURE ATLAS for a Three.js garden, divided geometrically into a 2 by 2 array of exactly four equal square swatches seamlessly abutting each other, no margins, no labels, full bleed. Each quadrant is completely filled edge-to-edge by one different flat realistic photographic texture for use as a repeating albedo texture. No perspective or cast shadows, orthographic flat even light. TOP LEFT: the warm grey and beige lightly pitted worn limestone face of ONE antique European garden paving slab, weathered and subtly cracked with soft diffuse taupe stains, no seams, no joints. TOP RIGHT: extremely dense hedge of thousands of tiny deep green leaves in natural varying green tones and lighter tips, detailed, rich, no gaps. BOTTOM LEFT: subtly veined polished pale cream Italian marble with soft thin grey and brown veins. BOTTOM RIGHT: very close macro of luxurious rich burgundy wine-red velvet fabric showing fine soft directional pile with variation, no wrinkles, no folds. No sample borders or lettering, just 4 distinct materials.

## Macro detail

The four quadrants of `public/assets/details.jpg` supply petal striations, leaf veins, brass wear and cotton fibers. The following ImageGen prompt produced the source.

> Generate a photorealistic texture atlas, square, exactly FOUR equal squares in a strict two by two grid. Four flat scanned material samples for physically based rendering, contiguous edge to edge with absolutely NO padding, NO seams, NO gaps, NO text. Each is a perpendicular flat closeup in neutral shadowless light of the material itself completely filling its square. Do not show complete objects or outlines. Top-left quadrant: extreme macro surface inside one real deep carmine scarlet red rose petal, fine natural striations radiating from its bottom center toward the upper edge, undulating velvety cellular grain. No blossom, no edge, just the red surface. Top-right quadrant: crisp extreme macro photograph of the flat richly textured top surface of a single dark green rose leaf with its thin pale green central vein exactly vertical at the center of the swatch extending from bottom edge to top edge and many delicately branching diagonal veins, natural imperfections and visible secondary vein network and cells. Just the surface of the leaf, no outer edge. Bottom-left quadrant: the subtly patinated rubbed gold surface of a flat piece of antique honey brass, gentle mottled tarnish and thousands of fine hairline scratches, no ornaments, even light. Bottom-right quadrant: the surface of warm ivory cotton rag fine handmade letterpress invitation paper, short natural soft threads, subtle pitting and finely pebbled texture. No writing. No borders. Highly detailed tactile photographic diffuse albedo scans with sharp resolved microstructure and even light across each swatch.

## Other sources

- `stone.py` models the turned and fluted pedestal in Blender and exports `public/assets/carving.glb`. All five pedestals share this geometry.
- `src/scene/botany.js` and `src/scene/opening.js` construct the flowers, foliage, ribbon and pendant. `src/scene/architecture.js` builds the garden structures and fountain. `src/scene/silk.js` solves the ribbon and pendant movement. `src/scene/water.js` renders the reflected garden, jets and spray.
- `src/invitations/print.ts` draws the stationery, ornaments and lettering. Local print fonts use Cormorant Garamond, Manrope and Pinyon Script. The local Pinyon Script and Three.js license files are in `public/assets`.
