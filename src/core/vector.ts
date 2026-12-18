// Các phép toán trên vector dùng trong thuật toán (slide: "Xử lý các dòng ma trận n*m như các vector").

// Vector toàn số 0?
export function isZero(v: number[]): boolean {
  return v.every((x) => x === 0);
}

// Quan hệ ≤ giữa các vector: a ≤ b khi a[j] ≤ b[j] với mọi j.
export function lessOrEqual(a: number[], b: number[]): boolean {
  return a.every((x, j) => x <= b[j]);
}

// target ← target + v
export function addTo(target: number[], v: number[]): void {
  v.forEach((x, j) => (target[j] += x));
}
