# DentOS

Demo aplikacije za stomatološku ordinaciju. Gotov demo je `docs/demo/index.html` i otvara se direktno u pregledaču.

- `src/` React komponente (TypeScript, MUI)
- `npm install && npm run build` ponovo pravi `dist/index.html`
- `npm run typecheck` proverava tipove

## Prelazak na Next.js

1. Kopirajte `src/` u Next.js projekat (alias `@/*` je isti) i instalirajte `@mui/material`, `@mui/icons-material`, `@emotion/react`, `@emotion/styled`.
2. Dodajte `"use client"` komponentama koje koriste hook-ove.
3. `src/lib/router.tsx` zamenite sa `next/navigation` i `next/link`. Grane u `App.tsx` postaju folderi u `app/`.
4. `src/store/DemoStore.tsx`: svaka funkcija u `actions` postaje API ruta ili server akcija.
5. Pravila iz `src/lib/access.ts` sprovedite i na serveru.
6. Uklonite `DemoBar.tsx` i `data/seed.ts`.
