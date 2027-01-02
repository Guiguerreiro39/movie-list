---
name: KINO — Projection Room
description: Full-bleed 35mm cinema design system for movie & TV tracking, Vernier aperture ratings, and spoiler-safe live episode discussions.
defaultPreset: kino
presets:
  - kino
  - editorial-slate
  - neo-brutalist
colors:
  background: '#f6f2ea'
  foreground: '#171411'
  surface: '#f6f2ea'
  surface-dim: '#dfd6c7'
  surface-bright: '#fffdf9'
  surface-container-lowest: '#fffdf9'
  surface-container-low: '#efe9de'
  surface-container: '#e8e0d4'
  surface-container-high: '#e2d9cb'
  surface-container-highest: '#d9cfc0'
  on-surface: '#171411'
  on-surface-variant: '#595045'
  inverse-surface: '#1d1916'
  inverse-on-surface: '#f6f2ea'
  outline: '#7e7263'
  outline-variant: '#ddd4c4'
  primary: '#945507'
  primary-foreground: '#fffdf9'
  primary-container: '#f1e3cc'
  on-primary-container: '#573205'
  primary-fixed: '#f9e2be'
  primary-fixed-dim: '#f0c681'
  secondary: '#126b4f'
  secondary-foreground: '#ffffff'
  secondary-container: '#d9efe7'
  on-secondary-container: '#0d4e3a'
  tertiary: '#8f5800'
  tertiary-foreground: '#ffffff'
  tertiary-container: '#efe1c7'
  on-tertiary-container: '#523205'
  tertiary-fixed: '#fce2ae'
  destructive: '#b8352b'
  destructive-foreground: '#ffffff'
  destructive-container: '#fbe4e1'
  on-destructive-container: '#821912'
  success: '#126b4f'
  success-foreground: '#ffffff'
  success-container: '#d9efe7'
  on-success-container: '#0d4e3a'
  warning: '#8f5800'
  warning-foreground: '#ffffff'
  warning-container: '#efe1c7'
  on-warning-container: '#523205'
  info: '#1d669f'
  info-foreground: '#ffffff'
  info-container: '#d9ecff'
  on-info-container: '#0d3b61'
  scrim: '#000000'
typography:
  display-lg:
    fontFamily: Fraunces-Bold
    fontSize: 48
    fontWeight: '700'
    lineHeight: 56
    letterSpacing: -0.96
  headline-xl:
    fontFamily: Fraunces-Bold
    fontSize: 40
    fontWeight: '700'
    lineHeight: 48
    letterSpacing: -0.8
  headline-lg:
    fontFamily: Fraunces-Bold
    fontSize: 32
    fontWeight: '700'
    lineHeight: 40
  headline-md:
    fontFamily: Fraunces-SemiBold
    fontSize: 24
    fontWeight: '600'
    lineHeight: 32
  headline-sm:
    fontFamily: Fraunces-SemiBold
    fontSize: 20
    fontWeight: '600'
    lineHeight: 28
  title-md:
    fontFamily: PlusJakartaSans-SemiBold
    fontSize: 20
    fontWeight: '600'
    lineHeight: 28
  body-lg:
    fontFamily: PlusJakartaSans-Medium
    fontSize: 18
    fontWeight: '500'
    lineHeight: 28
  body-md:
    fontFamily: PlusJakartaSans-Regular
    fontSize: 16
    fontWeight: '400'
    lineHeight: 24
  body-sm:
    fontFamily: PlusJakartaSans-Regular
    fontSize: 14
    fontWeight: '400'
    lineHeight: 20
  label-lg:
    fontFamily: PlusJakartaSans-Bold
    fontSize: 14
    fontWeight: '700'
    lineHeight: 16
    letterSpacing: 0.7
  label-md:
    fontFamily: PlusJakartaSans-SemiBold
    fontSize: 12
    fontWeight: '600'
    lineHeight: 16
  label-sm:
    fontFamily: PlusJakartaSans-Bold
    fontSize: 12
    fontWeight: '700'
    lineHeight: 16
    letterSpacing: 0.6
rounded:
  seed: 4
  xs: 4
  sm: 6
  md: 8
  lg: 12
  xl: 16
  2xl: 20
  3xl: 24
  4xl: 32
  full: 9999
spacing:
  base: 8
  xs: 4
  sm: 12
  md: 24
  lg: 48
  xl: 80
  gutter: 14
  margin-screen: 18
---

# KINO — Projection Room (`DESIGN.md`)

## Overview

**KINO — Projection Room** is the visual identity of `movie-list-mobile`: a calm, full-bleed 35mm cinema screening room designed for tracking movies and series, logging nuanced ratings, and joining spoiler-safe real-time episode discussions. Inspired by Criterion/MUBI theatrical programs rather than cluttered card-box streaming grids, KINO melts full-bleed stills directly into carbon-obsidian surfaces, sets dramatic hierarchy with `Fraunces` Roman/Italic paired against `Plus Jakarta Sans` and `JetBrains Mono`, and anchors interaction in crisp `1px` warm hairline rules.

