# 💰 ExpenseAI

> **AI-Powered Personal Finance Manager** for Indian users. Track expenses, manage subscriptions, set savings goals, and chat with an intelligent financial assistant — all in a sleek, dark-themed interface.

[![Live Demo](https://img.shields.io/badge/Live-expenseai.iamanish.in-000000?style=for-the-badge&logo=vercel)](https://expenseai.iamanish.in/)
[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![Prisma](https://img.shields.io/badge/Prisma-2D3748?style=for-the-badge&logo=prisma&logoColor=white)](https://prisma.io/)
[![Gemini](https://img.shields.io/badge/Gemini_AI-4285F4?style=for-the-badge&logo=google&logoColor=white)](https://ai.google.dev/)

---

## ✨ Features

### Core Finance Tracking
- **Expense Logging** — Categorized transactions with 15 default categories and 70+ Indian service-specific subcategories (Swiggy, Zomato, Zepto, Blinkit, Uber, Ola, Rapido, etc.)
- **Budget Management** — Set monthly budgets with visual progress tracking
- **Payment Mode Tracking** — UPI, Credit/Debit Card, Cash, Netbanking

### Smart Automation
- **Subscription Auto-Billing** — Automatically generates expense transactions when subscription billing dates are reached
- **AI Expense Parsing** — Type "Spent ₹450 on Swiggy yesterday" and Gemini automatically categorizes, dates, and tags it
- **Smart Syncing** — localStorage cache with server timestamp comparison for instant load + fresh data

### Analytics & Insights
- **Multi-Range Analytics** — Weekly, Monthly, and Yearly spending views
- **Interactive Charts** — Trend lines, category pie charts, payment mode breakdowns (Recharts)
- **Top Tags** — Discover your most frequent spending patterns
- **Average Metrics** — Per-day, per-week, and per-month averages

### Lending & EMI
- Track money **Given**, **Borrowed**, or **EMI** payments
- Installment tracking with automatic status updates (Pending → Partial → Settled)
- One-click installment payment that auto-creates a transaction

### Goals & Tasks
- **Savings Goals** — Track progress toward financial targets
- **Financial Todos** — Task management with due dates and completion toggles

### AI Chatbot (Gemini 3.6-flash)
- Natural language financial Q&A
- Proposed actions: "Add expense", "Cancel subscription", "Create goal"
- Multi-language support (English, Hindi, Hinglish)
- Strict security guardrails against prompt injection and code generation

### Data Portability
- **Excel Import/Export** — Bulk upload/download transactions via `.xlsx`

### Authentication
- **Email/Password** — JWT-based with bcrypt hashing
- **Google Sign-In** — OAuth 2.0 with CSRF state token protection
- **Guest/Demo Mode** — Try the app without creating an account

---

## 🏗️ Architecture

```
ExpenseAI/
├── server.ts              # Express entry point (API + static serving)
├── server/
│   ├── db.ts              # Prisma database abstraction layer
│   ├── cron.ts            # Auto-billing subscription worker
│   ├── gemini.ts          # Google Gemini AI integration
│   └── googleAuth.ts      # Google OAuth + CSRF protection
├── src/
│   ├── App.tsx             # Root component with tab routing
│   ├── main.tsx             # React entry point
│   ├── types.ts             # Shared TypeScript interfaces
│   ├── index.css            # Tailwind + custom dark theme
│   ├── components/          # 16 React components
│   ├── context/
│   │   └── AuthContext.tsx  # JWT auth provider
│   ├── store/
│   │   └── useFinanceStore.ts  # Zustand + optimistic updates
│   └── lib/
│       ├── api.ts               # API fetch wrapper
│       └── categoryIcons.tsx    # Lucide icon mapping
├── prisma/
│   ├── schema.prisma       # Database schema
│   └── seed.ts              # 15 default categories + subcategories
└── scripts/
    └── migrate-json-to-supabase.ts  # Data migration utility
```

---

## 🚀 Getting Started

### Prerequisites
- [Node.js](https://nodejs.org/) 18+ or [Bun](https://bun.sh/)
- PostgreSQL database (local or [Supabase](https://supabase.com/))
- [Google Gemini API Key](https://aistudio.google.com/app/apikey)
- [Google OAuth Client ID](https://console.cloud.google.com/) (optional, for Google Sign-In)

### 1. Clone & Install

```bash
git clone https://github.com/anishkumar0504/Expenseai.git
cd Expenseai
bun install  # or npm install
```

### 2. Environment Setup

```bash
cp .env.example .env
```

Edit `.env` with your credentials:

```env
# Required
GEMINI_API_KEY="your-gemini-api-key"
DATABASE_URL="postgresql://postgres:password@db.your-project.supabase.co:5432/postgres"
JWT_SECRET="your-super-secret-jwt-key"

# Optional (for Google OAuth)
GOOGLE_CLIENT_ID="your-google-client-id.apps.googleusercontent.com"
GOOGLE_CLIENT_SECRET="your-google-client-secret"

# Optional (for Supabase features)
SUPABASE_URL="https://your-project.supabase.co"
SUPABASE_ANON_KEY="your-anon-key"
SUPABASE_SERVICE_ROLE_KEY="your-service-role-key"
```

### 3. Database Setup

```bash
# Generate Prisma client
npx prisma generate

# Run migrations
npx prisma migrate dev --name init

# Seed default categories
npx prisma db seed
```

### 4. Run Development Server

```bash
bun run dev  # or npm run dev
```

The app will be available at `http://localhost:3000` (or `5173` for Vite HMR).

### 5. Build for Production

```bash
bun run build  # Vite build + esbuild for server
bun run start  # Run production server
```

---

## 📊 Database Schema

### Models

| Model | Description |
|---|---|
| User | Account info, monthly budget, lastModifiedAt for sync |
| Category | 15 default expense categories with Lucide icons |
| Subcategory | Nested under categories (e.g., "Swiggy" under "Food & Dining") |
| Transaction | Expense records with amount, date, payment mode, tags |
| Subscription | Recurring bills with auto-billing logic |
| Lending | Money given/borrowed/EMI tracking |
| Todo | Financial task list |
| Goal | Savings targets with progress tracking |

### Enums
- `PaymentMode`: UPI, CREDIT_CARD, DEBIT_CARD, CASH, NETBANKING
- `LendingType`: GIVEN, BORROWED, EMI
- `LendingStatus`: PENDING, PARTIAL, SETTLED
- `GoalStatus`: ACTIVE, COMPLETED, ABANDONED
- `SubscriptionStatus`: ACTIVE, PAUSED, CANCELLED

---

## 🔌 API Endpoints

### Authentication

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/signup` | Email/password registration |
| POST | `/api/auth/login` | Email/password login |
| GET | `/api/auth/google/csrf-token` | Get CSRF state token |
| POST | `/api/auth/google` | Google OAuth callback |
| GET | `/api/auth/me` | Get current user |
| PATCH | `/api/auth/budget` | Update monthly budget |

### Data Sync

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/sync-check` | Get lastModifiedAt timestamp |
| GET | `/api/full-sync` | Fetch all user data |

### Transactions

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/transactions` | List all transactions |
| POST | `/api/transactions` | Create transaction |
| PUT | `/api/transactions/:id` | Update transaction |
| DELETE | `/api/transactions/:id` | Delete transaction |
| POST | `/api/transactions/batch` | Bulk import from Excel |

### Subscriptions

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/subscriptions` | List subscriptions |
| POST | `/api/subscriptions` | Create subscription |
| PUT | `/api/subscriptions/:id` | Update subscription |
| DELETE | `/api/subscriptions/:id` | Delete subscription |

### Lending

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/lendings` | List lending records |
| POST | `/api/lendings` | Create lending record |
| PUT | `/api/lendings/:id` | Update lending |
| POST | `/api/lendings/:id/installment` | Pay installment |
| DELETE | `/api/lendings/:id` | Delete lending |

### Todos & Goals

| Method | Endpoint | Description |
|---|---|---|
| GET / POST / PATCH / DELETE | `/api/todos` | CRUD operations |
| GET / POST / PUT / DELETE | `/api/goals` | CRUD operations |

### AI & Analytics

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/gemini/parse-expense` | Natural language → structured expense |
| POST | `/api/gemini/chat-qa` | Financial Q&A with action proposals |
| GET | `/api/analytics?range=weekly\|monthly\|yearly` | Spending analytics |
| POST | `/api/cron/trigger-autobill` | Manual trigger subscription billing |

---

## 🎨 UI/UX Design
- **Dark Theme**: Pure black (`#000000`) background with charcoal cards (`#121212`)
- **Monochrome Accents**: White for positive actions, dark gray for spend indicators
- **No Glow Effects**: Clean, flat design with crisp 1px borders
- **Smooth Animations**: Motion library for micro-interactions, Lenis for smooth scrolling
- **Responsive**: Mobile-optimized with bottom quick-command dock

---

## 🔒 Security
- **JWT Authentication** — 30-day expiry, secure HTTP-only in production
- **bcrypt Hashing** — 10 salt rounds for passwords
- **Google OAuth Verification** — Audience, issuer, expiry, and CSRF state checks
- **CORS Whitelist** — Strict origin validation
- **AI Guardrails** — Prompt injection resistance, role boundary enforcement, no code generation
- **Input Validation** — Server-side validation on all endpoints

---

## 🛠️ Tech Stack Deep Dive

| Technology | Purpose |
|---|---|
| React 19 | UI framework with latest features |
| Vite 6 | Ultra-fast dev server and bundler |
| Tailwind CSS 4 | Utility-first styling |
| Zustand | Lightweight state management |
| Prisma | Type-safe database ORM |
| PostgreSQL | Relational database |
| Express 4 | Node.js web framework |
| Google Gemini 3.6-flash | AI parsing and chat |
| Recharts | Interactive data visualization |
| xlsx | Excel file processing |
| Lucide React | Consistent icon system |

---

## 📦 Scripts

```bash
bun run dev      # Start development server (tsx + Vite HMR)
bun run build    # Production build (Vite + esbuild for server)
bun run start    # Start production server
bun run clean    # Remove build artifacts
bun run lint     # TypeScript type checking
```

---

## 🚢 Deployment

### Render (Recommended for full-stack)
1. Connect your GitHub repo to Render
2. Set environment variables in Render dashboard
3. Build command: `bun run build`
4. Start command: `bun run start`

### Vercel (Frontend-only)
The included `vercel.json` supports serverless deployment. Note: the cron job for auto-billing requires a persistent server environment (Render/Railway).

---

## 🙏 Acknowledgments
- Google Gemini for AI capabilities
- Lucide for beautiful icons
- Recharts for data visualization
- Prisma for database tooling
- Tailwind CSS for styling

## 📄 License
This project is currently unlicensed. Contact the author for usage permissions.

---

Built with ❤️ by Anish
