---
name: ControlPagos
description: A calm, hairline-ruled personal ledger instrument built across four WCAG AA dark themes with one-tap WhatsApp statements and pure white receipts.
colors:
  accent: "#22b8a7"
  action: "#0f766e"
  action-hover: "#115e59"
  accent-soft: "#6ee7d8"
  positive: "#34d399"
  negative: "#fb7185"
  danger: "#a23c4e"
  danger-hover: "#8c3343"
  note-hue: "#e0b86c"
  banner-ink: "#16140f"
  canvas: "#071b25"
  panel: "#0d2834"
  border-base: "#173b47"
  muted: "#76909a"
  text-muted: "#a7bbc2"
  text: "#eef7f5"
  strong: "#ffffff"
  surface-elevated: "color-mix(in srgb, #0d2834 58%, #173b47)"
  surface-subtle: "color-mix(in srgb, #0d2834 45%, #071b25)"
  surface-hover: "color-mix(in srgb, #ffffff 6%, transparent)"
  surface-active: "color-mix(in srgb, #22b8a7 14%, transparent)"
  border-hairline: "color-mix(in srgb, #173b47 82%, transparent)"
  border-strong: "color-mix(in srgb, #76909a 42%, #173b47)"
  tint-positive: "color-mix(in srgb, #34d399 12%, transparent)"
  tint-negative: "color-mix(in srgb, #fb7185 12%, transparent)"
  tint-accent: "color-mix(in srgb, #22b8a7 14%, transparent)"
  tint-note: "color-mix(in srgb, #e0b86c 10%, #0d2834)"
  border-note: "color-mix(in srgb, #e0b86c 34%, transparent)"
  receipt-paper: "#ffffff"
  receipt-ink: "#111827"
  receipt-ink-secondary: "#4b5563"
  receipt-negative: "#b42336"
  receipt-rule: "#e5e7eb"
typography:
  display:
    fontFamily: "\"Segoe UI Variable\", \"SF Pro Text\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, system-ui, sans-serif"
    fontSize: "2.85rem"
    fontWeight: 750
    lineHeight: 1.05
    letterSpacing: "-0.03em"
    fontFeature: "tnum"
  headline:
    fontFamily: "\"Segoe UI Variable\", \"SF Pro Text\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, system-ui, sans-serif"
    fontSize: "1.48rem"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "-0.02em"
    fontFeature: "tnum"
  title:
    fontFamily: "\"Segoe UI Variable\", \"SF Pro Text\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, system-ui, sans-serif"
    fontSize: "1.04rem"
    fontWeight: 700
    lineHeight: 1.3
    letterSpacing: "-0.02em"
  body:
    fontFamily: "\"Segoe UI Variable\", \"SF Pro Text\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, system-ui, sans-serif"
    fontSize: "0.92rem"
    fontWeight: 400
    lineHeight: 1.4
    letterSpacing: "0em"
    fontFeature: "tnum"
  label:
    fontFamily: "\"Segoe UI Variable\", \"SF Pro Text\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, system-ui, sans-serif"
    fontSize: "0.82rem"
    fontWeight: 600
    lineHeight: 1.35
    letterSpacing: "0em"
  mono:
    fontFamily: "ui-monospace, \"Cascadia Mono\", \"SF Mono\", Menlo, Consolas, monospace"
    fontSize: "0.82rem"
    fontWeight: 400
    lineHeight: 1.55
    letterSpacing: "0em"
rounded:
  xs: "6px"
  sm: "8px"
  control: "9px"
  nav: "10px"
  toast: "11px"
  md: "12px"
  lg: "14px"
  sheet: "1.25rem"
  full: "999px"
spacing:
  2xs: "0.2rem"
  xs: "0.5rem"
  sm: "0.75rem"
  md: "1rem"
  lg: "1.5rem"
  xl: "2rem"
  header-height: "56px"
  sidebar-width: "248px"
  shoulder-width: "310px"
  container-max: "1240px"
  ledger-max: "980px"
components:
  button-primary:
    backgroundColor: "{colors.action}"
    textColor: "{colors.strong}"
    rounded: "{rounded.control}"
    height: "38px"
    padding: "0 1rem"
  button-primary-hover:
    backgroundColor: "{colors.action-hover}"
    textColor: "{colors.strong}"
  button-secondary:
    backgroundColor: "{colors.panel}"
    textColor: "{colors.text}"
    rounded: "{rounded.control}"
    height: "38px"
    padding: "0 0.9rem"
  button-secondary-hover:
    backgroundColor: "{colors.surface-elevated}"
    textColor: "{colors.text}"
  button-ghost:
    textColor: "{colors.text-muted}"
    rounded: "{rounded.sm}"
    height: "34px"
    padding: "0 0.7rem"
  button-danger:
    backgroundColor: "{colors.danger}"
    textColor: "{colors.strong}"
    rounded: "{rounded.control}"
    height: "38px"
    padding: "0 1rem"
  button-danger-hover:
    backgroundColor: "{colors.danger-hover}"
    textColor: "{colors.strong}"
  icon-button:
    textColor: "{colors.text-muted}"
    rounded: "{rounded.control}"
    width: "36px"
    height: "36px"
  input-field:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.strong}"
    rounded: "{rounded.control}"
    height: "38px"
    padding: "0 0.8rem"
  chip:
    textColor: "{colors.text-muted}"
    rounded: "{rounded.sm}"
    height: "34px"
    padding: "0 0.75rem"
  chip-active:
    backgroundColor: "{colors.surface-active}"
    textColor: "{colors.accent-soft}"
    rounded: "{rounded.sm}"
    height: "34px"
    padding: "0 0.75rem"
  nav-item:
    textColor: "{colors.text-muted}"
    rounded: "{rounded.nav}"
    padding: "0.62rem 0.8rem"
  nav-item-active:
    backgroundColor: "{colors.surface-active}"
    textColor: "{colors.strong}"
    rounded: "{rounded.nav}"
    padding: "0.62rem 0.8rem"
  mobile-nav-add:
    backgroundColor: "{colors.action}"
    textColor: "{colors.strong}"
    rounded: "{rounded.full}"
    width: "46px"
    height: "46px"
  card-panel:
    backgroundColor: "{colors.panel}"
    textColor: "{colors.text}"
    rounded: "{rounded.lg}"
    padding: "1.1rem 1.2rem 0.95rem"
  auth-plate:
    backgroundColor: "{colors.panel}"
    textColor: "{colors.text}"
    rounded: "{rounded.lg}"
    width: "390px"
  toast-pill:
    backgroundColor: "{colors.panel}"
    textColor: "{colors.strong}"
    rounded: "{rounded.toast}"
    padding: "0.75rem 1rem"
  receipt-canvas:
    backgroundColor: "{colors.receipt-paper}"
    textColor: "{colors.receipt-ink}"
    rounded: "{rounded.sm}"
    width: "460px"
    padding: "38px 32px"
