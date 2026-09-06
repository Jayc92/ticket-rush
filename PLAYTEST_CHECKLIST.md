# Ticket Rush — Playtest Readiness Checklist

Prepared for external playtesting (first-time players, 5–10 min sessions).
Reviewed as a usability researcher + senior game designer, walking Menu →
Training → L1 → L2 → L5 → Endless as a brand-new player.

Ranking: **Critical** (blocks a good first session) → **High** (likely to
confuse/frustrate many) → **Medium** (worth doing later) → **Low** (polish).

Per the brief: **only Critical and High are implemented this pass.** Medium and
Low are logged as future work.

---

## CRITICAL

### C1 — First-time players are not guided into Training Shift *(FIXED)*
**What:** On a fresh save the hero button reads **"Continue · Level 1"** and is
the biggest, brightest element on the menu. Training Shift ("Learn the lanes")
is a smaller secondary chip. New players tap the obvious big button and skip the
tutorial entirely.
**Why it matters:** The whole difficulty design *assumes Training taught the
controls* (per the design philosophy — "Campaign reinforces, doesn't reteach").
A player who skips Training meets five unexplained lanes in Level 1 and has to
reverse-engineer the rules under a timer. That is the #1 predictor of a
first-session quit, and it will pollute *every* piece of playtest feedback
("I didn't understand what to do") — masking the real signal we want.
**Fix implemented:** On a fresh save (no training, no stars) the hero CTA
becomes **"Start Here · Training Shift"** pointing at Training, and the word
"Continue" is corrected to **"Start · Level 1"** for players who never continued.
Once the player has cleared Training or earned any star, the CTA reverts to the
normal Continue-campaign behavior. No new UI, no layout change — same button,
smarter target + copy.

