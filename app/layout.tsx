import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { DevCacheReset } from "@/components/dev-cache-reset";
import "./globals.css";
import { Providers } from "@/components/providers";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta"
});

export const metadata: Metadata = {
  title: "MemoCulture",
  description: "Application personnelle de mémo de culture générale",
  applicationName: "MemoCulture",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "MemoCulture"
  },
  icons: {
    icon: "/icons/icon.svg",
    apple: "/icons/icon.svg"
  }
};

export const viewport: Viewport = {
  themeColor: "#0f172a",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover"
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className="dark">
      <body className={`${jakarta.variable} font-sans`}>
        <DevCacheReset />
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
