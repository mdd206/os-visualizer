// Kiểm thử thuật toán chỉ ra bế tắc. Chạy: npm test
// Mỗi kịch bản được dựng bằng chính các lệnh người dùng gõ trong console.

import { describe, expect, it } from 'vitest';
import { createState } from './state';
import { findDeadlocked } from './deadlock';
import { execute } from '../cli/commands';

function run(lines: string[]) {
  const state = createState();
  for (const line of lines) {
    const output = execute(state, line);
    if (output.kind === 'error') throw new Error(`${line} -> ${output.text}`);
  }
  return findDeadlocked(state);
}

// Ví dụ trong sách Silberschatz (mục Deadlock Detection): A = 7, B = 2, C = 6 đơn vị.
// Allocation: P0 (0 1 0), P1 (2 0 0), P2 (3 0 3), P3 (2 1 1), P4 (0 0 2) -> Available = (0 0 0)
// Request:    P0 (0 0 0), P1 (2 0 2), P2 (0 0 0), P3 (1 0 0), P4 (0 0 2)
const silberschatz = [
  'add resource A 7', 'add resource B 2', 'add resource C 6',
  'add process P0', 'add process P1', 'add process P2', 'add process P3', 'add process P4',
  'P0 request B 1', 'P1 request A 2', 'P2 request A 3 C 3', 'P3 request A 2 B 1 C 1', 'P4 request C 2',
  'P1 request A 2 C 2', 'P3 request A 1', 'P4 request C 2',
];

describe('findDeadlocked', () => {
  it('ví dụ Silberschatz: không bế tắc, thứ tự P0 → P2 → P3 → P4 → P1', () => {
    const result = run(silberschatz);
    expect(result.deadlocked).toEqual([]);
    // Vòng for duyệt i = 0..n-1 trong mỗi lượt While nên P4 được xét trước P1 ở lượt đầu.
    expect(result.order).toEqual(['P0', 'P2', 'P3', 'P4', 'P1']);
  });

  it('ví dụ Silberschatz khi P2 yêu cầu thêm 1 C: P1, P2, P3, P4 bế tắc', () => {
    const result = run([...silberschatz, 'P2 request C 1']);
    expect(result.deadlocked).toEqual(['P1', 'P2', 'P3', 'P4']);
    expect(result.order).toEqual(['P0']);
  });

  it('chu trình kinh điển: p1 giữ A chờ B, p2 giữ B chờ A', () => {
    const result = run([
      'add resource A 1', 'add resource B 1', 'add process p1', 'add process p2',
      'p1 request A 1', 'p2 request B 1', 'p1 request B 1', 'p2 request A 1',
    ]);
    expect(result.deadlocked).toEqual(['p1', 'p2']);
  });

  it('có chu trình nhưng không bế tắc vì p3 ngoài chu trình sẽ trả tài nguyên', () => {
    // R có 2 đơn vị: p1 và p3 giữ mỗi người 1, p2 chờ R. p1 cũng chờ S do p2 giữ.
    const result = run([
      'add resource R 2', 'add resource S 1', 'add process p1', 'add process p2', 'add process p3',
      'p1 request R 1', 'p3 request R 1', 'p2 request S 1', 'p1 request S 1', 'p2 request R 1',
    ]);
    expect(result.deadlocked).toEqual([]);
  });

  it('tiến trình không giữ gì thì không bị tính là bế tắc, dù đang chờ', () => {
    const result = run([
      'add resource A 1', 'add resource B 1', 'add process p1', 'add process p2', 'add process p3',
      'p1 request A 1', 'p2 request B 1', 'p1 request B 1', 'p2 request A 1', 'p3 request A 1',
    ]);
    expect(result.deadlocked).toEqual(['p1', 'p2']);
  });
});
