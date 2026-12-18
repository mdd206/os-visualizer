// Khắc phục bế tắc bằng cách hủy tiến trình (bài giảng mục 5.3 "Nhận biết và khắc phục").

import type { Process, SimState } from './types';
import { wakeWaiting, type Wakeup } from './release';

// Hủy tiến trình: bỏ yêu cầu đang chờ (nếu có), thu hồi mọi tài nguyên nó giữ,
// rồi đánh thức các tiến trình đang chờ mà nay đã đủ.
// Số đơn vị rảnh được tính từ các tiến trình còn lại, nên xóa tiến trình là đủ để thu hồi.
export function kill(state: SimState, process: Process): Wakeup[] {
  state.processes = state.processes.filter((p) => p !== process);
  state.waitQueue = state.waitQueue.filter((name) => name !== process.name);
  return wakeWaiting(state);
}
