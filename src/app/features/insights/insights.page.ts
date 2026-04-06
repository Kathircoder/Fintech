import { Component, inject } from '@angular/core';
import { FinanceStateService } from '../../core/services/finance-state.service';
import { MoneyPipe } from '../../shared/pipes/currency-format.pipe';

@Component({
  selector: 'app-insights-page',
  standalone: true,
  imports: [MoneyPipe],
  template: `
    <div class="space-y-8">
      <header class="space-y-1">
        <h1 class="font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
          Insights
        </h1>
        <p class="text-ink-muted">
          Patterns and comparisons computed from your current ledger (mock or saved data).
        </p>
      </header>

      <section class="grid gap-4 xl:grid-cols-4" aria-label="Highlights">
        <article
          class="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-card dark:border-slate-700/80 dark:bg-slate-900/80 dark:shadow-card-dark"
        >
          <h2 class="text-sm font-semibold uppercase tracking-wide text-ink-muted">
            Top spending category
          </h2>
          @if (bundle().topSpendingCategory; as top) {
            <p class="mt-3 font-display text-2xl font-bold text-ink">{{ top.category }}</p>
            <p class="mt-1 text-sm text-ink-muted">
              Total outflows:
              <span class="font-semibold text-danger">{{ top.amount | money }}</span>
            </p>
          } @else {
            <p class="mt-3 text-sm text-ink-muted">No expenses recorded yet.</p>
          }
        </article>

        <article
          class="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-card dark:border-slate-700/80 dark:bg-slate-900/80 dark:shadow-card-dark"
        >
          <h2 class="text-sm font-semibold uppercase tracking-wide text-ink-muted">
            Month-over-month
          </h2>
          @if (bundle().lastMonthKey && bundle().prevMonthKey) {
            <div class="mt-3 grid grid-cols-2 gap-4 text-sm">
              <div>
                <p class="text-xs font-semibold text-ink-muted">{{ bundle().prevMonthKey }}</p>
                <p class="mt-1 text-ink">
                  In
                  <span class="font-semibold text-success">{{
                    monthStat(bundle().prevMonthKey!).income | money
                  }}</span>
                </p>
                <p class="text-ink">
                  Out
                  <span class="font-semibold text-danger">{{
                    monthStat(bundle().prevMonthKey!).expense | money
                  }}</span>
                </p>
              </div>
              <div>
                <p class="text-xs font-semibold text-ink-muted">{{ bundle().lastMonthKey }}</p>
                <p class="mt-1 text-ink">
                  In
                  <span class="font-semibold text-success">{{
                    monthStat(bundle().lastMonthKey!).income | money
                  }}</span>
                </p>
                <p class="text-ink">
                  Out
                  <span class="font-semibold text-danger">{{
                    monthStat(bundle().lastMonthKey!).expense | money
                  }}</span>
                </p>
              </div>
            </div>
          } @else {
            <p class="mt-3 text-sm text-ink-muted">Need at least two months of data to compare.</p>
          }
        </article>

        <article
          class="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-card dark:border-slate-700/80 dark:bg-slate-900/80 dark:shadow-card-dark"
        >
          <h2 class="text-sm font-semibold uppercase tracking-wide text-ink-muted">
            Net cash flow
          </h2>
          @if (bundle().lastMonthKey) {
            <p class="mt-3 text-xs font-semibold text-ink-muted">{{ bundle().lastMonthKey }}</p>
            <p class="mt-2 font-display text-2xl font-bold text-ink">
              {{ monthStat(bundle().lastMonthKey!).net | money }}
            </p>
            <p class="mt-1 text-sm text-ink-muted">
              Remaining after income and expenses.
            </p>
          } @else {
            <p class="mt-3 text-sm text-ink-muted">No monthly cash flow available yet.</p>
          }
        </article>

        <article
          class="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-card dark:border-slate-700/80 dark:bg-slate-900/80 dark:shadow-card-dark"
        >
          <h2 class="text-sm font-semibold uppercase tracking-wide text-ink-muted">
            Avg monthly expense
          </h2>
          <p class="mt-3 font-display text-2xl font-bold text-ink">
            {{ bundle().averageMonthlyExpense | money }}
          </p>
          <p class="mt-1 text-sm text-ink-muted">
            Calculated from all active months in your ledger.
          </p>
        </article>
      </section>

      <section aria-label="Observations">
        <h2 class="mb-3 font-display text-lg font-semibold text-ink">Observations</h2>
        <ul class="space-y-3">
          @for (line of bundle().observations; track line) {
            <li
              class="rounded-2xl border border-slate-200/80 bg-white px-5 py-4 text-sm leading-relaxed text-ink shadow-sm dark:border-slate-700/80 dark:bg-slate-900/60"
            >
              {{ line }}
            </li>
          }
        </ul>
        @if (bundle().largestExpenseTransaction; as expense) {
          <div class="mt-4 rounded-2xl border border-slate-200/80 bg-slate-50 p-5 text-sm text-ink dark:border-slate-700/80 dark:bg-slate-900/70">
            <p class="font-semibold text-ink">Largest transaction</p>
            <p class="mt-2 text-sm text-ink-muted">
              {{ expense.description }} – {{ expense.category }} on {{ expense.date }}
            </p>
            <p class="mt-1 text-base font-semibold text-danger">
              {{ expense.amount | money }}
            </p>
          </div>
        }
      </section>
    </div>
  `,
})
export class InsightsPage {
  readonly finance = inject(FinanceStateService);

  bundle() {
    return this.finance.insightsBundle();
  }

  monthStat(key: string): { income: number; expense: number; net: number } {
    return (
      this.finance.insightsBundle().monthStats.get(key) ?? {
        income: 0,
        expense: 0,
        net: 0,
      }
    );
  }
}
