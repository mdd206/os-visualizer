// Đọc một dòng lệnh thành đối tượng lệnh.

import type { Units } from '../core/types';

export type Command =
  | { type: 'add-process'; name: string }
  | { type: 'add-resource'; name: string; units: number }
  | { type: 'request'; process: string; units: Units }
  | { type: 'release'; process: string; units: Units }
  | { type: 'detect' }
  | { type: 'kill'; process: string }
  | { type: 'reset' }
  | { type: 'help' }
  | { type: 'error'; message: string };

export const MAX_UNITS = 24;

const NAME_PATTERN = /^[A-Za-z_][A-Za-z0-9_]*$/;

const USAGE = {
  process: 'Cú pháp: add process <tên>. Ví dụ: add process p1',
  resource: 'Cú pháp: add resource <tên> <số đơn vị>. Ví dụ: add resource MayIn 5',
  request: 'Cú pháp: <tiến trình> request <tài nguyên> <số đơn vị> […]. Ví dụ: p1 request MayIn 2 Disk 1',
  release: 'Cú pháp: <tiến trình> release <tài nguyên> <số đơn vị> […]. Ví dụ: p1 release MayIn 2',
};

export function parse(line: string): Command {
  const words = line.trim().split(/\s+/);
  const [first, second] = words.map((w) => w.toLowerCase());

  // Các lệnh một từ, không có tham số.
  if (first === 'detect' || first === 'reset' || first === 'help') {
    return words.length === 1 ? { type: first } : error(`Lệnh ${first} không có tham số.`);
  }

  if (first === 'kill') {
    const [, process, ...extra] = words;
    if (!process || extra.length > 0) return error('Cú pháp: kill <tiến trình>. Ví dụ: kill p1');
    return { type: 'kill', process };
  }

  if (first === 'add' && second === 'process') {
    const [name, ...extra] = words.slice(2);
    if (!name || extra.length > 0) return error(USAGE.process);
    return checkName(name) ?? { type: 'add-process', name };
  }

  if (first === 'add' && second === 'resource') {
    const [name, units, ...extra] = words.slice(2);
    if (!name || !units || extra.length > 0) return error(USAGE.resource);
    return checkName(name) ?? checkUnits(units, MAX_UNITS) ?? { type: 'add-resource', name, units: Number(units) };
  }

  if (second === 'request' || second === 'release') {
    const [process, , ...pairs] = words;
    const units = parsePairs(pairs, USAGE[second]);
    if (!(units instanceof Map)) return units;
    return { type: second, process, units };
  }

  return error(`Chưa hỗ trợ lệnh "${line.trim()}". Gõ help để xem các lệnh.`);
}

// "MayIn 2 Disk 1" -> Map { MayIn: 2, Disk: 1 }
function parsePairs(pairs: string[], usage: string): Units | Command {
  if (pairs.length === 0 || pairs.length % 2 !== 0) return error(usage);

  const units: Units = new Map();
  for (let i = 0; i < pairs.length; i += 2) {
    const [resource, count] = [pairs[i], pairs[i + 1]];
    const problem = checkUnits(count);
    if (problem) return problem;
    if (units.has(resource)) return error(`Tài nguyên "${resource}" bị ghi hai lần trong cùng một lệnh.`);
    units.set(resource, Number(count));
  }
  return units;
}

function checkName(name: string): Command | null {
  if (NAME_PATTERN.test(name)) return null;
  return error(`Tên "${name}" không hợp lệ. Chỉ dùng chữ không dấu, số và dấu _, không bắt đầu bằng số.`);
}

function checkUnits(text: string, max = Infinity): Command | null {
  const units = Number(text);
  if (!Number.isInteger(units) || units < 1) return error(`Số đơn vị phải là số nguyên dương, nhận được "${text}".`);
  if (units > max) return error(`Tối đa ${max} đơn vị cho một tài nguyên.`);
  return null;
}

function error(message: string): Command {
  return { type: 'error', message };
}
