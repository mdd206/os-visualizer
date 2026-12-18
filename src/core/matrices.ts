// Dựng các cấu trúc dữ liệu của thuật toán từ trạng thái mô phỏng.
// Hàng i ứng với tiến trình processes[i], cột j ứng với tài nguyên resources[j].

import type { SimState } from './types';
import { available } from './state';

export interface Matrices {
  processes: string[]; // n tiến trình
  resources: string[]; // m tài nguyên
  Available: number[]; // vector độ dài m: tài nguyên sẵn có trong hệ thống
  Allocation: number[][]; // ma trận n*m: tài nguyên đã cấp cho tiến trình
  Request: number[][]; // ma trận n*m: tài nguyên tiến trình đang yêu cầu (chờ)
}

export function buildMatrices(state: SimState): Matrices {
  return {
    processes: state.processes.map((p) => p.name),
    resources: state.resources.map((r) => r.name),
    Available: state.resources.map((r) => available(state, r)),
    Allocation: state.processes.map((p) => state.resources.map((r) => p.held.get(r.name) ?? 0)),
    Request: state.processes.map((p) => state.resources.map((r) => p.waiting?.get(r.name) ?? 0)),
  };
}
