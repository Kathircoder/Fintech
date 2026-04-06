import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MOCK_CATEGORIES } from '../../core/data/mock-data';
import { Transaction } from '../../core/models/transaction.model';
import { FinanceStateService } from '../../core/services/finance-state.service';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { TransactionFormDialogComponent } from './components/transaction-form-dialog/transaction-form-dialog.component';
import { TransactionTableComponent } from './components/transaction-table/transaction-table.component';

@Component({
  selector: 'app-transactions-page',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    TransactionTableComponent,
    TransactionFormDialogComponent,
    EmptyStateComponent,
  ],
  template: `
    <div class="space-y-8">
      <div class="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <header class="space-y-1">
          <h1 class="font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            Transactions
          </h1>
          <p class="text-ink-muted">
            Search, filter, and sort your ledger. Admins can add or edit entries.
          </p>
        </header>
        <div class="flex flex-wrap items-center gap-2">
          <button type="button" class="btn-outline" (click)="exportJson()">Export JSON</button>
          <button type="button" class="btn-outline" (click)="exportCsv()">Export CSV</button>
          @if (finance.isAdmin()) {
            <button type="button" class="btn-add" (click)="openAdd()">+ Add transaction</button>
          }
        </div>
      </div>

      <section
        class="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-card dark:border-slate-700/80 dark:bg-slate-900/60 dark:shadow-card-dark sm:p-6"
        aria-label="Filters"
      >
        <div class="grid gap-4 lg:grid-cols-12 lg:items-end">
          <div class="lg:col-span-4">
            <label class="filter-label" for="q">Search</label>
            <input
              id="q"
              type="search"
              class="filter-input"
              placeholder="Description or category"
              [ngModel]="finance.filters().search"
              (ngModelChange)="finance.patchFilters({ search: $event })"
            />
          </div>
          <div class="lg:col-span-2">
            <label class="filter-label" for="typef">Type</label>
            <select
              id="typef"
              class="filter-input"
              [ngModel]="finance.filters().type"
              (ngModelChange)="onTypeFilter($event)"
            >
              <option value="all">All</option>
              <option value="income">Income</option>
              <option value="expense">Expense</option>
            </select>
          </div>
          <div class="lg:col-span-2">
            <label class="filter-label" for="df">From</label>
            <input
              id="df"
              type="date"
              class="filter-input"
              [ngModel]="finance.filters().dateFrom"
              (ngModelChange)="finance.patchFilters({ dateFrom: $event || null })"
            />
          </div>
          <div class="lg:col-span-2">
            <label class="filter-label" for="dt">To</label>
            <input
              id="dt"
              type="date"
              class="filter-input"
              [ngModel]="finance.filters().dateTo"
              (ngModelChange)="finance.patchFilters({ dateTo: $event || null })"
            />
          </div>
          <div class="flex flex-wrap gap-2 lg:col-span-12">
            <span class="filter-label mb-0 w-full">Categories</span>
            @for (c of categories; track c) {
              <button
                type="button"
                class="chip"
                [class.chip-active]="finance.filters().categories.includes(c)"
                (click)="finance.toggleCategoryFilter(c)"
              >
                {{ c }}
              </button>
            }
            <button type="button" class="btn-ghost text-sm" (click)="finance.resetFilters()">
              Clear filters
            </button>
          </div>
        </div>

      </section>

      @if (finance.filteredTransactions().length === 0) {
        <app-empty-state
          title="No transactions match"
          message="Try clearing filters or searching with different keywords."
          hint="Admins can add new rows with the Add transaction button."
          icon="🔎"
        />
      } @else {
        <app-transaction-table
          [rows]="finance.filteredTransactions()"
          (edit)="openEdit($event)"
          (delete)="onDelete($event)"
        />
      }

      <app-transaction-form-dialog
        [open]="dialogOpen()"
        [record]="editing()"
        (closed)="closeDialog()"
        (saved)="onSaved($event)"
      />
    </div>
  `,
  styles: `
    .btn-add {
      @apply inline-flex items-center justify-center rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:opacity-90;
    }
    .filter-label {
      @apply mb-1 block text-xs font-semibold uppercase tracking-wide text-ink-muted;
    }
    .filter-input {
      @apply w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-ink shadow-sm outline-none ring-accent/20 focus:border-accent focus:ring-2 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100;
    }
    .chip {
      @apply rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-ink-muted transition hover:border-accent/40 dark:border-slate-700 dark:bg-slate-900;
    }
    .chip-active {
      @apply border-accent bg-accent-soft font-semibold text-accent dark:bg-blue-950/50 dark:text-blue-200;
    }
    .btn-ghost {
      @apply rounded-lg px-2 py-1 font-medium text-accent hover:underline;
    }
    .btn-outline {
      @apply rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-ink transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:hover:bg-slate-800;
    }
  `,
})
export class TransactionsPage {
  readonly finance = inject(FinanceStateService);
  readonly categories = [...MOCK_CATEGORIES];

  readonly dialogOpen = signal(false);
  readonly editing = signal<Transaction | null>(null);

  openAdd(): void {
    this.editing.set(null);
    this.dialogOpen.set(true);
  }

  openEdit(row: Transaction): void {
    this.editing.set(row);
    this.dialogOpen.set(true);
  }

  closeDialog(): void {
    this.dialogOpen.set(false);
    this.editing.set(null);
  }

  onSaved(payload: Omit<Transaction, 'id'> & { id?: string }): void {
    if (payload.id) {
      this.finance.updateTransaction(payload as Transaction);
    } else {
      const { id: _omit, ...rest } = payload;
      void _omit;
      this.finance.addTransaction(rest);
    }
    this.closeDialog();
  }

  onDelete(row: Transaction): void {
    if (confirm(`Delete “${row.description}”?`)) {
      this.finance.deleteTransaction(row.id);
    }
  }

  exportJson(): void {
    const body = this.finance.exportFilteredJson();
    this.finance.downloadText(
      'transactions-filtered.json',
      body,
      'application/json',
    );
  }

  exportCsv(): void {
    const body = this.finance.exportFilteredCsv();
    this.finance.downloadText('transactions-filtered.csv', body, 'text/csv');
  }

  onTypeFilter(v: string): void {
    if (v === 'all' || v === 'income' || v === 'expense') {
      this.finance.setTypeFilter(v);
    }
  }
}
