import type { Metadata } from 'next';
import { JetBrains_Mono, Plus_Jakarta_Sans, Syne } from 'next/font/google';
import './globals.css';

const syne = Syne({ subsets: ['latin'], variable: '--font-syne', display: 'swap' });
const jakarta = Plus_Jakarta_Sans({ subsets: ['latin'], variable: '--font-jakarta', display: 'swap' });
const jetbrains = JetBrains_Mono({ subsets: ['latin'], variable: '--font-jetbrains', display: 'swap' });

export const metadata: Metadata = {
  title: 'IntentDiff Studio — Solana Clear Signing Verifier',
  description:
    'PR-time Clear Signing conformance, blind-spot mutation testing, sRFC 41 flow collapse, and live Solana chain auditing.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`dark ${syne.variable} ${jakarta.variable} ${jetbrains.variable}`}>
      <body className="min-h-screen bg-[#05070B] text-[#F5F7FA] font-sans antialiased selection:bg-[#22C55E]/25 selection:text-[#F5F7FA]">
        {children}
      </body>
    </html>
  );
}
