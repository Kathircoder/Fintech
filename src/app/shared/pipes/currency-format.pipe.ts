import { Pipe, PipeTransform } from '@angular/core';

@Pipe({ name: 'money', standalone: true })
export class MoneyPipe implements PipeTransform {
  transform(value: number, digits: '0' | '2' = '0'): string {
    const opts: Intl.NumberFormatOptions = {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: digits === '2' ? 2 : 0,
      maximumFractionDigits: digits === '2' ? 2 : 0,
    };
    return new Intl.NumberFormat('en-IN', opts).format(value);
  }
}