---

# Design System: ControlPagos

## Overview

**Creative North Star: "The Personal Cashbook"**

ControlPagos is a calm, hairline-ruled personal ledger built for a single owner managing receivables, payables, tutoring hours, savings, and recurring memberships across desktop web, PWA, and Android WebView. Every surface prioritizes immediate balance scanning and rapid one-handed capture over decorative chrome, uniting five financial modules and three system plates inside one disciplined dark instrument.

Instead of floating glass cards, rainbow per-section color coding, or marketing-style dashboard widgets, structure is drawn with crisp `1px` horizontal rules, restrained one-step tonal shifts, and tabular figures formatted to the cent. Every interactive surface adapts seamlessly across four user-pinned dark themes (`Green Cascade`, `Musgo`, `Arena`, `Niebla`) while exported client receipts deliberately step out onto pure white high-contrast paper so they read unmistakably when forwarded over WhatsApp.

**Key Characteristics:**
- Four pinned dark themes (`Green Cascade`, `Musgo`, `Arena`, `Niebla`) verified at WCAG AA (`>= 4.5:1`), persisted via `localStorage.themeIndex` and painted before first render.
- Unified `color-mix()` semantic layer so surfaces, hairlines, hover states, and note tints never drift off-theme.
- Zero external CDNs: local system neo-grotesque typography with global `tabular-nums` and local Font Awesome 6 iconography.
- Hairline-ruled ledgers with top-anchored inline quick capture, negative abonos highlighted in red, and warm-tinted non-monetary notes.
- Pure white (`#ffffff`) 2x Canvas PNG receipts and chronological plain-text WhatsApp statements as first-class outputs.

## Colors

ControlPagos ships four pinned dark palettes anchored on `Green Cascade` as the default `:root` theme, with every surface, border, and tint computed via `color-mix()` from 16 theme custom properties plus a dedicated pure-white light ink palette exclusively for exported PNG receipts.

### Primary
- **Cascade Teal (`--theme-accent`)** (`#22b8a7`): Active theme identity swatch, focused input borders, proportional accents, and the base hue mixed into `--surface-active` and `--tint-accent`.
- **Deep Action Teal (`--theme-action`)** (`#0f766e`): Filled primary buttons (`.btn-primary`), active WhatsApp preview tabs, and the mobile `+` trigger; holds `>= 4.5:1` contrast with `--theme-strong` ink.
- **Pressed Action Teal (`--theme-action-hover`)** (`#115e59`): Hover and active press state for primary buttons and the mobile `+` button.
- **Seafoam Accent Soft (`--theme-accent-soft`)** (`#6ee7d8`): High-legibility text accent on dark surfaces—used for active nav icons, keyboard focus rings (`outline: 2px solid`), inline links (`Ver detalle`, `Ver todos`), tutoring hour / savings totals, upcoming membership tags, and the brand wallet mark.

### Secondary
- **Mint Receivable (`--theme-positive`)** (`#34d399`): Positive net balances, `Me deben` totals, receivable line amounts, positive proportion bar fill, active membership dots, and success toast icons.
- **Coral Payable (`--theme-negative`)** (`#fb7185`): Negative net balances, `Debo` totals, negative abonos/retiros (`< 0`), overdue membership pills, danger icon hover, and error alerts.
- **Crimson Action (`--theme-danger`)** (`#a23c4e`) and **Crimson Hover (`--theme-danger-hover`)** (`#8c3343`): Solid destructive confirmation buttons (`.btn-danger`), maintaining WCAG AA contrast against `--theme-strong`.

### Tertiary
- **Ochre Note Hue (`--theme-note-hue`)** (`#e0b86c`): Non-monetary note tags, active `Nota` toggle chip, `0`-amount auto-note hint text, warm `fa-fire` clear-debt hover, and the offline status banner fill paired with dark **Banner Ink** (`#16140f`).

