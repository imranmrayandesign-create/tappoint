import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "BloomOS — Flower shop operating system",
  description: "Orders, inventory, customers and growth in one calm workspace.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ru">
      <body>{children}</body>
    </html>
  );
}
