import { CommonModule } from '@angular/common';
import { Component, inject, HostListener } from '@angular/core';
import {
  Router,
  RouterLink,
  RouterLinkActive,
  RouterOutlet,
} from '@angular/router';
import {
  animate,
  group,
  query,
  style,
  transition,
  trigger,
} from '@angular/animations';
import { FinanceStateService } from '../core/services/finance-state.service';
import { SavingsGoalComponent } from '../features/dashboard/components/savings-goal/savings-goal.component';

@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive, SavingsGoalComponent],
  templateUrl: './shell.component.html',
  styleUrl: './shell.component.scss',
  animations: [
    trigger('routeAnimations', [
      transition('* <=> *', [
        // The container needs position relative to act as the anchor for absolute children.
        // Overflow hidden prevents scrollbars from flashing during the animation movement.
        style({ position: 'relative', overflow: 'hidden' }),
        
        // We select both entering and leaving components and stack them exactly on top of each other
        query(':enter, :leave', [
          style({
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            overflow: 'hidden',
          }),
        ], { optional: true }),

        // Group runs the leave and enter animations at the exact same time (concurrently)
        group([
          // The page spinning OUT of view
          query(
            ':leave',
            [
              // Animate opacity to 0 and scale it down slightly so it feels like it's sinking away
              animate(
                '250ms cubic-bezier(0.4, 0, 0.2, 1)', // A solid ease-in-out
                style({ opacity: 0, transform: 'translateY(-5px) scale(0.98)' }),
              ),
            ],
            { optional: true },
          ),
          
          // The page spinning INTO view
          query(
            ':enter',
            [
              // Starting properties: invisible, slightly pushed down, and subtly zoomed in relative to final
              style({ opacity: 0, transform: 'translateY(15px) scale(1.02)' }),
              // Animate to full visibility with a fluid, slow-stopping spring-like curve constraint
              animate(
                '500ms 50ms cubic-bezier(0.16, 1, 0.3, 1)', // 'Expo Out' curve feeling - 50ms delay lets leave start first
                style({ opacity: 1, transform: 'translateY(0) scale(1)' }),
              ),
            ],
            { optional: true },
          ),
        ]),
      ]),
    ]),
  ],
})
export class ShellComponent {
  readonly finance = inject(FinanceStateService);
  private readonly router = inject(Router);
  navOpen = false;

  isActive(path: string): boolean {
    return this.router.url === path || this.router.url.startsWith(path + '/');
  }

  prepareRoute(outlet: RouterOutlet): string | undefined {
    return outlet?.activatedRouteData?.['animation'];
  }

  toggleNav(): void {
    this.navOpen = !this.navOpen;
  }

  closeNav(): void {
    this.navOpen = false;
  }

  onRoleChange(v: string): void {
    if (v === 'admin' || v === 'viewer') this.finance.setRole(v);
  }

  roleDropdownOpen = false;

  toggleRoleDropdown(event: Event): void {
    event.stopPropagation();
    this.roleDropdownOpen = !this.roleDropdownOpen;
  }

  setRole(role: string): void {
    this.onRoleChange(role);
    this.roleDropdownOpen = false;
  }

  @HostListener('document:click')
  closeRoleDropdown(): void {
    this.roleDropdownOpen = false;
  }
}