### Neutral
- **Abyssal Canvas (`--theme-bg-900` / `--surface-canvas`)** (`#071b25`): Page ground, sticky topbar, input field wells, and WhatsApp statement box background.
- **Deep Ledger Panel (`--theme-bg-800` / `--surface-panel`)** (`#0d2834`): Collapsible sidebar, expanded client drawers, telemetry strip, membership cards, modals, auth plates, toasts, and mobile bottom bar.
- **Slate Rule Base (`--theme-bg-700`)** (`#173b47`): Scrollbar thumb, proportion bar track, and base stroke mixed into `--border-hairline` and `--surface-elevated`.
- **Muted Steel (`--theme-muted`)** (`#76909a`): Inactive sidebar icons, muted status dots, and structural component mixed into `--border-strong`.
- **Soft Slate Ink (`--theme-text-muted`)** (`#a7bbc2`): Secondary metadata, dates, subtitles, inactive filter chips, navigation labels, and placeholder text.
- **Ledger Paper Ink (`--theme-text`)** (`#eef7f5`): Primary body copy, movement descriptions, person names in dashboard rows, and secondary button text.
- **Crisp Pure Ink (`--theme-strong`)** (`#ffffff`): Monumental balance figures (at zero), headings, active nav labels, primary button labels, and input values.
- **Receipt Paper Palette** (`#ffffff` ground, `#111827` primary ink, `#4b5563` dates/labels, `#b42336` negative abonos, `#e5e7eb` hairline dividers): Used solely inside the 2x Canvas PNG receipt renderer (`receiptImage.js`) so statements stay crisp when forwarded in light or dark chat apps.

### Theme Matrix & Semantic Derivations

All four themes map the exact same 16 CSS custom properties on `[data-theme="..."]` and resolve Tailwind utilities (`gray`, `brand`, `emerald`, `rose`, `white`) through `color-mix()` opacity helpers in `tailwind.config.cjs`:

| CSS Custom Property | Green Cascade (`0`, default) | Musgo (`1`) | Arena (`2`) | Niebla (`3`) |
|---|---|---|---|---|
| `--theme-bg-900` | `#071b25` | `#1a1d18` | `#1e1b17` | `#2a2d31` |
| `--theme-bg-800` | `#0d2834` | `#22261f` | `#27231e` | `#33373c` |
| `--theme-bg-700` | `#173b47` | `#30352b` | `#36302a` | `#42474d` |
| `--theme-muted` | `#76909a` | `#8a9283` | `#968b7c` | `#a0a6ad` |
| `--theme-text-muted` | `#a7bbc2` | `#a8b09d` | `#b3a999` | `#b8bdc3` |
| `--theme-text` | `#eef7f5` | `#dadfd2` | `#e2dbcf` | `#e0e3e6` |
| `--theme-strong` | `#ffffff` | `#ecefe6` | `#f0eadf` | `#eef0f2` |
| `--theme-accent` | `#22b8a7` | `#9fb389` | `#c8ad82` | `#aaa2c0` |
| `--theme-action` | `#0f766e` | `#56693f` | `#76603f` | `#5f5879` |
| `--theme-action-hover` | `#115e59` | `#4a5b36` | `#655235` | `#524b6a` |
| `--theme-accent-soft` | `#6ee7d8` | `#bfcfa9` | `#dcc6a0` | `#cdc7df` |
| `--theme-positive` | `#34d399` | `#9cc79a` | `#a0c49b` | `#a3d2b1` |
| `--theme-negative` | `#fb7185` | `#d89e8e` | `#dc9c8c` | `#e8a8a8` |
| `--theme-danger` | `#a23c4e` | `#8c4a3f` | `#8e4a3e` | `#8a4a52` |
| `--theme-danger-hover` | `#8c3343` | `#7a4036` | `#7b3f35` | `#783f47` |
| `--theme-note-hue` | `#e0b86c` | `#dccb9f` | `#e5cd9d` | `#e2d5b2` |

Derived semantic tokens computed for every active theme (`:root, [data-theme]`):
- `--surface-canvas`: `var(--theme-bg-900)`
- `--surface-panel`: `var(--theme-bg-800)`
- `--surface-elevated`: `color-mix(in srgb, var(--theme-bg-800) 58%, var(--theme-bg-700))`
- `--surface-subtle`: `color-mix(in srgb, var(--theme-bg-800) 45%, var(--theme-bg-900))`
- `--surface-hover`: `color-mix(in srgb, var(--theme-strong) 6%, transparent)`
- `--surface-active`: `color-mix(in srgb, var(--theme-accent) 14%, transparent)`
- `--border-hairline`: `color-mix(in srgb, var(--theme-bg-700) 82%, transparent)`
- `--border-strong`: `color-mix(in srgb, var(--theme-muted) 42%, var(--theme-bg-700))`
- `--tint-positive`: `color-mix(in srgb, var(--theme-positive) 12%, transparent)`
- `--tint-negative`: `color-mix(in srgb, var(--theme-negative) 12%, transparent)`
- `--tint-accent`: `color-mix(in srgb, var(--theme-accent) 14%, transparent)`
- `--tint-note`: `color-mix(in srgb, var(--theme-note-hue) 10%, var(--theme-bg-800))`
- `--border-note`: `color-mix(in srgb, var(--theme-note-hue) 34%, transparent)`

Theme persistence stores the active theme index (`0..3`) in `localStorage.themeIndex`. An inline early-boot `<script>` in `<head>` sets `document.documentElement.dataset.theme` on `index.html`, `login.html`, and `offline.html` (and syncs `<meta name="theme-color">` immediately on `login.html` and `offline.html`, and inside `app.applyTheme()` on `index.html`).

### Named Rules
**The Theme-Bound Derivation Rule.** Every workspace surface, hairline, hover fill, and status tint derives from the active theme's 16 CSS custom properties via `color-mix()`—never hardcode uncoupled grays, bright primaries, or rainbow per-section accents. Only the offline alert banner ink (`#16140f`) and the exported white PNG receipt (`#ffffff` paper) sit outside the dark theme ramp.

