# HuR brand system — v0.1

**Public name:** HuR. **Symbol:** H∪R (Humans union Resources). **Engineering codename:** 0x4852 (the ASCII bytes H and R). **Tagline:** Technology as a resource for humans.

## Identity
A geometric H–union–R wordmark, constructed from SVG paths rather than a font. The union stroke is teal on light surfaces and mint on dark surfaces. The palette and line geometry are intended to convey clarity, reciprocity and trust, not a claim of product certification. Preserve the wordmark proportions. Use `HuR` in plain text and URLs `hur` in lowercase.

## Asset inventory
All assets live in `public/assets/brand/`.
- `logo-light.svg`, `logo-dark.svg`: primary transparent wordmarks for light and dark surfaces respectively. Corresponding PNGs for CVs and presentations.
- `logo-mono-dark.svg`, `logo-mono-light.svg`: one-color reproduction.
- `lockup-*.svg`: horizontal identity with product descriptor and codename.
- `icon.svg`: square application mark; PNG exports at 16, 32, 180 (Apple touch icon), 192, 512 pixels, plus ICO favicon.
- `social-card.svg` / `.png`: editable 1200×630 preview for social sharing and GitHub repository social image.
- `tokens.css` / `.json`: shared colors, UI font stack and spacing-related token.

## Usage
Keep at least one stroke width of clear space around the mark; use the full logo at 95px width or greater and the square icon for smaller sizes. No stretching, gradients over the logo, shadows, or unnecessary extra HR lettering. Use high-contrast variants on their intended backgrounds. Keep accessible text equivalents for images and avoid communicating state by color alone. UI typography uses the native system font stack; no hosted font requests or bundled font files.

Palette: Deep navy #10292E; teal #087E76; mint #69D9C8; ink #172B32; muted #52666E; line #DCE7E6; background #F4F8F7; white #FFFFFF; focus amber #BA7D12. Mint is for dark backgrounds, not small text on white.

## Publication
The proposed URL `https://hur.arjunganesh.dev` is included in Open Graph metadata; update it if the final host differs. Upload `social-card.png` manually in GitHub repository settings when approved. Use the SVGs or PNGs in Hugging Face model/dataset/Space cards where supported. No remote publication has occurred. Working name, visual identity, trademark clearance and license remain subject to owner approval. Do not imply commercial adoption or independent validation.
