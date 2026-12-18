// Nội dung lệnh help (cũng hiện khi mở trang).

const COMMANDS: [syntax: string, description: string][] = [
  ['add process <tiến trình>', 'thêm tiến trình'],
  ['add resource <tài nguyên> <k>', 'thêm tài nguyên có k đơn vị (1–24)'],
  ['<tiến trình> request <tài nguyên> <k> […]', 'yêu cầu k đơn vị; đủ thì cấp, không đủ thì chờ'],
  ['<tiến trình> release <tài nguyên> <k> […]', 'trả k đơn vị, rồi đánh thức tiến trình đang chờ'],
  ['detect', 'chạy thuật toán chỉ ra bế tắc'],
  ['kill <tiến trình>', 'hủy tiến trình, thu hồi tài nguyên nó giữ'],
  ['reset', 'xóa toàn bộ tiến trình và tài nguyên'],
  ['help', 'xem lại danh sách này'],
];

const width = Math.max(...COMMANDS.map(([syntax]) => syntax.length));

export const HELP_TEXT = [
  'Lệnh:',
  ...COMMANDS.map(([syntax, description]) => `  ${syntax.padEnd(width)}   ${description}`),
  '',
  '[…] nghĩa là có thể ghi thêm nhiều cặp <tài nguyên> <k>, ví dụ: p1 request MayIn 2 Disk 1',
  'Dán nhiều dòng hoặc kéo thả file .txt vào console để chạy cả kịch bản. Dòng bắt đầu bằng # là chú thích.',
].join('\n');
