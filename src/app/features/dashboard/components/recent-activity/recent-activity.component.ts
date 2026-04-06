import { Component, inject, computed } from '@angular/core';
import { FinanceStateService } from '../../../../core/services/finance-state.service';
import { MoneyPipe } from '../../../../shared/pipes/currency-format.pipe';
import { DatePipe } from '@angular/common';

@Component({
  selector: 'app-recent-activity',
  standalone: true,
  imports: [MoneyPipe, DatePipe],
  template: `
    <section class="fin-card flex h-full flex-col rounded-2xl border border-fin-line/80 p-5 sm:p-6">
      <div class="flex items-center justify-between mb-5">
        <div>
          <h2 class="font-display text-lg font-semibold text-ink">Recent activity</h2>
          <p class="text-sm text-ink-muted">Latest transactions</p>
        </div>
        <a href="/transactions" class="text-xs font-semibold text-violet-500 hover:text-violet-400 transition-colors">View all -></a>
      </div>

      <div class="flex-1 overflow-y-auto">
        <ul class="space-y-4">
          @for (tx of recentTxs(); track tx.id) {
            <li class="flex items-center justify-between gap-4 p-3 rounded-xl hover:bg-violet-500/5 transition duration-200 cursor-default group">
              <div class="flex items-center gap-3">
                <div 
                  class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl shadow-inner transition-colors"
                  [class]="tx.type === 'income' ? 'bg-emerald-500/10 text-emerald-500 dark:bg-emerald-500/20' : 'bg-violet-500/10 text-violet-500 dark:bg-violet-500/20'"
                >
                  <span class="text-lg" aria-hidden="true">{{ getCategoryIcon(tx.category) }}</span>
                </div>
                <div>
                  <p class="text-sm font-semibold text-ink transition-colors group-hover:text-violet-400">{{ tx.description || tx.category }}</p>
                  <p class="text-xs text-ink-muted">{{ tx.date | date:'MMM d, y' }}</p>
                </div>
              </div>
              <div class="text-right">
                <p 
                  class="text-sm font-bold tabular-nums"
                  [class.text-success]="tx.type === 'income'"
                  [class.text-ink]="tx.type === 'expense'"
                >
                  {{ tx.type === 'income' ? '+' : '-' }}{{ tx.amount | money }}
                </p>
                <p class="text-[10px] font-medium uppercase tracking-wider text-ink-muted mt-0.5">{{ tx.category }}</p>
              </div>
            </li>
          }

          @if (recentTxs().length === 0) {
            <li class="p-4 text-center text-sm text-ink-muted">
              No recent activity.
            </li>
          }
        </ul>
      </div>
    </section>
  `
})
export class RecentActivityComponent {
  private readonly finance = inject(FinanceStateService);

  // Grab only the first 4 transactions to keep the dashboard clean
  readonly recentTxs = computed(() => {
    return this.finance.transactions().slice(0, 4);
  });

  getCategoryIcon(category: string): string {
    const cats: Record<string, string> = {
      'Salary': '💼',
      'Freelance': '💻',
      'Investment': '📈',
      'Housing': '🏠',
      'Groceries': '🛒',
      'Dining': '🍽️',
      'Transport': '🚗',
      'Utilities': '⚡',
      'Entertainment': '🎬',
      'Health': '⚕️',
      'Shopping': '🛍️',
    };
    return cats[category] || '💸';
  }
}
