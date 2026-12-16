# Banff — user-provided reference and painting

## Verified publication

The matching photograph appears as the header of Fora Travel's guide curated by Anna Staudt: https://www.foratravel.com/guides/L6R7DT/luxury-and-adventure-the-ultimate-guide-to-banff-national-park-anna-staudt . Verified visually November 16, 2026 against the supplied reference (same clouds, boats, people, and shoreline, with a different crop). The page identifies the curator but does not explicitly credit the photographer or state a reuse license.

- Source: the image supplied by the user for this portfolio, received November 16, 2026. The user identifies the setting as Banff.
- Preserved input: `provided-reference.webp`, copied byte-for-byte from the supplied image before any painter preparation. `guide.webp` is a second exact copy for offscreen authoring and regeneration.
- Original dimensions: 2846 × 3794. Original filename, photographer, capture date, and a public reuse license were not supplied; none is invented here. No external stock photograph replaces this reference.
- SHA-256 of both preserved files: `E3BB9D3D1FE646D38B0B57282F55F5D2CC9E663AC75C99F3424393A5E6A33A59` (verify against the actual files if preparing another export).
- Authored composition: proportional center-cover into a 1600 × 1000 logical painting, using vertical crop anchor `sourceY: .78`. This crops the upper sky and summit while keeping the mountain walls, turquoise lake, right conifer shoreline, and foreground stored canoes/dock in one coherent view. No geography is stretched, moved, mirrored, or extended.
- Exact transform: scale = 1600 / 2846; vertical translation = `(1000 - 3794 × scale) × .78`. The visible original-source vertical interval is approximately y=1571.895 through 3350.645 (the module/shared painter retain exact floating-point transform values).
- Visible artwork: seeded, source-sampled directional brush strokes ; the guide is not presented as the website background.
- Motion: fine lake bands and short wave crests are constrained to color-verified turquoise water, with insets around the actual shoreline, boats, and dock. Near conifer cutouts are made from the painting and masked by source foliage colors. Canoes, dock, mountain walls, snowfields, and trunks remain fixed.

`painting-v2.webp`, `fallback-v2.webp`, and `live-v2.*` are generated painting/runtime exports, not substitutes for the preserved user input. Regenerating these assets must never overwrite `provided-reference.webp` or `guide.webp`.


Current expressive-paint edition: `painting-v3.webp`, `fallback-v3.webp`, and `live-v3.*` use a coarse color study and broad, discrete-pigment flat-brush marks. These replace the earlier dense photo-like reconstruction. Original source provenance and any applicable source license above remain unchanged; see the shared playbook for the current rendering direction.

Current half-size brush edition: `painting-v4.webp`, `fallback-v4.webp`, and `live-v4.*` use marks half the previous edition’s length and breadth. Source provenance remains unchanged.

Current motion/detail edition uses `painting-v5.webp`, `fallback-v5.webp`, and `live-v5.*`. Local painted refinements and motion cutouts retain the same source provenance; no new photographic sources are introduced.


## Current wide reference, v6

- Supplied by the user on November 16, 2026 as `lake-lousie.avif`, preserved byte-for-byte (3000 � 2021).
- SHA-256: `9CBA45C3648A73D2CD932322904324ECB77E964173F644D3EE5160A994C8B0B2`.
- The user describes the new image as Lake Louise. Exact geographic identification, photographer, capture date and public reuse license were not supplied or independently verified; none is invented here.
- Authoring uses this new AVIF directly with a proportional centered 1600 � 1000 crop. The original portrait WebP and its provenance above remain preserved.
- `painting-v6.webp`, `fallback-v6.webp` and `live-v6.*` are source-sampled brush paintings and painted motion cutouts. The AVIF is excluded from production. Lake reflections move inside the new shoreline silhouette, four actual painted conifer patches sway, and terrain, dock and canoes stay fixed.


## Foreground post and pika

The user supplied `wooden-post.jpg` and `pika.webp` on November 16, 2026. The actual photo subjects are polygon-masked and repainted with the shared flat-brush renderer as `post-painted.webp` and `pika-painted.webp`. Only the top cap and short neck of the post are used; signage, background and the pika's original rock are excluded. The source photographs are preserved and excluded from production. Photographer, capture date and public reuse license were not supplied.

Source SHA-256: wooden post `25EA9859F791422AE17769F40111A78DBB622E22A5C9E8C92282E140A0091306`; pika `2B50A125F9828A1CDF13BF1D9291CEA77D26E45F62A2DD39B093130EB32E0E40`.

Current cutouts: post-natural-v2.webp and pika-natural-v2.webp were refined with ImageGen from the supplied source photographs and earlier painted cutouts on November 17, 2026. They retain visible brushwork with clearer wood planes, fur, facial features and paws, on transparent backgrounds.

The brush-v3 cutouts were further edited with ImageGen on November 17, 2026 for broader visible brushstrokes. The post has a flat sawn top, chipped corners, painted cracks, faded scuffs and a knot. Banff also has sparse translucent snow dabs that drift over the painting; reduced-motion visitors see a still scene.

The source-brush-v4 cutouts layer deterministic coded flat-brush marks sampled from the original supplied pika and wooden-post photographs over the ImageGen brush-v3 cutouts. The generated silhouettes, flat post top and wear remain underneath; the pika eye, nose and paws remain readable. Regenerate with scripts/bake/banff-source-strokes.cjs. This edition increases snowfall to 360 larger, brighter painted dabs; reduced motion still freezes it.

The source-brush-v5 edition adds a final layer of 121 bold marks on the post and 105 on the pika, sampled from the same original reference photos. These coded, nearly opaque broad strokes and bristle accents are deliberately large enough to remain visible at desktop and mobile display sizes. No additional ImageGen edits were used for v4 or v5.

The source-brush-v6 edition unifies the props with the landscape using the same shared broken-bristle renderer, pigment quantization and directional paint planes. Original-reference colors are blended with the generated wear and anatomy, graded toward cooler shadows, and repainted at a matching visible stroke scale. The separate high-contrast polygon overlay is removed; two small matte painted dabs retain the eye and nose. No additional ImageGen edits are used.

The pika source-brush-v7 cutout strengthens the profile eye with overlapping near-black painted dabs and bristle accents. Two overlapping CSS-clipped layers reuse that same cutout to bob the head gently while the body and paws remain anchored; both head motion and the existing shuffle stop for reduced motion. The post remains the v6 cutout.

## Editable Bookshelf props

Bookshelf loads `pika-source-brush-v7.svg` and `post-source-brush-v6.svg` directly. Each is a Node @neplex/vectorizer trace of the identically named WebP above and retains its photographic, ImageGen and coded brushwork provenance. The WebPs remain authoring references. The SVGs contain editable paths grouped by painting order and eight traced opacity levels in an alpha mask for soft bristle edges. Both animated pika layers reuse the same 420 by 280 viewBox to preserve registration. Edit the SVGs directly. Rebuilding the WebPs alone does not update the live artwork.
