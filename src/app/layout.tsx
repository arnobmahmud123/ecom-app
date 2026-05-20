import type { Metadata } from "next";
import { Hind_Siliguri, Manrope } from "next/font/google";

import { Providers } from "@/components/layout/providers";

import "./globals.css";

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
  weight: ["400", "500", "600", "700", "800"],
});

const hindSiliguri = Hind_Siliguri({
  subsets: ["bengali", "latin"],
  variable: "--font-hind-siliguri",
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: {
    default: "ShasthoCare BD | Bangladesh ePharma",
    template: "%s | ShasthoCare BD",
  },
  description:
    "Production-ready Bangladesh-focused ePharma platform with storefront, inventory, admin workflow, and safe medicine import pipeline.",
  metadataBase: new URL("https://shasthocare.example.com"),
  icons: {
    icon: "/favicon.ico",
    shortcut: "/favicon.ico",
    apple: "/favicon.ico",
  },
  openGraph: {
    title: "ShasthoCare BD",
    description: "Bangladesh ePharma storefront and inventory management platform.",
    type: "website",
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        suppressHydrationWarning
        className={`${manrope.variable} ${hindSiliguri.variable} min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100`}
      >
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
