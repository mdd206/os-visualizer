// Vẽ hình chữ nhật tài nguyên: mỗi đơn vị là một chấm.
// Chấm đặc = còn rảnh, chấm rỗng = đang bị giữ.

import { token } from './theme';

const STEP = 14; // khoảng cách giữa tâm hai chấm
const PAD_X = 14;
const PAD_Y = 12;
const MIN_W = 56;
const MIN_H = 36;

export interface ResourceBox {
  width: number;
  height: number;
  image: string; // SVG dạng data URI, làm nền cho nút Cytoscape
}

export function resourceBox(total: number, held: number): ResourceBox {
  const cols = Math.min(total, total > 12 ? 6 : 4);
  const rows = Math.ceil(total / cols);
  const width = Math.max(MIN_W, (cols - 1) * STEP + 2 * PAD_X);
  const height = Math.max(MIN_H, (rows - 1) * STEP + 2 * PAD_Y);

  const ink = token('--ink');
  const sheet = token('--sheet');
  const startX = (width - (cols - 1) * STEP) / 2;
  const startY = (height - (rows - 1) * STEP) / 2;

  let dots = '';
  for (let i = 0; i < total; i++) {
    const cx = startX + (i % cols) * STEP;
    const cy = startY + Math.floor(i / cols) * STEP;
    dots +=
      i < held
        ? `<circle cx="${cx}" cy="${cy}" r="3" fill="${sheet}" stroke="${ink}" stroke-width="1.5"/>`
        : `<circle cx="${cx}" cy="${cy}" r="3.5" fill="${ink}"/>`;
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${dots}</svg>`;
  return { width, height, image: `data:image/svg+xml;utf8,${encodeURIComponent(svg)}` };
}
