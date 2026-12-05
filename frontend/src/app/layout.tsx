import type { Metadata } from "next";
import { Inter, JetBrains_Mono, Space_Grotesk } from "next/font/google";
import { I18nProvider } from "@/i18n/I18nProvider";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const spaceGrotesk = Space_Grotesk({ subsets: ["latin"], variable: "--font-space" });
const jetbrainsMono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono" });

export const metadata: Metadata = {
  title: "JASTX.COM — AI-Native Quantitative Trading System by NOKI Research Group",
  description:
    "Born from the core DNA of TradingView. Open-source AI quantitative trading platform unifying Pine Script transpilation, NautilusTrader Rust, Man Group ArcticDB, 4-Agent AI Committee, and Capital Vault.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`dark ${inter.variable} ${spaceGrotesk.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-screen bg-[#050507] font-sans text-slate-200 antialiased selection:bg-[#00f5a0]/25 selection:text-[#00f5a0]">
        <I18nProvider>{children}</I18nProvider>
      </body>
    </html>
  );
}
