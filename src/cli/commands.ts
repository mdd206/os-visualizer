// Chạy một dòng lệnh: phân tích rồi chuyển cho hàm xử lý tương ứng.

import type { SimState } from '../core/types';
import { addProcess, addResource, nameTaken, resetState } from '../core/state';
import { HELP_TEXT } from './help';
import { findDeadlocked } from '../core/deadlock';
import { parse } from './parser';
import { runKill, runRelease, runRequest } from './allocation';
import { error, ok, type Output } from './output';

export type { Output } from './output';

export function execute(state: SimState, line: string): Output {
  const command = parse(line);

  switch (command.type) {
    case 'add-process':
      if (nameTaken(state, command.name)) return error(`Tên "${command.name}" đã được dùng.`);
      addProcess(state, command.name);
      return ok(`Đã thêm tiến trình ${command.name}.`);

    case 'add-resource':
      if (nameTaken(state, command.name)) return error(`Tên "${command.name}" đã được dùng.`);
      addResource(state, command.name, command.units);
      return ok(`Đã thêm tài nguyên ${command.name} với ${command.units} đơn vị.`);

    case 'request':
      return runRequest(state, command.process, command.units);

    case 'release':
      return runRelease(state, command.process, command.units);

    case 'detect':
      return runDetect(state);

    case 'kill':
      return runKill(state, command.process);

    case 'reset':
      resetState(state);
      return ok('Đã xóa toàn bộ tiến trình và tài nguyên.');

    case 'help':
      return { kind: 'info', text: HELP_TEXT };

    case 'error':
      return error(command.message);
  }
}

function runDetect(state: SimState): Output {
  const { deadlocked, order } = findDeadlocked(state);
  const lines: string[] = [];

  if (deadlocked.length > 0) lines.push(`Có bế tắc: ${deadlocked.join(', ')}.`);
  else lines.push('Không có bế tắc.');
  if (order.length > 0) lines.push(`Thứ tự thỏa Request[i] ≤ Work: ${order.join(' → ')}.`);

  return { kind: deadlocked.length > 0 ? 'error' : 'ok', text: lines.join('\n'), deadlocked };
}