### C2 — The ticket pill's colour is a perfect answer key *(FIXED)*
**What:** The pill's colour comes from `pillVariant(fan.issueType)` in
`src/components/FanCard.tsx`, and every scenario's `issueType` is set to the type
that *resolves* the ticket rather than the type it *appears* to be. Measured
across all 43 scenarios, the pill colour equals the correct lane **43/43 times —
including 5/5 fakeouts and 6/6 complex reads.** The pill's words are nearly as
revealing: 10 of the 11 distinct labels map to exactly one lane ("Verified
Ticket" is the only ambiguous one, covering both Scan and Help Desk).
**Why it matters:** A player who memorises five colours can clear all eight
levels at full accuracy without reading a single scenario sentence. This was
demonstrated, not theorised — Level 1 was cleared by a script that mapped pill
colour to the matching lane key and read no prose at all. The consequence is that
the complexity tiers introduced in this pass (`obvious` / `standard` / `fakeout` /
`complex`) shape only the prose, and the prose is optional. Pace, lane frequency,
pressure and the reaction window are all still real difficulty; *reading
comprehension is not*, once the colour code is learned. `vip-6` shows the shape
of the problem: the prose is written to tempt a VIP tap, but the pill quietly
says Scan, which is the right answer.
**Why it was surfaced rather than fixed in that pass:** The behaviour was a
deliberate fairness decision recorded in this document ("the pill always matches
the true answer"), and it sits directly on the project's fairness rule — *the
player should lose because they rushed, not because the wording was ambiguous.*
Separating the pill's **apparent** type from the ticket's **resolving** type
changes what "fair" means in this game, so it was raised as a design call rather
than taken unilaterally. It was subsequently approved.

**Fix implemented:** `FanScenario` gained an optional, presentation-only
`apparentIssueType`. `FanCard` renders the pill from
`fan.apparentIssueType ?? fan.issueType`; nothing else reads it. The engine still
resolves eligibility from `issueType` and still judges `correctAction` alone —
`resolveAction` and the scoring path were not touched, and the CSS bundle hash is
byte-identical, so no UI was redesigned.

Only `fakeout` and `complex` fans may carry it, so `obvious` and `standard` keep a
truthful pill and Levels 1–2 stay a clean teaching surface. Setting it is a
promise enforced by the simulation: the scenario text must carry one decisive,
objective clue that proves `correctAction`, and every misleading fan has an audit
comment recording (apparent reading / tempting wrong lane / decisive clue).
Accessibility deception runs one way only — an ADA pill always means ADA; the sole
permitted misdirection is the kind one, a plain-looking ticket that turns out to
need step-free entry.

The scenario pool grew 43 → 62 to carry the curve. 17 fans now show a misleading
pill (11 of 16 fakeouts, 6 of 14 complex), so deception is bounded, not universal
— five fakeouts and eight complex fans keep a truthful pill and mislead by tone or
by requiring two facts to be combined. Pill *words* are ambiguous too now:
"Verified Ticket" spans all five lanes, "VIP Pass" spans four, "Resale Ticket"
three. Realised misleading-pill share per level, over 10 seeds: L1 0.0%, L2 0.0%,
L3 11.7%, L4 18.6%, L5 19.3%, L6 26.9%, L7 30.0%, L8 37.7%. The campaign curve in
`levels.ts` was not changed — the whole curve came from scenario data.

**Verified:** a pill-colour-only strategy driven through the real engine over 10
seeds per level now scores 60% accuracy and 1.0★ at Level 8 and clears it 0% of
the time, versus 100% / 3.0★ for informed play; across the campaign it forfeits
~29% of available stars and cannot finish the game. Live in-browser playtest
agrees: pill-only failed Level 8 at fan 11/22 with line pressure at 100, while
informed play cleared 22/22 perfect.

---

## HIGH

### H1 — "Continue" is the wrong verb before you've started *(FIXED with C1)*
**What:** A brand-new player who has literally never played sees "Continue."
**Why it matters:** Small but real credibility hit — "continue *what*?" It reads
like the save is broken or like they missed something. Fixed alongside C1: the
label is state-aware ("Start" vs "Continue").

### H2 — First fan card leads with the fan NAME, burying the decision info
**What:** The fan card's largest text is the fan's name (e.g. "Zoe"); the
ticket-type pill and scenario are what actually drive the decision.
**Why it matters:** New players spend the first few fans reading names before
learning to look at the pill/scenario. It slows the "recognize the pattern"
learning the game is built around.
**Decision:** NOT changing this pass — it's a **UI/layout** change, which is
explicitly out of scope, and the ticket-type pill is already high-contrast and
color-coded. Logged for a future copy/UI pass. (Downgraded from an edit to an
observation to respect "do not redesign the UI.")

---

## MEDIUM (future work — not implemented)

- ~~**M1 — Meters (Confidence / Line Pressure) are never explicitly explained.**~~
  *RESOLVED in the Onboarding + Difficulty Progression pass.* The first campaign
  level now runs a five-step HUD tour (Confidence, Pressure, decision timer,
  combo, the five lanes) before the clock starts. It is the "one-time coach
  tooltip" this entry asked for, built on a shared `Tour` overlay.
- ~~**M2 — Level 1 has only one scenario per non-scan lane (minLevel-1 pool).**~~
  *RESOLVED in the same pass.* `minLevel` is gone; difficulty is gated by
  scenario complexity tier instead. Three more unmistakable scenarios were added
  (`vip-7`, `vip-8`, `ada-7`) and the simulation now asserts every lane has at
  least three `obvious` scenarios, so a Level 1 replay varies.
- **M3 — Endless is locked until the whole campaign is cleared.** A 5–10 min
  playtester will never see it. Acceptable for this test (we're studying the
  first session), but worth noting the mode gets zero playtest coverage.
- **M4 — Upgrade panel appears after every level even with 0 affordable
  upgrades early on.** One extra tap ("Next venue") on levels where the player
  can't buy anything. Minor; the panel also teaches that upgrades exist.

## LOW (polish — not implemented)

- **L1 — `Reset progress` uses a native `window.confirm`.** Works, but style
  differs from the game's modals. Cosmetic.
- **L2 — Quiz "Continue" and result "Continue" use the same label** across
  different modals. Never seen simultaneously, so no real confusion.
- **L3 — No audio-on/off affordance surfaced to the player** (sound exists but
  is controlled only via the settings flag). Most arcade players expect a mute
  toggle; low priority for a short playtest.

---

## What is already working well (intentionally NOT touched)

- Training Shift coach copy — short, imperative, one lane at a time. Excellent.
- Lane buttons — large, color-coded, keyboard shortcuts shown. Clear.
- Fakeout fairness — fakeouts test attention, not hidden information: every fan
  carries one decisive, objective clue in the scenario text. Since C2 the pill may
  disagree with that clue on `fakeout` and `complex` fans, so the clue is what
  resolves the ticket rather than the label. `obvious` and `standard` pills stay
  truthful, which is what keeps Levels 1–2 teachable.
- Between-level flow (result → quiz → upgrades → next) — logical, no dead clicks.
- Pacing/timer curve and no-3-in-a-row rhythm — tuned in prior passes, verified
  by simulation.
- Combo escalation, medals, Operator Rank — good reward feedback.
