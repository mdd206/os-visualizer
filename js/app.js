// Page wiring for pages/deadlock.html.
// <script type="module"> is deferred, so the HTML is parsed before this runs.

import { createMatrixPanel } from "./ui/matrix.js";
import { renderGraph } from "./ui/graph.js";
import { hasCycle } from "./core/deadlock.js";

const MAX_N = 5; // DESIGN.md §6.3: every process node on one row at 1024px
const MAX_M = 5; // rail: --cell-header-width + 5 * --cell-width fits in 288px
const DEFAULT_N = 5;
const DEFAULT_M = 3;

// available[j] = total[j] - sum(allocation[*][j]) (CLAUDE.md §5); null while
// the column is incomplete, so that cell stays blank. Negative is shown as is.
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

// The only primary button (DESIGN.md §7.1). Enabled here so it is never live without this script.
const runButton = document.querySelector(".rail-actions .btn-primary");
const readout = document.querySelector(".readout");
const svg = document.querySelector(".canvas");
let shownSys = null; // state behind the graph on screen, redrawn on resize

runButton.disabled = false;
runButton.addEventListener("click", handleRun);
renderGraph(svg, null);

// Any edit or size change makes the shown graph and result stale; left up, they mislead.
panel.onChange(clearResult);

window.addEventListener("resize", () => {
  if (shownSys) renderGraph(svg, shownSys);
});

function handleRun() {
  const { ok, errors } = panel.validate();
  if (!ok) {
    panel.showErrors(errors);
    return;
  }
  panel.clearErrors();
  shownSys = panel.getSystemState();
  renderGraph(svg, shownSys);
  showVerdict(hasCycle(shownSys) ? "Đồ thị có chu trình." : "Đồ thị không có chu trình.");
}

function clearResult() {
  clearVerdict();
  shownSys = null;
  renderGraph(svg, null);
}

function showVerdict(text) {
  clearVerdict();
  const verdict = document.createElement("span");
  verdict.className = "readout-verdict";
  verdict.textContent = text;
  readout.append(verdict);
}

function clearVerdict() {
  const old = readout.querySelector(".readout-verdict");
  if (old) old.remove();
}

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