**The Signed-Polarity Rule.** Positive receivable balances and charges take the theme's positive tone (`--theme-positive`), debts owed and negative abonos/retiros (`< 0`) take the theme's negative tone (`--theme-negative`), settled zero balances settle to strong ink (`--theme-strong`), and non-monetary notes isolate into warm note-hue tint (`--tint-note`) so sums remain legible at a glance.

**The Pre-Paint Theme Rule.** Theme selection persists in `localStorage.themeIndex` (`0..3`) and is applied by an inline `<head>` script on every entry surface (`index.html`, `login.html`, `offline.html`) before first paint so the canvas never flashes the wrong palette.

## Typography

**Display Font:** `"Segoe UI Variable"`, `"SF Pro Text"` (with `-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, system-ui, sans-serif` fallback)
**Body Font:** `"Segoe UI Variable"`, `"SF Pro Text"` (with `-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, system-ui, sans-serif` fallback)
**Label/Mono Font:** `ui-monospace`, `"Cascadia Mono"`, `"SF Mono"` (with `Menlo, Consolas, monospace` fallback; used for WhatsApp plain-text previews)

**Character:** A single local system neo-grotesque stack engineered for crisp, zero-network legibility on Windows desktop and Android WebView, using intermediate variable weights (`550`, `650`, `750`), tight negative display tracking, and global `tabular-nums` across every ledger column. Root font size is set to `15px` (`1rem = 15px`) with antialiased smoothing.

### Hierarchy
- **Display** (`750` weight, `2.85rem` / `42.75px` desktop, `2.25rem` / `33.75px` mobile, `1.05` line-height, `-0.03em` tracking, `tabular-nums`): Monumental `Balance neto` hero readout on Resumen.
- **Headline** (`700` weight, `1.48rem` / `22.2px`, `1.2` line-height, `-0.02em` tracking): Section titles (`Por Cobrar (Deben)`, `Por Pagar (Debo)`, `Horas Clases`, `Ahorros`, `Membresías`), paired inline with `1.32rem` (`19.8px`) section totals; membership card prices scale at `1.6rem` (`24px`).
- **Title** (`700` / `650` weight, `1.04rem`–`1.15rem` / `15.6px`–`17.25px`, `1.3` line-height, `-0.02em` tracking on brand): Brand wordmark (`1.04rem`), dashboard section heads (`Me deben`, `Debo`), right shoulder title (`0.96rem`), client group names (`1rem`, `650` weight), membership titles (`1.05rem`), and system plate headers (`1.15rem`).
- **Body** (`400`–`550` weight, `0.92rem`–`1rem` / `13.8px`–`15px`, `1.4` line-height): Movement descriptions (`0.92rem` with `pre-wrap`), navigation items (`0.91rem`, `500` weight), input values (`0.9rem`, raised to `16px` in mobile inline capture to prevent auto-zoom), and confirmation body copy (`0.88rem`, `text-wrap: pretty`).
- **Label** (`550`–`650` weight, `0.75rem`–`0.84rem` / `11.25px`–`12.6px`, `0em` tracking, sentence case): Timestamps (`0.82rem`), group counts and filter chips (`0.82rem`), inline hints (`0.82rem`), form field labels (`0.84rem`), sidebar badges and group headings (`0.75rem`), and mobile bottom-bar captions (`0.75rem`).
- **Mono** (`400` weight, `0.82rem` / `12.3px`, `1.55` line-height): Pre-formatted WhatsApp plain-text preview (`.wa-pre`) inside the statement drawer.

### Named Rules
**The Tabular Ledger Rule.** `font-variant-numeric: tabular-nums` is enforced globally on `body` and every financial readout, formatted strictly in USD with `.` for thousands and `,` for decimals (`$1.250,50`, `-$40,00`, `$0,00`) and decimal commas for tutoring hours (`5,5 h`), so stacked columns align down to the cent.

**The Plain-Label Rule.** Section headers, balance titles, and navigation group headings (`Datos`, `Balance neto`, `Próximos pagos`) use quiet sentence-case weights and muted ink—never uppercase tracked eyebrows or decorative kickers.

## Layout

ControlPagos uses a full-viewport application shell (`100vh`) with an independent scrollable workspace (`#app-scroll-container`) and two distinct container widths: `1240px` max-width on the workspace canvas (`#main-view`, padded `1.75rem 2rem 3.5rem` on desktop) and `980px` max-width for focused ledger and membership lists (`.ledger-shell`).

