# Lining Ao — Portfolio

A personal portfolio website for Lining Ao (Nicole), a third-year Software Engineering student at the University of Ottawa.

The site presents an introduction, personal profile, selected projects, and contact information in a playful, stationery-inspired visual style.

## Features

- Responsive single-page portfolio layout
- Fixed section navigation with active-section highlighting
- Animated hero, about, and project sections
- A continuous interactive WebGL shader background with motion-aware rendering
- Keyboard-accessible project tabs with project-specific folder colors
- WebGL screenshot dissolves and cursor ripple effects
- Custom illustrations and profile artwork
- Contact section with email link

## Featured Projects

- **Matcha Mart** — A modern matcha e-commerce interface built with React.
- **The Fading Tail** — A browser-based cat game built with vanilla JavaScript.
- **EduTrends** — A React dashboard for exploring Canadian undergraduate tuition trends from 2020–2024.

## Tech Stack

- [Next.js 16](https://nextjs.org/) with the App Router
- [React 19](https://react.dev/)
- [TypeScript](https://www.typescriptlang.org/)
- [Tailwind CSS 4](https://tailwindcss.com/)
- [Framer Motion](https://www.framer.com/motion/)
- [React Scroll](https://github.com/fisshy/react-scroll)

## Getting Started

### Prerequisites

- Node.js 20 or later
- npm

### Installation

```bash
npm install
```

### Development

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Production

```bash
npm run build
npm start
```

### Lint

```bash
npm run lint
```

## Project Structure

```text
src/
├── app/
│   ├── layout.tsx       # Root layout and metadata
│   ├── page.tsx         # Main page composition
│   └── globals.css      # Global styles
└── components/
    ├── Home.tsx         # Hero section
    ├── About.tsx        # About section
    ├── Projects.tsx     # Featured project carousel
    ├── Contact.tsx      # Contact section
    ├── Navigation.tsx   # Fixed navigation
    └── Footer.tsx       # Footer
public/
└──                     # Images and SVG artwork
```

## Deployment

This Next.js application can be deployed directly to Vercel or any platform that supports Next.js applications.

```bash
npm run build
npm start
```

## Contact

Email: [nicolea25418@gmail.com](mailto:nicolea25418@gmail.com)

## Updating the Resume and Gallery

The resume and photo gallery are managed with a local admin page that only runs on your own computer. It is never deployed.

1. Run `npm run admin` and open http://127.0.0.1:4321
2. Upload a PDF resume, or add, caption, reorder and delete photos.
   Files are saved to `public/resume/`, `public/gallery/` and `src/content/gallery.json`.
3. Publish with `npm run deploy` (it builds the site first).

The admin listens on `127.0.0.1` only and rejects requests from other hosts or without its admin header.
