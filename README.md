# Zoryvn Finance Dashboard

A standalone **Angular 19** finance dashboard UI with **Tailwind CSS**, **Chart.js** visualizations, **signal-based** state in a central service, **viewer/admin** roles, **dark mode** with `localStorage` persistence, and **CSV/JSON export** of filtered transactions.

## Prerequisites

- **Node.js** LTS (18.x or 20.x recommended)
- **npm** (bundled with Node)

## Setup

```bash
cd Zoryvn
npm install
npm start
```

Then open the URL shown in the terminal (typically `http://localhost:4200`).

Production build:

```bash
npm run build
```

Output is written to `dist/zoryvn-finance/`.

## Approach

| Topic | Implementation |
|--------|------------------|
| **State** | `FinanceStateService` (`providedIn: 'root'`) holds `signal` / `computed` for transactions, role, theme, filters, KPIs, chart series, and insights. |
| **Mock API** | `TransactionMockApiService` uses **`HttpClient`** to `GET /data/transactions.json` (from [`public/data/transactions.json`](public/data/transactions.json)) with a **simulated delay** (~450ms). If `localStorage` already has a saved ledger, the app **skips** the HTTP call and hydrates locally. On HTTP failure, the app falls back to bundled [`MOCK_TRANSACTIONS`](src/app/core/data/mock-data.ts) and sets `ledgerLoadStatus` to `error` (banner in shell). |
| **Persistence** | `localStorage` keys `zoryvn-finance.v1.*` for transactions, role, and theme. While the initial mock API request is in flight, writes to the ledger key are **deferred** so an empty array is not persisted. |
| **Styling** | Tailwind with `darkMode: 'class'`; CSS variables in `src/styles.scss` for surfaces and semantic colors. |
| **Charts** | Chart.js: **monthly cash flow** (income vs expense lines) and **spending breakdown** doughnut; theme-aware colors (no `ng2-charts`). |
| **Animations** | `@angular/animations` for route transitions (shell), table row enter, and the transaction dialog backdrop/panel. |
| **Routing** | Lazy-loaded feature routes under `ShellComponent`: `/dashboard`, `/transactions`, `/insights`. |

## Features

- **Shell**: **Left sidebar** (fintech-style nav, Zoryvn Fintech branding, role selector, dark-mode switch), **mobile drawer**, main content area.
- **Dashboard**: Four KPI cards (**net balance** with savings badge, **income**, **expense**, **savings rate**), **monthly cash flow** chart, **spending breakdown** donut, **top spending categories** list with progress bars; amounts in **INR** (`en-IN`). Default theme for new visitors is **dark** (still toggleable); light mode uses the same tokens with a bright surface.
- **Transactions**: Search, type filter, optional date range, multi-select **category chips**, **sortable** columns, **Export JSON/CSV** (current filtered set). **Admin** can add, edit, and delete; **viewer** is read-only (no action column, no add button).
- **Insights**: Top spending category, **month-over-month** income/expense snapshot (last two months present in data), and generated **observations**.

## Project layout

```
src/app/
  core/           # models, mock data, FinanceStateService
  layout/         # shell (nav, router-outlet, animations)
  features/       # dashboard, transactions, insights (pages + components)
  shared/         # empty state, role badge, money pipe
```

## Assumptions

- **Amounts** are stored as positive numbers; **type** (`income` | `expense`) determines sign in the UI and in balance math.
- **Summary KPIs** on the dashboard use the **full** transaction list, not the filtered subset used by the transactions table (filters only affect the table/export).
- Data is **mock** by default: first load uses the **HTTP mock API** above; there is **no real backend**.

## Git

If this folder is not yet a repository, run `git init` in `Zoryvn` after `npm install`.