`movie-list-mobile` enforces a strict **Single-Source Theme Architecture** (`ADR-0006`) compiled via NativeWind v4 (`global.css`, `tailwind.config.ts`, `src/shared/lib/theme/presets.ts`, zero hardcoded color literals). Three runtime presets remain switchable without restart:

1. **`kino` (Default — Projection Room)**: Carbon obsidian dark-first cinema planes (`#090807`), 35mm Tungsten Gold primary (`#e8a849`), Phosphor Verdigris live sync (`#36c295`), sharp architectural corners (`4px`), flat hairline depth (`boxShadow: none`), and warm Archival Linen light polarity (`#f6f2ea`).
2. **`editorial-slate`**: Cool slate neutrals, deep indigo primary (`#1640cc`), structured radii, subtle 2px offset shadow, and crisp micro-press.
3. **`neo-brutalist`**: High-contrast graphic surfaces, electric cobalt primary (`#0044eb`), chartreuse secondary (`#c2d11e`), stark 2px borders, hard 4px offset shadows, and deep mechanical press.

## Colors

Frontmatter holds the Archival Linen light polarity values for automated hex-to-HSL parity verification with `kinoPreset.light` and `global.css` `:root`. Carbon Obsidian dark mode is the primary cinema viewing experience.

- **Dark Mode — Carbon Obsidian (Primary Cinema Polarity)**:
  - Canvas & Surface Planes: Ground (`#090807`), Low Surface (`#141210`), Card (`#1a1714`), Container (`#1f1c19`), Popover (`#25211e`), High Surface (`#2a2622`), Highest Track (`#332e29`).
  - Ink & Hairlines: Archival Ivory (`#f4efe6`), Warm Ash (`#bdB3a4`), Hairline Rule (`#2e2924`), Strong Outline (`#968674`).
  - Accents & Status: 35mm Tungsten Gold primary (`#e8a849`) with Dark Espresso ink (`#120d05`); Phosphor Verdigris live/success (`#36c295`) on Deep Pine container (`#15372b`); Cinema Crimson destructive (`#df594e`) on Umber container (`#4d1c18`); Warm Amber warning (`#f0be5b`); Slate Cyan info (`#66b8eb`).
- **Light Mode — Archival Linen**:
  - Canvas & Surface Planes: Ground (`#f6f2ea`), Crisp Paper (`#fffdf9`), Low (`#efe9de`), Container (`#e8e0d4`), High (`#e2d9cb`), Highest (`#d9cfc0`).
  - Ink & Hairlines: Deep Espresso (`#171411`), Warm Charcoal (`#595045`), Hairline (`#ddd4c4`), Strong Outline (`#7e7263`).
  - Accents & Status: Burnished Tungsten primary (`#945507`) with Cream ink (`#fffdf9`); Deep Pine live/success (`#126b4f`) on Mint Mist container (`#d9efe7`); Crimson destructive (`#b8352b`) on Blush container (`#fbe4e1`).
- **Mode-Invariant Overlay Scrim (`scrim`)**: Pure black channel (`#000000`) consumed exclusively with opacity modifiers (`bg-scrim/50`, `bg-scrim/55`, `bg-scrim/25`, `bg-scrim/20`) behind dialogs, sheets, popovers, selects, and menus.

## Typography

- **Display Roman (`Fraunces-Bold`, `Fraunces-SemiBold`)**: Wordmark, film/episode titles, section headings, and large Vernier rating readouts (`display-lg`, `headline-xl`, `headline-lg`, `headline-md`, `headline-sm`).
- **Display Italic (`Fraunces-Italic`)**: Director credits, whispered live viewer quotes, editorial pull-lines, and active mood descriptors.
- **UI & Body (`PlusJakartaSans-Regular`, `PlusJakartaSans-Medium`, `PlusJakartaSans-SemiBold`, `PlusJakartaSans-Bold`)**: Synopses, margin discussion notes, form controls, navigation tab labels, and CTAs (`title-md`, `body-lg`, `body-md`, `body-sm`, `label-lg`, `label-md`, `label-sm`).
- **Monospace (`JetBrainsMono-Regular`, `JetBrainsMono-Bold`)**: Episode codes (`S02E06`), live watch-sync clocks (`28:14`), timeline notches, spine numbers (`#042`), request/trace IDs, and tabular scores.
- **Bundled Hydration & Iconography**: All font weights are packaged via `@expo-google-fonts/fraunces`, `@expo-google-fonts/plus-jakarta-sans`, and `@expo-google-fonts/jetbrains-mono` and loaded inside `useAppBootstrap` before splash screen dismissal. Icons standardize on **`lucide-react-native`** styled via `cssInterop`.

## Layout

