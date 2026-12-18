// Đọc token màu/font từ tokens.css để TypeScript và CSS dùng chung một nguồn.

export function token(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}
