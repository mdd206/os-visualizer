// Kiểu dữ liệu của mô phỏng. Phần core không biết gì về giao diện.

export interface Resource {
  name: string;
  total: number; // tổng số đơn vị (thể hiện)
}

// Tên tài nguyên -> số đơn vị. Dùng cho cả "đang giữ" và "đang yêu cầu".
export type Units = Map<string, number>;

export interface Process {
  name: string;
  held: Units;
  // Yêu cầu đang chờ (có thể gồm nhiều tài nguyên). Tiến trình đang chờ thì bị chặn,
  // nên tối đa một yêu cầu; null nghĩa là không chờ gì.
  waiting: Units | null;
}

export interface SimState {
  processes: Process[];
  resources: Resource[];
  waitQueue: string[]; // tên các tiến trình đang chờ, theo thứ tự bắt đầu chờ
}
