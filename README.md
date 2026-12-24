# Khung hệ thống quản lý phòng trọ

Starter project cho đồ án: **Website quản lý phòng trọ và hỗ trợ tìm kiếm, đặt lịch xem phòng trực tuyến**.

## 1. Kiến trúc đã chọn

- **Frontend:** Next.js 16.5 + React + TypeScript.
- **Backend:** ASP.NET Core Web API trên .NET 9.
- **ORM:** Entity Framework Core 10.
- **Database:** MariaDB chạy bằng XAMPP; quản trị bằng phpMyAdmin.
- **Database provider:** `Pomelo.EntityFrameworkCore.MySql` 9.0.0 để kết nối EF Core 9 với MariaDB.

Ứng dụng dùng kiến trúc **monolith phân module**: một API backend, chia các khu vực chức năng rõ ràng. Không dùng microservices ở giai đoạn đầu.

## 2. Ba nhóm người dùng

1. **Khách tìm phòng (không cần tài khoản):** xem phòng, tìm kiếm, lọc, phân trang, xem chi tiết và gửi lịch hẹn xem phòng.
2. **Admin/chủ trọ:** một chủ trọ quản lý nhiều phòng; quản lý phòng, người thuê, hợp đồng, lịch xem phòng, hóa đơn, ghi nhận thanh toán, yêu cầu sửa chữa và thông báo. Admin tạo/cấp tài khoản cho người thuê.
3. **Người thuê:** đăng nhập bằng tài khoản được Admin cấp; xem hồ sơ thuê, hợp đồng, hóa đơn, lịch sử thanh toán; gửi yêu cầu sửa chữa và yêu cầu trả phòng; xem thông báo.

## 3. Cấu trúc thư mục

```text
room-rental-starter/
├── backend/
│   └── RentalManagement.Api/
│       ├── Controllers/       # Các API endpoint
│       ├── Data/              # DbContext và cấu hình database
│       ├── DTOs/              # Dữ liệu trao đổi qua API
│       ├── Entities/          # Các entity ánh xạ database
│       ├── Properties/
│       ├── appsettings.json
│       └── Program.cs
├── database/
│   └── 01_create_schema.sql   # Tạo database, bảng và dữ liệu phòng mẫu
├── docs/
│   └── architecture.md
└── frontend/
    ├── src/app/               # Trang khách, Admin, người thuê
    ├── src/components/
    └── src/lib/
```

## 4. Phần đã có trong khung đầu tiên

- Kết nối ASP.NET Core API với MariaDB.
- API kiểm tra trạng thái API và kết nối database: `GET /api/health`.
- API danh sách phòng có tìm kiếm, lọc trạng thái, lọc khoảng giá và phân trang: `GET /api/rooms`.
- Trang khách tìm phòng gọi API thật và hiển thị kết quả, bộ lọc, phân trang.
- Trang `/admin` và `/tenant` là trang khung để phát triển tiếp.
- SQL tạo các bảng lõi cho các nghiệp vụ đã thống nhất.

**Chưa triển khai trong starter này:** đăng nhập/JWT, phân quyền thực tế, CRUD quản trị, hợp đồng, hóa đơn, thanh toán, lịch hẹn và yêu cầu sửa chữa. Các phần này sẽ được thực hiện lần lượt sau khi chạy thành công khung nền.

## 5. Chuẩn bị trên Windows

Cần cài:

- XAMPP (MariaDB/MySQL service và phpMyAdmin).
- .NET 9 SDK (bộ khung này đã được điều chỉnh theo SDK 9.0.201 của máy bạn).
- Node.js 22 trở lên.
- Visual Studio Code.

Kiểm tra cài đặt trong PowerShell:

```powershell
dotnet --version
node -v
npm -v
```

.NET 9 đã kết thúc hỗ trợ từ ngày 10/11/2026. Bộ khung này vẫn có thể chạy với SDK 9.0.201 để phục vụ học tập và phát triển đồ án tại máy cá nhân. Với triển khai lâu dài hoặc môi trường công khai, nên nâng cấp lên phiên bản .NET còn được hỗ trợ (ví dụ .NET 10 LTS).

## 6. Tạo database bằng XAMPP

1. Mở XAMPP Control Panel.
2. Nhấn **Start** ở dòng **MySQL** (XAMPP dùng tên dịch vụ MySQL trong Control Panel; engine đi kèm là MariaDB).
3. Mở `http://localhost/phpmyadmin`.
4. Chọn tab **Import**.
5. Chọn file `database/01_create_schema.sql` rồi nhấn **Import** hoặc **Go**.
6. Kiểm tra đã có database `rental_management` và các bảng.

SQL mẫu tạo sẵn một số phòng để kiểm tra trang tìm phòng. Không có tài khoản Admin mặc định trong database; tài khoản quản trị sẽ được tạo ở phần triển khai đăng nhập để tránh mật khẩu mẫu cố định.

## 7. Chạy Backend

Mở PowerShell tại thư mục gốc dự án:

```powershell
cd backend\RentalManagement.Api
dotnet restore
dotnet run --urls http://localhost:5180
```

Mở trình duyệt kiểm tra:

- `http://localhost:5180/api/health`
- `http://localhost:5180/api/rooms?page=1&pageSize=6&status=AVAILABLE`
- `http://localhost:5180/openapi/v1.json` (tài liệu OpenAPI dạng JSON khi chạy Development)

Nếu XAMPP của bạn đặt mật khẩu cho tài khoản `root`, sửa `ConnectionStrings:DefaultConnection` trong `backend/RentalManagement.Api/appsettings.json` cho đúng. Không dùng chuỗi kết nối có mật khẩu thật khi đưa code lên GitHub; sau này chuyển sang User Secrets hoặc biến môi trường.

## 8. Chạy Frontend

Mở **terminal PowerShell thứ hai**:

```powershell
cd frontend
Copy-Item .env.local.example .env.local
npm install
npm run dev
```

Mở `http://localhost:3000`.

Nếu backend không chạy hoặc chưa kết nối được MariaDB, trang sẽ hiển thị thông báo lỗi kết nối API. Hãy khởi động XAMPP và backend trước.

## 9. API phòng đang có

Ví dụ:

```http
GET http://localhost:5180/api/rooms?page=1&pageSize=6&keyword=phong&status=AVAILABLE&minPrice=1000000&maxPrice=5000000
```

Query parameters:

- `page`: số trang, mặc định 1.
- `pageSize`: số dòng mỗi trang, mặc định 6, tối đa 50.
- `keyword`: tìm theo mã phòng, tên phòng hoặc khu vực/địa chỉ.
- `status`: `AVAILABLE`, `RENTED`, `MAINTENANCE` hoặc `ALL`.
- `minPrice`, `maxPrice`: giới hạn giá thuê tháng.

## 10. Thứ tự triển khai tiếp theo

1. Chạy thử database, backend và frontend.
2. Hoàn thiện đăng nhập, JWT và phân quyền ADMIN/TENANT.
3. Làm CRUD phòng và quản lý hình ảnh.
4. Làm đặt lịch xem phòng.
5. Làm quản lý người thuê, hợp đồng và cấp tài khoản.
6. Làm hóa đơn điện/nước/tiền phòng và ghi nhận thanh toán.
7. Làm yêu cầu sửa chữa, yêu cầu trả phòng và thông báo.
8. Hoàn thiện giao diện, kiểm thử và viết báo cáo.
