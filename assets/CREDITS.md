# Yosemite painting

The original canvas brush painting and scene animation use a photographic color and landform guide derived from “Tunnel View” overlook showing famous rock formations in Yosemite Valley 03, by EF5 (2025), dedicated to the public domain under CC0 1.0.

Source: https://commons.wikimedia.org/wiki/File:%E2%80%9CTunnel_View%E2%80%9D_overlook_showing_famous_rock_formations_in_Yosemite_Valley_03.jpg
License: https://creativecommons.org/publicdomain/zero/1.0/

The photograph is not displayed on the page. yosemite-guide.jpg supplies material/color samples for procedural painting and foliage. yosemite-painting.webp is a cached canvas painting for immediate initial rendering.

The reference guide is now used only for local authoring and is excluded from deployment. The display and live atlases are generated from the original painted canvas; normal visits never download the guide.

`yosemite-pine-bough.png` is an AI-generated transparent painted bough, created with OpenAI ImageGen using the existing Yosemite painting as its style reference. It replaces the procedural upper branch. The authoring source is excluded from deployment; its repainted pixels are baked into the live foreground atlas.


Current expressive-paint edition: `yosemite-terrain-brush1.webp` and `yosemite-display-brush1.webp`, with the matching `*-brush1` atlases, reconstruct the reference as broad visible brush marks and simplified pigment planes. The CC0 source and its geography remain unchanged. The older dense pixel-detail coats are superseded by the shared `scenes/brush-painting.js` renderer.

Current Yosemite half-size brush edition uses `yosemite-*-brush2.*`, with the same reference provenance and smaller expressive paint marks.

Current cohesive-paint edition uses `yosemite-*-brush3.*`. The bough source is repainted with the shared bristled renderer and pigment sampled from the painted left pine; source provenance remains unchanged.

## Editable Yosemite bough

Both traces retain the ImageGen provenance above. They were traced independently with `@neplex/vectorizer@0.1.0` (VTracer, stacked color polygons), with alpha threshold 120. The named groups follow paint order from silhouette to fine bristle marks. Both contain only editable paths.

- `yosemite-pine-bough-original.svg` traces the 1920 × 819 source PNG. This is a reference for editing the original design. The original PNG remains available to the procedural authoring pass.
- **Edit `yosemite-pine-bough-brush3.svg` for the live scene.** It traces the 900 × 260 upper branch from the existing right atlas after the pine pigment and brushwork pass. Keep its transparent canvas and right-edge attachment. The two SVGs are independent so a new trace cannot overwrite manual paint edits during baking.

From the repository root, install Sharp locally once and run the branch-only bake. Tested with Node 24. No browser, server or tracer is required for this command.

```sh
npm install --no-save --package-lock=false sharp@0.35.6
npm run bake:yosemite -- --bough-only
```

The bake reads the upper patch rectangle from `yosemite-live-brush3.json`, replaces only that region in `yosemite-near-right-brush3.webp` (currently x 2, y 240), and updates its bird occlusion mask. Lossless WebP with exact transparent colors preserves every other decoded pixel. The full and `--foreground-only` Yosemite bakes require Sharp alongside Playwright and apply the same SVG as their final bough pass. Visitors load the raster atlas and metadata. The SVGs are authoring files.
