# Beluga Frontend

React + TypeScript + Vite web frontend for Beluga.

## Stack

- **React 19** & **TypeScript**
- **Vite 8** with React Compiler (`@rolldown/plugin-babel` + `babel-plugin-react-compiler`)
- **Tailwind CSS v4** (`@tailwindcss/vite`)
- **Framer Motion** for scroll-driven hero animations

## Project Structure

```text
frontend/
  public/
    favicon.svg
  src/
    App.tsx                      # Root route switcher ('/' and '/signin')
    index.css                    # Tailwind CSS v4 entry and typography tokens
    main.tsx                     # React entrypoint
    components/
      Navbar.tsx                 # Fixed top navigation bar and menu drawer
      SignInPage.tsx             # Account sign-in form view
      hero/
        HeroSection.tsx          # Scroll-driven two-scene hero showcase
        HeroAssets.tsx           # Responsive <picture> stage wrapper & SVG fallbacks
        heroMedia.ts             # Responsive WebP imports from repo-root assets/
```

## Scripts

Run from `frontend/`:

- `npm run dev` — Start the Vite development server
- `npm run lint` — Run ESLint across TypeScript/TSX files
- `npm run build` — Type-check (`tsc -b`) and build production bundle into `dist/`
- `npm run preview` — Preview the production build locally
