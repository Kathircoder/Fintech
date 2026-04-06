import { CommonModule } from '@angular/common';
import {
  Component,
  effect,
  inject,
  input,
  output,
  untracked,
} from '@angular/core';
import {
  FormBuilder,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import {
  animate,
  style,
  transition,
  trigger,
} from '@angular/animations';
import { MOCK_CATEGORIES } from '../../../../core/data/mock-data';
import { Transaction, TransactionType } from '../../../../core/models/transaction.model';

@Component({
  selector: 'app-transaction-form-dialog',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    @if (open()) {
      <div
        class="fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center"
        role="dialog"
        aria-modal="true"
        [attr.aria-labelledby]="'txn-dialog-title'"
      >
        <button
          type="button"
          class="absolute inset-0 bg-slate-900/50 backdrop-blur-sm transition-opacity dark:bg-black/60"
          (click)="onClose()"
          aria-label="Close dialog"
          @backdrop
        ></button>
        <div
          class="relative z-10 w-full max-w-md rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xl dark:border-slate-700 dark:bg-slate-900"
          @dialog
          (click)="$event.stopPropagation()"
        >
          <h2 id="txn-dialog-title" class="font-display text-xl font-semibold text-ink">
            {{ editing() ? 'Edit transaction' : 'Add transaction' }}
          </h2>
          <p class="mt-1 text-sm text-ink-muted">
            {{ editing() ? 'Update the fields below.' : 'Create a new ledger entry.' }}
          </p>

          <form class="mt-6 space-y-4" [formGroup]="form" (ngSubmit)="submit()">
            <div>
              <label class="label" for="txn-date">Date</label>
              <input id="txn-date" type="date" class="input" formControlName="date" />
            </div>
            <div>
              <label class="label" for="txn-amount">Amount</label>
              <input
                id="txn-amount"
                type="number"
                min="0.01"
                step="0.01"
                class="input"
                formControlName="amount"
              />
            </div>
            <div>
              <label class="label" for="txn-type">Type</label>
              <select id="txn-type" class="input" formControlName="type">
                <option value="income">Income</option>
                <option value="expense">Expense</option>
              </select>
            </div>
            <div>
              <label class="label" for="txn-cat">Category</label>
              <select id="txn-cat" class="input" formControlName="category">
                @for (c of categories; track c) {
                  <option [value]="c">{{ c }}</option>
                }
              </select>
            </div>
            <div>
              <label class="label" for="txn-desc">Description</label>
              <input id="txn-desc" type="text" class="input" formControlName="description" />
            </div>

            <div class="flex justify-end gap-2 pt-2">
              <button type="button" class="btn-secondary" (click)="onClose()">Cancel</button>
              <button type="submit" class="btn-primary" [disabled]="form.invalid">
                {{ editing() ? 'Save' : 'Add' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    }
  `,
  styles: `
    .label {
      @apply mb-1 block text-xs font-semibold uppercase tracking-wide text-ink-muted;
    }
    .input {
      @apply w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-ink shadow-sm outline-none ring-accent/30 transition focus:border-accent focus:ring-2 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100;
    }
    .btn-primary {
      @apply rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50;
    }
    .btn-secondary {
      @apply rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-ink-muted transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:hover:bg-slate-800;
    }
  `,
  animations: [
    trigger('backdrop', [
      transition(':enter', [
        style({ opacity: 0 }),
        animate('200ms ease', style({ opacity: 1 })),
      ]),
      transition(':leave', [animate('160ms ease', style({ opacity: 0 }))]),
    ]),
    trigger('dialog', [
      transition(':enter', [
        style({ opacity: 0, transform: 'translateY(12px) scale(0.98)' }),
        animate(
          '280ms cubic-bezier(0.22, 1, 0.36, 1)',
          style({ opacity: 1, transform: 'none' }),
        ),
      ]),
      transition(':leave', [
        animate(
          '200ms ease',
          style({ opacity: 0, transform: 'translateY(8px)' }),
        ),
      ]),
    ]),
  ],
})
export class TransactionFormDialogComponent {
  readonly open = input(false);
  readonly record = input<Transaction | null>(null);

  readonly closed = output<void>();
  readonly saved = output<Omit<Transaction, 'id'> & { id?: string }>();

  private readonly fb = inject(FormBuilder);

  readonly categories: string[] = [...MOCK_CATEGORIES];

  readonly form = this.fb.nonNullable.group({
    date: ['', Validators.required],
    amount: [0, [Validators.required, Validators.min(0.01)]],
    type: ['expense' as TransactionType, Validators.required],
    category: [this.categories[0], Validators.required],
    description: ['', Validators.required],
  });

  constructor() {
    effect(() => {
      const isOpen = this.open();
      const rec = this.record();
      if (!isOpen) return;
      untracked(() => {
        if (rec) {
          this.form.patchValue({
            date: rec.date,
            amount: rec.amount,
            type: rec.type,
            category: rec.category,
            description: rec.description,
          });
        } else {
          const today = new Date().toISOString().slice(0, 10);
          this.form.reset({
            date: today,
            amount: 0,
            type: 'expense',
            category: this.categories[0],
            description: '',
          });
        }
      });
    });
  }

  editing(): boolean {
    return this.record() != null;
  }

  onClose(): void {
    this.closed.emit();
  }

  submit(): void {
    if (this.form.invalid) return;
    const v = this.form.getRawValue();
    const base = {
      date: v.date,
      amount: Number(v.amount),
      type: v.type,
      category: v.category,
      description: v.description.trim(),
    };
    const id = this.record()?.id;
    if (id) {
      this.saved.emit({ ...base, id });
    } else {
      this.saved.emit(base);
    }
  }
}
