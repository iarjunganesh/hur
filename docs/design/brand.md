# HuR brand system — v0.1

**Name:** HuR. **Symbol:** H∪R, Humans union Resources. **Codename:** 0x4852,
the ASCII bytes H and R. **Tagline:** Technology as a resource for humans.

## Identity and usage

Write `HuR` in text and `hur` in URLs. Keep the SVG wordmark's proportions and at least one
stroke width of clear space. Use the full logo from 95 px in standalone placements and the
square icon below that. The workspace header uses a compact wordmark on a light surface.
Avoid distortion, gradients over the logo, shadows and extra lettering. Provide a text equivalent
for images and label states in text. Typography uses the system font stack.

## Asset inventory

| Assets in `public/assets/brand/` | Use |
| --- | --- |
| `logo-light.svg`, `logo-dark.svg` and PNGs | Primary wordmarks named for their background. The union stroke is teal on light and mint on dark. |
| `logo-mono-*.svg`, `lockup-mono-*.svg` | One-colour marks named for their ink. Dark ink goes on light backgrounds. |
| `lockup-light.svg`, `lockup-dark.svg` | Horizontal lockups with descriptor and codename. |
| `banner.svg` | 1280 × 320 master. Keep its logo paths identical to `logo-light.svg`. Render both theme variants with `npm run render`. |
| `icon.svg`, PNG and ICO exports | Square app mark. PNG sizes are 16, 32, 180, 192 and 512 px. |
| `social-card.svg` and `.png` | 1200 × 630 social preview. |
| `tokens.css` and `.json` | Palette, system type and spacing. |

The banner and site descriptions use “HR workflows that close on evidence, not reports” and
“Workforce analytics on synthetic data.” The README shows the banner through `<picture>`.

Palette: navy #10292E, teal #087E76, mint #69D9C8, ink #172B32, muted #52666E, line #DCE7E6,
background #F4F8F7, white #FFFFFF and focus amber #BA7D12. Use mint on dark backgrounds.
The light banner uses #076B64 for the small codename.

## Lifecycle workspace

The case queue sits beside the active case on wider screens and above it on smaller screens.
Statuses and actions are labelled throughout.

## Motion

- Moving dots show work or data. Teal marks verified or normal flow, amber marks reported or
  “no”, and grey marks a return. A glow marks the state just entered.
- Dashes mark conditional or planned paths. A route such as reopening is solid grey.
- The banner draws the union stroke once over 1.4 seconds. Loops stay slow without flashes.

Edit SVG masters and render the theme variants with `npm run render`. Asset checks enforce
declared AA contrast and reduced motion. Edge 158 respected reduced motion when the SVG was
opened directly. Behaviour inside README images remains unverified.

## Publication

The maintainer uploaded the GitHub social card. The proposed site URL remains
`https://hur.arjunganesh.dev`. Trademark clearance is open. The HuR name and assets are reserved
under [ADR-005](../engineering/decisions/005-licensing.md). A fork must rebrand.
