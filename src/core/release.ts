import type { Process, SimState, Units } from './types';
import { findProcess } from './state';
import { canGrant, grant } from './request';

export interface Wakeup {
  process: string;
  granted: Units;
}

// Trả tài nguyên, rồi đánh thức các tiến trình đang chờ mà nay đã đủ.
export function release(state: SimState, process: Process, units: Units): Wakeup[] {
  for (const [name, n] of units) {
    const left = (process.held.get(name) ?? 0) - n;
    if (left > 0) process.held.set(name, left);
    else process.held.delete(name);
  }
  return wakeWaiting(state);
}

// Xét hàng đợi theo thứ tự ai chờ trước xét trước. Yêu cầu nào đủ thì cấp trọn gói;
// không đủ thì bỏ qua, xét tiếp tiến trình sau (không để tiến trình sau bị kẹt).
export function wakeWaiting(state: SimState): Wakeup[] {
  const woken: Wakeup[] = [];

  for (const name of [...state.waitQueue]) {
    const process = findProcess(state, name)!;
    const demand = process.waiting!;
    if (!canGrant(state, demand)) continue;

    grant(process, demand);
    process.waiting = null;
    state.waitQueue = state.waitQueue.filter((n) => n !== name);
    woken.push({ process: name, granted: demand });
  }

  return woken;
}