- **Desktop App Shell (`>= 768px`):** A collapsible `248px` left sidebar (`.app-sidebar`, animated over `180ms cubic-bezier(0.22, 1, 0.36, 1)` to `0px` via `.sidebar-collapsed`) sits flush against the main workspace. Its `56px` `.brand-bar` aligns pixel-for-pixel with the sticky `56px` `.app-header`. Desktop view switches enter with a quiet `180ms cubic-bezier(0.25, 1, 0.5, 1)` `6px` upward fade.
- **Resumen Asymmetric Grid:** Above `1060px`, Resumen pairs a flexible left ledger column (`minmax(0, 1fr)`) with a `310px` right shoulder rail (`.dash-shoulder`, separated by `2rem` gap, `1.75rem` left padding, and a `1px` `--border-hairline` vertical rule) for `Próximos pagos`, anchored underneath by a full-width 3-column `.telemetry-strip` (`Horas Clases · Ahorros · Membresías`).
- **Tablet Reflow (`<= 1060px`):** `.dash-top-grid` stacks into a single column (`gap: 1.5rem`), converting the shoulder rail's vertical divider into a `1px` top hairline (`padding-top: 1.25rem`).
- **Mobile Shell (`<= 767px`):** The sidebar hides and the topbar displays the compact `.mobile-brand` with safe-area top padding (`min-height: 3.75rem`; theme label hides below `640px`). Main content switches to `1.15rem 1rem` horizontal padding with `calc(6.5rem + env(safe-area-inset-bottom))` bottom clearance for the fixed 5-slot `.mobile-bottom-nav` (`repeat(2, minmax(0, 1fr)) 3.75rem repeat(2, minmax(0, 1fr))`). Membership grids and telemetry cells stack to single columns; modals anchor to the viewport floor as `90dvh` bottom sheets; view-enter animations turn off for instant touch response.
- **Spacing Rhythm:** Built on `0.2rem` micro-gaps (tool clusters, nav stack), `0.5rem`–`0.75rem` control spacing (inline forms, record rows, topbar controls), `1rem` section rhythm (search controls, membership grid gap, mobile gutters), `1.5rem`–`1.65rem` vertical section cadence, and `2rem` desktop column gutters.

### Named Rules
**The Flush 56px Seam Rule.** On desktop, the collapsible `248px` sidebar header (`.brand-bar`) and the sticky main topbar (`.app-header`) share an exact `56px` height and continuous `1px` bottom hairline, keeping navigation and workspace welded on one horizontal axis.

**The Two-Row Mobile Capture Rule.** Below `767px`, quick inline ledger entry breaks out of the 4-column desktop grid into two full-tap `44px` (`16px` font) rows with `Descripción` spanning 100% of row 1 and `Monto`, `Nota`, and `Agregar` sharing row 2—preventing cramped typing and iOS auto-zoom.

## Elevation & Depth

ControlPagos is a flat, hairline-and-tone system at rest. Resting workspace hierarchy never relies on ambient drop shadows, gradients, or glassmorphism; instead, it separates planes using tonal steps (`--surface-canvas` -> `--surface-subtle` -> `--surface-panel` -> `--surface-elevated`) and `1px` rules (`--border-hairline` between siblings, `--border-strong` at structural heads and overlays). Drop shadows appear strictly when a layer floats above the ledger or presents a paper receipt over dark chrome.

### Shadow Vocabulary
- **Overlay Elevation (`--shadow-overlay`)** (`box-shadow: 0 18px 42px rgba(0, 0, 0, 0.42)`): Floating theme dropdown (`.theme-menu`), modal dialogs and confirmation alerts (`.cp-modal-panel`), toast notifications (`.toast-pill`), mobile pop-up trays (`#mobile-menu`, `#quick-add-menu`), and centered authentication/lock/offline plates (`.auth-plate`).
- **Receipt Preview Lift** (`box-shadow: 0 10px 26px rgba(0, 0, 0, 0.28)`): Applied to the pure white `.wa-canvas-preview` image inside the dark WhatsApp statement drawer.
- **Pull-to-Refresh Pill** (`box-shadow: 0 12px 28px rgba(0, 0, 0, 0.24)`): Floating circular mobile refresh indicator (`.pull-refresh-indicator`) pulled down from under the topbar.

### Named Rules
**The Hairline-First Surface Rule.** Resting workspace structure—dashboard lists, client ledgers, shoulder rails, and membership cards—never uses drop shadows or glass blur; hierarchy comes from one-step tonal shifts (`--surface-canvas` to `--surface-panel`) and crisp `1px` hairlines (`--border-hairline` / `--border-strong`).

**The Overlay-Only Shadow Rule.** Drop shadows (`--shadow-overlay: 0 18px 42px rgba(0, 0, 0, 0.42)`) are reserved for true floating layers that sit over the ledger—theme menu, dialogs, confirmation alerts, toasts, mobile pop-up trays, and standalone authentication/offline plates—plus restrained elevation on the pull-to-refresh pill and white receipt preview.

## Shapes

The system uses crisp, utility-grade rounded rectangles paired with horizontal hairlines and full-pill semantic tags. Corner radii step predictably by containment level so nested controls sit concentrically inside panels without looking bulbous or boxy:

- **Nested Tabs (`6px`):** `.wa-tab` inside its `8px` `.wa-tabs` segmented wrapper.
- **Compact Actions & Chips (`8px`):** Filter/sort `.chip`, `.btn-ghost`, `.copy-mini`, `.brand-mark`, `.shoulder-item-btn`, `.wa-canvas-preview`, and `.skel-block`.
- **Standard Interactive Controls (`9px`):** `.btn-primary`, `.btn-secondary`, `.btn-danger`, `.icon-btn`, `.theme-btn`, `.input-field`, `.note-chip`, `.record-row--note`, and `.wa-pre`.
- **Navigation Rows & Badges (`10px`):** `.nav-item`, `.mobile-nav-item`, and `.alert-bell-badge`.
- **Floating Notices (`11px`):** `.toast-pill`.
- **Medium Containers (`12px`):** `.theme-menu`, `.wa-box`, `.alert-banner`, and `.state-panel`.
- **Primary Plates & Cards (`14px`):** `.telemetry-strip`, `.mem-card`, `.auth-plate`, `.cp-modal-panel`, `#mobile-menu`, and `#quick-add-menu`.
- **Mobile Bottom Sheets (`1.25rem 1.25rem 0 0`):** Modal and confirmation sheets docked flush to the bottom edge below `767px`.
- **Full Pills & Circles (`999px`):** Status dots (`.cp-dot`, `8px`), theme swatches (`0.75rem` with dual ring), `.proportion-bar` (`9px` track), `.entry-tag`, `.due-pill`, `.pull-refresh-indicator` (`2.75rem`), and the mobile `+` button (`46px`).

