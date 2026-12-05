import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "JASTX Market — AI-Native Global Quantitative Trading Terminal",
  description:
    "Built by the NOKI Automated Quantitative Research Group. Full-stack AI quantitative trading platform powered by NautilusTrader Rust, Man Group ArcticDB, 4-Agent AI Committee, and Capital Vault.",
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
