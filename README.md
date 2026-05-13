# 🔐 Password Manager

A self-hosted, full-stack password manager built with **Next.js 15**, **PostgreSQL**, and **TypeScript**. All passwords are encrypted at rest with AES-256-GCM. Designed to run on your local network or a private server.

---

## Features

### Vault
- ➕ Add, edit, view, and delete passwords
- 🏷️ Organise by category — Social, Work, Finance, Shopping, Other
- ⭐ Mark entries as favourites
- 🔍 Search by title or username
- 👁️ Show/hide passwords inline
- 📋 One-click copy for username and password
- 💪 Real-time password strength indicator
- ☑️ Bulk actions — delete, favourite, or recategorise multiple entries at once

### Security
- 🔒 AES-256-GCM encryption for all stored passwords and usernames
- 🧂 bcrypt (cost factor 12) for master password hashing
- 🛡️ Two-factor authentication (TOTP) with authenticator app support
- 🔑 One-time backup codes for 2FA recovery (bcrypt-hashed)
- 🚦 Rate limiting on login, register, 2FA, and export endpoints
- ⏱️ 8-hour session expiry
- 🔐 Constant-time password comparison to prevent timing attacks
- 🌐 Strict Content Security Policy via middleware (nonce-based)
- 🏠 Security headers — X-Frame-Options, HSTS, Referrer-Policy, Permissions-Policy

### Password Generator
- 🎲 Passphrase generator (word + number format)
- 📋 One-click copy

### Health & Auditing
- 📊 Dashboard — total, strong, and weak password counts by category
- 🩺 Health Report — per-entry strength scoring
- 📋 Audit Log — last 100 account events (login, create, delete, export, 2FA changes)

### Import / Export
- 📤 Encrypted vault export (AES-256-GCM, requires master password re-entry)
- 📥 Import from JSON (up to 10,000 entries)

### UX
- 🌗 Light and dark mode (preference saved to localStorage)
- ⌨️ Keyboard shortcuts (Ctrl+N, Ctrl+K, Ctrl+?, Escape)
- 🍞 Toast notifications

---

## Stack

| Layer       | Technology                        |
|-------------|-----------------------------------|
| Framework   | Next.js 15.3 (App Router)         |
| Language    | TypeScript 5                      |
| Auth        | NextAuth.js v4                    |
| Database    | PostgreSQL (via Prisma ORM)       |
| Encryption  | Node.js `crypto` — AES-256-GCM    |
| 2FA         | speakeasy (TOTP) + qrcode         |
| Styling     | CSS custom properties + Tailwind  |
| Icons       | lucide-react                      |
| Runtime     | Node.js 22+                       |

---

## Requirements

- Node.js 22 or later
- PostgreSQL 14 or later
- npm 10 or later

---

## Local Development

### 1. Clone and install

```bash
git clone <your-repo-url> password-manager
cd password-manager
npm install
```

### 2. Set up PostgreSQL

```bash
# Create a database user and database
sudo -u postgres psql <<EOF
CREATE USER youruser WITH PASSWORD 'yourpassword';
CREATE DATABASE password_manager OWNER youruser;
GRANT ALL PRIVILEGES ON DATABASE password_manager TO youruser;
EOF
```

### 3. Configure environment variables

Create a `.env` file in the project root:

```env
# PostgreSQL
DATABASE_URL="postgresql://youruser:yourpassword@localhost/password_manager"

# NextAuth — generate with: openssl rand -base64 32
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=your_nextauth_secret_here

# AES-256-GCM vault encryption key (must be exactly 64 hex characters / 32 bytes)
# Generate with: node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
VAULT_ENCRYPTION_KEY=your_64_char_hex_key_here
```

> ⚠️ **Keep `VAULT_ENCRYPTION_KEY` safe.** Losing it means all stored passwords become permanently unreadable. Never commit `.env` to version control.

### 4. Run database migrations

```bash
npx prisma migrate deploy
```

### 5. Start the dev server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) and register an account.

---

## Production Deployment (Ubuntu Server)

### 1. Install Node.js

```bash
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt install -y nodejs
```

### 2. Copy the app from your local machine

Run this on your local machine (not the server):

```bash
rsync -avz --exclude 'node_modules' --exclude '.next' \
  ~/path/to/password-manager/ \
  user@192.168.1.100:~/password-manager
```

### 3. Set up PostgreSQL on the server

```bash
sudo apt install -y postgresql postgresql-contrib
sudo -u postgres psql <<EOF
CREATE USER youruser WITH PASSWORD 'yourpassword';
CREATE DATABASE password_manager OWNER youruser;
GRANT ALL PRIVILEGES ON DATABASE password_manager TO youruser;
EOF
```

### 4. Configure environment variables

```bash
nano ~/password-manager/.env
```