### Named Rules
**The Concentric Utility Radius Rule.** Radii scale strictly by container role—`6px` nested tabs, `8px` chips and ghost buttons, `9px` inputs and action buttons, `10px` nav rows, `12px` banners and receipt boxes, `14px` cards and modals (`1.25rem` top corners on mobile bottom sheets), and `999px` status pills, dots, progress tracks, and the mobile `+` trigger—with zero sharp-offset shadows or decorative corner cuts.

## Components

Every component is built for tactile clarity at low visual volume: crisp `1px` borders, `38px` desktop (`44px` mobile inline) hit heights, clear keyboard focus outlines (`2px solid var(--theme-accent-soft)`, `2px` offset), and `prefers-reduced-motion` safety (`0.01ms` transition clamp).

### Buttons
Quiet, crisp action bars sized consistently to align beside inputs and ledger rows.
- **Shape:** Standard utility radius (`9px` on filled/bordered buttons, `8px` on ghost and mini-copy controls).
- **Primary (`.btn-primary`):** Solid `--theme-action` background (`#0f766e` default), `--theme-strong` label (`0.88rem`, `600` weight), `38px` height, `0 1rem` padding. Hover shifts cleanly to `--theme-action-hover` (`140ms ease`); disabled drops to `0.65` opacity.
- **Secondary (`.btn-secondary`):** `--surface-panel` fill with `1px solid var(--border-hairline)`, `--theme-text` label (`0.86rem`, `500` weight), `38px` height, `0 0.9rem` padding; hover lifts fill to `--surface-elevated` and stroke to `--border-strong`.
- **Ghost (`.btn-ghost`):** Transparent rest state, `--theme-text-muted` label (`0.85rem`, `500` weight), `34px` height, `0 0.7rem` padding; hover reveals `--surface-hover` and `--theme-strong` ink.
- **Danger (`.btn-danger`):** Solid `--theme-danger` fill, `--theme-strong` label (`0.88rem`, `600` weight), `38px` height, `0 1rem` padding; hover darkens to `--theme-danger-hover`.
- **Icon Actions (`.icon-btn`):** `36px × 36px` (`40px` bordered panel squares inside mobile `.group-tools`, `38px` inside mobile `.record-actions`), transparent at rest with semantic hover variants: default (`--surface-hover`), `--accent` (`--tint-accent` / `--theme-accent-soft`), `--warn` (`--tint-note` / `--theme-note-hue`), and `--danger` (`--tint-negative` / `--theme-negative`); disabled sets `0.35` opacity.
- **Mini Copy (`.copy-mini`):** `30px` height, `0 0.6rem` padding, `--surface-panel` with `1px` hairline; hover turns `--tint-accent` with `--theme-accent` border for one-tap WhatsApp copy on Resumen rows.

### Chips
Compact pill and bordered tags for list filtering, note mode, movement polarity, and due urgency.
- **Filter & Sort Chips (`.chip`):** `34px` height, `8px` radius, transparent fill with `1px solid var(--border-hairline)` and `--theme-text-muted` text (`0.82rem`, `500` weight). Active state (`.is-active`) switches to `--surface-active`, `45%` `--theme-accent` border, `--theme-accent-soft` ink, and `600` weight.
- **Note Toggle (`.note-chip`):** `38px` height (`44px` mobile), `9px` radius, `--surface-canvas` fill with hairline border; toggles (`aria-pressed="true"`, `.is-on`) to `--tint-note`, `--border-note`, and `--theme-note-hue` ink.
- **Inline Movement Tags (`.entry-tag`):** `999px` pill (`0.8rem`, `650` weight, `0.1rem 0.48rem` padding) in `--tint-negative` / `--theme-negative` for `Abono` or `Retiro` (`< 0`), and `10%` note-hue canvas mix / `--theme-note-hue` for `Nota`.
- **Membership Due Pills (`.due-pill`):** `999px` pill (`0.8rem`, `600` weight, `0.2rem 0.55rem` padding) with neutral hairline default, `--tint-accent` / `--theme-accent-soft` for `--soon` (`<= 5` days / hoy / mañana), and `--tint-negative` / `--theme-negative` for `--overdue`.

### Cards / Containers
Sparse, border-defined containers reserved for grouped telemetry, recurring memberships, and standalone system plates.
- **Unified Telemetry Strip (`.telemetry-strip`):** Single `14px`-rounded `--surface-panel` bar (`1px solid var(--border-hairline)`) split into three `1fr` cells separated by `1px` vertical hairlines on desktop (`1.05rem 1.25rem` padding), collapsing to horizontally split rows below `767px`.
- **Membership Cards (`.mem-card`):** Two-column grid (`1rem` gap; `1fr` on mobile), `14px` radius, `--surface-panel` body (`1.1rem 1.2rem 0.95rem`) with a `--surface-subtle` action footer (`0.55rem 0.85rem`) behind a `1px` top hairline. Inactive cards step back to `--surface-subtle` with muted titles and prices.
- **Alerts & Statement Boxes (`.alert-banner`, `.wa-box`):** `12px` radius with `1px` borders (`--border-hairline` for the reminder banner, `--border-strong` for the WhatsApp preview box); zero drop shadow.
- **Modals & System Plates (`.cp-modal-panel`, `.auth-plate`):** `14px` radius, `--surface-panel` body, `--border-strong` border, and `--shadow-overlay`. Header bands (`.auth-band`, `.cp-modal-head`) and modal footers (`.cp-modal-foot`) sit on `--surface-subtle` across `1px` hairlines (`460px` standard modal, `370px` confirm alertdialog, `390px` auth/lock/offline plate). Below `767px`, modals dock to the bottom with `1.25rem` top corners.
- **Empty & Error States (`.state-panel`):** Centered `440px` max-width panel (`12px` radius, `1.75rem` padding, `--surface-panel`), shifting border to `45%` `--theme-negative` on load errors.

