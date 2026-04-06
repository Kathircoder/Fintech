import { Component, input } from '@angular/core';
import { UserRole } from '../../../core/models/transaction.model';

@Component({
  selector: 'app-role-badge',
  standalone: true,
  template: `
    <span
      class="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold uppercase tracking-wide"
      [class]="
        role() === 'admin'
          ? 'border-violet-500/40 bg-violet-500/10 text-violet-600 dark:text-violet-300'
          : 'border-fin-line/80 bg-fin-app text-ink-muted dark:bg-white/5'
      "
    >
      @if (role() === 'viewer') {
        <span aria-hidden="true">👁</span>
      } @else {
        <span aria-hidden="true">⚙</span>
      }
      {{ role() }}
    </span>
  `,
})
export class RoleBadgeComponent {
  readonly role = input.required<UserRole>();
}
