// Kiểu vẽ của Cytoscape, theo DESIGN.md. Màu lấy từ tokens.css.

import type { StylesheetJson } from 'cytoscape';
import { token } from './theme';

export const PROCESS_SIZE = 52;

export function graphStyle(): StylesheetJson {
  const mono = token('--font-mono');

  return [
    {
      selector: 'node',
      style: {
        label: 'data(label)',
        'font-family': mono,
        'font-weight': 600,
        'overlay-opacity': 0,
        'transition-property': 'border-color, background-color, color',
        'transition-duration': 0.2,
      },
    },
    {
      selector: 'node.process',
      style: {
        shape: 'ellipse',
        width: PROCESS_SIZE,
        height: PROCESS_SIZE,
        'background-color': token('--process-tint'),
        'border-width': 2,
        'border-color': token('--process-blue'),
        color: token('--process-blue'),
        'font-size': 14,
        'text-valign': 'center',
        'text-halign': 'center',
        'text-max-width': `${PROCESS_SIZE - 8}px`,
        'text-wrap': 'ellipsis',
      },
    },
    {
      // Tiến trình bị chặn: đổi màu và viền đứt (hai tín hiệu, không chỉ màu).
      selector: 'node.process.waiting',
      style: {
        'background-color': token('--wait-tint'),
        'border-color': token('--wait-ochre'),
        'border-style': 'dashed',
        color: token('--wait-ochre'),
      },
    },
    {
      selector: 'node.resource',
      style: {
        shape: 'round-rectangle',
        'corner-radius': '2px',
        width: 'data(width)',
        height: 'data(height)',
        'background-color': token('--sheet'),
        'background-image': 'data(image)',
        'background-fit': 'none',
        'border-width': 2,
        'border-color': token('--ink'),
        color: token('--ink'),
        'font-size': 13,
        'text-valign': 'bottom',
        'text-halign': 'center',
        'text-margin-y': 6,
      },
    },
    {
      selector: 'node:active',
      style: { 'border-width': 3 },
    },
    {
      selector: 'edge',
      style: {
        width: 2,
        'curve-style': 'bezier',
        'control-point-step-size': 48,
        'target-arrow-shape': 'triangle',
        'arrow-scale': 1.1,
        // Nhãn số đơn vị đặt gần đầu xuất phát của cung, không đặt ở giữa:
        // hai cung bắt chéo nhau có điểm giữa gần trùng nhau nên nhãn sẽ đè lên nhau.
        'source-label': 'data(label)',
        'source-text-offset': 52,
        'font-family': mono,
        'font-size': 12,
        'font-weight': 600,
        'text-background-color': token('--paper'),
        'text-background-opacity': 1,
        'text-background-padding': '2px',
        'overlay-opacity': 0,
      },
    },
    {
      selector: 'edge.assign',
      style: {
        'line-color': token('--ink'),
        'target-arrow-color': token('--ink'),
        color: token('--ink'),
      },
    },
    {
      selector: 'edge.request',
      style: {
        'line-color': token('--wait-ochre'),
        'line-style': 'dashed',
        'line-dash-pattern': [6, 4],
        'target-arrow-color': token('--wait-ochre'),
        color: token('--wait-ochre'),
      },
    },
    ...deadlockStyle(),
  ];
}

// "Nét bút đỏ": phần bế tắc tô đỏ, phần còn lại mờ đi (sau lệnh detect, tới lệnh tiếp theo).
function deadlockStyle(): StylesheetJson {
  const red = token('--red-pen');
  return [
    {
      selector: 'node.process.deadlock',
      style: {
        'background-color': token('--red-tint'),
        'border-color': red,
        color: red,
        'outline-width': 2,
        'outline-color': red,
        'outline-offset': 3,
      },
    },
    {
      selector: 'node.resource.deadlock',
      style: { 'border-color': red, color: red },
    },
    {
      selector: 'edge.deadlock',
      style: { 'line-color': red, 'target-arrow-color': red, color: red },
    },
    {
      selector: '.dimmed',
      style: { opacity: 0.45 },
    },
  ];
}
