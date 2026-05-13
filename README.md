# Password Manager — Next.js 16

A local password manager built with **Next.js 16** (App Router), TypeScript, and a clean dark UI — no database, no external services.

## Features

- 🔐 **Vault** — add, view, edit, and delete passwords
- 🏷️ **Categories** — Social, Work, Finance, Shopping, Other
- 🔍 **Search** — filter by title or username
- 👁️ **Show/hide & copy** passwords with one click
- 💪 **Strength indicator** — real-time password strength feedback
- 🎲 **Password Generator** — customisable length, character sets
- 📊 **Dashboard** — security overview (strong vs weak passwords)
- 🍞 **Toast notifications** — non-intrusive feedback
- 🌐 **Favicon auto-fetch** — domain icons from Google

## Getting Started

```bash
cd password-manager
npm install
npm run dev
```

Then open [http://localhost:3000](http://localhost:3000).

## Stack

| Layer | Tech |
|-------|------|
| Framework | Next.js 16 (App Router) |
| Language | TypeScript |
| Styling | Plain CSS (custom properties) |
| Icons | lucide-react |
| Storage | In-memory server singleton (swap for a real DB as needed) |

## Project Structure

```
app/
  layout.tsx          # Root layout
  page.tsx            # Client-side UI (full SPA feel)
  globals.css         # All styles
  api/
    passwords/
      route.ts        # GET /api/passwords, POST /api/passwords
      [id]/
        route.ts      # GET / PUT / DELETE /api/passwords/:id
lib/
  store.ts            # In-memory password store + CRUD helpers
```

## Notes

- Passwords are stored **in memory only** — they reset on server restart. To persist data, replace the store in `lib/store.ts` with a database (e.g. SQLite via `better-sqlite3`, or Prisma).
- This is a local dev tool. Do **not** deploy without adding authentication and encrypting stored passwords.
