# HuR brand system — v0.1

**Public name:** HuR. **Symbol:** H∪R (Humans union Resources). **Engineering codename:** 0x4852
(the ASCII bytes H and R). **Tagline:** Technology as a resource for humans.

## Identity

A geometric H–union–R wordmark, constructed from SVG paths rather than a font. The union stroke is
teal on light surfaces and mint on dark surfaces. The palette and line geometry are meant to convey
clarity, reciprocity and trust, not a claim of product certification. Preserve the wordmark
proportions. Write `HuR` in text and `hur` in URLs.

## Asset inventory

All assets live in `public/assets/brand/`.

- `logo-light.svg`, `logo-dark.svg`: primary transparent wordmarks for light and dark surfaces
  respectively, with matching PNGs for CVs and presentations.
- `logo-mono-dark.svg`, `logo-mono-light.svg`: one-colour reproduction. **Mono files are named by
  their ink, the primary files by their surface:** `logo-mono-dark.svg` is navy ink for light
  surfaces and `logo-mono-light.svg` is white ink for dark surfaces, while `logo-light.svg` is the
  primary logo *for* light surfaces. The same holds for the `lockup-mono-*` files.
- `lockup-light.svg`, `lockup-dark.svg`: horizontal identity with the product descriptor and
  codename, for light and dark surfaces.
- `banner.svg`: the 1280×320 README banner, the wordmark beside the tagline and two lines, "HR
  workflows that close on evidence, not reports." and "Workforce analytics on synthetic data."
  (since 2026-12-07; they replace a line ending "Reported is not verified.", which out of context
  read like a disclaimer about HuR's own data). The README and the evidence-gate diagram keep
  "reported is not verified" as the rule's name, where its context explains it. The site's
  description, social-sharing description and web app manifest use the same two lines. It is a master with a
  light and a dark palette; `npm run render` writes `banner-light.svg` and `banner-dark.svg`, and
  the README shows them through a `<picture>` element that follows the reader's colour scheme.
  Edit the master, never the variants. Its wordmark paths are copied from `logo-light.svg` and must
  stay identical. Added 2026-12-06.
- `icon.svg`: square application mark; PNG exports at 16, 32, 180 (Apple touch icon), 192 and 512
  pixels, plus an ICO favicon.
- `social-card.svg` / `.png`: editable 1200×630 preview for social sharing and the GitHub
  repository's social image.
- `tokens.css` / `.json`: the shared colours, the UI font stack and the spacing token.

Diagrams follow the banner's rule. Each master in `docs/architecture/` and `docs/ba/` carries both
palettes and the colour pairs to check, and `npm run check:assets` fails if a variant is stale or a
pair misses WCAG AA in either theme. There are no Mermaid diagrams and no raster diagrams.

## Motion

Motion in a diagram says something about the content, and it uses the same vocabulary everywhere:

- **A ball moving along an arrow** is work or data taking that route. Its colour is the state it
  carries: teal for verified or normal flow, amber for reported or "no", grey for a return.
- **A box that glows** is the state the moving task has just entered.
- **Marching dashes** mark a route that is used only sometimes: opt-in in the system diagram,
  "no" in the offboarding process, planned in the stack. A route that every task can take, such
  as reopening in the evidence gate, is drawn solid and grey instead.
- **The banner** draws its ∪ stroke once, in 1.4 seconds, and then stays still. Added 2026-12-06.

Every master that moves has a `prefers-reduced-motion: reduce` rule that stops it and leaves the
static diagram, and `npm run check:assets` fails a moving master without one. A README image offers
no pause control, so loops stay slow and nothing flashes. The rule was observed to work with the
SVG opened as a page in Edge 158. Inside an `<img>`, the browser's emulated preference did not reach
the image, so how a real system setting behaves there is not verified.

## Usage

Keep at least one stroke width of clear space around the mark. Use the full logo at 95 px wide or
more, and the square icon below that. No stretching, gradients over the logo, shadows, or extra
"HR" lettering. Use each variant on the background it was made for. Give every image a text
equivalent, and never communicate state by colour alone. UI typography uses the native system font
stack: no hosted font requests and no bundled font files.

Palette: deep navy #10292E; teal #087E76; mint #69D9C8; ink #172B32; muted #52666E; line #DCE7E6;
background #F4F8F7; white #FFFFFF; focus amber #BA7D12. Mint is for dark backgrounds, not small
text on white. The banner's small teal codename line uses a darker teal, #076B64, for contrast on
the light background.

## Publication

The proposed URL `https://hur.arjunganesh.dev` is in the Open Graph metadata; update it if the
final host differs. Upload `social-card.png` in the GitHub repository settings once approved. Use
the SVGs or PNGs in Hugging Face model, dataset or Space cards where supported. Nothing has been
published. The HuR name and the logo, lockup, icon, banner and social-card files are **not
licensed** with the code or the docs ([ADR-005](../decisions/005-licensing.md)): a fork must
rebrand. Trademark clearance of the name is still open. Do not imply commercial adoption or
independent validation.
