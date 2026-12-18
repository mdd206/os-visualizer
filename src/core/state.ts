import type { Process, Resource, SimState } from './types';

export function createState(): SimState {
  return { processes: [], resources: [], waitQueue: [] };
}

// Xóa toàn bộ, giữ nguyên đối tượng state (các phần khác đang tham chiếu tới nó).
export function resetState(state: SimState): void {
  state.processes = [];
  state.resources = [];
  state.waitQueue = [];
}

export function findProcess(state: SimState, name: string): Process | undefined {
  return state.processes.find((p) => p.name === name);
}

export function findResource(state: SimState, name: string): Resource | undefined {
  return state.resources.find((r) => r.name === name);
}

// Tiến trình và tài nguyên dùng chung một bảng tên để lệnh không bị nhập nhằng.
export function nameTaken(state: SimState, name: string): boolean {
  return findProcess(state, name) !== undefined || findResource(state, name) !== undefined;
}

export function addProcess(state: SimState, name: string): void {
  state.processes.push({ name, held: new Map(), waiting: null });
}

export function addResource(state: SimState, name: string, total: number): void {
  state.resources.push({ name, total });
}

// Số đơn vị còn rảnh = tổng - tổng số đơn vị các tiến trình đang giữ.
export function available(state: SimState, resource: Resource): number {
  const used = state.processes.reduce((sum, p) => sum + (p.held.get(resource.name) ?? 0), 0);
  return resource.total - used;
}
