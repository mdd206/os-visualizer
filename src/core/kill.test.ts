// Kiểm thử lệnh kill (khắc phục bế tắc). Chạy: npm test

import { describe, expect, it } from 'vitest';
import { createState, findProcess } from './state';
import { findDeadlocked } from './deadlock';
import { execute } from '../cli/commands';

function setup(lines: string[]) {
  const state = createState();
  for (const line of lines) execute(state, line);
  return state;
}

// p1 giữ A chờ B, p2 giữ B chờ A, p3 chờ A.
const cycle = [
  'add resource A 1', 'add resource B 1', 'add process p1', 'add process p2', 'add process p3',
  'p1 request A 1', 'p2 request B 1', 'p1 request B 1', 'p2 request A 1', 'p3 request A 1',
];

describe('kill', () => {
  it('hủy p1 thì thu hồi A, p2 (chờ trước p3) được đánh thức, hết bế tắc', () => {
    const state = setup(cycle);
    const output = execute(state, 'kill p1');

    expect(output.kind).toBe('ok');
    expect(findProcess(state, 'p1')).toBeUndefined();
    expect(findProcess(state, 'p2')!.waiting).toBeNull();
    expect(findProcess(state, 'p2')!.held.get('A')).toBe(1);
    expect(findProcess(state, 'p3')!.waiting).not.toBeNull(); // A lại hết, p3 vẫn chờ
    expect(findDeadlocked(state).deadlocked).toEqual([]);
  });

  it('hủy tiến trình đang chờ thì bỏ luôn yêu cầu của nó khỏi hàng đợi', () => {
    const state = setup(cycle);
    execute(state, 'kill p3');

    expect(state.waitQueue).toEqual(['p1', 'p2']);
    expect(findDeadlocked(state).deadlocked).toEqual(['p1', 'p2']); // p3 không liên quan, vẫn bế tắc
  });

  it('báo lỗi khi tiến trình không tồn tại', () => {
    expect(execute(setup(cycle), 'kill p9').kind).toBe('error');
  });
});
