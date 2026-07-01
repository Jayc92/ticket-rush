# 🎟️ Ticket Rush

**Get every fan to the show.**

Ticket Rush is a cute, fast-paced arcade game about working the entrance of
increasingly larger live events. Fans approach the gate with different ticket
situations — valid mobile tickets, VIP packages, loading glitches, accessible
seating, screenshots, duplicates, and suspicious resales — and you route each
one to the correct lane before the line backs up.

Along the way, friendly "Fan Fact" quizzes teach real-world ticketing concepts
(dynamic barcodes, transfers, bots, onsale demand) in neutral language. The
game is fan-sympathetic by design: the friction comes from chaos, scarcity,
fraudsters, and venue complexity — never from the fans themselves.

> This is a prototype with placeholder branding only. It is not affiliated
> with any ticketing company and uses no real artist, venue, or brand names.

## Gameplay

- **5 lanes:** Scan · VIP · Help Desk · ADA Access · Fraud Review
- **8 levels:** from a coffeehouse acoustic night to a stadium finale, each
  introducing a new mechanic, then mixing everything at higher speed
- **Scoring:** +100 per correct routing, +50 fast bonus, combo multiplier
  every 5 in a row, penalties for mistakes and timeouts
- **Meters:** fan happiness and line pressure — max out the pressure and the
  level fails
- **Stars:** 1–3 stars per level based on accuracy, happiness, and combo
- **Upgrades:** spend coins on faster scanners, better signage, support
  kiosks, fraud filters, staff training, and an ADA concierge
- **Keyboard shortcuts:** `1` Scan · `2` VIP · `3` Help Desk · `4` ADA ·
  `5` Fraud Review
- Progress, upgrades, and high score persist in `localStorage` — no backend.

## Local development

Requires Node.js 20+ (LTS recommended).

```bash
npm install     # first time
npm run dev     # start the dev server (http://localhost:5173)
npm run build   # typecheck + production build into dist/
npm run preview # serve the production build locally
npm run typecheck # TypeScript check only
```

## GitLab Pages deployment

The included [.gitlab-ci.yml](.gitlab-ci.yml) deploys automatically:

- On feature branches: a `build` job verifies `npm run build` passes.
- On the default branch: the `pages` job builds the app and publishes the
  Vite `dist/` output as the `public` artifact, which GitLab Pages serves at
  `https://<group>.gitlab.io/<project>/`.

No extra GitLab configuration is needed beyond enabling Pages for the
project (Settings → Pages on most instances).

### Changing the Vite base path

`vite.config.ts` ships with `base: './'` (relative paths). This works out of
the box for GitLab Pages project URLs like
`https://<group>.gitlab.io/<project>/` **and** for custom domains at the
root, because the built HTML references assets relative to itself.

If you later need absolute URLs — for example if you add client-side routing
with history mode, or serve the app behind a proxy that rewrites paths — set
the base explicitly:

```ts
// vite.config.ts
export default defineConfig({
  base: '/<project>/', // must match your GitLab Pages subpath
  plugins: [react()],
});
```

You can also drive it from CI without editing the file:

```ts
base: process.env.VITE_BASE_PATH ?? './',
```

and set `VITE_BASE_PATH: "/$CI_PROJECT_NAME/"` in `.gitlab-ci.yml` variables.

## Project structure

```
src/
  components/   React UI (GameShell orchestrates a level run)
  data/         Fan scenarios, levels, quizzes, upgrades — pure data
  game/         Engine, scoring, difficulty, types, storage — pure logic
  styles/       global.css (tokens/reset) + game.css (screens)
```

Game logic is deliberately kept out of components: `src/game` contains pure
functions (`resolveAction`, `tick`, `advanceFan`, `starsForLevel`, …) that
take state in and return state out, so the engine is unit-testable without
rendering anything.

## Accessibility

- Large touch-friendly buttons, bottom-anchored for one-handed play
- Full keyboard play via number keys, semantic buttons, visible focus rings
- Correct/incorrect feedback uses icons and text, never color alone
- Respects `prefers-reduced-motion`

## Future roadmap (not in v1)

- Real brand skinning
- Educational copy review with ticketing-industry partners
- App/site embed mode
- Shareable score cards
- Daily challenge mode
- Bot-defense mini-game
- Venue map mini-game
- Support scenario challenge
- Real analytics
- CMS-driven levels
- App Store / Play Store wrapper
