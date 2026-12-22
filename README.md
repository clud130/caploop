# CapLoop: A Closed-Loop Capstone Lifecycle Management System

Frontend prototype for MSU-Naawan (CCC 181 final project). React + TypeScript + Vite.
All data is sample data kept in the browser (localStorage). There is no backend.

Group 01: Alesandra Antonio, Cluden Bacalso, Anttonete Patagoc

## Run locally
```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # type-check + production build into dist/
```
Requires Node.js 22.

## Run with Docker
Docker Desktop must be running.
```bash
docker build -t caploop .
docker run -d -p 8080:80 --name caploop caploop
```
Open http://localhost:8080. Stop it with `docker stop caploop`, remove it with `docker rm caploop`.

Or with Compose:
```bash
docker compose up --build -d
```

## Deployment
- Live site (Vercel): https://caploop-vert.vercel.app 
- CI: `.github/workflows/ci.yml` installs, lints and builds on every push and pull request to `main`.
- CD: Vercel deploys a preview for each pull request and production on every merge to `main`.
- Workflow: feature branch -> pull request -> green CI + Vercel preview -> merge -> production.
- Rollback: Vercel dashboard -> Deployments -> choose the previous good deployment -> Promote to Production.
- No secrets are committed. Environment variables (if any) are set in the Vercel project settings.

## Structure
- `src/data.ts` sample records
- `src/store.tsx` app state + localStorage
- `src/components.tsx` shell and shared UI
- `src/pages.tsx` Student and Coordinator screens
- `src/staff.tsx` Adviser, Panelist and Chairperson screens
