import type { Process, SimState, Units } from './types';
import { available, findResource } from './state';

// Một yêu cầu có thể gồm nhiều tài nguyên. Cấp trọn gói khi đủ TẤT CẢ,
// thiếu bất kỳ cái nào thì tiến trình chờ toàn bộ yêu cầu (không cấp một phần).
export function request(state: SimState, process: Process, demand: Units): 'granted' | 'waiting' {
  if (canGrant(state, demand)) {
    grant(process, demand);
    return 'granted';
  }
  process.waiting = new Map(demand);
  state.waitQueue.push(process.name);
  return 'waiting';
}

export function canGrant(state: SimState, demand: Units): boolean {
  return [...demand].every(([name, units]) => available(state, findResource(state, name)!) >= units);
}

export function grant(process: Process, demand: Units): void {
  for (const [name, units] of demand) {
    process.held.set(name, (process.held.get(name) ?? 0) + units);
  }
}
