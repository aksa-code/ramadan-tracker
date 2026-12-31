import type { Metadata, Viewport } from "next";
import { Amiri, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  display: "swap",
});

const amiri = Amiri({
  variable: "--font-amiri",
  subsets: ["arabic"],
  weight: ["400"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Jejak Ramadan",
    template: "%s · Jejak Ramadan",
  },
  description: "Catat sholat, puasa, tarawih, tilawah, dan catatan harian Ramadan.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#064e32",
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="id"
      className={`${jakarta.variable} ${amiri.variable} h-full antialiased`}
    >
      <body className="min-h-dvh overflow-x-clip bg-bg font-sans text-ink">{children}</body>
    </html>
  );
}
