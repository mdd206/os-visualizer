// Lệnh request và release: kiểm tra điều kiện, gọi core, báo kết quả.

import type { Process, SimState, Units } from '../core/types';
import { available, findProcess, findResource } from '../core/state';
import { request } from '../core/request';
import { release, type Wakeup } from '../core/release';
import { kill } from '../core/kill';
import { error, list, ok, warn, type Output } from './output';

export function runRequest(state: SimState, processName: string, demand: Units): Output {
  const process = findProcess(state, processName);
  if (!process) return error(`Không có tiến trình "${processName}".`);
  if (process.waiting) return blocked(process, 'request');

  for (const [name, units] of demand) {
    const resource = findResource(state, name);
    if (!resource) return error(`Không có tài nguyên "${name}".`);
    const held = process.held.get(name) ?? 0;
    if (held + units > resource.total) {
      return error(`${name} chỉ có ${resource.total} đơn vị, ${process.name} đang giữ ${held} nên không thể yêu cầu thêm ${units}.`);
    }
  }

  // Ghi lại số đơn vị rảnh trước khi cấp, để báo cái nào thiếu.
  const free = new Map([...demand.keys()].map((name) => [name, available(state, findResource(state, name)!)]));

  if (request(state, process, demand) === 'granted') {
    return ok(`Đã cấp cho ${process.name}: ${list(demand)}.`);
  }

  const missing = [...demand]
    .filter(([name, units]) => free.get(name)! < units)
    .map(([name, units]) => `${name} còn ${free.get(name)} rảnh, cần ${units}`);
  return warn(`Chưa đủ: ${missing.join('; ')}. ${process.name} chuyển sang chờ.`);
}

export function runRelease(state: SimState, processName: string, units: Units): Output {
  const process = findProcess(state, processName);
  if (!process) return error(`Không có tiến trình "${processName}".`);
  if (process.waiting) return blocked(process, 'release');

  for (const [name, n] of units) {
    if (!findResource(state, name)) return error(`Không có tài nguyên "${name}".`);
    const held = process.held.get(name) ?? 0;
    if (n > held) return error(`${process.name} chỉ đang giữ ${held} đơn vị ${name}, không trả ${n} được.`);
  }

  const woken = release(state, process, units);
  return ok([`${process.name} đã trả: ${list(units)}.`, ...wakeupLines(woken)].join('\n'));
}

// Khác request/release: kill dùng được cả với tiến trình đang bị chặn,
// vì hệ điều hành hủy nó từ bên ngoài (cách khắc phục bế tắc).
export function runKill(state: SimState, processName: string): Output {
  const process = findProcess(state, processName);
  if (!process) return error(`Không có tiến trình "${processName}".`);

  const held = new Map(process.held);
  const woken = kill(state, process);

  const lines = [
    held.size > 0
      ? `Đã hủy ${process.name}, thu hồi: ${list(held)}.`
      : `Đã hủy ${process.name} (không giữ tài nguyên nào).`,
    ...wakeupLines(woken),
  ];
  return ok(lines.join('\n'));
}

function wakeupLines(woken: Wakeup[]): string[] {
  return woken.map((w) => `${w.process} hết chờ, được cấp: ${list(w.granted)}.`);
}

// Tiến trình đang chờ thì bị chặn, không chạy được lệnh nào khác.
function blocked(process: Process, action: string): Output {
  return error(`${process.name} đang chờ (${list(process.waiting!)}) nên bị chặn, không ${action} được.`);
}
