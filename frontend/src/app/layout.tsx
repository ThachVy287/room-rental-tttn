import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Nhà Trọ - Tìm kiếm và quản lý phòng trọ",
  description: "Website tìm kiếm phòng trọ và quản lý hoạt động thuê phòng.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="vi">
      <body>{children}</body>
    </html>
  );
}
