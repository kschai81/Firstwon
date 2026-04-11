import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "타임 퍼즐",
  description: "초등학생용 게임형 시간 관리 앱",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
