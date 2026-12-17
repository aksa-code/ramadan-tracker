import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Tracker Ibadah Ramadan",
    template: "%s · Tracker Ibadah Ramadan",
  },
  description: "Catat sholat, puasa, tilawah, dan catatan harian Ramadan.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#064e32",
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className={`${jakarta.variable} h-full antialiased`}>
      <body className="min-h-dvh overflow-x-hidden bg-bg font-sans text-ink">{children}</body>
    </html>
  );
}
