# Studio North — Style Reference
> warm paper, quiet type, one bold arch

**Theme:** light · **Source:** Recto's demo project, 2026-09-24.

Values in this file are for reading. `theme.css` is the source of truth.

## Summary

Studio North is an independent design studio, and its page reads like a
printed catalogue: warm paper, near-black soot type, olive for everything
secondary, and one sculptural arch of sage, apricot and moss as the only
illustration. Colour is spent on that arch and on a single soot pill; the
rest is type at very different scales and generous space. No shadows, no
gradients, no photography.

## Colors

| Name | Token | Value | Role |
|---|---|---|---|
| Paper | `--color-paper` | `#f3f0e8` | The page and the text on the soot pill |
| Soot | `--color-soot` | `#252a24` | Text and the one action fill |
| Olive | `--color-olive` | `#626c57` | Secondary text: the eyebrow, the lead paragraph, the footer |
| Stone | `--color-stone` | `#caccc0` | The two rules that frame the page |
| Sage | `--color-sage` | `#d0d6bc` | The arch's ground; raised panels |
| Apricot | `--color-apricot` | `#edbd85` | The sun in the arch; the accent |
| Moss | `--color-moss` | `#77845d` | The standing figure in the arch; links |
| Lichen | `--color-lichen` | `#b6bda0` | The figure's offset shadow — illustration only |
| Rust | `--color-rust` | `#a4452c` | Errors only; the demo shows none |

## Roles

| Role | Token | Points at | Value |
|---|---|---|---|
| Page background | `--color-surface` | `--color-paper` | `#f3f0e8` |
| Raised surface | `--color-surface-raised` | `--color-sage` | `#d0d6bc` |
| Text | `--color-ink` | `--color-soot` | `#252a24` |
| Muted text | `--color-ink-muted` | `--color-olive` | `#626c57` |
| Border | `--color-border` | `--color-stone` | `#caccc0` |
| Primary action | `--color-brand` | `--color-soot` | `#252a24` |
| Text on primary | `--color-on-brand` | `--color-paper` | `#f3f0e8` |
| Accent | `--color-accent` | `--color-apricot` | `#edbd85` |
| Link | `--color-link` | `--color-moss` | `#77845d` |
| Danger | `--color-danger` | `--color-rust` | `#a4452c` |

## Typography

One family, the platform's sans-serif (`--font-display` and `--font-body`
are both `sans-serif`), so the page looks at home on any machine. Hierarchy
is scale, not weight: the display line is 100px at weight 500 with very
tight tracking; everything else is regular.

### Type scale

| Step | Size token | Size | Leading token | Leading | Tracking token | Tracking |
|---|---|---|---|---|---|---|
| caption | `--text-caption` | `12px` | `--leading-caption` | `1.5` | — | — |
| body-sm | `--text-body-sm` | `14px` | `--leading-body-sm` | `1.5` | — | — |
| body | `--text-body` | `16px` | `--leading-body` | `1.5` | — | — |
| subheading | `--text-subheading` | `21px` | `--leading-subheading` | `1.6` | — | — |
| heading | `--text-heading` | `24px` | `--leading-heading` | `1.2` | — | — |
| display | `--text-display` | `100px` | `--leading-display` | `0.98` | `--tracking-display` | `-6px` |

Eyebrows and captions are set in capitals with 2px tracking.

## Spacing & shapes

Base unit 8px; density airy.

| Step | Token | Value |
|---|---|---|
| xs | `--space-xs` | `8px` |
| sm | `--space-sm` | `16px` |
| md | `--space-md` | `24px` |
| lg | `--space-lg` | `32px` |
| xl | `--space-xl` | `48px` |
| 2xl | `--space-2xl` | `64px` |

### Radius

| Element | Token | Value |
|---|---|---|
| Arch feet, small panels | `--radius-sm` | `12px` |
| Cards | `--radius-md` | `40px` |
| The arch's crown | `--radius-lg` | `160px` |
| The action pill | `--radius-pill` | `999px` |

### Shadows

| Use | Token | Value |
|---|---|---|
| Cards | `--shadow-card` | `none` |
| Floating layers | `--shadow-overlay` | `none` |

### Layout

A 1440px board with 56px/80px padding; header and footer framed by 1px
`--color-border` rules; the hero is two columns 64px apart.

## Components

### Action pill
`--color-brand` fill, `--color-on-brand` text at `--text-body`,
`--radius-pill`, padding 18px 26px, with a ↗ after the label.

### Eyebrow
`--text-body-sm`, capitals, 2px tracking, `--color-ink-muted`.

### Arch
A `--color-surface-raised` panel with `--radius-lg` crown and
`--radius-sm` feet, holding an `--color-accent` circle and a
`--color-moss` figure offset-shadowed in `--color-lichen`. It is the page's
only illustration; do not repeat it.

## Do's and Don'ts

### Do
- Build hierarchy from scale: `--text-display` against `--text-body-sm`.
- Keep secondary text in `--color-ink-muted`.
- Frame sections with 1px `--color-border` rules, not boxes.

### Don't
- Don't add a second action colour; `--color-brand` is the only fill.
- Don't add shadows or gradients.
- Don't use `--color-lichen` or `--color-moss` outside illustration and links.

## Agent prompt guide

| Use | Token | Value |
|---|---|---|
| Canvas | `--color-surface` | `#f3f0e8` |
| Text | `--color-ink` | `#252a24` |
| Secondary text | `--color-ink-muted` | `#626c57` |
| Rules | `--color-border` | `#caccc0` |
| Action | `--color-brand` | `#252a24` |

1. *A new section:* `--color-surface` ground, a `--text-heading` title in `--color-ink`, body in `--color-ink-muted` at `--text-body`, framed above by a 1px `--color-border` rule.
2. *A secondary action:* text-only in `--color-link` at `--text-body` with a ↗.
3. *A card:* `--color-surface-raised`, `--radius-md`, `--space-md` padding, no shadow.
