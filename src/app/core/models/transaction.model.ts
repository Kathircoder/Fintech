export type TransactionType = 'income' | 'expense';
export type UserRole = 'viewer' | 'admin';
export type ThemeMode = 'light' | 'dark';

export type SortField = 'date' | 'amount' | 'category' | 'type' | 'description';
export type SortDirection = 'asc' | 'desc';

export interface Transaction {
  id: string;
  date: string;
  amount: number;
  category: string;
  type: TransactionType;
  description: string;
}

export interface FilterState {
  search: string;
  categories: string[];
  type: 'all' | TransactionType;
  dateFrom: string | null;
  dateTo: string | null;
  sortField: SortField;
  sortDirection: SortDirection;
}

export const defaultFilterState: FilterState = {
  search: '',
  categories: [],
  type: 'all',
  dateFrom: null,
  dateTo: null,
  sortField: 'date',
  sortDirection: 'desc',
};
