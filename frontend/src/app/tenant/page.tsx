import Link from "next/link";

export default function TenantPage() {
  return (
    <main className="portal-page">
      <div className="portal-card">
        <p className="eyebrow">CỔNG NGƯỜI THUÊ</p>
        <h1>Thông tin thuê phòng</h1>
        <p>Khu vực này dành cho người thuê được Admin cấp tài khoản. Dự kiến có thông tin hợp đồng, hóa đơn, lịch sử thanh toán, yêu cầu sửa chữa, yêu cầu trả phòng và thông báo.</p>
        <div className="portal-notice">Chức năng đăng nhập và hiển thị dữ liệu cá nhân sẽ được triển khai ở bước Auth và phân quyền.</div>
        <Link className="button button-primary" href="/">Về trang chủ</Link>
      </div>
    </main>
  );
}
