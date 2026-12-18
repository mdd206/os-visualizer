// Vẽ trạng thái mô phỏng lên đồ thị Cytoscape.

import cytoscape, { type Core, type ElementDefinition } from 'cytoscape';
import type { SimState } from '../core/types';
import { graphStyle, PROCESS_SIZE } from './graph-style';
import { processId, resourceId, toElements } from './elements';

const ENTER_MS = 200;
const LAYOUT_MS = 250;
const RED_PEN_MS = 600;
const GAP_X = 150; // khoảng cách giữa tâm hai nút liền nhau trong một hàng
const ROW_Y = 110; // tiến trình ở hàng trên, tài nguyên ở hàng dưới
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function createGraph(container: HTMLElement) {
  const cy = cytoscape({
    container,
    style: graphStyle(),
    minZoom: 0.4,
    maxZoom: 1, // không phóng nút to hơn kích thước thật
    wheelSensitivity: 0.3,
    boxSelectionEnabled: false,
    autounselectify: true, // không dùng việc chọn nút; tránh viền dày còn sót lại sau khi kéo
  });

  // Font tự host nạp xong sau khi canvas vẽ lần đầu: vẽ lại để nhãn dùng đúng font.
  document.fonts.ready.then(() => cy.style(graphStyle()));
  // Vùng vẽ đổi kích thước (cửa sổ đổi cỡ, ẩn/hiện panel ma trận): vẽ lại và canh lại khung nhìn.
  new ResizeObserver(() => {
    cy.resize();
    cy.fit(undefined, 96);
  }).observe(container);

  // Đồng bộ đồ thị với trạng thái: thêm cái mới, cập nhật cái cũ, xóa cái thừa.
  function render(state: SimState, deadlocked: string[] = []): void {
    const wanted = toElements(state, deadlocked);
    const ids = new Set(wanted.map((el) => el.data.id));
    let nodesChanged = false;

    cy.batch(() => {
      const stale = cy.elements().filter((el) => !ids.has(el.id()));
      if (stale.nodes().nonempty()) nodesChanged = true; // nút bị xóa (kill): xếp lại cho khỏi hở
      stale.remove();
      for (const def of wanted) {
        const existing = cy.getElementById(def.data.id!);
        if (existing.nonempty()) {
          existing.data(def.data);
          existing.classes(def.classes as string);
        } else {
          enter(cy, def);
          if (def.group === 'nodes') nodesChanged = true;
        }
      }
    });

    if (nodesChanged) arrange(state);
    if (deadlocked.length > 0) drawRedPen(cy);
  }

  // Xếp mỗi hàng cách đều và căn giữa; Cytoscape tự canh khung nhìn cho vừa.
  function arrange(state: SimState): void {
    const positions: Record<string, { x: number; y: number }> = {};
    const placeRow = (ids: string[], y: number) => {
      const middle = (ids.length - 1) / 2;
      ids.forEach((id, i) => (positions[id] = { x: (i - middle) * GAP_X, y }));
    };
    placeRow(state.processes.map((p) => processId(p.name)), -ROW_Y);
    placeRow(state.resources.map((r) => resourceId(r.name)), ROW_Y);

    cy.layout({
      name: 'preset',
      positions,
      fit: true,
      padding: 96,
      animate: !reducedMotion,
      animationDuration: LAYOUT_MS,
      animationEasing: 'ease-out-quint',
    }).run();
  }

  return { render };
}

// Thêm phần tử mới kèm hiệu ứng xuất hiện ngắn.
function enter(cy: Core, def: ElementDefinition): void {
  const el = cy.add(def);
  if (reducedMotion) return;

  const isProcess = el.hasClass('process');
  const from = PROCESS_SIZE * 0.9;
  el.style(isProcess ? { opacity: 0, width: from, height: from } : { opacity: 0 });
  el.animate(
    { style: isProcess ? { opacity: 1, width: PROCESS_SIZE, height: PROCESS_SIZE } : { opacity: 1 } },
    { duration: ENTER_MS, easing: 'ease-out-quint', complete: () => el.removeStyle() },
  );
}

// "Nét bút đỏ": vẽ lại các cung bế tắc như ngòi bút chạy từ đầu tới cuối cung, một lần.
// Kỹ thuật: nét đứt có đoạn liền và khoảng trống bằng độ dài cung, rồi dịch offset về 0.
function drawRedPen(cy: Core): void {
  if (reducedMotion) return;

  cy.edges('.deadlock').forEach((edge) => {
    const a = edge.source().position();
    const b = edge.target().position();
    const length = Math.hypot(b.x - a.x, b.y - a.y) + 24; // cung hơi cong nên dài hơn một chút

    edge.style({ 'line-style': 'dashed', 'line-dash-pattern': [length, length], 'line-dash-offset': length });
    edge.animate(
      { style: { 'line-dash-offset': 0 } },
      { duration: RED_PEN_MS, easing: 'ease-in-out-cubic', complete: () => edge.removeStyle() },
    );
  });
}
