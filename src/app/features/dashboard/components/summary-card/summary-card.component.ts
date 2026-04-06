import { Component, input, signal, effect } from '@angular/core';
import { MoneyPipe } from '../../../../shared/pipes/currency-format.pipe';
import { DecimalPipe } from '@angular/common';

export type SummaryIcon = 'wallet' | 'up' | 'down' | 'piggy' | null;

@Component({
  selector: 'app-summary-card',
  standalone: true,
  imports: [MoneyPipe, DecimalPipe],
  template: `
    <article
      class="fin-card group relative overflow-hidden rounded-2xl border border-fin-line/80 p-5 transition duration-300 hover:border-violet-500/30 hover:shadow-glow sm:p-6"
    >
      <div
        class="pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full opacity-30 blur-2xl transition group-hover:opacity-50"
        [style.background]="accentGlow()"
      ></div>
      <div class="flex items-start justify-between gap-3">
        <div class="min-w-0 flex-1">
          <p class="text-xs font-semibold uppercase tracking-wider text-ink-muted">{{ label() }}</p>
          <div class="mt-2 flex flex-wrap items-center gap-2">
            <p
              class="font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl"
              [class.text-success]="tone() === 'success'"
              [class.text-danger]="tone() === 'danger'"
              [class.text-accent]="tone() === 'accent'"
            >
              @if (isCurrency()) {
                {{ displayValue() | money }}
              } @else {
                {{ displayValue() | number:'1.0-0' }}{{ suffix() }}
              }
            </p>
            @if (badge()) {
              <span
                class="inline-flex items-center rounded-full bg-emerald-500/15 px-2 py-0.5 text-xs font-bold text-emerald-500 dark:bg-emerald-500/20 dark:text-emerald-400"
              >
                {{ badge() }}
              </span>
            }
          </div>
          @if (hint()) {
            <p class="mt-2 text-xs text-ink-muted">{{ hint() }}</p>
          }
        </div>
        @if (icon()) {
          <div
            class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet-500/10 text-violet-500 shadow-inner dark:bg-violet-500/20 dark:text-violet-300"
            aria-hidden="true"
          >
            @switch (icon()) {
              @case ('wallet') {
                <svg class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z"
                  />
                </svg>
              }
              @case ('up') {
                <svg class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6"
                  />
                </svg>
              }
              @case ('down') {
                <svg class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M13 17h8m0 0V9m0 8l-8-8-4 4-6-6"
                  />
                </svg>
              }
              @case ('piggy') {
                <span class="text-base font-bold leading-none">₹</span>
              }
            }
          </div>
        }
      </div>
    </article>
  `,
})
export class SummaryCardComponent {
  readonly label = input.required<string>();
  readonly value = input.required<string | number>();
  readonly hint = input<string>('');
  readonly tone = input<'neutral' | 'success' | 'danger' | 'accent'>('neutral');
  readonly isCurrency = input(true);
  readonly suffix = input<string>('');
  readonly accentGlow = input('rgb(124 58 237 / 0.35)');
  readonly badge = input<string | null>(null);
  readonly icon = input<SummaryIcon>(null);

  displayValue = signal<number>(0);

  constructor() {
    effect(() => {
      const target = this.numericValue();
      this.animateValue(this.displayValue(), target, 1200);
    });
  }

  private animateValue(start: number, end: number, duration: number) {
    if (start === end) return;
    let startTimestamp: number | null = null;
    const step = (timestamp: number) => {
      if (!startTimestamp) startTimestamp = timestamp;
      const progress = Math.min((timestamp - startTimestamp) / duration, 1);
      
      // Expo-Out easing curve for sleek premium slow-stop
      const ease = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
      this.displayValue.set(start + (end - start) * ease);
      
      if (progress < 1) {
        window.requestAnimationFrame(step);
      }
    };
    window.requestAnimationFrame(step);
  }

  private numericValue(): number {
    const v = this.value();
    if (typeof v === 'number') return v;
    const parsed = parseFloat(v.replace(/[^0-9.-]+/g, ''));
    return isNaN(parsed) ? 0 : parsed;
  }
}
