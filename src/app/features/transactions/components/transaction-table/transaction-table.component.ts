import { CommonModule } from '@angular/common';
import { Component, inject, input, output } from '@angular/core';
import { animate, style, transition, trigger } from '@angular/animations';
import { FinanceStateService } from '../../../../core/services/finance-state.service';
import { SortField, Transaction } from '../../../../core/models/transaction.model';
import { MoneyPipe } from '../../../../shared/pipes/currency-format.pipe';

@Component({
  selector: 'app-transaction-table',
  standalone: true,
  imports: [CommonModule, MoneyPipe],
  template: `
    <div
      class="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-card dark:border-slate-700/80 dark:bg-slate-900/80 dark:shadow-card-dark"
    >
      <div class="overflow-x-auto">
        <table class="min-w-full border-collapse text-left text-sm">
          <thead>
            <tr
              class="border-b border-slate-200/80 bg-slate-50/80 text-xs font-semibold uppercase tracking-wide text-ink-muted dark:border-slate-800 dark:bg-slate-900/60"
            >
              <th class="px-4 py-3">
                <button type="button" class="th-btn" (click)="sort('date')">
                  Date {{ sortIcon('date') }}
                </button>
              </th>
              <th class="px-4 py-3">
                <button type="button" class="th-btn" (click)="sort('description')">
                  Description {{ sortIcon('description') }}
                </button>
              </th>
              <th class="px-4 py-3">
                <button type="button" class="th-btn" (click)="sort('category')">
                  Category {{ sortIcon('category') }}
                </button>
              </th>
              <th class="px-4 py-3">
                <button type="button" class="th-btn" (click)="sort('type')">
                  Type {{ sortIcon('type') }}
                </button>
              </th>
              <th class="px-4 py-3 text-right">
                <button type="button" class="th-btn ml-auto flex items-center gap-1" (click)="sort('amount')">
                  Amount {{ sortIcon('amount') }}
                </button>
              </th>
              @if (finance.isAdmin()) {
                <th class="px-4 py-3 text-right">Actions</th>
              }
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
            @for (row of rows(); track row.id) {
              <tr
                @fadeRow
                class="bg-white/80 transition-colors hover:bg-slate-50/80 dark:bg-transparent dark:hover:bg-slate-800/40"
              >
                <td class="whitespace-nowrap px-4 py-3 text-ink-muted">{{ row.date }}</td>
                <td class="max-w-[200px] truncate px-4 py-3 font-medium text-ink" [title]="row.description">
                  {{ row.description }}
                </td>
                <td class="px-4 py-3">
                  <span
                    class="inline-flex rounded-lg bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    {{ row.category }}
                  </span>
                </td>
                <td class="px-4 py-3">
                  <span
                    class="inline-flex rounded-full px-2 py-0.5 text-xs font-semibold uppercase"
                    [class.bg-emerald-100]="row.type === 'income'"
                    [class.text-emerald-800]="row.type === 'income'"
                    [class.dark:bg-emerald-950]="row.type === 'income'"
                    [class.dark:text-emerald-200]="row.type === 'income'"
                    [class.bg-rose-100]="row.type === 'expense'"
                    [class.text-rose-800]="row.type === 'expense'"
                    [class.dark:bg-rose-950]="row.type === 'expense'"
                    [class.dark:text-rose-200]="row.type === 'expense'"
                  >
                    {{ row.type }}
                  </span>
                </td>
                <td
                  class="px-4 py-3 text-right font-semibold tabular-nums"
                  [class.text-success]="row.type === 'income'"
                  [class.text-danger]="row.type === 'expense'"
                >
                  {{ row.type === 'expense' ? '-' : '+' }}{{ row.amount | money:'2' }}
                </td>
                @if (finance.isAdmin()) {
                  <td class="whitespace-nowrap px-4 py-3 text-right">
                    <button type="button" class="link-btn" (click)="edit.emit(row)">Edit</button>
                    <button type="button" class="link-btn-danger ml-3" (click)="delete.emit(row)">
                      Delete
                    </button>
                  </td>
                }
              </tr>
            }
          </tbody>
        </table>
      </div>
    </div>
  `,
  styles: `
    .th-btn {
      @apply inline-flex items-center gap-1 rounded-lg px-1 py-0.5 text-left font-semibold text-ink-muted transition hover:bg-slate-200/60 hover:text-ink dark:hover:bg-slate-800/80 dark:hover:text-slate-100;
    }
    .link-btn {
      @apply text-sm font-semibold text-accent hover:underline;
    }
    .link-btn-danger {
      @apply text-sm font-semibold text-danger hover:underline;
    }
  `,
  animations: [
    trigger('fadeRow', [
      transition(':enter', [
        style({ opacity: 0, transform: 'translateY(6px)' }),
        animate(
          '240ms cubic-bezier(0.22, 1, 0.36, 1)',
          style({ opacity: 1, transform: 'none' }),
        ),
      ]),
    ]),
  ],
})
export class TransactionTableComponent {
  readonly finance = inject(FinanceStateService);
  readonly rows = input.required<Transaction[]>();
  readonly edit = output<Transaction>();
  readonly delete = output<Transaction>();

  sort(field: SortField): void {
    this.finance.setSort(field);
  }

  sortIcon(field: SortField): string {
    const f = this.finance.filters();
    if (f.sortField !== field) return '';
    return f.sortDirection === 'asc' ? '↑' : '↓';
  }
}
