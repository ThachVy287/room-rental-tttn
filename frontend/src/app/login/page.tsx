import Link from "next/link";

export default function LoginPage() {
  return (
    <main className="portal-page">
      <div className="portal-card">
        <p className="eyebrow">TÀI KHOẢN HỆ THỐNG</p>
        <h1>Đăng nhập</h1>
        <p>Giao diện đăng nhập sẽ được hoàn thiện cùng API xác thực. Admin tạo tài khoản và cấp thông tin đăng nhập cho người thuê.</p>
        <div className="portal-notice">Hiện tại chưa có tài khoản mẫu. Không nhập mật khẩu thật vào phiên bản khung này.</div>
        <Link className="button button-primary" href="/">Về trang chủ</Link>
      </div>
    </main>
  );
}
