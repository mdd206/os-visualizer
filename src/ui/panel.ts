// Panel ma trận bên phải đồ thị: Available, Allocation, Request (theo slide thuật toán).
// Ô vừa thay đổi được tô nền một lúc; hàng của tiến trình bế tắc tô đỏ nhạt.

import type { SimState } from '../core/types';
import { buildMatrices } from '../core/matrices';

export function createPanel(root: HTMLElement) {
  const body = root.querySelector<HTMLElement>('.panel-body')!;
  let previous = new Map<string, number>(); // giá trị lần vẽ trước, để biết ô nào vừa đổi

  function render(state: SimState, deadlocked: string[] = []): void {
    const { processes, resources, Available, Allocation, Request } = buildMatrices(state);
    const current = new Map<string, number>();
    const dead = new Set(deadlocked);

    // Tạo một ô số; đánh dấu nếu giá trị khác lần trước (hoặc là ô mới khác 0).
    const cell = (key: string, value: number) => {
      const td = document.createElement('td');
      td.textContent = String(value);
      if (value === 0) td.classList.add('is-zero');
      const before = previous.get(key);
      if (before === undefined ? value !== 0 : before !== value) td.classList.add('is-changed');
      current.set(key, value);
      return td;
    };

    const tables: HTMLElement[] = [];
    if (resources.length === 0) {
      body.replaceChildren(empty('Chưa có tài nguyên nào.'));
      previous = current;
      return;
    }

    const totals = state.resources.map((r) => r.total);
    tables.push(
      section('Available', 'còn rảnh', resources, [
        row('Tổng', totals.map((v, j) => cell(`total:${resources[j]}`, v)), 'is-total'),
        row('Available', Available.map((v, j) => cell(`available:${resources[j]}`, v))),
      ]),
    );

    for (const [name, matrix, hint] of [
      ['Allocation', Allocation, 'đã cấp cho tiến trình'],
      ['Request', Request, 'tiến trình đang chờ'],
    ] as const) {
      const rows = processes.map((p, i) =>
        row(p, matrix[i].map((v, j) => cell(`${name}:${p}:${resources[j]}`, v)), dead.has(p) ? 'is-deadlocked' : ''),
      );
      tables.push(section(name, hint, resources, rows.length > 0 ? rows : [emptyRow(resources.length)]));
    }

    body.replaceChildren(...tables);
    previous = current;
  }

  return { render };
}

function section(title: string, hint: string, columns: string[], rows: HTMLTableRowElement[]): HTMLElement {
  const wrapper = document.createElement('section');
  wrapper.className = 'matrix';
  wrapper.innerHTML = `<h3 class="matrix-title"><span></span> <span class="matrix-hint"></span></h3><div class="matrix-scroll"><table><thead><tr><th></th></tr></thead><tbody></tbody></table></div>`;
  wrapper.querySelector('.matrix-title span')!.textContent = title;
  wrapper.querySelector('.matrix-hint')!.textContent = hint;

  const head = wrapper.querySelector('thead tr')!;
  for (const name of columns) {
    const th = document.createElement('th');
    th.textContent = name;
    head.append(th);
  }
  wrapper.querySelector('tbody')!.append(...rows);
  return wrapper;
}

function row(label: string, cells: HTMLTableCellElement[], className = ''): HTMLTableRowElement {
  const tr = document.createElement('tr');
  if (className) tr.className = className;
  const th = document.createElement('th');
  th.scope = 'row';
  th.textContent = label;
  tr.append(th, ...cells);
  return tr;
}

function emptyRow(columns: number): HTMLTableRowElement {
  const tr = document.createElement('tr');
  const td = document.createElement('td');
  td.colSpan = columns + 1;
  td.className = 'matrix-empty';
  td.textContent = 'Chưa có tiến trình nào.';
  tr.append(td);
  return tr;
}

function empty(text: string): HTMLElement {
  const p = document.createElement('p');
  p.className = 'panel-empty';
  p.textContent = text;
  return p;
}
