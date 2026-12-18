// Thuật toán chỉ ra bế tắc tổng quát (bài giảng Chương 3, mục 5.3, slide 115–116).
// Dùng cho hệ thống có các kiểu tài nguyên gồm nhiều đơn vị.

import type { SimState } from './types';
import { buildMatrices } from './matrices';
import { addTo, isZero, lessOrEqual } from './vector';

export interface DeadlockResult {
  deadlocked: string[]; // các tiến trình có Finish[i] = false
  order: string[]; // thứ tự các tiến trình được đánh dấu Finish trong vòng While
}

// Slide trả về BOOL (có bế tắc hay không). Ở đây trả về luôn danh sách tiến trình
// bế tắc để tô lên đồ thị: có bế tắc <=> danh sách khác rỗng.
export function findDeadlocked(state: SimState): DeadlockResult {
  const { processes, Available, Allocation, Request } = buildMatrices(state);
  const n = processes.length;
  const order: string[] = [];

  // Work ← Available
  const Work = [...Available];

  // For (i : 1 → n): if (Allocation[i] ≠ 0) Finish[i] ← false, else Finish[i] = true
  const Finish: boolean[] = [];
  for (let i = 0; i < n; i++) {
    if (!isZero(Allocation[i])) Finish[i] = false;
    else Finish[i] = true;
  }

  // flag ← true; While (flag)
  let flag = true;
  while (flag) {
    flag = false;
    for (let i = 0; i < n; i++) {
      if (Finish[i] === false && lessOrEqual(Request[i], Work)) {
        Finish[i] = true;
        addTo(Work, Allocation[i]); // Work ← Work + Allocation[i]
        flag = true;
        order.push(processes[i]);
      }
    }
  }

  // for (i : 1 → n) if (Finish[i] = false) → bế tắc
  const deadlocked = processes.filter((_, i) => Finish[i] === false);
  return { deadlocked, order };
}
