import {
  Component,
  ElementRef,
  effect,
  input,
  viewChild,
} from '@angular/core';
import { Chart, registerables } from 'chart.js';

Chart.register(...registerables);

/** Vibrant donut segments aligned with fintech reference */
const PALETTE = [
  '#7c3aed',
  '#f97316',
  '#3b82f6',
  '#ec4899',
  '#38bdf8',
  '#14b8a6',
  '#eab308',
  '#10b981',
  '#64748b',
];

@Component({
  selector: 'app-spending-chart',
  standalone: true,
  host: { class: 'block min-w-0 min-h-0' },
  template: `
    <div class="fin-card rounded-2xl border border-fin-line/80 p-4 sm:p-6">
      <div class="mb-4">
        <h2 class="font-display text-lg font-semibold text-ink">Spending breakdown</h2>
        <p class="text-sm text-ink-muted">Share of expenses by category</p>
      </div>
      @if (labels().length === 0) {
        <div
          class="flex h-64 items-center justify-center rounded-xl border border-dashed border-fin-line/80 text-sm text-ink-muted"
        >
          No expense data yet
        </div>
      } @else {
        <div
          #chartHost
          class="relative mx-auto h-64 max-w-xs min-h-[16rem] min-w-0 sm:h-72"
        >
          <canvas #d class="block h-full w-full"></canvas>
        </div>
      }
    </div>
  `,
})
export class SpendingChartComponent {
  readonly labels = input.required<string[]>();
  readonly values = input.required<number[]>();
  readonly dark = input(false);

  private readonly canvas = viewChild<ElementRef<HTMLCanvasElement>>('d');
  private readonly chartHost = viewChild<ElementRef<HTMLElement>>('chartHost');

  private chart?: Chart;
  private resizeObserver?: ResizeObserver;

  constructor() {
    effect((onCleanup) => {
      const labels = this.labels();
      const values = this.values();
      const isDark = this.dark();
      const ref = this.canvas()?.nativeElement;
      const hostEl = this.chartHost()?.nativeElement;

      onCleanup(() => {
        this.resizeObserver?.disconnect();
        this.resizeObserver = undefined;
        this.chart?.destroy();
        this.chart = undefined;
      });

      this.resizeObserver?.disconnect();
      this.resizeObserver = undefined;
      this.chart?.destroy();
      this.chart = undefined;

      if (!ref || labels.length === 0) {
        return;
      }

      const colors = labels.map((_, i) => PALETTE[i % PALETTE.length]);
      const text = isDark ? '#94a3b8' : '#64748b';
      const cardBorder = isDark ? 'rgb(22, 22, 37)' : '#ffffff';
      const fmt = (n: number) =>
        new Intl.NumberFormat('en-IN', {
          style: 'currency',
          currency: 'INR',
          maximumFractionDigits: 0,
        }).format(n);

      this.chart = new Chart(ref, {
        type: 'doughnut',
        data: {
          labels,
          datasets: [
            {
              data: values,
              backgroundColor: colors.map((c) => (isDark ? `${c}d9` : `${c}cc`)),
              borderWidth: 2,
              borderColor: cardBorder,
              hoverOffset: 10,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          animation: {
            animateRotate: true,
            animateScale: true,
            duration: 700,
            easing: 'easeOutCubic',
          },
          plugins: {
            legend: {
              position: 'bottom',
              labels: {
                color: text,
                boxWidth: 10,
                padding: 14,
                usePointStyle: true,
              },
            },
            tooltip: {
              callbacks: {
                label: (ctx) => {
                  const v = Number(ctx.raw);
                  const total = values.reduce((a, b) => a + b, 0);
                  const pct = total ? Math.round((v / total) * 100) : 0;
                  return ` ${fmt(v)} (${pct}%)`;
                },
              },
            },
          },
        },
      });

      const scheduleResize = () => {
        this.chart?.resize();
        this.chart?.update('none');
      };

      queueMicrotask(scheduleResize);
      requestAnimationFrame(scheduleResize);

      if (hostEl && typeof ResizeObserver !== 'undefined') {
        this.resizeObserver = new ResizeObserver(() => scheduleResize());
        this.resizeObserver.observe(hostEl);
      }
    });
  }
}
