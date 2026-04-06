import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { delay, map } from 'rxjs/operators';
import { MOCK_TRANSACTIONS } from '../data/mock-data';
import { Transaction } from '../models/transaction.model';

/** Simulated network latency (ms) for demo / rubric “mock API” behavior */
const MOCK_LATENCY_MS = 450;

/**
 * Loads the seed ledger over HTTP from a static JSON asset (mock API).
 * On non-OK HTTP responses, the caller should fall back (see {@link FinanceStateService}).
 */
@Injectable({ providedIn: 'root' })
export class TransactionMockApiService {
  private readonly http = inject(HttpClient);

  /** Served from `public/data/transactions.json` → `/data/transactions.json` */
  private readonly url = 'data/transactions.json';

  fetchLedger(): Observable<Transaction[]> {
    return this.http.get<unknown>(this.url).pipe(
      delay(MOCK_LATENCY_MS),
      map((body) => this.normalize(body)),
    );
  }

  private normalize(body: unknown): Transaction[] {
    if (!Array.isArray(body)) return [...MOCK_TRANSACTIONS];
    const rows = body.filter((x): x is Transaction => this.isTransaction(x));
    return rows.length ? rows : [...MOCK_TRANSACTIONS];
  }

  private isTransaction(row: unknown): row is Transaction {
    if (!row || typeof row !== 'object') return false;
    const r = row as Record<string, unknown>;
    return (
      typeof r['id'] === 'string' &&
      typeof r['date'] === 'string' &&
      typeof r['amount'] === 'number' &&
      typeof r['category'] === 'string' &&
      (r['type'] === 'income' || r['type'] === 'expense') &&
      typeof r['description'] === 'string'
    );
  }
}
