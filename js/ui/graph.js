// Resource allocation graph renderer (DESIGN.md §6.3, §7.3, §9.4).
// JS sets geometry and classes only; appearance lives in css/visual.css.

const SVG_NS = "http://www.w3.org/2000/svg";

// SVG attributes cannot read var(), so tokens are read once here (DESIGN.md §11).
// Safe at load: module scripts wait for the stylesheets in <head>.
const rootStyle = getComputedStyle(document.documentElement);
const token = (name) => parseFloat(rootStyle.getPropertyValue(name));

const NODE_SIZE = token("--node-size");
const NODE_GAP_MIN = token("--node-gap-min");
const GRID_SNAP = token("--grid-snap");
const GRID_SNAP_NODE = token("--grid-snap-node");
const ARROWHEAD = token("--arrowhead-size");
const INSTANCE_DOT = token("--instance-dot");
const SPACE_2 = token("--space-2");
const SPACE_3 = token("--space-3");
const SPACE_4 = token("--space-4");
const SPACE_6 = token("--space-6");

const HALF = NODE_SIZE / 2;
// Rounded up to the node grid so snapping never shrinks a gap below --node-gap-min (DESIGN.md §6.3).
const CENTRE_SPACING = Math.ceil((NODE_SIZE + NODE_GAP_MIN) / GRID_SNAP_NODE) * GRID_SNAP_NODE;
const PROCESS_ROW = 0.3;
const RESOURCE_ROW = 0.7;
const DOTS_PER_ROW = 4;
const MAX_DOTS = 16;

const LAYER_CLASS = "graph-layer";
const MARKERS = [
  { id: "rag-arrow-assign", className: "arrowhead-assign" },
  { id: "rag-arrow-request", className: "arrowhead-request" },
];

const LEGEND = [
  { kind: "process", text: "Tiến trình" },
  { kind: "resource", text: "Tài nguyên" },
  { kind: "held", text: "Thực thể đã cấp" },
  { kind: "free", text: "Thực thể rảnh" },
  { kind: "assign", text: "Cấp phát" },
  { kind: "request", text: "Yêu cầu" },
];

/**
 * Draws the resource allocation graph for sys, or restores the empty state.
 *
 * @param {SVGSVGElement} svg
 * @param {SystemState|null} sys  a valid state, or null when there is nothing to draw
 */
export function renderGraph(svg, sys) {
  const old = svg.querySelector(`.${LAYER_CLASS}`);
  if (old) old.remove();
  const emptyText = svg.querySelector(".canvas-empty");
  const desc = svg.querySelector("desc");

  if (sys === null) {
    emptyText.classList.remove("is-hidden");
    desc.textContent = "Chưa có dữ liệu.";
    return;
  }
  emptyText.classList.add("is-hidden");
  ensureMarkers(svg);

  const { width, height } = svg.getBoundingClientRect();
  const processY = snap(height * PROCESS_ROW, GRID_SNAP_NODE);
  const resourceY = snap(height * RESOURCE_ROW, GRID_SNAP_NODE);
  const processes = rowCentres(sys.n, width).map((x) => ({ x, y: processY, shape: "circle" }));
  const resources = rowCentres(sys.m, width).map((x) => ({ x, y: resourceY, shape: "square" }));

  const layer = svgEl("g", LAYER_CLASS);
  const counts = drawEdges(layer, sys, processes, resources);
  processes.forEach((node, i) => layer.append(processNode(node, i)));
  resources.forEach((node, j) => layer.append(resourceNode(node, j, sys)));
  svg.append(layer);
  drawLegend(layer, width, height); // after append: text can only be measured in the document

  desc.textContent = `Đồ thị gồm ${sys.n} tiến trình, ${sys.m} tài nguyên, `
    + `${counts.request} cạnh yêu cầu, ${counts.assign} cạnh cấp phát.`;
}

function snap(value, step) {
  return Math.round(value / step) * step;
}

// Only the first centre is snapped; the rest follow at CENTRE_SPACING (DESIGN.md §6.3).
function rowCentres(count, width) {
  const first = snap((width - (count - 1) * CENTRE_SPACING) / 2, GRID_SNAP_NODE);
  return Array.from({ length: count }, (_, k) => first + k * CENTRE_SPACING);
}

function ensureMarkers(svg) {
  if (svg.querySelector(`#${MARKERS[0].id}`)) return;
  const defs = svgEl("defs");
  for (const { id, className } of MARKERS) {
    const marker = svgEl("marker", null, {
      id,
      markerUnits: "userSpaceOnUse",
      markerWidth: ARROWHEAD,
      markerHeight: ARROWHEAD,
      refX: ARROWHEAD,
      refY: ARROWHEAD / 2,
      orient: "auto",
    });
    marker.append(svgEl("path", className, {
      d: `M 0 0 L ${ARROWHEAD} ${ARROWHEAD / 2} L 0 ${ARROWHEAD} Z`,
    }));
    defs.append(marker);
  }
  svg.append(defs);
}

function drawEdges(layer, sys, processes, resources) {
  const counts = { assign: 0, request: 0 };
  for (let i = 0; i < sys.n; i++) {
    for (let j = 0; j < sys.m; j++) {
      const assign = sys.allocation[i][j] > 0;
      const request = sys.request[i][j] > 0;
      // Each edge shifts to its own left, so two opposite edges of one pair part ways.
      const shift = assign && request ? GRID_SNAP : 0;
      if (assign) {
        layer.append(edge(resources[j], processes[i], shift, "edge-assign"));
        counts.assign++;
      }
      if (request) {
        layer.append(edge(processes[i], resources[j], shift, "edge-request"));
        counts.request++;
      }
    }
  }
  return counts;
}

