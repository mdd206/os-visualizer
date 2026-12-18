// Dòng kết quả in ra console, và vài hàm định dạng dùng chung.

import type { Units } from '../core/types';

export interface Output {
  kind: 'ok' | 'warn' | 'error' | 'info';
  text: string;
  deadlocked?: string[]; // chỉ lệnh detect đặt: các tiến trình cần tô đỏ trên đồ thị
}

export const ok = (text: string): Output => ({ kind: 'ok', text });
export const warn = (text: string): Output => ({ kind: 'warn', text });
export const error = (text: string): Output => ({ kind: 'error', text });

// Map { MayIn: 2, Disk: 1 } -> "MayIn ×2, Disk ×1"
export function list(units: Units): string {
  return [...units].map(([name, n]) => `${name} ×${n}`).join(', ');
}
