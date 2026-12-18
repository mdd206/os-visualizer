// Chuyển trạng thái mô phỏng thành danh sách nút và cung cho Cytoscape.

import type { ElementDefinition } from 'cytoscape';
import type { SimState } from '../core/types';
import { available } from '../core/state';
import { resourceBox } from './resource-box';

export const processId = (name: string) => `p:${name}`;
export const resourceId = (name: string) => `r:${name}`;

// Một cung cho mỗi cặp (tiến trình, tài nguyên, chiều); số đơn vị ghi trên cung nếu lớn hơn 1.
const unitsLabel = (units: number) => (units > 1 ? `×${units}` : '');

// deadlocked: các tiến trình bế tắc (sau lệnh detect). Phần bế tắc được tô đỏ, phần còn lại mờ đi.
export function toElements(state: SimState, deadlocked: string[] = []): ElementDefinition[] {
  const dead = new Set(deadlocked);
  const stuckOn = new Set<string>(); // các tài nguyên mà tiến trình bế tắc đang chờ
  for (const p of state.processes) {
    if (dead.has(p.name)) for (const r of p.waiting?.keys() ?? []) stuckOn.add(r);
  }
  const mark = (inDeadlock: boolean) => (inDeadlock ? ' deadlock' : dead.size > 0 ? ' dimmed' : '');

  const elements: ElementDefinition[] = [];

  for (const p of state.processes) {
    elements.push({
      group: 'nodes',
      data: { id: processId(p.name), label: p.name },
      classes: (p.waiting ? 'process waiting' : 'process') + mark(dead.has(p.name)),
    });
  }

  for (const r of state.resources) {
    const box = resourceBox(r.total, r.total - available(state, r));
    elements.push({
      group: 'nodes',
      data: { id: resourceId(r.name), label: r.name, width: box.width, height: box.height, image: box.image },
      classes: 'resource' + mark(stuckOn.has(r.name)),
    });
  }

  for (const p of state.processes) {
    for (const [resource, units] of p.held) {
      if (units <= 0) continue;
      elements.push({
        group: 'edges',
        data: { id: `assign:${p.name}:${resource}`, source: resourceId(resource), target: processId(p.name), label: unitsLabel(units) },
        classes: 'assign' + mark(dead.has(p.name) && stuckOn.has(resource)),
      });
    }
    // Một yêu cầu đang chờ có thể gồm nhiều tài nguyên: mỗi tài nguyên một cung.
    for (const [resource, units] of p.waiting ?? []) {
      elements.push({
        group: 'edges',
        data: { id: `request:${p.name}:${resource}`, source: processId(p.name), target: resourceId(resource), label: unitsLabel(units) },
        classes: 'request' + mark(dead.has(p.name)),
      });
    }
  }

  return elements;
}
