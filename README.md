# Sai Ganesh Dinavahi, Portfolio

My portfolio site: interfaces, APIs, agentic AI and the CI/CD pipelines that ship them.

**Live site: [saiganesh-dinavahi.netlify.app](https://saiganesh-dinavahi.netlify.app/)**

[![Hero: an isometric stack whose five layers open one by one](docs/screenshots/hero.webp)](https://saiganesh-dinavahi.netlify.app/)

## A look around

**Projects.** An endless 3D ring. Drag it, swipe it, or use the arrows. Every card says what the issue was, why it mattered and what I fixed.

![Projects ring](docs/screenshots/projects.webp)

**Skills.** One colour per layer of the stack. Pick a level to light up only those skills.

![Skills panels](docs/screenshots/skills.webp)

**Contact.** A small helper that follows the form as you fill it in.

![Contact card](docs/screenshots/contact.webp)

**Dark theme**

![Skills in the dark theme](docs/screenshots/dark.webp)

**On a phone**

![Four phone screens](docs/screenshots/mobile.webp)

## Built with

- HTML, Tailwind CSS v4 and plain JavaScript, with no framework at runtime
- SVG artwork and CSS 3D transforms for the stack, the project ring and the helper
- GitHub Actions for the project sync, Netlify for hosting
- Reduced-motion support, keyboard controls, and light and dark themes

## Projects that add themselves

A GitHub Actions job runs every day at 6:30 AM IST. It reads my public repos and adds the ones marked as done. A repo opts in with comments in its README:

```html
<!-- portfolio-status: done -->
<!-- portfolio-problem: What was wrong -->
<!-- portfolio-why: Why it mattered -->
<!-- portfolio-solution: What I fixed -->
<!-- portfolio-thumbnail: docs/screenshot.png -->
```

## Run it locally

```bash
npm install
npm run build        # builds css/style.css from src/styles.css
npx serve .          # then open the address it prints
```

Use `npm run dev` to rebuild the styles as you edit.

## Credits

Logos from [Simple Icons](https://simpleicons.org). Isometric geometry from [Hairline](https://github.com/lucasmarkes/hairline). Typeface: Archivo.
