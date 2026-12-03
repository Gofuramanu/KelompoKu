---
name: "PK Proyek Kelompok — Tema Gelap"
description: "Dark-mode design system for PK Proyek Kelompok, a Google Classroom-inspired student group project tracker with high-contrast status semantics."
---

## Overview

**PK Proyek Kelompok (Tema Gelap)** is a focused, calm, and high-clarity dark-mode workspace for university students managing multi-course group projects. Inspired by Google Classroom's structured card-and-tab architecture, it replaces bright white surfaces with deep slate-navy neutrals (`#10131A` to `#272A31`) to reduce eye strain during late-night study sessions while preserving instant scannability of deadlines, PIC ownership, and task blockers.

The visual style is **Corporate / Modern** with **Tonal Layers** and **Low-Contrast Outlines**: crisp `1px` hairline borders (`outline-variant`), disciplined spacing, and the four original status hues (Danger Red, Progress Blue, Warning Amber, Success Green) tuned for WCAG AA legibility on dark surfaces.

## Colors

The palette anchors on deep slate-navy neutrals derived from Google Classroom Blue (`#1A73E8`), ensuring zero pure-black `#000000` halation. Primary interactive accents use luminous sky-blue (`#ADC7FF`) for text/icons and Classroom Blue (`#1A73E8`) for primary action buttons and hero banners.

- **Surfaces & Tonal Hierarchy:** Step outward from `background` (`#10131A`) → `surface-container-low` (`#191C23`) for the persistent sidebar and top bar → `surface-container` (`#1D2027`) for project/task cards → `surface-container-high` (`#272A31`) for elevated modals and hover states.
- **Four Original Status Semantics (R-07 + Redundant Icon):** Every status always pairs its color token with a Material Symbol icon and explicit label:
  - `status-danger`: Belum Mulai / Belum Ada PIC / Mendesak
  - `status-progress`: Sedang Dikerjakan (Nyicil)
  - `status-warning`: Butuh Dicek / Ada Kendala / H-1
  - `status-success`: Selesai Final (Siap Dikumpulkan)

```yaml
colors:
  primary: "#ADC7FF"
  on-primary: "#002E68"
  primary-container: "#1A73E8"
  on-primary-container: "#FFFFFF"
  secondary: "#AFC7FB"
  on-secondary: "#15305B"
  secondary-container: "#2E4673"
  on-secondary-container: "#D8E2FF"
  background: "#10131A"
  on-background: "#E0E2EC"
  surface: "#10131A"
  surface-container-lowest: "#0B0E15"
  surface-container-low: "#191C23"
  surface-container: "#1D2027"
  surface-container-high: "#272A31"
  surface-container-highest: "#32353C"
  on-surface: "#E0E2EC"
  on-surface-variant: "#C1C6D6"
  outline: "#8B909F"
  outline-variant: "#414754"
  error: "#FFB4AB"
  on-error: "#690005"
  error-container: "#93000A"
  on-error-container: "#FFDAD6"
  status-danger: "#FF897D"
  status-danger-container: "#5C1414"
  on-status-danger-container: "#FFDAD6"
  status-progress: "#ADC7FF"
  status-progress-container: "#17335E"
  on-status-progress-container: "#D8E2FF"
  status-warning: "#F9AB00"
  status-warning-container: "#4A3300"
  on-status-warning-container: "#FFE08A"
  status-success: "#6DD58C"
  status-success-container: "#113D22"
  on-status-success-container: "#C4EED0"
  banner-blue: "#1967D2"
  banner-teal: "#00695C"
  banner-emerald: "#137333"
  banner-slate: "#3C4043"
  banner-cyan: "#007B83"
  banner-indigo: "#1A56DB"
  on-banner: "#FFFFFF"
```

## Typography

A technical, highly legible pairing: **Red Hat Display** for headings and project titles, **Instrument Sans** for UI controls, body copy, and dense task metadata, and **Red Hat Mono** for join codes (`IMK-K3-2026`), timestamps, and tabular progress counts.

```yaml
typography:
  display-lg:
    fontFamily: "Red Hat Display"
    fontSize: 36px
    fontWeight: 700
    lineHeight: 44px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Red Hat Display"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 36px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Red Hat Display"
    fontSize: 24px
    fontWeight: 700
    lineHeight: 32px
    letterSpacing: -0.25px
  headline-md:
    fontFamily: "Red Hat Display"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: 0px
  title-lg:
    fontFamily: "Red Hat Display"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  title-md:
    fontFamily: "Instrument Sans"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Instrument Sans"
    fontSize: 15px
    fontWeight: 400
    lineHeight: 22px
    letterSpacing: 0px
  body-md:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Instrument Sans"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0.1px
  label-lg:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0.1px
  label-md:
    fontFamily: "Instrument Sans"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.2px
  label-sm:
    fontFamily: "Instrument Sans"
    fontSize: 11px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.3px
  mono-md:
    fontFamily: "Red Hat Mono"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0px
```

## Layout & Spacing

Desktop-first `1440px` application shell featuring a fixed `64px` top header (`surface-container-low` with bottom `outline-variant` hairline), a `240px` left navigation rail (`Beranda`, `Tenggat`, `Tugas`, `Arsip`, `Setelan`), and a fluid main workspace (`surface`) with a 12-column grid (`24px` gutters, `32px` page padding). Project grids use 3 equal-height columns on desktop, collapsing to 2 columns on tablet and 1 column on mobile.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 40px
  page-margin: 32px
```

## Elevation & Depth

Hierarchy relies on **Tonal Layers** and **Low-Contrast Outlines** rather than heavy drop shadows, which disappear on dark backgrounds. Cards sit on `surface-container` with a `1px` `outline-variant` border and brighten to `surface-container-high` on hover. Modals and floating overlays use `surface-container-high` over a `scrim` backdrop with subtle border definition.

## Shapes

Clean, approachable Classroom-inspired geometry: `12px` (`md`) for project cards and alert banners, `8px` (`DEFAULT`) for inputs, inner status boxes, and secondary buttons, `9999px` (`full`) for primary pill CTAs, filter chips, and user avatars.

```yaml
rounded:
  sm: 4px
  DEFAULT: 8px
  md: 12px
  lg: 16px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Motion is crisp and functional. Interactive hover/active state transitions resolve in `120ms`, while modals and drawers enter in `220ms` with a smooth deceleration curve.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 220ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Tone of voice:** Clear, collaborative, and campus-practical Indonesian ("Harus diselesaikan segera", "Belum Ada PIC", "Siap kompilasi"). Direct and free of corporate buzzwords.
- **Capitalisation:** Sentence case for task titles, helper copy, and status notes; Title Case for navigation items, tab labels, and primary button labels ("Tambahkan Proyek", "Ringkasan Grup WhatsApp").
- **Numbers & dates:** Indonesian date/time format (`Besok 23:59 (H-1)`, `Senin 19:00`, `26 Nov`), always rendered with `tabular-nums` for instant deadline comparison.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Avatar** → `@components/avatar.html` — `avatar-image`, `avatar-editable`
- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
