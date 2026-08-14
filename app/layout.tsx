import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "梦渡 DreamPass",
  description: "记录梦境，生成想象，遇见共振的人。",
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
