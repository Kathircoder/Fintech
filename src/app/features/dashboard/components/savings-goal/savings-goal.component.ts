import { Component, signal, OnInit } from '@angular/core';
import { MoneyPipe } from '../../../../shared/pipes/currency-format.pipe';

@Component({
  selector: 'app-savings-goal',
  standalone: true,
  imports: [MoneyPipe],
  template: `
    <section class="fin-card flex flex-col rounded-2xl border border-fin-line/80 p-5 sm:p-6 transition duration-300 hover:border-emerald-500/30 hover:shadow-[0_0_24px_rgba(16,185,129,0.15)] relative overflow-hidden group">
      <div class="pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full bg-emerald-500/20 blur-2xl transition group-hover:bg-emerald-500/30"></div>

      <div class="flex items-center justify-between mb-4 relative z-10">
        <div>
          <h2 class="font-display text-lg font-semibold text-ink">Savings goal</h2>
          <p class="text-sm text-ink-muted">Emergency Fund</p>
        </div>
        <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-500 shadow-inner dark:bg-emerald-500/20 dark:text-emerald-300">
          <span aria-hidden="true" class="text-lg">🎯</span>
        </div>
      </div>

      <div class="space-y-3 flex-1 mt-2 relative z-10">
        <div class="flex items-end justify-between">
          <div>
            <p class="text-[10px] font-semibold uppercase tracking-wider text-ink-muted mb-1">Current</p>
            <p class="font-display text-2xl font-bold tracking-tight text-ink">{{ displayValue() | money }}</p>
          </div>
          <div class="text-right">
            <p class="text-[10px] font-semibold uppercase tracking-wider text-ink-muted mb-1">Target</p>
            <p class="text-sm font-semibold text-ink-muted">{{ targetAmount | money }}</p>
          </div>
        </div>

        <div class="relative pt-2 pb-5">
          <div class="h-3 w-full overflow-hidden rounded-full bg-fin-line/60 dark:bg-white/10">
            <div
              class="h-full rounded-full bg-gradient-to-r from-emerald-500 to-emerald-300 transition-all ease-out duration-[1500ms]"
              [style.width.%]="displayPercent()"
            ></div>
          </div>
          <span class="absolute bottom-0 right-0 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
            {{ targetPercent }}%
          </span>
        </div>
      </div>
    </section>
  `
})
export class SavingsGoalComponent implements OnInit {
  readonly currentAmount = 65400; // Mock current savings
  readonly targetAmount = 100000; // Mock target savings
  readonly targetPercent = Math.round((this.currentAmount / this.targetAmount) * 100);

  displayValue = signal<number>(0);
  displayPercent = signal<number>(0);

  ngOnInit() {
    this.animateValue(0, this.currentAmount, 1500, this.displayValue);
    
    // Slight delay on percent bar for smooth cascading animation effect
    setTimeout(() => {
      this.displayPercent.set(this.targetPercent);
    }, 100);
  }

  private animateValue(start: number, end: number, duration: number, targetSignal: any) {
    if (start === end) return;
    let startTimestamp: number | null = null;
    const step = (timestamp: number) => {
      if (!startTimestamp) startTimestamp = timestamp;
      const progress = Math.min((timestamp - startTimestamp) / duration, 1);
      
      const ease = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
      targetSignal.set(start + (end - start) * ease);
      
      if (progress < 1) {
        window.requestAnimationFrame(step);
      }
    };
    window.requestAnimationFrame(step);
  }
}
