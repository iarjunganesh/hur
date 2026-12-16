# HuR brand system — v0.1

**Name:** HuR. **Symbol:** H∪R, Humans union Resources. **Codename:** 0x4852,
the ASCII bytes H and R. **Tagline:** Technology as a resource for humans.

## Identity and usage

Write `HuR` in text and `hur` in URLs. Keep the SVG wordmark's proportions and at least one
stroke width of clear space. Use the full logo from 95 px in standalone placements and the
square icon below that. The workspace header uses a compact wordmark that switches between `logo-light.svg` and `logo-dark.svg` with the active theme.
Avoid distortion, gradients over the logo, shadows and extra lettering. Provide a text equivalent
for images and label states in text. Typography uses the system font stack.

## Asset inventory

| Assets in `public/assets/brand/` | Use |
| --- | --- |
| `logo-light.svg`, `logo-dark.svg` and PNGs | Primary wordmarks named for their background. The union stroke is charcoal-slate `#525860` on light and silver-frost `#A8B0B8` on dark. |
| `logo-mono-*.svg`, `lockup-mono-*.svg` | One-colour marks named for their ink. Dark ink goes on light backgrounds. |
| `lockup-light.svg`, `lockup-dark.svg` | Horizontal lockups with descriptor and codename. |
| `banner.svg` | 1280 × 320 master. Keep its logo paths identical to `logo-light.svg`. Render both theme variants with `npm run render`. |
| `icon.svg`, PNG and ICO exports | Square app mark. PNG sizes are 16, 32, 180, 192 and 512 px. |
| `social-card.svg` and `.png` | 1200 × 630 social preview. |
| `tokens.css` and `.json` | Palette, system type and spacing. |

The banner and site descriptions use “HR workflows that close on evidence, not reports” and
“Workforce analytics on synthetic data.” The README shows the banner through `<picture>`.

Default palette (Snowless Winter Charcoal): charcoal `#18191B`, ink `#1C1E21`, slate `#2F353B`,
silver-frost `#D4D9DF`, muted `#565B61`, line `#D4D6D8`, surface `#FAFAFA`, background `#EFEFEF`
and focus amber `#A16207` (dark: background `#111214`, surface `#1A1C1F`, line `#2D3035`, ink
`#EAECED`, muted `#989EA6`, silver-frost `#D4D9DF` and focus `#D99B38`). All brand SVGs, PNGs,
favicons, the social card and the four rendered SVG masters (`banner.svg`, `evidence-gate.svg`,
`system.svg`, `offboarding-process.svg`) share this default palette.

## Themes

The site has light and dark themes plus five seasonal colour palettes. It follows the operating
system's colour scheme until a visitor picks light or dark with the sun and moon toggle in the
header, modelled on arjunganesh.dev, and defaults to **Winter charcoal** (snowless Swedish winter:
overcast granite `#EFEFEF` / `#FAFAFA` in light and charcoal `#111214` / `#1A1C1F` with silver
frost `#D4D9DF` in dark). A palette selector beside the toggle switches between `Winter charcoal`,
`Nordic frost`, `Fjord teal`, `Forest pine` and `Deep cobalt`; both choices are kept in browser
storage. The header switches to `logo-dark.svg` in dark mode, and the three site diagrams switch
to their dark variants. `npm run check` verifies every declared colour pair across all ten
theme/palette combinations.

## Lifecycle workspace

The case queue sits beside the active case on wider screens and above it on smaller screens.
Statuses and actions are labelled throughout.

## Motion

- Moving dots show work or data. The primary accent marks verified or normal flow, amber marks
  reported or “no”, and grey marks a return. A glow marks the state just entered.
- Dashes mark conditional or planned paths. A route such as reopening is solid grey.
- The banner draws the union stroke once over 1.4 seconds. Loops stay slow without flashes.

Edit SVG masters and render the theme variants with `npm run render`. Asset checks enforce
declared AA contrast and reduced motion. Edge 158 respected reduced motion when the SVG was
opened directly. Behaviour inside README images remains unverified.

## Publication

The maintainer uploaded the GitHub social card. The static demo is live at
`https://hur.arjunganesh.dev`. Trademark clearance is open. The HuR name and assets are reserved
under [ADR-005](../engineering/decisions/005-licensing.md). A fork must rebrand.
