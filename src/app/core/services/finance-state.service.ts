import { DOCUMENT } from '@angular/common';
import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { MOCK_TRANSACTIONS } from '../data/mock-data';
import { TransactionMockApiService } from './transaction-mock-api.service';
import {
  FilterState,
  SortField,
  ThemeMode,
  Transaction,
  TransactionType,
  UserRole,
  defaultFilterState,
} from '../models/transaction.model';

const LS_TX = 'upocket-finance.v1.transactions';
const LS_ROLE = 'upocket-finance.v1.role';
const LS_THEME = 'upocket-finance.v1.theme';

function monthKey(isoDate: string): string {
  return isoDate.slice(0, 7);
}

function formatMonthLabel(ym: string): string {
  const parts = ym.split('-').map(Number);
  if (parts.length < 2 || Number.isNaN(parts[0]) || Number.isNaN(parts[1])) {
    return ym;
  }
  const [y, m] = parts;
  const months = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ];
  return `${months[m - 1]} ${String(y).slice(-2)}`;
}

function parseStoredTransactions(raw: string | null): Transaction[] | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return null;
    return parsed as Transaction[];
  } catch {
    return null;
  }
}

function readInitialLedgerFromStorage(): Transaction[] {
  try {
    const stored = parseStoredTransactions(localStorage.getItem(LS_TX));
    if (stored && stored.length) return stored;
  } catch {
    /* ignore */
  }
  return [];
}

export type LedgerLoadStatus = 'loading' | 'ready' | 'error';

@Injectable({ providedIn: 'root' })
export class FinanceStateService {
  private readonly doc = inject(DOCUMENT);
  private readonly mockApi = inject(TransactionMockApiService);

  /** First visit: loaded via mock HTTP API. Returning users: hydrated from localStorage. */
  private readonly initialLedger = readInitialLedgerFromStorage();

  readonly transactions = signal<Transaction[]>(this.initialLedger);
  readonly ledgerLoadStatus = signal<LedgerLoadStatus>(
    this.initialLedger.length > 0 ? 'ready' : 'loading',
  );

  readonly role = signal<UserRole>(this.loadRole());
  readonly theme = signal<ThemeMode>(this.loadTheme());
  readonly filters = signal<FilterState>({ ...defaultFilterState });

  /** KPI cards use the full ledger, not the filtered table view */
  readonly summary = computed(() => {
    const rows = this.transactions();
    let income = 0;
    let expenses = 0;
    for (const t of rows) {
      if (t.type === 'income') income += t.amount;
      else expenses += t.amount;
    }
    return {
      totalBalance: income - expenses,
      income,
      expenses,
      count: rows.length,
    };
  });

  /** Portion of total income retained after expenses (0–100). */
  readonly savingsRatePercent = computed(() => {
    const { income, expenses } = this.summary();
    if (income <= 0) return 0;
    const rate = Math.round(((income - expenses) / income) * 100);
    return Math.max(0, Math.min(100, rate));
  });

  readonly monthlyCashFlow = computed(() => {
    const byMonth = new Map<string, { income: number; expense: number }>();
    for (const t of this.transactions()) {
      const m = monthKey(t.date);
      const cur = byMonth.get(m) ?? { income: 0, expense: 0 };
      if (t.type === 'income') cur.income += t.amount;
      else cur.expense += t.amount;
      byMonth.set(m, cur);
    }
    const keys = [...byMonth.keys()].sort();
    return {
      labels: keys.map(formatMonthLabel),
      income: keys.map((k) => byMonth.get(k)!.income),
      expense: keys.map((k) => byMonth.get(k)!.expense),
    };
  });

  readonly topSpendingRows = computed(() => {
    const s = this.spendingByCategory();
    const max = Math.max(...s.values, 1);
    return s.labels.map((label, i) => ({
      label,
      amount: s.values[i],
      pct: Math.round((s.values[i] / max) * 100),
    }));
  });

