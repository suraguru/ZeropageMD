# ZeropageMD

ZeropageMD is a Markdown-to-PDF studio built with Next.js 14 and React 18. It provides a live A4 print preview, syntax highlighting, KaTeX math rendering, built-in and pure custom CSS themes, an editable Word (`.doc`) export, and server-side A4 PDF generation via Puppeteer.

## Author

**Manish Kirankumaar** - [Website](https://manishkirankumaar.space/)

![Demo](public/ogimage.png)

## Features

- **Real-time Preview**: Instant A4-scaled Markdown preview as you type.
- **Syntax Highlighting**: Code block highlighting using `highlight.js` and `marked-highlight`.
- **Math Support**: Inline and display LaTeX equation rendering powered by `KaTeX`.
- **Themes & Pure Custom CSS**: Switch between `Pro`, `Standard`, `Academic`, `Zine`, `Neon`, or `Custom` (pure custom CSS with no base or theme styles applied).
- **Syntax & Shortcuts Guide**: Click the info button next to the logo to view copyable Markdown, GFM, KaTeX, auto-fix, toolbar, and CSS snippets.
- **Export Options**: Export A4 PDFs via `/api/pdf` (`puppeteer-core` + `@sparticuz/chromium`) or editable `.doc` files directly in the browser.
- **Modern UI**: Responsive dark interface styled with Tailwind CSS and Lucide icons.
- **Lenient Markdown Parsing**: Pre-processing for common pasted LLM formatting issues (unspaced headers/lists, jammed bold+italic, question headers, and list breaks).

## Getting Started

### Prerequisites

- Node.js (22.17+ or 24+ recommended to match `@sparticuz/chromium`)

### Installation

```bash
git clone https://github.com/suraguru/ZeropageMD.git
cd ZeropageMD
npm install
```

### Scripts

- `npm run dev` — Start the Next.js development server.
- `npm run build` — Build the full Next.js app (including the `/api/pdf` route for Vercel or Node hosting).
- `npm run build:cloudflare` — Build a static export into `out/` (temporarily excludes `app/api` and sets `STATIC_EXPORT=true`).
- `npm run start` — Run the production Next.js server after `npm run build`.
- `npm run lint` — Run Next.js ESLint.

## Deployment (Hybrid Setup)

- **Vercel (PDF API + full app):** Uses the default `npm run build` command. Optional env var `ALLOWED_ORIGINS` (comma-separated origins) restricts cross-origin requests to `/api/pdf`; defaults to `*` when unset.
- **Cloudflare Pages (static frontend):** Set build command to `npm run build:cloudflare`, output directory to `out`, and `NEXT_PUBLIC_PDF_API_URL` to your Vercel deployment URL (e.g., `https://zeropagemd.vercel.app`).

## Technologies

- [Next.js](https://nextjs.org/) & [React](https://react.dev/)
- [Tailwind CSS](https://tailwindcss.com/)
- [Lucide Icons](https://lucide.dev/)
- [Marked](https://marked.js.org/) & [Highlight.js](https://highlightjs.org/)
- [KaTeX](https://katex.org/)
- [Puppeteer Core](https://pptr.dev/) & [@sparticuz/chromium](https://github.com/Sparticuz/chromium)
