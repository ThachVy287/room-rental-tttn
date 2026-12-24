# Kiến trúc hệ thống (bản khung)

## Mô hình tổng thể

```text
Khách tìm phòng ───────┐
Admin/chủ trọ ─────────┼── Next.js (một frontend, nhiều khu vực)
Người thuê ────────────┘                  │
                                         │ HTTP/JSON (REST API)
                                         ▼
                              ASP.NET Core Web API
                              ├── Auth (dự kiến)
                              ├── Rooms
                              ├── Appointments
                              ├── Tenants
                              ├── Contracts
                              ├── Invoices & Payments
                              ├── Maintenance
                              └── Notifications
                                         │
                                         ▼
                               Entity Framework Core
                                         │
                                         ▼
                               MariaDB (XAMPP)
```

## Quyền truy cập dự kiến

| Khu vực | Visitor | ADMIN | TENANT |
|---|---:|---:|---:|
| Xem phòng đang trống | Có | Có | Có |
| Tìm kiếm/lọc/phân trang phòng | Có | Có | Không cần ở màn hình thuê |
| Gửi lịch xem phòng | Có | Quản lý | Không |
| Quản lý phòng | Không | Có | Không |
| Quản lý tài khoản người thuê | Không | Có | Không |
| Xem hợp đồng | Không | Tất cả hợp đồng | Hợp đồng của mình |
| Quản lý hóa đơn | Không | Có | Xem hóa đơn của mình |
| Ghi nhận thanh toán | Không | Có | Không |
| Gửi yêu cầu sửa chữa/trả phòng | Không | Xử lý | Có |
| Xem thông báo | Không | Có | Thông báo của mình |

Visitor không phải là loại tài khoản trong database. Database chỉ có tài khoản ADMIN và TENANT. Một Admin đại diện cho một chủ trọ quản lý nhiều phòng.

## Quy tắc nghiệp vụ quan trọng

- Chỉ phòng có trạng thái `AVAILABLE` mới hiển thị trong danh sách công khai mặc định.
- Khi hợp đồng có hiệu lực, phòng chuyển sang `RENTED`.
- Khi hợp đồng kết thúc và việc trả phòng được Admin xác nhận, phòng được cập nhật về `AVAILABLE` hoặc `MAINTENANCE` tùy tình trạng thực tế.
- Admin tạo tài khoản người thuê và liên kết tài khoản đó với hồ sơ người thuê/hợp đồng.
- Mỗi hóa đơn thuộc một hợp đồng và có thể có nhiều dòng chi tiết: tiền phòng, điện, nước, phí dịch vụ.
- Admin ghi nhận thanh toán; người thuê chỉ xem hóa đơn và các khoản thanh toán của chính mình.
- Mọi API quản trị và API dành cho người thuê phải được bảo vệ bằng xác thực/phân quyền khi triển khai Auth. Khung hiện tại chưa bật Auth.
