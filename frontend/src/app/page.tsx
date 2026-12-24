import Link from "next/link";
import RoomBrowser from "@/components/RoomBrowser";

export default function HomePage() {
  return (
    <main>
      <header className="site-header">
        <div className="header-inner">
          <Link className="brand" href="/">NhaTro<span>.</span></Link>
          <nav className="main-nav">
            <a href="#rooms">Tìm phòng</a>
            <Link href="/admin">Quản trị</Link>
            <Link href="/tenant">Người thuê</Link>
          </nav>
          <Link className="login-link" href="/login">Đăng nhập</Link>
        </div>
      </header>

      <section className="hero">
        <div className="hero-inner">
          <p className="eyebrow hero-eyebrow">WEBSITE QUẢN LÝ PHÒNG TRỌ</p>
          <h1>Tìm một nơi ở<br /><span>phù hợp với bạn.</span></h1>
          <p className="hero-copy">Tra cứu thông tin phòng, mức giá và khu vực. Gửi yêu cầu để đặt lịch đến xem phòng trực tiếp.</p>
          <a className="button button-light" href="#rooms">Khám phá phòng trọ <span aria-hidden="true">→</span></a>
        </div>
        <div className="hero-orb hero-orb-one" />
        <div className="hero-orb hero-orb-two" />
      </section>

      <div id="rooms" className="content-wrap">
        <RoomBrowser />
      </div>

      <footer className="site-footer">
        <div className="footer-inner">
          <strong>NhaTro<span>.</span></strong>
          <p>Khung hệ thống đồ án quản lý phòng trọ.</p>
        </div>
      </footer>
    </main>
  );
}
