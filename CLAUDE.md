# Agro Monitor

A web app for monitoring crop health and planning irrigation. The user draws a field, sees how healthy the crop is (NDVI), and finds out whether to irrigate or wait for rain.

## Source of truth

`docs/SPEC.md` is the full specification. Read the relevant sections before starting any task. The working rules below take precedence where they differ from it.

## Stack

- Next.js (App Router), React, TypeScript, Tailwind
- Local MongoDB with Mongoose; Better Auth (email + password)
- Leaflet + Leaflet-Geoman, Turf.js, Recharts
- Copernicus Data Space / Sentinel Hub (NDVI), Open-Meteo (weather)

## Commands

- `npm run dev`: start the development server
- `npm run build`: production build (also checks types)
- `npm start`: run the production build (run `npm run build` first)
- `npm run lint`: lint the code
- `npm test`: run the tests (irrigation, NDVI warning, demo data, weather dates, input checks)
- `npm run seed`: create the demo users, and create or restore the 3 demo fields

## Working rules

- Never run git commands that change anything (add, commit, switch, push, merge). The user does all git work. This overrides the spec where it says to commit.
- At the end of each task, suggest a commit message.
- Branch names use `feature/short-name`, `fix/short-name` or `chore/short-name`.
- Work on one phase at a time. Show a plan before writing code, and stop when the phase is done.
- The interface language is English only, including page addresses.
- Build only what is in the spec. Ask before adding a feature or library.
- Prefer simple, readable code, and explain briefly what was built and why.
- Check the current official docs before using a library or API.
- Never put secrets in code or in committed files. Use `.env.local`.
