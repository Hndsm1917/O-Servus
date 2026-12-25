# Design system

> **Status:** in use on the site and in the admin · **Updated:** 2026-12-25

One brand, two surfaces. The **landing** surface convinces someone who sees the project for the first time. The **learning** surface stays out of the way of someone who is already studying. Components share their markup, tokens change the look.

Live examples are on the page `/style-guide`. The code is the package `packages/styles` (`@o-servus/styles`): an app loads `@use '@o-servus/styles/all'` once, a component loads `@use '@o-servus/styles/mixins'`.

## Priorities

1. **Accessibility.** It comes before any style decision. The level is WCAG 2.2 AA.
2. **Clarity.** It is obvious what to press and what happened.
3. **Character.** Red, large type, an Austrian tone.

## Surfaces

| | `data-surface="landing"` | `data-surface="learning"` |
|---|---|---|
| Purpose | raise interest and lead to the sign-up | let people study in peace |
| Background | warm off-white with a few red "stages" | white and grey-blue panels |
| Action | brand red, a white button on a stage | petrol, the only interactive colour |
| Red | brand and main action | only "incorrect" |
| Headings | up to 5.25em, weight 500, tight | up to 2.25em, weight 700, normal tracking |
| Corners | 1.125em, 1.5em, 2em | 0.5em, 0.75em |
| Shadows | soft | none |
| Motion | one: the stage widens slightly on scroll | changes of state only, 150 ms |

Surfaces can be nested: a game with the surface `learning` stands on a stage of the landing page. In high-contrast mode both become one black-and-white surface, where icons, borders and words carry the meaning.

## Rules

Colour:

- Components use roles (`--fill-accent`), never raw colours (`--color-red-500`).
- Colour alone never carries a state. An icon, a shape or a word goes with it.
- The border of a field or an answer option is `--color-border-control`, at least 3:1. `--color-border` is decorative.
- Dusty rose is a background or a soft edge (`--wash-rose`, `--border-rose`), not a button, badge or active state.
- The gender of nouns has no colour code: green and red already mean "correct" and "incorrect".

Behaviour in exercises:

- The main button is never disabled. Pressed too early, it says what is missing.
- An empty answer is not a mistake. It gets a notice without red. A changed answer loses its verdict until the next check.
- When a button disappears after a press, focus moves to what replaced it, but never to a button that erases something: one Enter too many must not cost progress. Holding Enter does not run through several steps.
- The result message is rendered anew on every press, otherwise a screen reader stays silent when the result is the same.

Learning area:

- One page has one main action. What else is possible is folded (`<details>`) or a secondary button. Where every entry of a list has the same action, like "Train" on the own lists, it is one primary button per entry and none for the page.
- The menu has at most four entries, each one a word. On a wide screen it stands on the left, below 60em it is a bar at the lower edge, in reach of a thumb. Settings are on the profile page and not in the menu.
- `app-section-tabs` connects the pages of one section. They are links with `aria-current`, not an ARIA tab list.
- A training session has no menu: the word, the answer and one way out.

Landing page:

- Three stages: the first screen, the way to the exam, the sign-up. The text edge of header, sections, stages and footer is the same, `--landing-edge` from `landing-layout`.
- It shows instead of telling. One screen has one thought, one picture or action and one or two lines. Details are folded into the questions. The guide value is 270 visible words per page.
- A word is recognised by its picture, not by its translation (`app-picture`). A picture with `label` has a name for screen readers; without it the text next to it already says the same.
- It promises only what exists. While `signupsEndpoint` is empty, the form itself says that the entry stays in the browser.
- `.offset-grid` is for secondary sections, not for the sign-up or the word pairs.

Everywhere:

- Links to Impressum and Datenschutz (`app-legal-links`) are in the footer of every page.
- There are no endless animations. Motion longer than five seconds needs a pause button (WCAG 2.2.2).
- Small spaces (`--space-*`) inside a component, large ones (`--section-space`, `--panel-space`) between sections and in panels.

## Components

| Where | Names |
|---|---|
| Shared | `.btn`, `.card`, `.badge`, `.field`, `.range`, `.slider-dots`, `.toggle`, `.toggle-group`, `.link` |
| Landing | `.stage`, `.eyebrow`, `.word-pair`, `.offset-grid`, `.btn--stage`, `.card--rose` |
| Landing, Angular | `app-picture`: flat pictures on the tokens `--art-*`; `app-landing-quiz`: three phrases, one press per answer |
| Learning | `.page`, `.panel`, `.choice` (radio and checkbox), `.choices--row`, `.notice`, `.progress` |
| Learning, Angular | `app-aside`: the menu; `app-section-tabs`: pages of one section; `app-drawer`: side panel on the native `<dialog>`, which keeps and returns focus |
| Directives | `appFocusOnRender`: focus on the message that replaced the pressed button; `appScrollTo`: jump to an anchor |

