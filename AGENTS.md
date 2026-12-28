---
type: instructions
---

# Repository Instructions

## Finding files

Start with the [route map](README.md#route-map). Edit page content in the root HTML files, shared interface code in `ui/`, and painting or animation logic in `scenes/`. Match the scene name to `landscapes/<name>.md` for design notes. Use the page and renderer to identify active asset versions. Exclude `archive/` from routine searches with `rg -g '!archive/**' <pattern>`.

When a change affects a route, user-visible behavior, or how a feature is operated, update the relevant README section in the same commit. Do not copy current-state notes into a separate status file. Link to scripts and configuration instead of repeating settings.

Run commands from the repository root. See [local checks](README.md#local-checks) for server and Playwright setup. Browser checks live in `scripts/check/` and art generators in `scripts/bake/`.

## Editing and release

Deploy the integrated commit first to the Vercel project `portfolio` and verify https://yash.kalani.name with Playwright. Use that primary domain for all public links. Update the secondary `postcardfolio` deployment only after verifying the primary site.

Read [ART_DIRECTION.md](ART_DIRECTION.md) before making visual changes. All additions must match the project's established brush-painted style, including animated effects.

### Icon consistency across devices

Apply this rule to every route and component by default, including mobile layouts, generated content, and changing control states. Never let platform emoji replace a design choice. Draw interface icons such as arrows, playback controls, and status indicators with SVG, CSS shapes, or project artwork. Avoid emoji-capable text glyphs, HTML character references, and font fallback for icons. Keep accessible names on controls and hide decorative artwork from assistive technology. Preserve intentional emoji in authored prose. Check changed icons on desktop and mobile, including active and inactive states.

After changing any files in this repository, run the relevant checks, commit the changes, and deploy to Vercel production by default. Do not ask for confirmation unless the user explicitly requests a different workflow.

Use Playwright for browser automation, visual previews, and browser testing.

Scope browser tests to the change. Use Playwright only for the affected pages and viewport sizes needed to verify it, and inspect the resulting screenshots. For a branch-only visual change, check Yosemite on desktop and mobile, including a short motion comparison; do not run the full 24-view landscape suite. Run the broader suite when shared rendering, navigation, layout, or multiple landscapes change. For this focused check, set `SCENE_ROUTES=home` and `SCENE_WIDTHS=1600,390`, then run `npm run check:browser`. After deployment, verify the affected production page with Playwright.

Before deploying from a worktree, fetch `origin` and merge the completed work into the latest `origin/main`; push the integrated commit to `main` without force. Deploy that integrated commit, never a stale detached worktree. Preserve uncommitted work in other worktrees; use an isolated integration worktree when needed. Confirm the release contains both the previous `origin/main` and the completed feature commits.