  readonly filteredTransactions = computed(() => {
    const rows = [...this.transactions()];
    const f = this.filters();
    const q = f.search.trim().toLowerCase();

    let out = rows.filter((t) => {
      if (f.type !== 'all' && t.type !== f.type) return false;
      if (f.categories.length && !f.categories.includes(t.category)) return false;
      if (f.dateFrom && t.date < f.dateFrom) return false;
      if (f.dateTo && t.date > f.dateTo) return false;
      if (q) {
        const hay = `${t.description} ${t.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const dir = f.sortDirection === 'asc' ? 1 : -1;
    const field = f.sortField;
    out.sort((a, b) => {
      let cmp = 0;
      switch (field) {
        case 'amount':
          cmp = a.amount - b.amount;
          break;
        case 'category':
          cmp = a.category.localeCompare(b.category);
          break;
        case 'type':
          cmp = a.type.localeCompare(b.type);
          break;
        case 'description':
          cmp = a.description.localeCompare(b.description);
          break;
        case 'date':
        default:
          cmp = a.date.localeCompare(b.date);
          break;
      }
      return cmp * dir;
    });

    return out;
  });

  readonly balanceTrend = computed(() => {
    const txns = [...this.transactions()].sort((a, b) => a.date.localeCompare(b.date));
    const byDay = new Map<string, number>();
    for (const t of txns) {
      const delta = t.type === 'income' ? t.amount : -t.amount;
      byDay.set(t.date, (byDay.get(t.date) ?? 0) + delta);
    }
    const days = [...byDay.keys()].sort();
    let run = 0;
    const labels: string[] = [];
    const values: number[] = [];
    for (const d of days) {
      run += byDay.get(d) ?? 0;
      labels.push(d);
      values.push(run);
    }
    return { labels, values };
  });

  readonly spendingByCategory = computed(() => {
    const map = new Map<string, number>();
    for (const t of this.transactions()) {
      if (t.type !== 'expense') continue;
      map.set(t.category, (map.get(t.category) ?? 0) + t.amount);
    }
    const pairs = [...map.entries()].sort((a, b) => b[1] - a[1]);
    return {
      labels: pairs.map(([k]) => k),
      values: pairs.map(([, v]) => v),
    };
  });

  readonly last15DaysTrend = computed(() => {
    const txns = this.transactions();
    const today = new Date();
    
    // Generate dates for the last 15 days
    const days: string[] = [];
    for (let i = 14; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      days.push(`${y}-${m}-${day}`);
    }

    const incomeMap = new Map<string, number>();
    const expenseMap = new Map<string, number>();
    
    for (const d of days) {
      incomeMap.set(d, 0);
      expenseMap.set(d, 0);
    }

    for (const t of txns) {
      if (incomeMap.has(t.date)) {
        if (t.type === 'income') {
          incomeMap.set(t.date, incomeMap.get(t.date)! + t.amount);
        } else {
          expenseMap.set(t.date, expenseMap.get(t.date)! + t.amount);
        }
      }
    }

    const formatDate = (iso: string) => {
      const parts = iso.split('-');
      if (parts.length === 3) {
        return `${parts[1]}/${parts[2]}`;
      }
      return iso;
    };

    return {
      labels: days.map(formatDate),
      income: days.map(d => incomeMap.get(d)!),
      expenses: days.map(d => expenseMap.get(d)!)
    };
  });

  readonly insightsBundle = computed(() => {
    const rows = this.transactions();
    const byMonth = new Map<
      string,
      { income: number; expense: number; net: number }
    >();

    let totalIncome = 0;
    let totalExpense = 0;
    let largestExpenseTransaction:
      | {
          amount: number;
          category: string;
          description: string;
          date: string;
        }
      | null = null;

    for (const t of rows) {
      const m = monthKey(t.date);
      const cur = byMonth.get(m) ?? { income: 0, expense: 0, net: 0 };
      if (t.type === 'income') {
        cur.income += t.amount;
        totalIncome += t.amount;
      } else {
        cur.expense += t.amount;
        totalExpense += t.amount;
        if (!largestExpenseTransaction || t.amount > largestExpenseTransaction.amount) {
          largestExpenseTransaction = {
            amount: t.amount,
            category: t.category,
            description: t.description,
            date: t.date,
          };
        }
      }
      cur.net = cur.income - cur.expense;
      byMonth.set(m, cur);
    }

    const months = [...byMonth.keys()].sort();
    const last = months.length >= 2 ? months[months.length - 1] : null;
    const prev = months.length >= 2 ? months[months.length - 2] : null;

    const spend = this.spendingByCategory();
    const top =
      spend.labels.length > 0
        ? { category: spend.labels[0], amount: spend.values[0] }
        : null;

    const averageMonthlyExpense = months.length
      ? Math.round(totalExpense / months.length)
      : 0;

    const highestIncomeMonth = months.length
      ? months.reduce((best, month) => {
          const current = byMonth.get(month)!;
          const previous = byMonth.get(best)!;
          return current.income > previous.income ? month : best;
        }, months[0])
      : null;

    const observations: string[] = [];
    const fmtInr = (n: number) =>
      new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 0,
      }).format(n);

    if (top) {
      observations.push(
        `Highest spending category is ${top.category} at ${fmtInr(top.amount)} total.`,
      );
    }

    if (largestExpenseTransaction) {
      observations.push(
        `Largest single expense was ${fmtInr(largestExpenseTransaction.amount)} for ${largestExpenseTransaction.category} (${largestExpenseTransaction.description}) on ${largestExpenseTransaction.date}.`,
      );
    }

    if (highestIncomeMonth && last && highestIncomeMonth !== last) {
      observations.push(
        `Highest income month was ${highestIncomeMonth} at ${fmtInr(
          byMonth.get(highestIncomeMonth)!.income,
        )}.`,
      );
    }

    if (last && prev) {
      const L = byMonth.get(last)!;
      const P = byMonth.get(prev)!;
      const incDelta = L.income - P.income;
      const expDelta = L.expense - P.expense;
      observations.push(
        `Versus ${prev}: income ${incDelta >= 0 ? 'up' : 'down'} ${fmtInr(Math.abs(incDelta))}; expenses ${expDelta >= 0 ? 'up' : 'down'} ${fmtInr(Math.abs(expDelta))}.`,
      );
      if (L.expense > L.income) {
        observations.push(
          `In ${last}, expenses exceeded income — consider trimming discretionary categories.`,
        );
      } else if (L.net > 0) {
        observations.push(
          `Positive cash flow in ${last}: roughly ${fmtInr(L.net)} left after expenses.`,
        );
      }
    }

    if (rows.length === 0) {
      observations.push('Add transactions to unlock personalized insights.');
    }

    return {
      topSpendingCategory: top,
      months,
      monthStats: byMonth,
      lastMonthKey: last,
      prevMonthKey: prev,
      totalIncome,
      totalExpense,
      totalNet: totalIncome - totalExpense,
      averageMonthlyExpense,
      highestIncomeMonth,
      largestExpenseTransaction,
      observations,
    };
  });

  constructor() {
    effect(() => {
      const t = this.theme();
      const root = this.doc.documentElement;
      root.classList.toggle('dark', t === 'dark');
      try {
        localStorage.setItem(LS_THEME, t);
      } catch {
        /* ignore quota */
      }
    });

    effect(() => {
      try {
        localStorage.setItem(LS_ROLE, this.role());
      } catch {
        /* ignore */
      }
    });

    effect(() => {
      const rows = this.transactions();
      if (this.ledgerLoadStatus() === 'loading') {
        return;
      }
      try {
        localStorage.setItem(LS_TX, JSON.stringify(rows));
      } catch {
        /* ignore */
      }
    });

    if (this.initialLedger.length === 0) {
      this.mockApi.fetchLedger().subscribe({
        next: (rows) => {
          this.transactions.set(rows);
          this.ledgerLoadStatus.set('ready');
        },
        error: () => {
          this.transactions.set([...MOCK_TRANSACTIONS]);
          this.ledgerLoadStatus.set('error');
        },
      });
    }
  }

  setRole(role: UserRole): void {
    this.role.set(role);
  }

  toggleTheme(): void {
    this.theme.update((x) => (x === 'dark' ? 'light' : 'dark'));
  }

  setTheme(theme: ThemeMode): void {
    this.theme.set(theme);
  }

  patchFilters(patch: Partial<FilterState>): void {
    this.filters.update((f) => ({ ...f, ...patch }));
  }

  setSort(field: SortField): void {
    this.filters.update((f) => {
      if (f.sortField === field) {
        return {
          ...f,
          sortDirection: f.sortDirection === 'asc' ? 'desc' : 'asc',
        };
      }
      return { ...f, sortField: field, sortDirection: 'desc' };
    });
  }

  resetFilters(): void {
    this.filters.set({ ...defaultFilterState });
  }

  toggleCategoryFilter(cat: string): void {
    this.filters.update((f) => {
      const set = new Set(f.categories);
      if (set.has(cat)) set.delete(cat);
      else set.add(cat);
      return { ...f, categories: [...set] };
    });
  }

  addTransaction(row: Omit<Transaction, 'id'>): void {
    const id = `tx-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
    this.transactions.update((list) => [...list, { ...row, id }]);
  }

  updateTransaction(row: Transaction): void {
    this.transactions.update((list) => list.map((t) => (t.id === row.id ? row : t)));
  }

  deleteTransaction(id: string): void {
    this.transactions.update((list) => list.filter((t) => t.id !== id));
  }

  exportFilteredJson(): string {
    return JSON.stringify(this.filteredTransactions(), null, 2);
  }

  exportFilteredCsv(): string {
    const rows = this.filteredTransactions();
    const header = ['date', 'amount', 'category', 'type', 'description'];
    const esc = (s: string) => `"${s.replace(/"/g, '""')}"`;
    const lines = [
      header.join(','),
      ...rows.map((r) =>
        [r.date, r.amount, esc(r.category), r.type, esc(r.description)].join(','),
      ),
    ];
    return lines.join('\n');
  }

  downloadText(filename: string, content: string, mime: string): void {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = this.doc.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  private loadRole(): UserRole {
    try {
      const r = localStorage.getItem(LS_ROLE);
      if (r === 'admin' || r === 'viewer') return r;
    } catch {
      /* ignore */
    }
    return 'viewer';
  }

  private loadTheme(): ThemeMode {
    try {
      const t = localStorage.getItem(LS_THEME);
      if (t === 'dark' || t === 'light') return t;
    } catch {
      /* ignore */
    }
    return 'dark';
  }

  isAdmin(): boolean {
    return this.role() === 'admin';
  }

  setTypeFilter(type: 'all' | TransactionType): void {
    this.patchFilters({ type });
  }
}
