# Cozy Tasks

> Task manager with Kanban board and Google Calendar sync — built for people who want to stay organized without the overwhelm.

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/cristyhannapro/cozy-tasks)

---

## Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 15 (App Router) + TypeScript strict |
| Styling | Tailwind CSS v4 + shadcn/ui |
| Backend | Supabase (PostgreSQL + Auth + Realtime + Storage) |
| State | TanStack Query v5 + Zustand v5 |
| Forms | React Hook Form v7 + Zod v3 |
| Drag & Drop | @hello-pangea/dnd |
| Deploy | Vercel (preview + production) |
| CI/CD | GitHub Actions |

---

## Features

- Kanban board with drag-and-drop between columns
- Task CRUD — create, edit, complete, and delete tasks
- Google Calendar integration — sync tasks with due dates to your calendar
- Supabase Auth — sign in with Google OAuth
- Realtime updates — changes appear instantly across all open tabs
- Row Level Security — users see only their own data

---

## Prerequisites

- Node.js 20+
- npm 10+
- Supabase account (free tier works)
- Google Cloud project (for Calendar API + OAuth)
- Vercel account (for deploy)

---

## Local setup

```bash
# 1. Clone the repository
git clone https://github.com/cristyhannapro/cozy-tasks.git
cd cozy-tasks

# 2. Install dependencies
npm install

# 3. Set up environment variables
cp .env.example .env.local
# Edit .env.local and fill in your values (see below)

# 4. Start the development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Environment variables

Copy `.env.example` to `.env.local` and fill in the values:

```env
# Supabase — get from supabase.com > Project Settings > API
NEXT_PUBLIC_SUPABASE_URL=https://[your-project].supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=[your-anon-key]
SUPABASE_SERVICE_ROLE_KEY=[your-service-role-key]

# Google OAuth — get from console.cloud.google.com
# Also configure in Supabase > Authentication > Providers > Google
GOOGLE_CLIENT_ID=[your-google-client-id]
GOOGLE_CLIENT_SECRET=[your-google-client-secret]

# App
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

---

## Supabase setup

1. Create a new project at [supabase.com](https://supabase.com)
2. Go to **Project Settings > API** and copy your URL and anon key
3. Run the migrations in `supabase/migrations/` (or use the SQL editor in the Supabase dashboard)
4. Enable **Google provider** in **Authentication > Providers**

---

## Google OAuth setup

1. Go to [Google Cloud Console](https://console.cloud.google.com)
2. Create a project and enable the **Google Calendar API**
3. Create OAuth 2.0 credentials (Web application)
4. Add `https://[your-project].supabase.co/auth/v1/callback` as an authorized redirect URI
5. Copy **Client ID** and **Client Secret** to your `.env.local` and to Supabase Auth providers

---

## Deploy on Vercel

1. Push this repository to GitHub
2. Go to [vercel.com/new](https://vercel.com/new) and import the repository
3. Add all environment variables from `.env.example` with their real values
4. Click **Deploy**

Vercel will automatically create preview deployments for every pull request and deploy to production when you push to `main`.

---

## Project structure

```
cozy-tasks/
├── app/                  # Next.js App Router pages and layouts
├── components/           # Reusable UI components
├── hooks/                # Custom React hooks
├── lib/                  # Utilities, Supabase client, helpers
├── stores/               # Zustand state stores
├── types/                # TypeScript type definitions
├── public/               # Static assets
└── supabase/             # Database migrations and seed
```

---

## License

MIT — see [LICENSE](LICENSE) for details.
