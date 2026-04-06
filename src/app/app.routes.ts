import { Routes } from '@angular/router';
import { ShellComponent } from './layout/shell.component';

export const routes: Routes = [
  {
    path: '',
    component: ShellComponent,
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./features/dashboard/dashboard.page').then((m) => m.DashboardPage),
        data: { animation: 'dashboard' },
      },
      {
        path: 'transactions',
        loadComponent: () =>
          import('./features/transactions/transactions.page').then((m) => m.TransactionsPage),
        data: { animation: 'transactions' },
      },
      {
        path: 'insights',
        loadComponent: () =>
          import('./features/insights/insights.page').then((m) => m.InsightsPage),
        data: { animation: 'insights' },
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
