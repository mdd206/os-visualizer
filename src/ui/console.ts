// Ô nhập lệnh và lịch sử lệnh ở cuối màn hình.
// Chạy được nhiều dòng một lượt: dán nhiều dòng, hoặc kéo thả file .txt vào console.

import type { Output } from '../cli/commands';

interface Handlers {
  run: (line: string) => Output; // chạy một lệnh
  done: (last: Output | null) => void; // gọi một lần sau khi chạy xong cả lượt
}

export function createConsole(root: HTMLElement, { run, done }: Handlers) {
  const log = root.querySelector<HTMLOListElement>('.console-log')!;
  const form = root.querySelector<HTMLFormElement>('.console-input')!;
  const input = form.querySelector<HTMLInputElement>('input')!;

  const history: string[] = [];
  let cursor = 0; // vị trí đang xem trong lịch sử (= history.length nghĩa là dòng mới)

  // Chạy lần lượt từng dòng. Dòng trống bỏ qua, dòng bắt đầu bằng # là chú thích.
  // Dòng lỗi thì vẫn chạy tiếp các dòng sau, giống cmd.
  function runLines(text: string): void {
    const lines = text.split(/\r?\n/).map((l) => l.trim()).filter((l) => l !== '');
    let last: Output | null = null;

    for (const line of lines) {
      if (line.startsWith('#')) {
        print(null, { kind: 'info', text: line });
        continue;
      }
      history.push(line);
      last = run(line);
      print(line, last);
    }

    cursor = history.length;
    done(last);
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    runLines(input.value);
    input.value = '';
  });

  // Ô nhập chỉ có một dòng nên tự xử lý khi dán nhiều dòng.
  input.addEventListener('paste', (event) => {
    const text = event.clipboardData?.getData('text') ?? '';
    if (!/\r?\n/.test(text.trim())) return; // chỉ một dòng: để trình duyệt dán như thường
    event.preventDefault();
    const count = text.split(/\r?\n/).filter((l) => l.trim() && !l.trim().startsWith('#')).length;
    print(null, { kind: 'info', text: `Chạy ${count} lệnh đã dán.` });
    runLines(input.value + text);
    input.value = '';
  });

  // Kéo thả file kịch bản .txt vào vùng console.
  root.addEventListener('dragover', (event) => {
    event.preventDefault();
    root.classList.add('is-dragover');
  });
  root.addEventListener('dragleave', () => root.classList.remove('is-dragover'));
  root.addEventListener('drop', async (event) => {
    event.preventDefault();
    root.classList.remove('is-dragover');
    const file = event.dataTransfer?.files[0];
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.txt')) {
      print(null, { kind: 'error', text: `Chỉ nhận file .txt, nhận được "${file.name}".` });
      return;
    }
    print(null, { kind: 'info', text: `Chạy kịch bản ${file.name}.` });
    runLines(await file.text());
    input.focus();
  });

  input.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowUp' && cursor > 0) {
      cursor--;
    } else if (event.key === 'ArrowDown' && cursor < history.length) {
      cursor++;
    } else {
      return;
    }
    event.preventDefault();
    input.value = history[cursor] ?? '';
  });

  // Bấm vào bất kỳ đâu trong console (trừ khi đang bôi đen chữ) thì focus ô nhập.
  root.addEventListener('click', () => {
    if (!window.getSelection()?.toString()) input.focus();
  });

  function print(command: string | null, output: Output): void {
    const item = document.createElement('li');
    item.className = 'console-entry';

    if (command !== null) {
      const echo = document.createElement('div');
      echo.className = 'console-echo';
      echo.textContent = command;
      item.append(echo);
    }

    const result = document.createElement('div');
    result.className = `console-result is-${output.kind}`;
    result.textContent = output.text;
    item.append(result);

    log.append(item);
    log.scrollTop = log.scrollHeight;
  }

  return {
    info: (text: string) => print(null, { kind: 'info', text }),
    focus: () => input.focus(),
  };
}
