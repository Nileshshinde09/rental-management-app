# RentEase

> **RentEase is a working name.** The final product name is not decided yet.

A rental management platform for property owners. Owners with several rented properties (flats, houses, shops, land) can track rent, repairs, tenants and agreements in one place. They can also add human agents (brokers) to help, and, in a later premium plan, an AI assistant that talks to tenants on their behalf so owners only handle escalations.

## Status

Early development.

| Area | State |
|---|---|
| Auth and multi-tenant foundation (users, sessions, organizations, memberships, roles, permissions, invitations, password reset, email verification) | Built |
| Properties, units, tenancies | Planned |
| Rent ledger and reminders | Planned |
| Maintenance tickets | Planned |
| Agreement storage | Planned |
| Chat and human agents | Planned |
| AI mediator (premium) | Planned |

## Features

Full list and phases are in [`docs/features.md`](docs/features.md). In short:

- **Properties and units:** any property type, with documents and photos
- **Tenancies:** terms, deposit, notice period, history
- **Rent:** automatic monthly charges, payment tracking with proof, reminders, receipts, overdue dashboard
- **Maintenance:** tenant requests with photos, status tracking, cost and repair history
- **Agreement storage:** upload, version history, key dates and renewal reminders (see the note below)
- **Human agents:** owners invite agents, assign properties and set per-agent permissions, and every agent action is audited
- **Responder chain:** the owner decides who handles tenant messages (AI, then agent, then owner), with escalation
- **AI mediator (premium):** answers questions, collects repair details, handles routine rent follow-up within owner-set rules, and escalates the rest

**Agreements are stored, not generated.** The app does not provide templates, draft clauses or collect e-signatures, and it does not give legal advice.

## Tech stack

**Backend** (this repository)
- NestJS 11, TypeScript
- PostgreSQL with Drizzle ORM
- Zod for request validation
- Nodemailer for email
- pnpm

**Frontend**
- Next.js with a Zustand auth store (separate repository or `apps/web`)

## Getting started

### Prerequisites

- Node.js 22 or newer
- pnpm
- PostgreSQL 15 or newer

### Setup

```bash
git clone <your-repo-url>
cd <repo-folder>
pnpm install
cp .env.example .env        # then edit the values
pnpm db:migrate
pnpm start:dev
```

The API listens on `http://localhost:8000` by default.

### Environment variables

| Variable | Required | Description |
|---|---|---|
| `NODE_ENV` | no | `development`, `test` or `production` (default `development`) |
| `PORT` | no | HTTP port (default `3000`; use `8000` to match the frontend setup) |
| `DATABASE_URL` | yes | PostgreSQL connection string |
| `DB_POOL_MAX` | no | Maximum database connections (default `10`) |
| `DB_SSL` | no | `true` to require TLS to the database (default `false`) |
| `CORS_ORIGINS` | yes for browsers | Comma-separated allowed origins, e.g. `http://localhost:3000` |
| `TRUST_PROXY` | no | Number of reverse proxies in front of the app (default `0`) |
| `APP_URL` | no | Frontend base URL used in email links (default `http://localhost:3000`) |
| `SMTP_URL` | production only | e.g. `smtps://user:pass@smtp.example.com:465` |
| `MAIL_FROM` | no | Sender address for outgoing email |

In development without `SMTP_URL`, emails (verification and reset links) are printed to the console. In production the app refuses to start without it.

### Database

```bash
pnpm drizzle-kit generate   # create a migration after changing the schema
pnpm db:migrate             # apply migrations
```

Use one workflow per database: either `push` or `generate` + `migrate`, never both on the same database. Run migrations as a separate deploy step, not on app startup.

### Scripts

| Command | What it does |
|---|---|
| `pnpm start:dev` | Run with file watching |
| `pnpm build` | Compile to `dist/` |
| `pnpm start:prod` | Run the compiled build |
| `pnpm db:migrate` | Apply database migrations |
| `pnpm test` | Run unit tests |
| `pnpm lint` | Lint the code |

## Project structure

```
src/
├── auth/                 login, logout, session guard, active organization
├── common/               shared pipes, filters, utilities
├── config/               environment validation
├── db/                   Drizzle schema, relations, client
├── email-verification/   verify email addresses
├── invitations/          invite people to an organization
├── mail/                 outgoing email
├── memberships/          members of an organization
├── organizations/        create, update and delete organizations
├── password-reset/       forgot and reset password
├── permissions/          permission catalog, guard, seeding
├── roles/                system and custom roles
├── sessions/             session storage and device list
└── users/                profile and password change
```

## How access works

- Users are global. They belong to organizations through **memberships**, and each membership has one role.
- Roles hold **permissions** (for example `members:update`). System roles `owner`, `admin` and `member` are seeded on startup, and organizations can add custom roles.
- Sessions are stored in PostgreSQL (hashed tokens, revocable), and each session remembers the user's active organization.
- Routes require a session unless marked `@Public()`, and organization routes also require the matching permission via `@RequirePermission(...)`.
- Nobody can grant, assign or modify anything above their own permissions, and nobody can change or remove themselves, so an organization always keeps an owner.

## API overview

Authenticated routes expect `Authorization: Bearer <token>`.

| Area | Endpoints |
|---|---|
| Auth | `POST /auth/register`, `/auth/login`, `/auth/logout`, `/auth/logout-all`, `/auth/switch-organization`, `GET /auth/me` |
| Email and password | `POST /auth/verify-email`, `/auth/resend-verification`, `/auth/forgot-password`, `/auth/reset-password` |
| Profile | `PATCH /users/me`, `POST /users/me/password` |
| Organizations | `POST /organizations`, `PATCH /organizations/:id`, `DELETE /organizations/:id` |
| Members | `GET /members`, `PATCH /members/:id`, `PATCH /members/:id/status`, `DELETE /members/:id` |
| Roles and permissions | `GET /roles`, `POST /roles`, `PATCH /roles/:id`, `DELETE /roles/:id`, `GET /permissions` |
| Invitations | `GET /invitations`, `POST /invitations`, `POST /invitations/:id/revoke`, `POST /invitations/:id/resend`, `GET /invitations/mine`, `POST /invitations/accept-by-id` |
| Sessions | `GET /sessions`, `DELETE /sessions/:id` |
| Health | `GET /health` |

## Deployment checklist

- Set `NODE_ENV=production`, a real `DATABASE_URL`, `SMTP_URL`, `CORS_ORIGINS` and `TRUST_PROXY`
- Run `pnpm db:migrate` as a separate step before starting new instances
- Build with `pnpm build` and run `node dist/main.js`
- Point your load balancer's health check at `GET /health`
- Keep `.env` out of version control and use a secrets manager in production

## Roadmap

1. **MVP:** properties and units, tenancies, rent ledger with reminders, maintenance tickets, owner-tenant chat, document and agreement storage
2. **Phase 2:** human agents (invitations, assignment, permissions, inbox, audit log), vendors, move-in and move-out checklists, reports export
3. **Phase 3:** AI mediator (premium), online payments, WhatsApp integration, subscriptions and billing

## Contributing

This is currently a solo project. Issues and ideas are welcome once the repository is public.

## License

To be decided.