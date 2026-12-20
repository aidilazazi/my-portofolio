# Aidil — Cybersecurity Portfolio

A professional cybersecurity personal portfolio built with Hugo, featuring a sophisticated design system inspired by leading security researchers' websites.

## 🎯 Design Philosophy

This portfolio follows the design principles of three reference sites:
- **pxilg.com** — Cybersecurity identity, technical atmosphere, terminal-inspired elements
- **ja1sharma.com** — Professional typography, whitespace, visual hierarchy, premium presentation
- **cybershane.dev** — Portfolio UX, navigation, project presentation, information architecture

**Key principles:** Strong visual hierarchy, balanced whitespace, professional typography, distinctive cybersecurity identity, subtle technical details, refined interactions.

## 🚀 Quick Start

### Prerequisites
- Hugo Extended v0.170.1+
- Node.js v20+
- npm

### Local Development

```bash
# Clone and enter directory
cd my-portfolio

# Install dependencies
npm ci

# Build CSS (one-time)
npm run build:css

# Or watch for changes during development
npm run dev:css

# Start Hugo dev server
hugo server -D
```

Visit `http://localhost:1313`

### Production Build

```bash
npm run build:css && hugo --minify --gc
```

Output in `public/` directory.

## 📁 Project Structure

```
my-portfolio/
├── archetypes/          # Content templates
├── assets/
│   └── css/            # SCSS source files
│       ├── _variables.scss    # Design tokens
│       ├── _typography.scss   # Typography system
│       ├── _buttons.scss      # Button components
│       ├── _cards.scss        # Card components
│       ├── _navbar.scss       # Navigation components
│       └── main.scss          # Main entry point
├── content/            # Markdown content
│   ├── about.md
│   ├── contact.md
│   ├── privacy.md
│   ├── terms.md
│   ├── projects/
│   └── posts/
├── data/               # Data files (JSON, YAML, TOML)
├── layouts/            # Hugo templates
│   ├── _default/
│   │   ├── baseof.html       # Base template
│   │   ├── single.html       # Single page layout
│   │   └── list.html         # Section list layout
│   ├── partials/
│   │   └── toc.html          # Table of contents
│   ├── index.html            # Homepage
│   ├── 404.html              # 404 page
│   └── robots.txt            # Robots.txt template
├── static/             # Static assets
│   ├── css/            # Compiled CSS (gitignored)
│   ├── images/
│   ├── favicon.svg
│   └── site.webmanifest
├── .github/workflows/  # GitHub Actions
├── hugo.toml           # Hugo configuration
├── netlify.toml        # Netlify configuration
├── vercel.json         # Vercel configuration
└── package.json        # npm scripts
```

## 🎨 Design System

### Color Palette
- **Background**: `#0A0F24` (deep navy)
- **Surface**: `#111827` (elevated surfaces)
- **Border**: `#1E293B` (subtle borders)
- **Primary**: `#3B82F6` (blue accent)
- **Primary Hover**: `#2563EB`
- **Accent**: `#FBBF24` (amber highlight)
- **Text Primary**: `#F1F5F9`
- **Text Secondary**: `#94A3B8`
- **Text Muted**: `#64748B`

### Typography
- **Display Font**: Chakra Petch (500, 600, 700) — logo, headlines, section and project titles
- **UI Font**: IBM Plex Sans (400, 500, 600) — body, navigation, buttons
- **Mono Font**: IBM Plex Mono (400, 500) — keyboard legends, technical labels, metadata, code
- **Scale**: Clamp-based fluid typography

### Spacing System
Base unit: `0.25rem` (4px)
Scale: `xs` (4px) → `sm` (8px) → `md` (16px) → `lg` (24px) → `xl` (32px) → `2xl` (48px) → `3xl` (64px)

### Breakpoints
- Mobile: `< 480px`
- Tablet: `480px - 768px`
- Desktop: `768px - 1024px`
- Wide: `1024px - 1280px`
- Ultra-wide: `> 1280px`