### Inputs / Fields
Recessed dark wells with instant numeric and semantic validation cues.
- **Style (`.input-field`):** `38px` height (`44px` mobile inline capture), `9px` radius, `0 0.8rem` padding (`2.2rem` left padding with search icon), `--surface-canvas` fill (`--surface-panel` in list search), `1px solid var(--border-hairline)`, `--theme-strong` value text (`0.9rem`; `16px` in mobile inline capture), and `85%`-opacity `--theme-text-muted` placeholder.
- **Numeric Discipline:** Amount and hours fields use strict `<input type="number">` (`step="0.01"` for USD, `step="0.5"` for hours) with `tabular-nums`; text inputs cap at `maxlength="160"`.
- **Focus & Autofill:** Border shifts to `--theme-accent` on `:focus`; keyboard `:focus-visible` adds `2px solid var(--theme-accent-soft)` at `2px` offset. WebKit autofill is overridden with an inset `--surface-canvas` fill and `--theme-strong` text so dark themes stay intact.
- **Live Inline Hint (`.inline-hint`):** Directly under inline capture, dynamically announces negative numbers (`< 0`) in `--theme-negative` (`Abono detectado...`) and `0` in `--theme-note-hue` (`Valor 0: se guardará automáticamente como nota...`) on sections supporting notes (`Por Cobrar`, `Ahorros`).

### Navigation
Dual-surface wayfinding that collapses desktop chrome into a thumb-first mobile bar without losing section counts or quick entry.
- **Desktop Sidebar (`.app-sidebar`):** `248px` `--surface-panel` rail with `56px` `.brand-bar` (`30px` `--tint-accent` wallet badge + `ControlPagos`), `10px`-rounded `.nav-item` buttons (`0.62rem 0.8rem` padding, right-aligned tabular `.nav-badge` showing pending people, total hours, or active memberships), a `1px` divider above the `Datos` group (`Respaldos JSON` expandable Export/Restore submenu), and a contextual `.sidebar-foot` `Balance neto` readout on `--surface-subtle` shown on all views except Resumen.
- **Sticky Topbar (`.app-header`):** `56px` desktop (`min-height: 3.75rem` mobile with safe-area top inset), `--surface-canvas` background, `1px` bottom hairline, left sidebar collapse toggle (`.mobile-brand` on phones), and right logout icon + `.theme-btn` switcher opening the `192px` `.theme-menu` with live color-dot swatches.
- **Mobile Bottom Bar (`.mobile-bottom-nav`):** Fixed 5-slot bar (`Resumen · Cobrar · + · Pagar · Más`) on `--surface-panel` with `1px` top hairline and `env(safe-area-inset-bottom)`. The centered `46px` circular `+` button (`.mobile-nav-add`) rotates its plus icon `45deg` (`180ms`) to open the `#quick-add-menu` tray (`Me deben · Debo · Clase`); `Más` opens `#mobile-menu` (`Horas Clases · Ahorros · Membresías · Exportar/Restaurar JSON`).
- **Pull-to-Refresh (`.pull-refresh-indicator`):** Centered `2.75rem` circular pill emerging below the topbar on mobile pull gestures, turning solid `--theme-accent` with `--theme-bg-900` icon when ready and spinning (`700ms linear infinite`) while loading.

### Resumen Balance Hero & Proportional Bar
The desktop and mobile entry anchor presenting net position, receivables-vs-payables ratio, top pending people, and upcoming renewals in one scan.
- **Balance Hero (`.balance-hero`):** `Balance neto` label above the `2.85rem` (`2.25rem` mobile) signed tabular figure, flanked on desktop by `+ Me deben` (primary), `+ Debo` (secondary), and `Clase` (secondary) triggers.
- **Proportional Bar (`.proportion-bar`):** `9px` pill track (`--theme-bg-700`) split with a `2px` gap between `--theme-positive` (`Me deben`) and `--theme-negative` (`Debo`) segments (`transition: width 220ms ease`), paired with color-dot legend items showing exact amounts and percentages.
- **Hairline Wayfinding Lists (`.way-list`) & Shoulder Rail (`.dash-shoulder`):** Top-5 `Me deben` rows include a one-tap `Copiar` button; `Debo` rows show amounts in `--theme-negative`; clicking any row navigates straight to that person with their accordion pre-opened. The `310px` right shoulder displays up to 4 active memberships sorted by next payment with bell indicators and urgency tags.

