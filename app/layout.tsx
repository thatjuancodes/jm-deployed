import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";

const geist = localFont({
  src: "../public/fonts/geist-latin.woff2",
  weight: "100 900",
  display: "swap",
  variable: "--font-geist",
});

export const metadata: Metadata = {
  title: "The FDE Office | Juan Miguel Alvarez",
  description:
    "An interactive look into how Juan Miguel Alvarez leads engineering teams and turns complex business challenges into working AI products.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={geist.variable}>
      <body>{children}</body>
    </html>
  );
}
