import type { Metadata } from "next";
import { Inter, JetBrains_Mono, Space_Grotesk } from "next/font/google";
import { I18nProvider } from "@/i18n/I18nProvider";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const spaceGrotesk = Space_Grotesk({ subsets: ["latin"], variable: "--font-space" });
const jetbrainsMono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono" });

export const metadata: Metadata = {
  metadataBase: new URL("https://jastx.com"),
  title: "JASTX.COM — Open-Source AI Quantitative Trading Workbench (MIT)",
  description:
    "100% open-source (MIT, paper-first) AI quantitative trading workbench & reference architecture combining open-source NautilusTrader, ArcticDB, assisted Pine Script strategy scaffolding (Beta), Dual-Ledger OMS, and programmatic Capital Vault guardrails.",
  keywords: [
    "JASTX Market",
    "open-source quantitative trading",
    "NautilusTrader",
    "Man Group ArcticDB",
    "Pine Script to Rust",
    "IBKR algorithmic trading",
    "crypto perpetuals OMS",
    "Capital Vault risk engine",
    "EIP-712 non-custodial trading",
    "MIT license trading engine",
  ],
  openGraph: {
    title: "JASTX.COM — 100% Open-Source AI Quantitative Trading System",
    description:
      "Auditable MIT-licensed quantitative trading stack: NautilusTrader Rust OMS, Man Group ArcticDB, 4-Agent AI Desk, non-custodial EIP-712 wallet delegation, and hard-coded Capital Vault circuit breakers.",
    url: "https://jastx.com",
    siteName: "JASTX Market",
    type: "website",
  },
  alternates: {
    canonical: "https://jastx.com",
    types: {
      "text/plain": "https://jastx.com/llms.txt",
    },
  },
  robots: {
    index: true,
    follow: true,
  },
};

const STRUCTURED_DATA = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": "https://jastx.com/#organization",
      name: "JASTX Market (NOKI Automated Quantitative Research Group)",
      url: "https://jastx.com",
      sameAs: ["https://github.com/nazribenla/jastxmarket"],
    },
    {
      "@type": "SoftwareSourceCode",
      "@id": "https://jastx.com/#repository",
      name: "JASTX Market",
      codeRepository: "https://github.com/nazribenla/jastxmarket",
      license: "https://opensource.org/licenses/MIT",
      programmingLanguage: ["Python", "TypeScript", "Rust"],
      runtimePlatform: "NautilusTrader, FastAPI, Next.js 15, Docker",
      author: { "@id": "https://jastx.com/#organization" },
      description:
        "Independent 100% open-source (MIT, v0.4, paper-first default) AI quantitative trading workbench combining open-source NautilusTrader, ArcticDB, IBKR US equities, CEX crypto perpetuals, ACID dual-ledger accounting, EIP-712 non-custodial delegation, 7 extensible reference strategy templates, and deterministic Capital Vault guardrails.",
      targetProduct: {
        "@type": "SoftwareApplication",
        name: "JASTX Market Quant Terminal & Unified OMS",
        applicationCategory: "FinanceApplication",
        operatingSystem: "Linux, macOS, Windows, Docker",
        url: "https://jastx.com/terminal",
        offers: {
          "@type": "Offer",
          price: "0",
          priceCurrency: "USD",
          description: "Complete open-source core free forever under MIT License.",
        },
      },
    },
    {
      "@type": "FAQPage",
      "@id": "https://jastx.com/#security-faq",
      mainEntity: [
        {
          "@type": "Question",
          name: "Is JASTX Market fully open-source and auditable?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Yes. The entire JASTX Market stack — including the Unified OMS, Dual-Ledger accounting store, Pine Script to Rust transpiler, 4-Agent AI Quant Desk, and Next.js frontend — is published under the MIT License at https://github.com/nazribenla/jastxmarket with zero closed-source black-box execution plugins.",
          },
        },
        {
          "@type": "Question",
          name: "How does JASTX Market protect user capital against AI trading errors?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "JASTX enforces a deterministic Capital Vault firewall completely independent of upstream LLMs. Hard-coded pre-trade rules enforce max single-order notional caps, total AI exposure limits, asset/symbol allowlists, VIX-indexed dynamic cash floors (10%–50%), strict IBKR paper vs. live port isolation, and an automatic daily-loss Kill Switch.",
          },
        },
        {
          "@type": "Question",
          name: "How does non-custodial wallet authorization work safely in JASTX?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Users can bind an EVM wallet via single-use EIP-712/EIP-191 delegation challenges with nonce replay protection, explicit notional caps, and expiration timestamps. Delegation signatures authorize scoped trade execution only, never permit principal withdrawal, and can be revoked instantaneously.",
          },
        },
        {
          "@type": "Question",
          name: "What is JASTX Market's current engineering maturity and audit status?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "JASTX Market (v0.4) is an active, independent open-source reference architecture (MIT License) defaulting to paper/sandbox mode (JASTX_OMS_PAPER_MODE=true) with 37 automated backend pytest suites and Next.js CI checks. It is not officially affiliated with TradingView, Man Group, or IBKR, and has not yet undergone a formal third-party security audit — users are encouraged to inspect the source code and paper-test before deploying live capital.",
          },
        },
        {
          "@type": "Question",
          name: "Does JASTX expose custody wallet addresses or store hardcoded secrets in its open-source repo?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "No. Zero API keys, private keys, or custody addresses are committed to the repository. Public on-chain reserve telemetry aggregates balances via environment-injected read-only configuration and strictly redacts wallet addresses from all API responses, verified by automated CI tests.",
          },
        },
      ],
    },
  ],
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
      <head>
        <link rel="alternate" type="text/plain" href="/llms.txt" title="LLMs.txt — AI Crawler Index" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(STRUCTURED_DATA) }}
        />
      </head>
      <body className="min-h-screen bg-[#050507] font-sans text-slate-200 antialiased selection:bg-[#00f5a0]/25 selection:text-[#00f5a0]">
        <I18nProvider>{children}</I18nProvider>
      </body>
    </html>
  );
}