### Hairline Client Ledger Accordion
The core operational instrument shared by `Por Cobrar (Deben)`, `Por Pagar (Debo)`, `Horas Clases`, and `Ahorros`.
- **Group Row (`.voucher-group` / `.group-header`):** Separated by `1px` hairlines (`--border-strong` top cap, `--border-hairline` per person; `.is-settled` dims name to `--theme-text-muted`). Left trigger rotates its chevron `90deg` (`150ms`) to reveal `.voucher-drawer`; right `.group-tools` expose Copy text, Receipt PNG preview (when `hasDebt`), Edit client (`fa-user-pen` on receivables), and the dual-state clearing button: `fa-fire` (`icon-btn--warn`) while `hasDebt` to clear debt and leave the contact at `$0,00`, switching to `fa-user-xmark` (`icon-btn--danger`) only when `!hasDebt` to delete the person.
- **Top-Anchored Quick Capture (`.inline-capture-box`):** Always pinned at the top of the open drawer so long histories never force scrolling to add an entry. Desktop uses a 4-column grid (`128px minmax(0,1fr) auto auto`); mobile (`<= 767px`) switches to the 2-row `44px` layout with full-width `Descripción` on row 1.
- **Chronological Entries (`.record-row`):** Sorted oldest-to-newest (`148px minmax(0,1fr) auto auto` on desktop; 2-column stacked cardless rows on mobile). Negative values display an `Abono` (or `Retiro` in Ahorros) pill and `--theme-negative` amount; notes render inside `.record-row--note` (`--tint-note` fill, `--border-note` stroke, `9px` radius). Edit (`fa-pen`) and remove (`fa-xmark`) controls rest at `0.4` opacity on desktop and reveal to `1` on row hover, focus-within, notes, and always on touch viewports.

### WhatsApp Statement & Pure White Receipt Canvas
Dual-format statement output embedded inside each client's open ledger drawer (`.wa-box`) and triggered via one-tap copy buttons.
- **Texto WhatsApp (`reportFormatter.js`):** Monospace preview (`.wa-pre`) displaying `*Persona: <name>*`, `*TOTAL PENDIENTE: <total>*`, `──────────────────` dividers, and a single chronological bulleted list (`• DD/MM/YYYY — *$X,XX*` on line 1, clean wrapped description on line 2) excluding notes so long descriptions never break WhatsApp formatting.
- **Imagen Recibo (`receiptImage.js`):** 2x HiDPI Canvas (`460px` logical width, `920px` backing PNG, previewed at `410px` max-width) rendered on pure `#ffffff` background with **zero top accent stripe**, `#111827` headings and totals (`1.25px` dark rule under total), `#4b5563` dates/labels, `#b42336` negative abonos, full word-wrapped descriptions, and `Generado por ControlPagos` footer. Supports Clipboard PNG copy, download, and native Android share.

### Ledger Loading Skeleton
Quiet hairline placeholder (`.ledger-skeleton`) shown inside `#main-view` before initial server data arrives, composed of pulsing `--surface-panel` bars (`skelPulse 1.6s ease-in-out infinite`, opacity `0.55` to `0.95`) and `1px` `--border-hairline` rows mimicking the balance hero and ledger rhythm without spinner chrome.

### Named Rules
**The Semantic Group Action Rule.** Group-level destructive controls never use a generic trash icon: while a person holds pending entries (`hasDebt`), the clearing control uses the flame icon (`fa-fire`, warm warning hover) to wipe debt while keeping the contact at `$0,00`; only once settled (`!hasDebt`) does it switch to `fa-user-xmark` (danger hover) to delete the person.

**The Zero-Stripes Paper Receipt Rule.** Client statements exported as 2x Canvas PNGs render on pure `#ffffff` paper with crisp charcoal ink (`#111827`), `#b42336` negative abonos, chronological full-wrapped descriptions, and zero top accent stripe—mirroring the chronological plain-text WhatsApp formatter.

## Do's and Don'ts

### Do:
- **Do** derive every workspace surface, hairline, hover fill, and status tint from the active theme's 16 CSS custom properties using `color-mix()` so all four themes (`Green Cascade`, `Musgo`, `Arena`, `Niebla`) stay coherent at WCAG AA (`>= 4.5:1`).
- **Do** format every currency figure with `tabular-nums`, `.` for thousands, and `,` for decimals (`$1.250,50`, `-$40,00`, `$0,00`), and tutoring hours with decimal commas (`5,5 h`).
- **Do** keep the desktop sidebar `.brand-bar` and sticky `.app-header` flush at `56px` height with a continuous `1px` bottom hairline, and keep quick inline ledger entry pinned at the top of open client drawers.
- **Do** use strict `<input type="number">` for money (`step="0.01"`) and hours (`step="0.5"`), render `< 0` entries as red `Abono` / `Retiro` rows, and treat `0` or active `Nota` mode as warm-tinted non-monetary notes on `Por Cobrar` and `Ahorros`.
- **Do** switch the group clearing icon semantically from `fa-fire` (clear debt while `hasDebt`) to `fa-user-xmark` (delete person only when `!hasDebt`), and keep the 2x Canvas PNG receipt on pure `#ffffff` paper with zero top accent stripe.
- **Do** preserve the `44px` height and `16px` font size on mobile (`<= 767px`) inline capture fields with `Descripción` spanning 100% of row 1, and respect `prefers-reduced-motion: reduce`.

### Don't:
- **Don't** hardcode uncoupled hex grays, decorative gradients, glassmorphism blur, or rainbow per-section colors inside workspace surfaces.
- **Don't** apply drop shadows to resting cards, ledger rows, or telemetry strips; reserve `--shadow-overlay` strictly for floating layers (dropdowns, modals, toasts, mobile trays, and standalone system plates).
- **Don't** add uppercase tracked eyebrows, kickers, or external CDN fonts/icons that break offline WebView reliability.
- **Don't** use a generic trash-can icon for client clearing/deletion or allow deleting a receivable contact while pending debt items exist.
- **Don't** add decorative colored top bands or dark-theme backgrounds to the exported PNG receipt, or include non-monetary notes (`is_note`) inside financial sums or WhatsApp statements.
- **Don't** introduce multi-user chrome, team navigation, or extra bottom-bar tabs beyond the five mobile slots (`Resumen · Cobrar · + · Pagar · Más`).