## Where the tokens come from

The visual references are local files and not part of the repository.

| Token | Source | Change |
|---|---|---|
| `--color-red-500` `#e2001a` | the O-Servus brand | none |
| `--stage-glow` `#c50017` | nestjs.com, first screen, `#fa1f44` | darker: white text on `#fa1f44` has 3.92:1, here 6.20:1 |
| `--stage-glow-rose` | nestjs.com, `#ee316f` | 28 % rose mixed with red, 5.33:1 instead of 3.95:1 |
| `--stage-base` `#3d0a15` | nestjs.com, `#050303` and `#360910` | wine instead of black |
| `--color-wine-*` | nestjs.com, dark neutrals | lighter and calmer |
| `--color-rose` | angular.dev, `oklch(69.02% .277 332.77)` | a third of the saturation, hue 350: at 330–340 it turns lilac next to wine |
| `--color-petrol-700` `#00436b` | FinanzOnline, link colour | none; the other steps are derived |
| `--color-slate-100` `#f2f4f7` | FinanzOnline, panel background | none |
| `--color-slate-50/200/600/900` | FinanzOnline (Bootstrap) | none |
| `--color-slate-500` `#5c656e` | Bootstrap `#6c757d` | darker: `#6c757d` has 4.25:1 on a panel |
| status colours in learning | Bootstrap `*-text-emphasis`, `*-bg-subtle` | none in the light theme |
| Manrope | nestjs.com | own files; Geist Mono is left out, monospace speaks to developers |

The picture colours (`--art-*`) belong to a tomato or a tram, not to the interface. They carry no meaning, so `check:contrast` leaves them out. Rose is mixed in `srgb`: `oklch` shifts it to peach on off-white and loses contrast on red.

## Typeface

Manrope, SIL OFL 1.1 (`packages/styles/fonts/OFL.txt`), with Latin, extended Latin and Cyrillic, 54 KB in total. It is self-hosted, so the visitor's IP address does not go to a third-party CDN (GDPR). The metrics of the fallback Arial are adjusted, so the text does not jump while the font loads.

One limit: the capital `I` and the small `l` look almost the same.

## Text size

Sizes inside components are in `em`, so only the surface sets a size.

| Surface | `font-size` | Effect |
|---|---|---|
| Learning | `1rem` | the size the reader has chosen, in every window |
| Landing | `clamp(1rem, 1em, 1.25rem)` | grows with the window (`1em` comes from the Resizer), within limits |

Both limits are needed. Without the lower one the body text is 12px on a 1440×900 window and a browser zoom of 110 % changes nothing. Without the upper one large headings cannot be doubled on windows from 3000px, which WCAG 1.4.4 requires.

## Checks

- `pnpm check:contrast` resolves the tokens as a browser does and checks the pairs in 12 modes: three surfaces (with pages that have no `data-surface`), two themes, normal and high contrast. It is part of `pnpm test:scripts` and of CI. `--all` prints every value.
- `axeViolations(host)` from `src/testing/axe.ts` runs axe with the WCAG 2.2 AA rules inside a normal spec. Contrast and target size are off there, because jsdom computes neither colours nor layout. `style-guide.spec.ts` is an example.

Neither check sees the order of focus, a missing focus ring, a state shown only by colour or text that is too small. These need a person: keyboard, VoiceOver, 200 % zoom.

What the layout does and what a page has to do:

- **Page title** (2.4.2): `PageTitleStrategy` sets it from the key of the route and changes it with the menu language.
- **Navigation in the app:** `PageNavigation` moves focus to `#main-content` and announces the new page in a live region. The first load and anchors leave focus alone.
- **Course language** (3.1.2): every course text needs the directive `appContentLang` in its template. The language itself is set once, in `CONTENT_LANG`. The learner's own words are not marked, because their language is unknown.

## Adding something

- **Token:** raw value and role in `_tokens.scss`, overrides in `_surfaces.scss`, the pair in `PAIRS` of `scripts/check-contrast.mjs`.
- **Dependent tokens:** `var()` is resolved where it is declared. If a surface changes `--text-accent` and `--text-link` was defined from it on `:root`, the surface has to repeat `--text-link`.
- **Component:** a file in `packages/styles/components/`, a line in `_components.scss`, an example in `/style-guide`.
