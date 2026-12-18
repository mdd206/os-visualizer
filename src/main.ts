// Điểm vào: nối core, cli và ui lại với nhau.

import '@fontsource/be-vietnam-pro/400.css';
import '@fontsource/be-vietnam-pro/500.css';
import '@fontsource/be-vietnam-pro/600.css';
import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/jetbrains-mono/600.css';
import './styles/tokens.css';
import './styles/base.css';
import './styles/layout.css';
import './styles/console.css';
import './styles/panel.css';

import { createState } from './core/state';
import { execute } from './cli/commands';
import { HELP_TEXT } from './cli/help';
import { createGraph } from './ui/graph';
import { createConsole } from './ui/console';
import { createPanel } from './ui/panel';

const state = createState();
const graph = createGraph(document.getElementById('graph')!);
const panel = createPanel(document.getElementById('panel')!);
const emptyState = document.getElementById('empty')!;
const stats = document.getElementById('stats')!;

const terminal = createConsole(document.getElementById('console')!, {
  run: (line) => execute(state, line),
  // Vẽ lại một lần sau mỗi lượt (một dòng hoặc cả kịch bản).
  // Tô đỏ bế tắc chỉ khi lệnh cuối của lượt là detect, và giữ tới lượt tiếp theo.
  done: (last) => refresh(last?.deadlocked),
});

function refresh(deadlocked: string[] = []): void {
  graph.render(state, deadlocked);
  panel.render(state, deadlocked);
  const processes = state.processes.length;
  const resources = state.resources.length;
  emptyState.hidden = processes + resources > 0;
  stats.textContent = `${processes} tiến trình · ${resources} tài nguyên`;
}

// Nút ẩn/hiện bảng ma trận trên thanh đầu trang.
const toggle = document.getElementById('toggle-panel')!;
toggle.addEventListener('click', () => {
  const hidden = document.querySelector('.stage')!.classList.toggle('is-panel-hidden');
  toggle.setAttribute('aria-expanded', String(!hidden));
  toggle.textContent = hidden ? 'Hiện bảng ma trận' : 'Ẩn bảng ma trận';
  terminal.focus();
});

refresh();
terminal.info(HELP_TEXT);
terminal.focus();