function edge(from, to, shift, className) {
  const length = Math.hypot(to.x - from.x, to.y - from.y);
  const dir = { x: (to.x - from.x) / length, y: (to.y - from.y) / length };
  const normal = { x: -dir.y, y: dir.x };
  const start = boundaryPoint(from, dir, normal, shift);
  const end = boundaryPoint(to, { x: -dir.x, y: -dir.y }, normal, shift);
  return svgEl("line", className, { x1: start.x, y1: start.y, x2: end.x, y2: end.y });
}

// Where the line through the shifted centre, heading along dir, leaves the shape.
function boundaryPoint(node, dir, normal, shift) {
  const t = node.shape === "circle"
    ? Math.sqrt(HALF * HALF - shift * shift)
    : squareExit(dir, normal, shift);
  return {
    x: node.x + shift * normal.x + t * dir.x,
    y: node.y + shift * normal.y + t * dir.y,
  };
}

function squareExit(dir, normal, shift) {
  const hits = [];
  for (const axis of ["x", "y"]) {
    if (dir[axis] !== 0) hits.push((Math.sign(dir[axis]) * HALF - shift * normal[axis]) / dir[axis]);
  }
  return Math.min(...hits);
}

function processNode(node, i) {
  const group = svgEl("g");
  group.append(
    titleEl(`Tiến trình ${processLabel(i)}`),
    svgEl("circle", "process-node", { cx: node.x, cy: node.y, r: HALF }),
    textEl("process-label", node.x, node.y, processLabel(i)),
  );
  return group;
}

function resourceNode(node, j, sys) {
  const total = sys.total[j];
  const held = sys.allocation.reduce((sum, row) => sum + row[j], 0);
  const group = svgEl("g");
  group.append(
    titleEl(`Tài nguyên ${resourceLabel(j)}, ${held}/${total} thực thể đã cấp`),
    svgEl("rect", "resource-node", {
      x: node.x - HALF, y: node.y - HALF, width: NODE_SIZE, height: NODE_SIZE,
    }),
  );
  if (total > MAX_DOTS) group.append(textEl("resource-count", node.x, node.y, `${held}/${total}`));
  else group.append(...instanceDots(node, held, total));
  group.append(textEl("resource-label", node.x, node.y + HALF + SPACE_2, resourceLabel(j)));
  return group;
}

function instanceDots(node, held, total) {
  const step = INSTANCE_DOT + GRID_SNAP;
  const rows = Math.ceil(total / DOTS_PER_ROW);
  const top = node.y - ((rows - 1) * step) / 2;
  return Array.from({ length: total }, (_, k) => {
    const row = Math.floor(k / DOTS_PER_ROW);
    const inRow = Math.min(DOTS_PER_ROW, total - row * DOTS_PER_ROW);
    const left = node.x - ((inRow - 1) * step) / 2;
    return svgEl("circle", k < held ? "instance-held" : "instance-free", {
      cx: left + (k % DOTS_PER_ROW) * step,
      cy: top + row * step,
      r: INSTANCE_DOT / 2,
    });
  });
}

// Bottom-left, one row, wrapping upward when the sheet is narrow (DESIGN.md §7.3).
function drawLegend(layer, width, height) {
  const legend = svgEl("g");
  layer.append(legend);
  const items = LEGEND.map(({ kind, text }) => {
    const label = textEl("legend-label", 0, 0, text);
    legend.append(label);
    return { kind, label, width: symbolWidth(kind) + SPACE_2 + label.getComputedTextLength() };
  });

  const rows = [[]];
  let x = SPACE_4;
  for (const item of items) {
    const row = rows[rows.length - 1];
    if (row.length > 0 && x + item.width > width - SPACE_4) {
      rows.push([]);
      x = SPACE_4;
    }
    item.x = x;
    rows[rows.length - 1].push(item);
    x += item.width + SPACE_4;
  }

  rows.forEach((row, r) => {
    const cy = height - SPACE_4 - SPACE_3 / 2 - (rows.length - 1 - r) * (SPACE_3 + SPACE_2);
    for (const item of row) {
      legend.append(legendSymbol(item.kind, item.x, cy));
      item.label.setAttribute("x", String(item.x + symbolWidth(item.kind) + SPACE_2));
      item.label.setAttribute("y", String(cy));
    }
  });
}

function symbolWidth(kind) {
  if (kind === "held" || kind === "free") return INSTANCE_DOT;
  if (kind === "assign" || kind === "request") return SPACE_6;
  return SPACE_3;
}

function legendSymbol(kind, x, cy) {
  const size = symbolWidth(kind);
  switch (kind) {
    case "process":
      return svgEl("circle", "process-node", { cx: x + size / 2, cy, r: size / 2 });
    case "resource":
      return svgEl("rect", "resource-node", { x, y: cy - size / 2, width: size, height: size });
    case "held":
    case "free":
      return svgEl("circle", `instance-${kind}`, { cx: x + size / 2, cy, r: size / 2 });
    default:
      return svgEl("line", `edge-${kind}`, { x1: x, y1: cy, x2: x + size, y2: cy });
  }
}

function processLabel(i) {
  return `P${i + 1}`;
}

function resourceLabel(j) {
  return `R${j + 1}`;
}

function titleEl(text) {
  const title = svgEl("title");
  title.textContent = text;
  return title;
}

function textEl(className, x, y, text) {
  const element = svgEl("text", className, { x, y });
  element.textContent = text;
  return element;
}

// createElement("circle") would make an HTML element that never renders: SVG needs its namespace.
// classList, not className: on SVG elements className is an SVGAnimatedString.
function svgEl(tag, className, attrs = {}) {
  const element = document.createElementNS(SVG_NS, tag);
  if (className) element.classList.add(className);
  for (const [name, value] of Object.entries(attrs)) element.setAttribute(name, String(value));
  return element;
}