- **Top Chrome**: Minimal hairline bar pairing the authored 35mm Aperture mark + `KINO` wordmark (`Fraunces-Bold`) with a quiet live-hall readout (`Hall 1 · 142 synced`)—zero boxy bordered status pills.
- **Program (Discovery)**: Edge-to-edge full-bleed anamorphic cinema still melting vertically into `#090807` (or `#f6f2ea` light) behind one primary Tungsten Gold CTA + minimal bookmark toggle; horizontal `16:9` Screening Halls strip carrying spoiler-safe italic viewer whispers; full-width Critic Pick editorial strip; staggered 2-column poster gallery with clean title lockups.
- **Hall (Title/Episode Detail & Live Discussion)**: Full-bleed melted header with compact inset poster and underlined episode switcher (`S02E05`–`S02E08`); inline Vernier Aperture Rating Scale with screening receipt; 35mm Timeline Spoiler Curtain with comment-density ticks, live `Sync TV Clock`, and hairline margin notes / Shutter Veil spoiler bars.
- **Diary (Watchlist)**: 7-day film-frame screening strip, underlined filter tabs (`Watching` / `Queue` / `Logged`), and hairline-separated rows featuring interactive 35mm Sprocket Episode Strips.
- **Bottom Tab Bar**: Classic translucent native cinema tab bar (`Program`, `Hall`, `Diary`, `System`) anchored over scrolling content with crisp `lucide-react-native` icons, compact `Plus Jakarta Sans` labels, Tungsten Gold active tint (`#e8a849` dark / `#945507` light), and a subtle verdigris live dot on `Hall`.

## Elevation & Depth

KINO uses **strictly flat editorial depth**: zero blurred drop shadows and zero nested card containers (`boxShadow: "none"`, `borderWidth: 1` on `kinoPreset`). Visual hierarchy comes from full-bleed vertical gradient scrims, calibrated dark surface lightness steps (`3%` → `7%` → `9%` → `11%` → `13%`), generous breathing room, and crisp `1px` warm hairline rules (`#2e2924` dark / `#ddd4c4` light). Secondary presets (`editorial-slate`, `neo-brutalist`) retain their respective offset shadow physics via `TactilePressable`.

## Shapes

Sharp, architectural 35mm cinema geometry:
- `0px`: Full-bleed projection stills and edge-to-edge hairline dividers.
- `4px` (`rounded-xs`, `seed`): Primary cards, buttons, inputs, dialogs, alerts, tabs, sprocket episode frames, and film posters.
- `6px` (`rounded-sm`): Sheets, popovers, dropdown menus, and tooltips.
- `9999px` (`rounded-full`): Reserved exclusively for tiny live indicator dots, `Switch` tracks/thumbs, and `Slider` thumbs.

## Components

- **Shared Reusables & Theme Primitives**:
  - `ThemeProvider` (`src/shared/ui/theme-provider.tsx`) injects active preset CSS vars via NativeWind `vars()`, persists preset/mode in MMKV, and syncs `expo-status-bar` and native window background colors (`#090807` dark / `#f6f2ea` light in `app.json`).
  - `TactilePressable` (`src/shared/ui/tactile-pressable.tsx`) adapts physical feedback per preset (`{ x: 0, y: 1 }` crisp press with light haptic on `kino`, diagonal shadow compression on `editorial-slate` / `neo-brutalist`).
  - `Button`, `Card`, `Input`, `Textarea`, `Select`, `Dialog`, `AlertDialog`, `Sheet`, `Popover`, `DropdownMenu`, `Tooltip`, `Tabs`, `Accordion`, `Badge`, `Alert`, `Toast`, `Switch`, `Checkbox`, `Slider`, `Skeleton`, and `LiveQueryBadge` consume semantic tokens and per-preset radius maps strictly.
- **KINO Domain Primitives (Target Feature Patterns)**:
  - **35mm Timeline Spoiler Curtain & Sync TV Clock**: Graduated episode timeline showing spoiler-safe vertical comment-density notches. Enabling `Sync TV Clock` advances the playhead in real time while watching on TV, unlocking margin notes automatically.
  - **Shutter Veil Cards**: Future comments appear behind a subtle shutter-slit emblem showing minutes ahead (`12m ahead · 40:22`) with a calm `Lift shutter` tap target.
  - **Vernier Aperture Rating Scale**: Graduated tick marks (`5.0`–`10.0` in `0.5` steps) paired with a large `Fraunces` readout, `−0.5`/`+0.5` nudges, underlined italic mood tags, and a compact Screening Receipt line.
  - **Sprocket-Frame Episode Strip**: Individual numbered frame tiles per episode—watched frames glow Tungsten Gold and the next unwatched frame stays outlined and tappable for 1-tap logging.

## Do's and Don'ts

- **Do** let film and series artwork bleed edge-to-edge and melt smoothly into `#090807` (dark) or `#f6f2ea` (light).
- **Do** separate sections with whitespace and `1px` warm hairline rules instead of wrapping every block in a rounded box.
- **Do** keep `Fraunces-Italic` purposeful (credits, whispers, mood descriptors) and `JetBrains Mono` strictly for timecodes, episode codes, IDs, and tabular scores.
- **Do** maintain WCAG AA contrast (`>= 4.5:1` text, `>= 3.0:1` UI borders) and run `pnpm verify:tokens` after any token edit.
- **Don't** add eyebrow/kicker labels above headings.
- **Don't** reintroduce pill-button rows, bordered `LIVE` status pills, chat-bubble boxes, or arbitrary hardcoded hex/RGB/HSL literals inside `app/`, `src/app/`, `src/features/`, or `src/shared/ui/`.
