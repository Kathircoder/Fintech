import {
  Component,
  ElementRef,
  effect,
  input,
  viewChild,
} from '@angular/core';
import { Chart, registerables } from 'chart.js';

Chart.register(...registerables);

@Component({
  selector: 'app-cash-flow-chart',
  standalone: true,
  host: { class: 'block min-w-0 lg:col-span-2' },
  template: `
    <div class="fin-card rounded-2xl border border-fin-line/80 p-4 sm:p-6">
      <div class="mb-4 flex items-start justify-between gap-4">
        <div>
          <h2 class="font-display text-lg font-semibold text-ink">Monthly cash flow</h2>
          <p class="text-sm text-ink-muted">Income vs expense trend</p>
        </div>
      </div>
      <div #chartHost class="relative h-64 w-full min-h-[16rem] min-w-0 sm:h-72">
        <canvas #cf class="block h-full w-full"></canvas>
      </div>
    </div>
  `,
})
export class CashFlowChartComponent {
  readonly labels = input.required<string[]>();
  readonly income = input.required<number[]>();
  readonly expense = input.required<number[]>();
  readonly dark = input(false);

  private readonly canvas = viewChild<ElementRef<HTMLCanvasElement>>('cf');
  private readonly chartHost = viewChild<ElementRef<HTMLElement>>('chartHost');

  private chart?: Chart;
  private resizeObserver?: ResizeObserver;

  constructor() {
    effect((onCleanup) => {
      const labels = this.labels();
      const income = this.income();
      const expense = this.expense();
      const isDark = this.dark();
      const canvasEl = this.canvas()?.nativeElement;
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

      if (!canvasEl || labels.length === 0) {
        return;
      }

      const grid = isDark ? 'rgba(148,163,184,0.12)' : 'rgba(15,23,42,0.08)';
      const text = isDark ? '#94a3b8' : '#64748b';
      const fmt = (n: number) =>
        new Intl.NumberFormat('en-IN', {
          style: 'currency',
          currency: 'INR',
          maximumFractionDigits: 0,
          notation: 'compact',
        }).format(n);

      this.chart = new Chart(canvasEl, {
        type: 'line',
        data: {
          labels,
          datasets: [
            {
              label: 'Income',
              data: income,
              borderColor: '#10b981',
              backgroundColor: isDark
                ? 'rgba(16,185,129,0.2)'
                : 'rgba(16,185,129,0.15)',
              fill: true,
              tension: 0.4,
              pointRadius: 3,
              pointHoverRadius: 6,
              borderWidth: 2,
            },
            {
              label: 'Expense',
              data: expense,
              borderColor: '#ef4444',
              backgroundColor: isDark
                ? 'rgba(239,68,68,0.12)'
                : 'rgba(239,68,68,0.1)',
              fill: true,
              tension: 0.4,
              pointRadius: 3,
              pointHoverRadius: 6,
              borderWidth: 2,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          animation: { duration: 750, easing: 'easeOutQuart' },
          interaction: { mode: 'index', intersect: false },
          plugins: {
            legend: {
              position: 'top',
              align: 'end',
              labels: {
                color: text,
                boxWidth: 10,
                usePointStyle: true,
                padding: 20,
              },
            },
            tooltip: {
              callbacks: {
                label: (ctx) => {
                  const v = Number(ctx.raw);
                  return ` ${ctx.dataset.label}: ${fmt(v)}`;
                },
              },
            },
          },
          scales: {
            x: {
              grid: { color: grid },
              ticks: { color: text, maxRotation: 0 },
            },
            y: {
              grid: { color: grid },
              ticks: {
                color: text,
                callback: (v) => fmt(Number(v)),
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
