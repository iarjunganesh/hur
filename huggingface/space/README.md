# Hugging Face Space deployment — optional

Create a Static Space only after human approval. Run `npm ci --ignore-scripts` and `npm run build`; the Next.js
static export is in `out/`, not `public/`. A prospective Space would need the export's contents
and Space README YAML (`title: HuR`, `sdk: static`, `app_file: index.html`).

The generated document-specific CSP headers are packaged separately in `.vercel/output/`; a
Space does not consume that Vercel artifact. Before publishing, determine whether the host can
serve equivalent headers for every document, and verify paths, JavaScript MIME types, model
loading and external asset policies on the actual host. Space hosting remains unverified; real model
inference has been observed locally in Chromium. No secrets or real HR data. A static Space is not an inference endpoint;
no upload has been made.
