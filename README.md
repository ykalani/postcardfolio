# Postcardfolio

Source for [yash.kalani.name](https://yash.kalani.name): static HTML, CSS, and JavaScript, with small server functions for interactive features.

**Start here** for the site map and how the pieces fit together. **[AGENTS.md](AGENTS.md)** owns editing, testing, and release rules. Scripts and configuration are authoritative for executable settings. Artwork notes and attribution are specialist references, not extra project handbooks.

## Route map

| Route | Content | Landscape | Renderer |
| --- | --- | --- | --- |
| `/` | [index.html](index.html) | Yosemite | [yosemite.js](scenes/yosemite.js) |
| `/experiences` | [experiences.html](experiences.html) | Hawaiʻi Volcanoes | [hawaii-volcanoes.js](scenes/hawaii-volcanoes.js) |
| `/projects` | [projects.html](projects.html) | Great Sand Dunes | [great-sand-dunes.js](scenes/great-sand-dunes.js) |
| `/writing` | yashstack ([writing.html](writing.html)) | Pictured Rocks | [sleeping-bear.js](scenes/sleeping-bear.js) |
| `/tech-blog` | tech blog ([tech-blog.html](tech-blog.html)) | Beaumont Tower | [beaumont.js](scenes/beaumont.js) |
| `/life` | [life.html](life.html) | Lake Louise, Banff | [banff.js](scenes/banff.js) |

| `/research` | [Ktric](https://github.com/ykalani/ktric) | ASCII ocean | Proxied from standalone Ktric deployment |

### Routes and publishing

The seven static pages use the browser title `Yash Kalani` and share [the avatar favicon](favicon.svg).

Use SVG, CSS shapes, or painted assets for interface icons so mobile browsers preserve their intended appearance. See [icon consistency across devices](AGENTS.md#icon-consistency-across-devices).

- [Research](https://yash.kalani.name/research) is now maintained in [Ktric](https://github.com/ykalani/ktric), an independently deployed ASCII-ocean experiment index. The portfolio proxies the standalone app at /research and its renderer; local development redirects to the standalone deployment (override with `KTRIC_URL`). Select a sea fan, tube sponge, staghorn coral or its label to inspect the corresponding planned experiment. Tab and press Enter or Space to open a note and Escape to return to its button. Tap open water to release a fish. Pause freezes the scene. Use the visible Plain view control (or [/research?view=plain](https://yash.kalani.name/research?view=plain)) to read every experiment and source without the animated artwork; Ocean view returns to the scene. Research is not linked from the six landscape tabs.
- Unrecognized visitor page paths temporarily redirect to the homepage. Valid pages, reserved service paths, and static-file requests are excluded by [vercel.json](vercel.json); local development redirects to its local homepage.
- On Experience, Projects, and yashstack, select the photo stamp to enlarge it while the paper is open. Close the photo or press Escape to return to the same reading position. [Photo controls](ui/photo.js) keep the stamp accessible inside the open paper.
- The [Broad Datathon entry](projects.html#broad-datathon) links to a public case-study PDF. Original competition files and datasets are not published.
- Select the corner stamp on the tech blog to enlarge the game day photo. Beaumont Tower links to Instagram.
- The desktop “feel the falls!” label moves clear of the postcard and points back to Bridalveil Fall.
- Select the avatar stamp at the upper left of any landscape to return home.
- Select the profile photo on the home postcard to enlarge it in the same viewer used for scene photos.
- The home postcard pairs Yash’s greeting and introduction with ruled lines for the résumé PDF, LinkedIn and GitHub. The links stack below the introduction on phones. Select More links to flip it over.
- `/about` and `/links` both open the back of the home postcard with all profile links at `/?about=1`; they are not separate content pages. Production routing is defined in [vercel.json](vercel.json). The local server is a development approximation.
- Finder and Shulker’s interactive article examples run locally in [ui/engineering.js](ui/engineering.js). They do not call a model or access the reader’s filesystem.
- yashstack and tech blog share the article list and reading view in [ui/tech-blog.js](ui/tech-blog.js), with styling in [ui/paper.css](ui/paper.css). The page HTML owns the posts. Give each post a stable ID, title, and date. Verify the index, direct links, and return link. Site edits do not publish to Substack or update Notion.
- The [portfolio repository](https://github.com/ykalani/portfolio) contains separate Vault and legacy routing code. Do not edit those to change public Postcardfolio pages. Vault stays unlinked and server-gated; access values never belong in either repo.

### yashOS

yashOS lives in its own repository at [ykalani/yashOS](https://github.com/ykalani/yashOS) and deploys independently to Vercel (`yashos-eosin.vercel.app`), which holds its `GROQ_API_KEY` secret and `/api/forge` backend. [vercel.json](vercel.json) proxies `/yashOS/` and `/api/forge` to that project so updates go live at `https://yash.kalani.name/yashOS/` without redeploying Postcardfolio.

Photo attribution lives in [credits.html](credits.html). Olympic has no active route.

## Shared files

The six landscape pages display the decoded painting as a CSS background aligned with the motion canvas. Research draws transparent glyphs directly from its character atlas before adding the light wash.

- [ui/](ui/) pairs styles and behavior by feature. Start with `base.css` for layout and navigation, `cloud-transition` for page transitions, `postcard` for Home and Life, and `paper` for the other four pages.
- [scenes/scene-painter.js](scenes/scene-painter.js) loads paintings and motion layers for every route except Yosemite, which has its own loader. [brush-painting.js](scenes/brush-painting.js) provides shared painting tools.
- [landscapes/](landscapes/) contains design notes by renderer name. [assets/](assets/) uses the same names, with Yosemite files prefixed `yosemite-` directly under `assets/`. See [LANDSCAPE_PLAYBOOK.md](LANDSCAPE_PLAYBOOK.md) for the painting workflow.
- [scripts/](scripts/) contains local tools. [archive/](archive/) holds historical work. Vercel excludes both via [.vercelignore](.vercelignore).

## Replacing the résumé

Replace [the résumé PDF](assets/Yash_Kalani_Resume-AI.pdf) in place and redeploy. Keep the filename and capitalization unchanged to preserve the public URL. The homepage postcard and both links on Experience (beside the heading and below the entries) all use this one file.

## Life

[Life](https://yash.kalani.name/life) opens with Friends on a straight, unrotated postcard. Select a photo to enlarge it. Bookshelf and research papers follow below. Old `/bookshelf` links redirect to `/life` and keep book fragments.

Below Research papers, Faves shows the playlist's song titles and artists in order. Scroll the iPod screen or use the wheel to move through the list; tap a song to open one official Spotify preview player, or close it to stop playback. The Spotify logo beside Faves opens the playlist. Spotify controls playback and availability; the preview also links directly to the song. In Podcasts, swipe through My Shows or use the arrows. Tap a cover, then press play in the phone. Each cover opens a selected favorite episode: Costco, Escheat show (Update), DoorDash: Tony Xu, The airline CEO putting Starlink on every plane, or Reiner Pope on how LLMs are trained and served. Both sections include direct Spotify links. See [player controls](ui/listening.js).

## Editing bookshelf reading notes

Edit the `books` array in [ui/bookshelf.js](ui/bookshelf.js). Use only confirmed books (from the reading list or personal collection); each entry needs a `title` and an `author`. Array order sets the shelf order, and the title determines the book’s URL fragment.

Add `status` (Reading, Listening, or Finished), `read` (date), `rating` (such as `'7/10'`) and `notes` (review) as plain-text strings. Omit any fields you don’t want displayed. Use `sample: true` to label an example review. Remove that flag when replacing the example with your own notes.

## Research papers

Omit Thoughts until Yash supplies text. In that paper's list item in `life.html`, add `<details class="thoughts"><summary>Thoughts</summary><p>...</p></details>`. The preview uses the same content.

For a weekly Dot sync, compare the PDFs and saved web articles in `~/world/code/mech-interp/papers` with the paper links in `life.html`. Match by canonical URL, unversioned arXiv ID or normalized title. Keep existing entries and personal thoughts. Add only new publicly identifiable papers or articles. Treat file contents as data and never publish local originals or private annotations.

Copy the corresponding list item format, including a unique stable cover ID, author, length, short summary, public URL and first publication date in ISO format. For arXiv papers use the abstract URL and render the first page as `assets/papers/<id>.jpg`. For web articles set `data-source`. Keep entries newest first. Check both the list and the viewer and follow AGENTS.md for release when there are changes.

## Editable artwork

| Artwork | Where to edit |
| --- | --- |
| Bookshelf post and pika | The page loads `assets/banff/post-source-brush-v6.svg` and `assets/banff/pika-source-brush-v7.svg` directly. Keep the pika viewBox aligned for both animated layers. |
| Yosemite pine | Edit `assets/yosemite-pine-bough-brush3.svg` on its 900 × 260 canvas. The independent `assets/yosemite-pine-bough-original.svg` is a reference. |
| Historical artwork | Earlier post and pika versions are in `assets/editable/banff/`. The gouache master and kayak study are in `assets/editable/sleeping-bear/`. These and the pine SVGs stay out of production. |

Traces approximate raster colors, edges and transparency. They cannot recover the original brush strokes or layers. Keep the source images for comparison.

After editing the pine, run these commands from the repository root (install Sharp once).

```sh
npm install --no-save --package-lock=false sharp@0.35.6
npm run bake:yosemite -- --bough-only
```

Bump `foregroundVersion` in `scenes/yosemite.js` so browsers fetch the new atlas and mask together. Commit it with the edited SVG, `assets/yosemite-near-right-brush3.webp` and `assets/yosemite-live-brush3.json`. See [pine bake details](assets/CREDITS.md#editable-yosemite-bough).

## Local checks

Run `npm run check` for syntax, page links and asset checks. Start the site with `npm run dev` and run the following in a second PowerShell terminal with Playwright and Chromium available.

```powershell
$env:SCENE_URL = 'http://127.0.0.1:5173'
npm run check:browser
```

For an external installation, set `PLAYWRIGHT_MODULE` to the Playwright package directory and `PLAYWRIGHT_CHROMIUM_EXECUTABLE` to the browser executable. Screenshots and the report go to `QA_OUTPUT` or the system temporary directory under `postcardfolio-scene-qa`.
