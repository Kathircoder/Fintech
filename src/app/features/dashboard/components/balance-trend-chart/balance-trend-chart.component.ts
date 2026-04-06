import {
  afterNextRender,
  Component,
  ElementRef,
  effect,
  inject,
  input,
  viewChild,
} from '@angular/core';
import { Chart, registerables } from 'chart.js';

Chart.register(...registerables);

@Component({
  selector: 'app-balance-trend-chart',
  standalone: true,
  template: `
    <div
      class="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-card dark:border-slate-700/80 dark:bg-slate-900/80 dark:shadow-card-dark sm:p-6"
    >
      <div class="mb-4 flex items-start justify-between gap-4">
        <div>
          <h2 class="font-display text-lg font-semibold text-ink">Balance trend</h2>
          <p class="text-sm text-ink-muted">Cumulative balance over time</p>
        </div>
      </div>
      <div class="h-64 w-full sm:h-72">
        <canvas #c class="max-h-full w-full"></canvas>
      </div>
    </div>
  `,
})
export class BalanceTrendChartComponent {
  readonly labels = input.required<string[]>();
  readonly values = input.required<number[]>();
  readonly dark = input(false);

  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('c');
  private chart?: Chart;

  constructor() {
    afterNextRender(() => {
      effect((onCleanup) => {
        const labels = this.labels();
        const values = this.values();
        const isDark = this.dark();
        const canvas = this.canvas().nativeElement;

        onCleanup(() => {
          this.chart?.destroy();
          this.chart = undefined;
        });

        this.chart?.destroy();

        const grid = isDark ? 'rgba(148,163,184,0.15)' : 'rgba(15,23,42,0.08)';
        const text = isDark ? '#cbd5e1' : '#64748b';

        this.chart = new Chart(canvas, {
          type: 'line',
          data: {
            labels,
            datasets: [
              {
                label: 'Balance',
                data: values,
                borderColor: isDark ? '#60a5fa' : '#2563eb',
                backgroundColor: isDark
                  ? 'rgba(96,165,250,0.15)'
                  : 'rgba(37,99,235,0.12)',
                fill: true,
                tension: 0.35,
                pointRadius: 3,
                pointHoverRadius: 5,
              },
            ],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            animation: {
              duration: 700,
              easing: 'easeOutQuart',
            },
            interaction: { mode: 'index', intersect: false },
            plugins: {
              legend: { display: false },
              tooltip: {
                callbacks: {
                  label: (ctx) =>
                    ` ${new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(Number(ctx.raw))}`,
                },
              },
            },
            scales: {
              x: {
                grid: { color: grid },
                ticks: { color: text, maxRotation: 45, minRotation: 0 },
              },
              y: {
                grid: { color: grid },
                ticks: {
                  color: text,
                  callback: (v) =>
                    new Intl.NumberFormat('en-US', {
                      style: 'currency',
                      currency: 'USD',
                      maximumFractionDigits: 0,
                      notation: 'compact',
                    }).format(Number(v)),
                },
              },
            },
          },
        });
      });
    });
  }
}
