/**
 * matrix.js — matrix input panel (DESIGN.md §7.2).
 *
 * Renders and validates the matrix input tables. Contains no deadlock logic.
 * Shared by the deadlock page (total, allocation, request, available) and,
 * later, the Banker page (max and a derived need) through the `matrices` spec.
 *
 * The JS model is the source of truth; the DOM is a projection of it.
 * Values flow model -> inputs when rendering, and input text -> model exactly
 * once, in the "input" handler. Nothing reads the inputs back to rebuild state.
 *
 * A cell value in the model is one of:
 *   number  an integer the user typed (it may still be out of range, e.g. -5)
 *   null    not yet entered — an empty cell is NOT zero
 *   string  raw text that is not an integer, kept so the cell re-renders as typed
 */

const MAX_VALUE = 99; // maxlength="2", because --cell-width is 44px

const KIND_MATRIX = "matrix"; // n x m
const KIND_VECTOR = "vector"; // 1 x m

/**
 * @typedef {Object} MatrixEntry
 * @property {string}  key       model key, e.g. "allocation"
 * @property {string}  label     caption, e.g. "Cấp phát (Allocation)"
 * @property {"matrix"|"vector"} kind
 * @property {boolean} [derived] read-only, computed by `from` on every change
 * @property {(model: Object) => Array} [from]  derived values from the model
 */

/**
 * @typedef {Object} MatrixError
 * @property {string} message  Vietnamese, sentence case, states the fix
 * @property {{key: string, i?: number, j: number}} target
 *           a cell { key, i, j } (vectors use i = 0) or a column { key, j }
 */

/**
 * Creates the matrix input panel inside `root`.
 *
 * @param {HTMLElement} root  mount container; the panel owns its children
 * @param {{n: number, m: number, maxN: number, maxM: number,
 *          matrices: MatrixEntry[]}} spec
 * @returns {{
 *   getModel: () => Object,
 *   setModel: (partial: Object) => void,
 *   getSystemState: () => Object|null,
 *   validate: () => {ok: boolean, errors: MatrixError[]},
 *   showErrors: (errors: MatrixError[]) => void,
 *   clearErrors: () => void,
 *   onChange: (cb: () => void) => void
 * }}
 *   getSystemState returns { n, m, total, available, allocation, request }
 *   when validate() is ok, and null otherwise.
 */