```env
DATABASE_URL="postgresql://youruser:yourpassword@localhost/password_manager"
NEXTAUTH_URL=http://192.168.1.100:3000
NEXTAUTH_SECRET=your_nextauth_secret_here
VAULT_ENCRYPTION_KEY=your_64_char_hex_key_here
```

> ⚠️ Use the **exact same** `VAULT_ENCRYPTION_KEY` as your local machine if migrating existing data — changing it will make all stored passwords unreadable.

### 5. Install, migrate, and build

```bash
cd ~/password-manager
npm install
npx prisma migrate deploy
npm run build
```

### 6. Run with PM2

```bash
sudo npm install -g pm2
pm2 start npm --name "password-manager" -- run start
pm2 save
pm2 startup   # copy and run the printed command to enable auto-start on reboot
```

The app will be available at `http://192.168.1.100:3000`.

### Useful PM2 commands

```bash
pm2 status                    # check running status
pm2 logs password-manager     # view live logs
pm2 restart password-manager  # restart after changes
pm2 stop password-manager     # stop the app
```

---

## Migrating Data Between Machines

### Export from source machine

```bash
pg_dump \
  --data-only \
  --no-owner \
  --no-acl \
  --exclude-table='_prisma_migrations' \
  password_manager > ~/password_manager_data.sql

scp ~/password_manager_data.sql user@192.168.1.100:~/
```

### Import on destination machine

```bash
# Schema must already exist (run migrate deploy first)
psql -U youruser -d password_manager < ~/password_manager_data.sql
```

---

## Keyboard Shortcuts

| Shortcut   | Action          |
|------------|-----------------|
| `Ctrl + N` | New password    |
| `Ctrl + K` | Focus search    |
| `Ctrl + ?` | Show shortcuts  |
| `Escape`   | Close modal     |

---

## Project Structure

```
app/
  layout.tsx                  # Root layout (reads nonce for CSP)
  page.tsx                    # Entry point — redirects to /login if unauthenticated
  globals.css                 # All styles + light/dark CSS variables
  login/page.tsx              # Login page
  register/page.tsx           # Registration page
  api/
    auth/[...nextauth]/       # NextAuth handler
    passwords/route.ts        # GET, POST /api/passwords
    passwords/[id]/route.ts   # GET, PUT, DELETE /api/passwords/:id
    register/route.ts         # POST /api/register
    2fa/route.ts              # GET, POST, PATCH, DELETE /api/2fa
    export/route.ts           # GET (export), POST (import)
    audit/route.ts            # GET /api/audit
    vault/route.ts            # PATCH /api/vault (bulk actions)

components/
  App.tsx                     # Main client-side application
  SessionWrapper.tsx          # NextAuth SessionProvider wrapper
  TwoFASettings.tsx           # 2FA setup/management UI

lib/
  auth.ts                     # NextAuth config + session options
  encryption.ts               # AES-256-GCM encrypt/decrypt
  store.ts                    # Prisma CRUD with transparent encryption
  twoFactor.ts                # TOTP generation, verification, backup codes
  rateLimit.ts                # In-memory rate limiter
  auditLog.ts                 # Audit log helpers
  prisma.ts                   # Prisma client singleton
  next-auth-types.ts          # NextAuth module augmentation (adds `id` to Session)

prisma/
  schema.prisma               # Database schema
  migrations/                 # Migration history

middleware.ts                 # CSP nonce generation + security headers
```

---

## Environment Variables Reference

| Variable              | Required | Description                                                   |
|-----------------------|----------|---------------------------------------------------------------|
| `DATABASE_URL`        | ✅       | PostgreSQL connection string                                  |
| `NEXTAUTH_URL`        | ✅       | Full URL of the app (e.g. `http://192.168.1.100:3000`)        |
| `NEXTAUTH_SECRET`     | ✅       | Random secret for signing session tokens (`openssl rand -base64 32`) |
| `VAULT_ENCRYPTION_KEY`| ✅       | 64-char hex string for AES-256-GCM (`node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`) |

---

## Security Notes

- Passwords and usernames are encrypted with AES-256-GCM before being written to the database. The encryption key never leaves the server.
- The master password is hashed with bcrypt (cost 12) and never stored in plaintext.
- 2FA backup codes are hashed with bcrypt and shown to the user exactly once.
- Disabling 2FA requires a valid TOTP token or backup code — it cannot be silently downgraded.
- Vault exports are AES-256-GCM encrypted and require master password re-entry.
- All API routes are protected by session checks and per-endpoint rate limiting.
- CSP is enforced via a per-request nonce generated in middleware — no `unsafe-inline` for scripts in production.
- For production use, put the app behind a reverse proxy (nginx/Caddy) with a valid TLS certificate and re-enable `Strict-Transport-Security` and `upgrade-insecure-requests` in `middleware.ts`.