## 🌐 Deployment

### GitHub Pages (Recommended)

1. Push to GitHub repository
2. Enable GitHub Pages in repository settings:
   - Source: "GitHub Actions"
3. The workflow at `.github/workflows/hugo.yml` handles build & deploy automatically

**Required repository settings:**
- Actions permissions: Allow all actions
- Pages: Deploy from GitHub Actions

### Netlify

1. Connect repository to Netlify
2. Build settings auto-detected from `netlify.toml`
3. Deploy

### Vercel

1. Import project in Vercel
2. Framework preset: Hugo
3. Build command: `npm ci && npm run build:css && hugo --minify --gc`
4. Output directory: `public`
4. Deploy

### Manual Deployment

```bash
npm run build:css && hugo --minify --gc
# Upload contents of public/ to any static host
```

## ⚙️ Configuration

### Site Configuration (`hugo.toml`)

Update these values for your deployment:
- `baseURL` — Your production URL
- `params.social` — Your social media URLs
- `params.brandName` — Your name/brand
- `params.description` — Site description

### Content

Add content in `content/`:
- Pages: `content/about.md`, `content/contact.md`, etc.
- Projects: `content/projects/your-project.md`
- Blog posts: `content/posts/your-post.md`

Front matter fields:
```yaml
---
title: "Page Title"
description: "SEO description"
date: 2026-12-17
type: "page"  # or "project", "post"
layout: "single"
tags: ["tag1", "tag2"]
categories: ["category"]
featured: true  # for projects
---
```

### Images

Place images in `static/images/` and reference as `/images/filename.jpg`.

For optimization, consider:
- WebP format
- Responsive images with Hugo's image processing
- Appropriate dimensions (max 1920px wide)

## 🔧 Customization

### Colors & Design Tokens
Edit `assets/css/_variables.scss`

### Components
Modify component partials in `assets/css/`:
- `_buttons.scss` — Button styles
- `_cards.scss` — Card variants
- `_navbar.scss` — Navigation
- `_typography.scss` — Text styles

### Layouts
Override templates in `layouts/`:
- `layouts/_default/baseof.html` — Base template
- `layouts/index.html` — Homepage
- `layouts/_default/single.html` — Content pages
- `layouts/_default/list.html` — Section pages

## 📋 Features

- ✅ Responsive design (mobile-first)
- ✅ Dark theme optimized
- ✅ Accessible (WCAG AA contrast)
- ✅ Reduced motion support
- ✅ Semantic HTML5
- ✅ SEO optimized (meta tags, OG, Twitter Cards, sitemap, robots.txt)
- ✅ RSS feed
- ✅ Table of contents (auto-generated)
- ✅ Syntax highlighting (Dracula theme)
- ✅ Smooth scrolling
- ✅ Sticky navbar with scroll effect
- ✅ Mobile hamburger menu
- ✅ 404 page
- ✅ Privacy & Terms pages
- ✅ Security headers (via Netlify/Vercel config)
- ✅ Cache optimization

## 🛡️ Security

- Content Security Policy ready
- No external tracking scripts
- Minimal third-party dependencies (Google Fonts only)
- Security headers configured for Netlify/Vercel
- No inline scripts/styles (except critical)

## 📄 License

MIT License — Feel free to use as a template for your own portfolio.

## 🙏 Credits

- [Hugo](https://gohugo.io/) — Static site generator
- [Chakra Petch](https://fonts.google.com/specimen/Chakra+Petch) — display typography
- [IBM Plex Sans](https://fonts.google.com/specimen/IBM+Plex+Sans) — UI typography
- [IBM Plex Mono](https://fonts.google.com/specimen/IBM+Plex+Mono) — technical typography
- Design inspiration: [pxilg.com](https://pxilg.com/), [ja1sharma.com](https://ja1sharma.com/), [cybershane.dev](https://cybershane.dev/)