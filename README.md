# OS-Vis

Mô phỏng đồ thị cấp phát tài nguyên (môn Hệ điều hành), điều khiển bằng dòng lệnh.

Phiên bản tuần 1 (nhập ma trận, phát hiện chu trình bằng DFS) xem ở tag [`tuan-1`](../../tree/tuan-1).

## Chạy

```bash
npm install
npm run dev      # mở http://localhost:5173
npm run build    # xuất web tĩnh ra thư mục dist/
npm test         # chạy kiểm thử thuật toán
```

## Lệnh hiện có

| Lệnh | Ý nghĩa |
|---|---|
| `add process <tên>` | Thêm một tiến trình |
| `add resource <tên> <k>` | Thêm tài nguyên có k đơn vị (1–24) |
| `<tiến trình> request <tài nguyên> <k>` | Tiến trình yêu cầu k đơn vị |
| `<tiến trình> request <tn1> <k1> <tn2> <k2> …` | Một yêu cầu gồm nhiều tài nguyên, ví dụ `p1 request MayIn 2 Disk 1` |
| `<tiến trình> release <tài nguyên> <k> […]` | Trả k đơn vị (có thể nhiều tài nguyên), ví dụ `p1 release MayIn 2` |
| `detect` | Chạy thuật toán chỉ ra bế tắc, tô đỏ các tiến trình bế tắc trên đồ thị |
| `kill <tiến trình>` | Hủy tiến trình, thu hồi mọi tài nguyên nó giữ rồi đánh thức tiến trình đang chờ (khắc phục bế tắc) |
| `reset` | Xóa toàn bộ tiến trình và tài nguyên (lịch sử console vẫn giữ) |
| `help` | In danh sách lệnh |

## Bảng ma trận

Panel bên phải đồ thị hiện các cấu trúc dữ liệu của thuật toán: **Available** (kèm hàng Tổng), **Allocation**, **Request**. Ô vừa đổi giá trị được tô vàng một lúc; sau `detect`, hàng của tiến trình bế tắc tô đỏ nhạt. Nút "Ẩn bảng ma trận" trên thanh đầu trang ẩn panel để đồ thị rộng hơn.

## Thuật toán

- **Phát hiện bế tắc** ([src/core/deadlock.ts](src/core/deadlock.ts)): thuật toán chỉ ra bế tắc tổng quát theo bài giảng (Chương 3, mục 5.3), viết sát từng dòng với các tên `Available`, `Allocation`, `Request`, `Work`, `Finish`, `flag`. Trả về danh sách tiến trình có `Finish[i] = false`, kèm thứ tự các tiến trình thỏa `Request[i] ≤ Work`.
- Tiến trình không giữ tài nguyên nào (`Allocation[i] = 0`) không bị tính là bế tắc dù đang chờ, đúng theo thuật toán.
- **Khắc phục bằng hủy tiến trình** ([src/core/kill.ts](src/core/kill.ts)): bỏ yêu cầu đang chờ, thu hồi tài nguyên, đánh thức tiến trình đang chờ theo cùng quy tắc với release.
- Kiểm thử ở [src/core/deadlock.test.ts](src/core/deadlock.test.ts) (gồm ví dụ trong sách Silberschatz) và [src/core/kill.test.ts](src/core/kill.test.ts).

## Chạy cả kịch bản

Không cần gõ từng lệnh:

- **Dán nhiều dòng** vào ô lệnh (Ctrl+V): các dòng chạy lần lượt như trong cmd.
- **Kéo thả file `.txt`** vào vùng console: chạy cả file.

Trong kịch bản:

- Dòng bắt đầu bằng `#` là chú thích. Không chạy, chỉ hiện mờ trong console (dùng để ghi chú các bước khi trình bày).
- Dòng trống được bỏ qua.
- Dòng lỗi hiện đỏ, các dòng sau vẫn chạy tiếp.
- Đồ thị vẽ lại một lần sau khi chạy hết. Nếu lệnh cuối là `detect` thì bế tắc được tô đỏ.

Kịch bản mẫu trong [examples/](examples/):

- `00-demo.txt`: kịch bản demo 6 phần, dán từng phần khi trình bày.
- `01-chu-trinh-be-tac.txt`: chu trình p1 ↔ p2, có p3 chờ nhưng không bế tắc.
- `02-silberschatz.txt`: ví dụ phát hiện bế tắc trong sách Silberschatz.
- `03-release-danh-thuc.txt`: release và thứ tự đánh thức tiến trình đang chờ.
- `04-khac-phuc-kill.txt`: nhận biết bế tắc 3 tiến trình rồi khắc phục bằng `kill`.

## Quy tắc mô phỏng

- Tên phân biệt hoa thường (`p1` khác `P1`). Tiến trình và tài nguyên không được trùng tên nhau.
- Yêu cầu được cấp **trọn gói**: đủ thì cấp hết, không đủ thì tiến trình **chờ** toàn bộ, không cấp một phần. Với yêu cầu nhiều tài nguyên, chỉ cần thiếu một loại là chờ cả yêu cầu, và đồ thị vẽ một cung chờ tới mỗi tài nguyên trong yêu cầu.
- Tiến trình đang chờ thì **bị chặn**: không request, không release được. Mỗi tiến trình có tối đa một yêu cầu đang chờ. Riêng `kill` dùng được với tiến trình đang chờ, vì hệ điều hành hủy nó từ bên ngoài.
- Sau mỗi lần release, hệ thống xét các tiến trình đang chờ theo thứ tự **ai chờ trước xét trước**: yêu cầu nào đủ thì cấp trọn gói và tiến trình đó hết chờ; không đủ thì bỏ qua, xét tiếp tiến trình sau.
- Đang giữ tài nguyên A vẫn được yêu cầu thêm A, nhưng số đang giữ cộng số yêu cầu không được vượt quá tổng số đơn vị của A.
- Đồ thị vẽ **một cung cho mỗi cặp (tiến trình, tài nguyên, chiều)**, có ghi số đơn vị (`×3`) khi lớn hơn 1.

## Cấu trúc

```
src/
├── core/     # trạng thái mô phỏng và thuật toán (không dính giao diện)
│             #   matrices.ts dựng Available/Allocation/Request, vector.ts các phép ≤ và +
├── cli/      # đọc lệnh (parser.ts), chạy lệnh (commands.ts, allocation.ts)
├── ui/       # vẽ đồ thị (Cytoscape) và console
├── styles/   # CSS, màu lấy từ tokens.css
└── main.ts   # nối các phần lại
```
