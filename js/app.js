/**
 * app.js — page wiring for pages/deadlock.html.
 *
 * Mounts the matrix input panel ("Ma trận") and the n / m size controls
 * ("Tham số"). Nothing else yet: no run handler, no graph, no core/ import.
 *
 * <script type="module"> is deferred by default, so the HTML is fully parsed
 * when this runs and getElementById finds the mount points.
 */

import { createMatrixPanel } from "./ui/matrix.js";

const MAX_N = 5; // DESIGN.md §6.3: every process node on one row at 1024px
const MAX_M = 5; // rail: --cell-header-width + 5 * --cell-width fits in 288px
const DEFAULT_N = 5;
const DEFAULT_M = 3;

/**
 * available[j] = total[j] - sum over i of allocation[i][j]  (CLAUDE.md §5).
 * null while total[j] or any allocation[i][j] in column j is not an integer
 * yet, so that Available cell stays blank. A negative result is shown as is.
 */
function deriveAvailable(model) {
  return model.total.map((total, j) => {
    const column = model.allocation.map((row) => row[j]);
    if (!Number.isInteger(total) || !column.every(Number.isInteger)) return null;
    return total - column.reduce((sum, value) => sum + value, 0);
  });
}

const panel = createMatrixPanel(document.getElementById("matrix-panel"), {
  n: DEFAULT_N,
  m: DEFAULT_M,
  maxN: MAX_N,
  maxM: MAX_M,
  matrices: [
    { key: "total", label: "Tổng số thực thể (Total)", kind: "vector" },
    { key: "allocation", label: "Cấp phát (Allocation)", kind: "matrix" },
    { key: "request", label: "Yêu cầu (Request)", kind: "matrix" },
    {
      key: "available",
      label: "Khả dụng (Available)",
      kind: "vector",
      derived: true,
      from: deriveAvailable,
    },
  ],
});

const params = document.getElementById("param-controls");
params.append(
  buildSizeSelect("Số tiến trình (n)", MAX_N, DEFAULT_N, (n) => panel.setModel({ n })),
  buildSizeSelect("Số loại tài nguyên (m)", MAX_M, DEFAULT_M, (m) => panel.setModel({ m })),
);

/** A <label> wrapping its text and a <select> of 1..max. */
function buildSizeSelect(text, max, initial, onPick) {
  const label = document.createElement("label");
  label.className = "param-row";

  const caption = document.createElement("span");
  caption.textContent = text;

  const select = document.createElement("select");
  select.className = "param-select";
  for (let k = 1; k <= max; k++) {
    const option = document.createElement("option");
    option.value = String(k);
    option.textContent = String(k);
    select.append(option);
  }
  select.value = String(initial);
  // select.value is always a string; convert once, here.
  select.addEventListener("change", () => onPick(parseInt(select.value, 10)));

  label.append(caption, select);
  return label;
}
