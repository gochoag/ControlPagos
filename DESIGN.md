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

<!-- impeccable:design-map -->
Name: ControlPagos
Colors: primary: accent #22b8a7; secondary: positive #34d399; tertiary: note-hue #e0b86c; neutral: banner-ink #16140f; primary: action #0f766e; primary: action-hover #115e59 (+27 more in the sidecar)
Fonts: Segoe UI Variable (display, headline, title, body, label); ui-monospace (mono)
Spacing: 2xs 0.2rem, xs 0.5rem, sm 0.75rem, md 1rem, lg 1.5rem, xl 2rem, header-height 56px, sidebar-width 248px, shoulder-width 310px, container-max 1240px, ledger-max 980px
Radius: xs 6px, sm 8px, control 9px, nav 10px, toast 11px, md 12px, lg 14px, sheet 1.25rem, full 999px
North Star: "The Personal Cashbook"
Rules:
- The Theme-Bound Derivation Rule. Every workspace surface, hairline, hover fill, and status tint derives from the active theme's 16 CSS custom properties via `color-mix()`—never hardcode uncoupled grays, bright primaries, or rainbow per-section accents.
- (+11 more)
Elevation:
- Overlay Elevation (`--shadow-overlay`): 0 18px 42px rgba(0, 0, 0, 0.42)
- Receipt Preview Lift: 0 10px 26px rgba(0, 0, 0, 0.28)
- Pull-to-Refresh Pill: 0 12px 28px rgba(0, 0, 0, 0.24)
Don't:
- Don't hardcode uncoupled hex grays, decorative gradients, glassmorphism blur, or rainbow per-section colors inside workspace surfaces.
- Don't apply drop shadows to resting cards, ledger rows, or telemetry strips; reserve `--shadow-overlay` strictly for floating layers (dropdowns, modals, toasts, mobile trays, and standalone system plates).
- Don't add uppercase tracked eyebrows, kickers, or external CDN fonts/icons that break offline WebView reliability.
- Don't use a generic trash-can icon for client clearing/deletion or allow deleting a receivable contact while pending debt items exist.
- Don't add decorative colored top bands or dark-theme backgrounds to the exported PNG receipt, or include non-monetary notes (`is_note`) inside financial sums or WhatsApp statements.
- Don't introduce multi-user chrome, team navigation, or extra bottom-bar tabs beyond the five mobile slots (`Resumen · Cobrar · + · Pagar · Más`).
Map: tailwind.config.cjs
Full: .impeccable/design-full.md (read a section when you need its detail)
