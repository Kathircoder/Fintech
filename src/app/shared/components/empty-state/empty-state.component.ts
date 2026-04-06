import { Component, input } from '@angular/core';

@Component({
  selector: 'app-empty-state',
  standalone: true,
  template: `
    <div
      class="fin-card flex flex-col items-center justify-center rounded-2xl border border-fin-line/80 px-8 py-16 text-center"
      role="status"
    >
      <div
        class="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-500/10 text-2xl text-violet-500 dark:bg-violet-500/20 dark:text-violet-300"
        aria-hidden="true"
      >
        {{ icon() }}
      </div>
      <h3 class="font-display text-lg font-semibold text-ink">{{ title() }}</h3>
      <p class="mt-2 max-w-md text-sm text-ink-muted">{{ message() }}</p>
      @if (hint()) {
        <p class="mt-4 text-xs text-ink-muted/80">{{ hint() }}</p>
      }
    </div>
  `,
})
export class EmptyStateComponent {
  readonly title = input.required<string>();
  readonly message = input<string>('');
  readonly hint = input<string>('');
  readonly icon = input<string>('📭');
}