export function createMatrixPanel(root, spec) {
  const editable = spec.matrices.filter((entry) => !entry.derived);
  const derived = spec.matrices.filter((entry) => entry.derived);
  const entryByKey = {};
  for (const entry of spec.matrices) entryByKey[entry.key] = entry;

  let model = { n: spec.n, m: spec.m };
  for (const entry of editable) {
    model[entry.key] = resize(entry.kind, [], spec.n, spec.m);
  }

  const listeners = [];
  let shownErrors = [];
  let cellEls = {};    // key -> [i][j] <td> of editable cells (vectors: row 0)
  let derivedEls = {}; // key -> [i][j] <td> of derived cells
  let headEls = {};    // key -> [j] column header <th>

  const group = createEl("div", "matrix-group");
  const errorList = createEl("ul", "matrix-errors");
  root.replaceChildren(group, errorList);

  // One delegated listener per event type on root, not one per cell.
  root.addEventListener("input", handleInput);
  // blur does not bubble, so a delegated listener never receives it; focusout bubbles.
  root.addEventListener("focusout", handleFocusOut);

  render();

  // ---- model access -------------------------------------------------------

  function getValue(entry, i, j) {
    const value = model[entry.key];
    return entry.kind === KIND_MATRIX ? value[i][j] : value[j];
  }

  function setValue(entry, i, j, cellValue) {
    if (entry.kind === KIND_MATRIX) model[entry.key][i][j] = cellValue;
    else model[entry.key][j] = cellValue;
  }

  function rowCount(entry) {
    return entry.kind === KIND_MATRIX ? model.n : 1;
  }

  // ---- rendering ----------------------------------------------------------

  function render() {
    cellEls = {};
    derivedEls = {};
    headEls = {};
    group.replaceChildren(...spec.matrices.map(buildTable));
    updateDerived();
  }

  // Caption is a separate element above the table, not a <caption>: browsers
  // widen a table to fit its <caption>, which would break --cell-width when
  // m is small. aria-labelledby keeps the table named for screen readers.
  function buildTable(entry) {
    const captionId = `matrix-caption-${entry.key}`;
    const caption = createEl("div", "matrix-caption", entry.label);
    caption.id = captionId;

    const table = createEl("table", "matrix-table");
    if (entry.kind === KIND_VECTOR) table.classList.add("matrix-vector");
    if (entry.derived) table.classList.add("matrix-derived");
    table.setAttribute("aria-labelledby", captionId);
    table.append(buildHead(entry), buildBody(entry));

    const wrapper = document.createElement("div");
    wrapper.append(caption, table);
    return wrapper;
  }

  function buildHead(entry) {
    const row = document.createElement("tr");
    if (entry.kind === KIND_MATRIX) row.append(createEl("th", "matrix-row-head"));
    headEls[entry.key] = [];
    for (let j = 0; j < model.m; j++) {
      const th = createEl("th", "matrix-head", resourceLabel(j));
      th.scope = "col";
      headEls[entry.key].push(th);
      row.append(th);
    }
    const thead = document.createElement("thead");
    thead.append(row);
    return thead;
  }

  function buildBody(entry) {
    const tbody = document.createElement("tbody");
    const cells = [];
    for (let i = 0; i < rowCount(entry); i++) {
      const row = document.createElement("tr");
      if (entry.kind === KIND_MATRIX) {
        const th = createEl("th", "matrix-row-head", processLabel(i));
        th.scope = "row";
        row.append(th);
      }
      cells.push([]);
      for (let j = 0; j < model.m; j++) {
        const td = createEl("td", "matrix-cell");
        if (!entry.derived) td.append(buildInput(entry, i, j));
        cells[i].push(td);
        row.append(td);
      }
      tbody.append(row);
    }
    if (entry.derived) derivedEls[entry.key] = cells;
    else cellEls[entry.key] = cells;
    return tbody;
  }

  function buildInput(entry, i, j) {
    // type="text", not "number": number inputs add browser-specific spinners,
    // accept "e" and "+", and report .value === "" for invalid text, so an
    // empty cell and a garbage cell would look the same.
    const input = createEl("input", "matrix-input");
    input.type = "text";
    input.setAttribute("inputmode", "numeric");
    input.setAttribute("autocomplete", "off");
    input.maxLength = 2;
    input.dataset.key = entry.key;
    input.dataset.i = String(i);
    input.dataset.j = String(j);
    input.setAttribute("aria-label", cellName(entry, i, j));
    input.value = textOf(getValue(entry, i, j));
    return input;
  }

  function updateDerived() {
    for (const entry of derived) {
      const values = entry.from(getModel());
      derivedEls[entry.key].forEach((row, i) => {
        row.forEach((td, j) => {
          const value = entry.kind === KIND_MATRIX ? values[i][j] : values[j];
          td.textContent = textOf(value);
        });
      });
    }
  }

  // ---- events -------------------------------------------------------------

  function handleInput(event) {
    const input = event.target;
    if (!input.classList.contains("matrix-input")) return;
    const { entry, i, j } = positionOf(input);
    setValue(entry, i, j, parseCellText(input.value));
    updateDerived();
    notify();
  }

  // Per-cell rules run when the cell loses focus. Column sums do not: they
  // run only in validate().
  function handleFocusOut(event) {
    const input = event.target;
    if (!input.classList.contains("matrix-input")) return;
    const { entry, i, j } = positionOf(input);
    const others = shownErrors.filter((error) => !isSameCell(error.target, entry.key, i, j));
    const error = checkCell(entry, i, j, getValue(entry, i, j));
    showErrors(error ? [...others, error] : others);
  }

  function positionOf(input) {
    // dataset values are strings; convert once, here.
    return {
      entry: entryByKey[input.dataset.key],
      i: parseInt(input.dataset.i, 10),
      j: parseInt(input.dataset.j, 10),
    };
  }

  function notify() {
    for (const cb of listeners) cb();
  }

  // ---- public API ---------------------------------------------------------

  function getModel() {
    const copy = { n: model.n, m: model.m };
    for (const entry of editable) {
      // Resizing to the same size builds new arrays: a deep copy, so callers
      // can never mutate the panel's model through what they receive.
      copy[entry.key] = resize(entry.kind, model[entry.key], model.n, model.m);
    }
    return copy;
  }

  function setModel(partial) {
    const n = partial.n !== undefined ? partial.n : model.n;
    const m = partial.m !== undefined ? partial.m : model.m;
    checkSize("n", n, spec.maxN);
    checkSize("m", m, spec.maxM);
    const next = { n, m };
    for (const entry of editable) {
      const source = partial[entry.key] !== undefined ? partial[entry.key] : model[entry.key];
      next[entry.key] = resize(entry.kind, source, n, m);
    }
    model = next;
    render();
    clearErrors(); // old targets may no longer exist after a resize
    notify();
  }

  function validate() {
    const errors = [];
    for (const entry of editable) {
      for (let i = 0; i < rowCount(entry); i++) {
        for (let j = 0; j < model.m; j++) {
          const error = checkCell(entry, i, j, getValue(entry, i, j));
          if (error) errors.push(error);
        }
      }
    }
    errors.push(...checkColumnSums(model));
    return { ok: errors.length === 0, errors };
  }

  function getSystemState() {
    if (!validate().ok) return null;
    const copy = getModel();
    return {
      n: copy.n,
      m: copy.m,
      total: copy.total,
      available: entryByKey.available.from(copy),
      allocation: copy.allocation,
      request: copy.request,
    };
  }

  function showErrors(errors) {
    clearMarks();
    for (const { target } of errors) {
      const element = targetElement(target);
      if (element) element.classList.add("is-invalid");
    }
    errorList.replaceChildren(...errors.map((error) => createEl("li", null, error.message)));
    shownErrors = errors.slice();
  }

  function clearErrors() {
    clearMarks();
    errorList.replaceChildren();
    shownErrors = [];
  }

  function targetElement(target) {
    if (target.i === undefined) {
      const heads = headEls[target.key];
      return heads ? heads[target.j] : null;
    }
    const cells = cellEls[target.key];
    return cells && cells[target.i] ? cells[target.i][target.j] : null;
  }

  function clearMarks() {
    for (const element of root.querySelectorAll(".is-invalid")) {
      element.classList.remove("is-invalid");
    }
  }

  return {
    getModel,
    setModel,
    getSystemState,
    validate,
    showErrors,
    clearErrors,
    onChange: (cb) => { listeners.push(cb); },
  };
}

