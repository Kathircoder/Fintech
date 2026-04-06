import { Component, inject, signal } from '@angular/core';
import { FinanceStateService } from '../../core/services/finance-state.service';
import { RoleBadgeComponent } from '../../shared/components/role-badge/role-badge.component';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { CashFlowChartComponent } from './components/cash-flow-chart/cash-flow-chart.component';
import { SpendingChartComponent } from './components/spending-chart/spending-chart.component';
import { SummaryCardComponent } from './components/summary-card/summary-card.component';
import { RecentActivityComponent } from './components/recent-activity/recent-activity.component';
import { MoneyPipe } from '../../shared/pipes/currency-format.pipe';

@Component({
  selector: 'app-dashboard-page',
  standalone: true,
  imports: [
    SummaryCardComponent,
    CashFlowChartComponent,
    SpendingChartComponent,
    EmptyStateComponent,
    RoleBadgeComponent,
    RecentActivityComponent,
    MoneyPipe,
  ],
  template: `
    <div class="space-y-8">
      <header class="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div class="space-y-1">
          <h1 class="font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            Dashboard overview
          </h1>
          <p class="text-sm text-ink-muted sm:text-base">
            Your financial summary at a glance
          </p>
        </div>
        <div class="flex flex-wrap items-center gap-3">
          <app-role-badge [role]="finance.role()" />
          <button
            type="button"
            class="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-fin-line/80 bg-fin-card text-lg text-amber-500 transition hover:border-violet-500/40 hover:bg-violet-500/5"
            (click)="finance.toggleTheme()"
            [attr.aria-pressed]="finance.theme() === 'dark'"
            [attr.aria-label]="finance.theme() === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'"
          >
            @if (finance.theme() === 'dark') {
              <span aria-hidden="true">☀️</span>
            } @else {
              <span aria-hidden="true">🌙</span>
            }
          </button>
        </div>
      </header>

      <section class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Summary">
        <app-summary-card
          label="Net balance"
          [value]="finance.summary().totalBalance"
          [tone]="finance.summary().totalBalance >= 0 ? 'accent' : 'danger'"
          [badge]="savingsBadge()"
          hint="Income minus expenses"
          icon="wallet"
        />
        <app-summary-card
          label="Total income"
          [value]="finance.summary().income"
          tone="success"
          hint="Salary + freelance + more"
          icon="up"
        />
        <app-summary-card
          label="Total expense"
          [value]="finance.summary().expenses"
          tone="danger"
          hint="Across all categories"
          icon="down"
        />
        <app-summary-card
          label="Savings rate"
          [value]="finance.savingsRatePercent() + '%'"
          [isCurrency]="false"
          tone="success"
          hint="Of total income saved"
          icon="piggy"
        />
      </section>

      <section
        class="grid gap-6 lg:grid-cols-3"
        aria-label="Cash flow and spending"
      >
        @if (finance.monthlyCashFlow().labels.length > 0) {
          <div 
            class="lg:col-span-2 cursor-zoom-in transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl rounded-2xl ring-1 ring-transparent hover:ring-violet-500/40 relative group"
            (click)="expandedChart.set('cashflow')"
          >
            <div class="absolute inset-0 z-10 flex items-center justify-center opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity bg-black/5 dark:bg-white/5 rounded-2xl backdrop-blur-[1px]">
              <span class="bg-fin-app text-ink px-4 py-2 rounded-full font-bold shadow-lg text-sm flex items-center gap-2">
                <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v3m0 0v3m0-3h3m-3 0H7" /></svg>
                Click to expand
              </span>
            </div>
            <app-cash-flow-chart
              [labels]="finance.monthlyCashFlow().labels"
              [income]="finance.monthlyCashFlow().income"
              [expense]="finance.monthlyCashFlow().expense"
              [dark]="finance.theme() === 'dark'"
            />
          </div>
        } @else {
          <app-empty-state
            class="lg:col-span-2"
            title="No cash flow yet"
            message="Add dated transactions to see income vs expense by month."
            icon="📈"
          />
        }

        @if (finance.spendingByCategory().labels.length > 0) {
          <div 
            class="cursor-zoom-in transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl rounded-2xl ring-1 ring-transparent hover:ring-violet-500/40 relative group"
            (click)="expandedChart.set('spending')"
          >
            <div class="absolute inset-0 z-10 flex items-center justify-center opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity bg-black/5 dark:bg-white/5 rounded-2xl backdrop-blur-[1px]">
              <span class="bg-fin-app text-ink px-4 py-2 rounded-full font-bold shadow-lg text-sm flex items-center gap-2">
                <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v3m0 0v3m0-3h3m-3 0H7" /></svg>
                Expand
              </span>
            </div>
            <app-spending-chart
              [labels]="finance.spendingByCategory().labels"
              [values]="finance.spendingByCategory().values"
              [dark]="finance.theme() === 'dark'"
            />
          </div>
        } @else {
          <app-empty-state
            title="No spending breakdown"
            message="Record expenses to see category split."
            icon="🥧"
          />
        }
      </section>

      <div class="grid gap-6 lg:grid-cols-3">
        @if (finance.topSpendingRows().length > 0) {
          <section
            class="fin-card lg:col-span-2 rounded-2xl border border-fin-line/80 p-5 sm:p-6"
            aria-label="Top spending categories"
          >
            <h2 class="font-display text-lg font-semibold text-ink">Top spending categories</h2>
            <p class="text-sm text-ink-muted">Where your expenses concentrate</p>
            <ul class="mt-5 space-y-4">
              @for (row of finance.topSpendingRows(); track row.label) {
                <li class="space-y-2">
                  <div class="flex items-center justify-between gap-3 text-sm">
                    <span class="font-medium text-ink">{{ row.label }}</span>
                    <span class="tabular-nums font-semibold text-ink-muted">
                      {{ row.amount | money }}
                    </span>
                  </div>
                  <div class="h-2 overflow-hidden rounded-full bg-fin-line/60 dark:bg-white/10">
                    <div
                      class="h-full rounded-full bg-gradient-to-r from-violet-600 to-violet-400 transition-all duration-500"
                      [style.width.%]="row.pct"
                    ></div>
                  </div>
                </li>
              }
            </ul>
          </section>
        }

        <div class="lg:col-span-1 flex flex-col h-full">
          <app-recent-activity class="flex-1" />
        </div>
      </div>

      <!-- Fullscreen Chart Modal -->
      @if (expandedChart()) {
        <div 
          class="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 sm:p-12 transition-all duration-300"
          (click)="expandedChart.set(null)"
        >
          <div 
            class="relative w-full max-w-6xl max-h-full h-[75vh] sm:h-[80vh] shadow-[0_0_80px_rgba(124,58,237,0.15)] rounded-2xl flex flex-col mt-8 sm:mt-0"
            (click)="$event.stopPropagation()"
          >
            <button 
              class="absolute -top-12 sm:-top-4 right-0 sm:-right-4 z-50 flex h-10 w-10 items-center justify-center rounded-full bg-fin-card border-2 border-fin-line text-ink-muted hover:text-ink hover:border-violet-500 shadow-xl transition-all hover:scale-110 hover:shadow-violet-500/20"
              (click)="expandedChart.set(null)"
            >
              <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
            
            <div class="h-full w-full bg-fin-card rounded-2xl overflow-hidden [&_app-cash-flow-chart]:h-full [&_app-spending-chart]:h-full [&_.fin-card]:!h-full [&_.fin-card]:!m-0 [&_.fin-card]:!rounded-2xl [&_.fin-card]:!flex [&_.fin-card]:!flex-col [&_.h-64]:!h-auto [&_.h-64]:!flex-1 [&_.sm\\:h-72]:!h-auto [&_.h-60]:!h-auto [&_.h-60]:!flex-1">
              @if (expandedChart() === 'cashflow') {
                <app-cash-flow-chart
                  [labels]="finance.monthlyCashFlow().labels"
                  [income]="finance.monthlyCashFlow().income"
                  [expense]="finance.monthlyCashFlow().expense"
                  [dark]="finance.theme() === 'dark'"
                />
              } @else if (expandedChart() === 'spending') {
                <app-spending-chart
                  [labels]="finance.spendingByCategory().labels"
                  [values]="finance.spendingByCategory().values"
                  [dark]="finance.theme() === 'dark'"
                />
              }
            </div>
          </div>
        </div>
      }
    </div>
  `,
})
export class DashboardPage {
  readonly finance = inject(FinanceStateService);

  expandedChart = signal<'cashflow' | 'spending' | null>(null);

  savingsBadge(): string | null {
    const p = this.finance.savingsRatePercent();
    if (p <= 0) return null;
    return `+${p}%`;
  }
}
