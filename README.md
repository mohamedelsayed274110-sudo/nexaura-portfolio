# NEXAURA — Digital Solutions & Software Agency Portfolio

A bilingual (**English & Arabic RTL**) digital agency portfolio platform for **NEXAURA**, featuring an interactive 3D backdrop, company services, a **Portfolio & Designs** showcase (**Daleelak**, **LuXa**, **Vet Care**, and creative ad/UI designs), **Client Testimonials**, Instagram & inquiry contact workflows, and a protected **Owner Admin Dashboard** (`/admin`) supporting up to **10 portfolio projects**.

The project runs seamlessly in two environments:
1. **Cloudflare Workers + Cloudflare D1** (`worker.ts` + `server/workerApi.ts` + `wrangler.jsonc` + `schema.sql`) — zero Express, zero `better-sqlite3`, zero Node filesystem dependencies.
2. **Node.js Development / Standalone Server** (`server.ts` + SQLite) — runs locally with `npm run dev` on port `3000`.

---

## Project Structure

- `src/` — React 19 + TypeScript + Tailwind CSS frontend components, bilingual i18n, and visual assets.
  - `src/components/AdminDashboard.tsx` — Secure Owner Dashboard (`/admin`) to manage up to 10 projects, designs, testimonials, website copy, contact inquiries, analytics, and ZIP export.
  - `src/components/TestimonialsSection.tsx` — Client testimonials section.
  - `src/components/PortfolioSection.tsx` — Portfolio projects + Designs gallery.
  - `src/components/DaleelakExperience.tsx` — Bilingual Daleelak showcase (`/daleelak`).
  - `src/components/vet/` — Integrated Veterinary Care Platform (`/vet`).
- `worker.ts` — Native Cloudflare Workers fetch handler serving SPA assets (`env.ASSETS`) and API/upload endpoints.
- `server/workerApi.ts` — Cloudflare Workers Web-Standard API router using Cloudflare D1 (`env.DB`) and Web Crypto (`PBKDF2` + `SHA-256`).
- `schema.sql` — Complete SQLite & Cloudflare D1 database schema and idempotent initial seed data.
- `wrangler.jsonc` — Cloudflare Workers Static Assets + D1 database configuration.
- `server.ts` — Node.js / Express + SQLite server for local preview and standalone Node hosting.

---

## Local Development

```bash
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.
- Visit `/admin` to access the Owner Dashboard. On first run (when `ADMIN_PASSCODE` is unset), you will be prompted to create your private owner password.

---

## Production Build Verification

```bash
npm run lint
npm run build
```

Vite builds the frontend bundle and copies `src/assets` into `dist/`.

---

## Deploying to Cloudflare Workers + D1

1. **Install dependencies & authenticate Wrangler:**
   ```bash
   npm install
   npx wrangler login
   ```

2. **Create the Cloudflare D1 database:**
   ```bash
   npx wrangler d1 create nexaura-db
   ```
   Copy the returned `database_id` into `wrangler.jsonc` under `d1_databases[0].database_id`.

3. **Initialize the D1 database schema and seed data:**
   ```bash
   npm run cf:db:init
   ```
   *(The Worker also auto-initializes core tables and seeds default content on first boot if the tables do not exist yet.)*

4. **(Optional) Configure an environment-managed Admin Passcode secret:**
   ```bash
   npx wrangler secret put ADMIN_PASSCODE
   ```
   If you skip this step, visit `/admin` after deployment to set your owner password through the one-time first-run setup form stored in D1.

5. **Build and deploy to Cloudflare Workers:**
   ```bash
   npm run cf:deploy
   ```

6. **Test locally with Wrangler & local D1 before deploying:**
   ```bash
   npm run build
   npm run cf:db:local
   npm run cf:dev
   ```
