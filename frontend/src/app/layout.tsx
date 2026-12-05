import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "JASTX Market — Open-Source Quantitative Stock Trading Platform",
  description:
    "Modern quantitative & algorithmic trading workbench powered by NautilusTrader for US equities, ETFs, backtesting analytics, and live execution.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen antialiased selection:bg-emerald-500/30 selection:text-emerald-200">
        {children}
      </body>
    </html>
  );
}