// ---- helpers (all pure except createEl) -------------------------------------

/** Builds an n x m matrix of zeros with n independent rows. */
function makeMatrix(n, m) {
  // Never Array(n).fill(row): fill stores ONE reference n times, so all rows
  // would be the same array and writing to one row would write to all of
  // them. Unlike C++ vector<vector<int>>, a JS array is an object held by
  // reference, not copied by value. Array.from runs the factory once per row.
  return Array.from({ length: n }, () => new Array(m).fill(0));
}

/** Returns a new n x m (or m) array keeping the old values that still fit. */
function resize(kind, old, n, m) {
  if (kind === KIND_VECTOR) {
    const next = new Array(m).fill(0); // fine here: 0 is a value, not a reference
    for (let j = 0; j < Math.min(m, old.length); j++) next[j] = old[j];
    return next;
  }
  const next = makeMatrix(n, m);
  for (let i = 0; i < Math.min(n, old.length); i++) {
    for (let j = 0; j < Math.min(m, old[i].length); j++) next[i][j] = old[i][j];
  }
  return next;
}

/**
 * The single place where input text becomes a model value.
 * parseInt alone is too lenient (parseInt("1a", 10) === 1), so the whole
 * string is checked first.
 */
function parseCellText(text) {
  const trimmed = text.trim();
  if (trimmed === "") return null;
  if (/^-?\d+$/.test(trimmed)) return parseInt(trimmed, 10);
  return trimmed;
}

function isCount(value) {
  return Number.isInteger(value) && value >= 0 && value <= MAX_VALUE;
}

function checkCell(entry, i, j, value) {
  const target = { key: entry.key, i, j };
  const where = cellName(entry, i, j);
  if (value === null) {
    return { message: `Ô trống tại ${where}. Nhập một số nguyên không âm.`, target };
  }
  if (!isCount(value)) {
    return {
      message: `Giá trị không hợp lệ tại ${where}. Nhập một số nguyên từ 0 đến ${MAX_VALUE}.`,
      target,
    };
  }
  return null;
}

/** sum(allocation[*][j]) <= total[j] for every j (CLAUDE.md §5). */
function checkColumnSums(model) {
  if (!model.total || !model.allocation) return [];
  const errors = [];
  for (let j = 0; j < model.m; j++) {
    const total = model.total[j];
    const column = model.allocation.map((row) => row[j]);
    // Skip columns with a bad cell: checkCell already reports it.
    if (!isCount(total) || !column.every(isCount)) continue;
    const sum = column.reduce((acc, value) => acc + value, 0);
    if (sum > total) {
      errors.push({
        message: `Tổng cấp phát của ${resourceLabel(j)} vượt quá số thực thể hiện có (${sum} > ${total}).`,
        target: { key: "allocation", j },
      });
    }
  }
  return errors;
}

function checkSize(name, value, max) {
  if (!Number.isInteger(value) || value < 1 || value > max) {
    throw new RangeError(`${name} must be an integer from 1 to ${max}, got ${value}`);
  }
}

function isSameCell(target, key, i, j) {
  return target.key === key && target.i === i && target.j === j;
}

// Display labels are 1-based and exist only here; model indices stay 0-based.
function processLabel(i) {
  return `P${i + 1}`;
}

function resourceLabel(j) {
  return `R${j + 1}`;
}

/** "Cấp phát (Allocation)" -> "Cấp phát": the caption without its English term. */
function shortName(label) {
  return label.replace(/\s*\(.*\)\s*$/, "");
}

/** Vietnamese cell name for aria-label and error copy, e.g. "Cấp phát P1 R2". */
function cellName(entry, i, j) {
  const name = shortName(entry.label);
  return entry.kind === KIND_MATRIX
    ? `${name} ${processLabel(i)} ${resourceLabel(j)}`
    : `${name} ${resourceLabel(j)}`;
}

function textOf(value) {
  return value === null ? "" : String(value);
}

function createEl(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}
