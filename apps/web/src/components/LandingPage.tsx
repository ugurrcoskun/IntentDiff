'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertOctagon,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Binary,
  CheckCircle2,
  FlaskConical,
  GitPullRequest,
  Lock,
  Play,
  ShieldCheck,
  Terminal,
} from 'lucide-react';
import type { PresetsApiResponse } from '@/lib/types';
import { truncateAddress } from '@/lib/format';
import { LanguageToggle, useLocale, type Locale } from '@/lib/i18n';
import { FlutedGlassCanvas } from './FlutedGlassCanvas';
import {
  BarcodeMetricColumn,
  CountUpNumber,
  SteppedCurtain,
} from './EditorialTransitions';
import { SpotlightPreloader } from './SpotlightPreloader';
import { Reveal } from './LiquidMotion';
import { ContainerScroll } from './ui/container-scroll-animation';
import { ScrollExpandMedia } from './ui/scroll-expansion-hero';

interface LandingPageProps {
  initialData: PresetsApiResponse | null;
}

const STEP_ICONS = [GitPullRequest, Binary, FlaskConical, ShieldCheck] as const;
const STEP_TONES = ['neutral', 'indigo', 'alert', 'pass'] as const;
const STUDIO_TABS = ['inspector', 'lab', 'srfc41', 'live', 'custom'] as const;

const COPY: Record<
  Locale,
  {
    nav: {
      steps: string;
      live: string;
      studio: string;
      proof: string;
      launch: string;
    };
    hero: {
      badge: string;
      line1a: string;
      line1b: string;
      line2a: string;
      line2b: string;
      pitch: string;
      ctaPrimary: string;
      ctaSecondary: string;
      healthy: string;
      blindspot: string;
      replay: string;
    };
    walkthrough: {
      badge: string;
      title: string;
      subtitle: string;
      steps: Array<{
        step: string;
        title: string;
        summary: string;
        why: string;
        exampleLabel: string;
        exampleValue: string;
      }>;
    };
    liveGate: {
      eyebrow: string;
      titleLead: string;
      titleEm: string;
      subtitlePrefix: string;
      subtitleHighlight: string;
      subtitleMid: string;
      subtitleEnd: string;
      healthyBtn: string;
      blindspotBtn: string;
      walletHeader: string;
      passBadge: string;
      failBadge: string;
      row1Label: string;
      row2Label: string;
      row2Pass: string;
      row2Fail: string;
      row3Label: string;
      row3Pass: string;
      row3Fail: string;
      passNote: string;
      failFallback: string;
      openStudio: string;
      tryLab: string;
      layerCol: string;
      statusCol: string;
      detailCol: string;
      msgDetail: string;
      prevPassDetail: string;
      prevFailDetail: string;
      mutPassStatus: string;
      mutPassDetail: string;
      mutFailDetail: string;
      liveSwapProof: string;
      testCustomIdl: string;
    };
    studioSection: {
      eyebrow: string;
      titleLead: string;
      titleEm: string;
      subtitle: string;
      openTool: string;
      tools: Array<{
        num: string;
        title: string;
        desc: string;
        tag: string;
      }>;
    };
    metrics: {
      eyebrow: string;
      titleEm: string;
      subtitle: string;
      devnetBtnPrefix: string;
      cols: [
        { title: string; subtitle: string },
        { title: string; subtitle: string },
        { title: string; subtitle: string },
        { title: string; subtitle: string },
      ];
      ctaEyebrow: string;
      ctaHeading: string;
      ctaAudit: string;
    };
    footer: {
      tagline: string;
      studio: string;
      lab: string;
      live: string;
      custom: string;
    };
  }
> = {
  en: {
    nav: {
      steps: 'Step-by-Step',
      live: 'Live Demo',
      studio: 'Studio',
      proof: 'Devnet Proof',
      launch: 'Launch Studio',
    },
    hero: {
      badge: 'Solana Clear Signing CI · Live on Devnet',
      line1a: 'Verify',
      line1b: 'Every',
      line2a: 'Solana',
      line2b: 'Signature',
      pitch:
        'When a user signs a Solana transaction, their wallet screen should never hide what the bytes actually do. IntentDiff checks every pull request in CI so intent, wire bytes, and the hardware wallet prompt always match.',
      ctaPrimary: 'Launch Studio',
      ctaSecondary: 'See How It Works',
      healthy: 'Healthy PR',
      blindspot: 'Blind Spot PR',
      replay: 'Replay Intro',
    },
    walkthrough: {
      badge: 'HOW INTENTDIFF WORKS · STEP BY STEP',
      title: 'Four Steps',
      subtitle:
        'Follow one real Solana swap (100 USDC → min 0.62 SOL) from pull request to hardware wallet.',
      steps: [
        {
          step: 'STEP 01',
          title: 'Developer opens a PR',
          summary:
            'A Solana app updates a transaction — for example, swapping 100 USDC for at least 0.62 SOL — along with its wallet display metadata.',
          why: 'Regular unit tests check that the contract executes, but never verify what the user’s hardware wallet will actually show.',
          exampleLabel: 'Expected User Intent',
          exampleValue: 'Swap 100 USDC → receive at least 0.62 SOL',
        },
        {
          step: 'STEP 02',
          title: 'Decode real Solana wire bytes',
          summary:
            'IntentDiff builds the unsigned transaction with @solana/kit and inspects the exact raw bytes that will be signed on-chain.',
          why: 'Also guards legacy Solana Stake Clock layouts and collapses 5 noisy scaffolding instructions (ComputeBudget, ATA) into 1 clear net action (sRFC 41).',
          exampleLabel: 'Decoded On-Chain Bytes',
          exampleValue: 'amountIn: 100 USDC · minAmountOut: 620,000,000 lamports',
        },
        {
          step: 'STEP 03',
          title: 'Mutate bytes & test the wallet screen',
          summary:
            'IntentDiff renders the real Codama sRFC 39 hardware prompt, then deliberately tampers with critical fields: halving slippage, swapping recipients, or adding extra signers.',
          why: 'If a mutated byte changes the real transaction while the wallet prompt stays identical, IntentDiff flags a Blind Spot.',
          exampleLabel: 'Blind-Spot Probe Example',
          exampleValue: '0.62 SOL → 0.31 SOL in bytes · Wallet text frozen = CAUGHT',
        },
        {
          step: 'STEP 04',
          title: 'Approve or block the merge in CI',
          summary:
            'GitHub Actions posts a clear 3-layer diff report directly on the pull request — passing with Exit 0 when every critical field is visible, or blocking with Exit 1.',
          why: 'Broken Clear Signing prompts are stopped before they ever reach Mainnet users.',
          exampleLabel: 'PR Gate Verdict',
          exampleValue: 'PASS (Exit 0 · 5/5 probes visible) or BLOCK (Exit 1)',
        },
      ],
    },
    liveGate: {
      eyebrow: 'TRY STEP 03 & 04 LIVE RIGHT NOW',
      titleLead: 'See It Catch a',
      titleEm: 'Blind Spot',
      subtitlePrefix: 'Click ',
      subtitleHighlight: 'Blind Spot PR',
      subtitleMid: ' below to watch signed bytes drop from 0.62 to 0.31 SOL while the wallet prompt stays blind — ',
      subtitleEnd: 'and GitHub CI blocks the merge.',
      healthyBtn: 'Healthy PR · Exit 0',
      blindspotBtn: 'Blind Spot PR · Exit 1',
      walletHeader: 'Hardware Wallet Screen · sRFC 39',
      passBadge: 'PASS · EXIT 0',
      failBadge: 'BLIND SPOT · EXIT 1',
      row1Label: '1. User Intent',
      row2Label: '2. Signed Bytes',
      row2Pass: '0.62 SOL (620M lamports)',
      row2Fail: '0.31 SOL (-50% mutated)',
      row3Label: '3. Wallet Screen',
      row3Pass: '0.62 SOL visible',
      row3Fail: 'Omitted (skip: always)',
      passNote: 'All 5 mutation probes visibly updated the wallet screen.',
      failFallback:
        'minAmountOut halved in signed bytes while wallet prompt stayed frozen.',
      openStudio: 'Open Full Studio',
      tryLab: 'Try Mutation Lab',
      layerCol: 'Layer',
      statusCol: 'Status',
      detailCol: 'Detail',
      msgDetail: 'Wire bytes valid',
      prevPassDetail: '0.62 SOL shown',
      prevFailDetail: 'minAmountOut omitted',
      mutPassStatus: '5/5 VISIBLE',
      mutPassDetail: 'Zero blind spots',
      mutFailDetail: '0.62 → 0.31 invisible',
      liveSwapProof: 'Live Swap Proof ↗',
      testCustomIdl: 'Test Custom IDL',
    },
    studioSection: {
      eyebrow: 'INSIDE THE WEB APP',
      titleLead: 'Try Every',
      titleEm: 'Step Yourself',
      subtitle:
        'Five interactive workbenches inside IntentDiff Studio — click any card to jump straight in.',
      openTool: 'Open Tool',
      tools: [
        {
          num: '01',
          title: 'Signing Inspector',
          desc: 'See User Intent, decoded Solana wire bytes, and the hardware wallet preview side-by-side.',
          tag: '3-Layer Diff',
        },
        {
          num: '02',
          title: 'Mutation Lab',
          desc: 'Inject slippage cuts, recipient swaps, or skip:"always" yourself and watch blind spots trigger.',
          tag: '5 Probes',
        },
        {
          num: '03',
          title: 'sRFC 41 Collapse',
          desc: 'Watch 5 raw Solana instructions collapse into 1 readable user intent — halting on hidden drains.',
          tag: '5 → 1',
        },
        {
          num: '04',
          title: 'Live Chain Auditor',
          desc: 'Paste any Devnet or Mainnet transaction signature to audit real finalized bytes over JSON-RPC.',
          tag: 'Live RPC',
        },
        {
          num: '05',
          title: 'IDL & PR Studio',
          desc: 'Edit any Codama sRFC 39 JSON AST in-browser and preview the exact GitHub PR gate report.',
          tag: 'CI Gate',
        },
      ],
    },
    metrics: {
      eyebrow: 'VERIFIED ON SOLANA DEVNET',
      titleEm: 'Auditable',
      subtitle:
        'Backed by 24 automated tests, 5 blind-spot mutation probes, and a real Anchor program deployed live on Solana Devnet.',
      devnetBtnPrefix: 'Devnet Program · ',
      cols: [
        { title: 'Core Tests', subtitle: 'Swap, Stake & RPC decoders' },
        { title: 'Mutation Probes', subtitle: 'Slippage, recipient & signer' },
        { title: 'sRFC 41 Collapse', subtitle: 'Scaffolding stripped cleanly' },
        { title: 'Devnet Anchor', subtitle: 'Verified CLEAR_SIGNED' },
      ],
      ctaEyebrow: 'READY TO INSPECT',
      ctaHeading: 'Launch the Studio or audit a real Devnet transaction live.',
      ctaAudit: 'Audit Live Devnet Tx',
    },
    footer: {
      tagline: '· Solana Clear Signing CI',
      studio: 'Studio',
      lab: 'Mutation Lab',
      live: 'Live Chain',
      custom: 'IDL Tester',
    },
  },
  tr: {
    nav: {
      steps: 'Adım Adım',
      live: 'Canlı Demo',
      studio: 'Stüdyo',
      proof: 'Devnet Kanıtı',
      launch: 'Stüdyoyu Aç',
    },
    hero: {
      badge: 'Solana Clear Signing CI · Devnet’te Canlı',
      line1a: 'Her',
      line1b: 'Solana',
      line2a: 'İmzasını',
      line2b: 'Doğrula',
      pitch:
        'Bir kullanıcı Solana işlemi imzalarken, cüzdan ekranı işlemin gerçekte ne yaptığını asla gizlememeli. IntentDiff her GitHub PR’ını CI aşamasında denetleyerek kullanıcı niyeti, ham byte’lar ve donanım cüzdan ekranının birebir eşleştiğini kanıtlar.',
      ctaPrimary: 'Stüdyoyu Aç',
      ctaSecondary: 'Nasıl Çalışır?',
      healthy: 'Sağlıklı PR',
      blindspot: 'Blind Spot PR',
      replay: 'İntroyu Oynat',
    },
    walkthrough: {
      badge: 'INTENTDIFF NASIL ÇALIŞIR · ADIM ADIM',
      title: 'Dört Adımda',
      subtitle:
        'Gerçek bir Solana takasını (100 USDC → en az 0.62 SOL) geliştirici PR’ından donanım cüzdanına kadar izleyin.',
      steps: [
        {
          step: 'ADIM 01',
          title: 'Geliştirici PR açar',
          summary:
            'Bir Solana uygulaması takas işlemini — örneğin 100 USDC verip en az 0.62 SOL alma — ve cüzdan görüntüleme metaverisini günceller.',
          why: 'Standart unit testler kontratın çalıştığını doğrular; ancak kullanıcının donanım cüzdanında gerçekte ne göreceğini hiç test etmez.',
          exampleLabel: 'Beklenen Kullanıcı Niyeti',
          exampleValue: '100 USDC takas et → en az 0.62 SOL al',
        },
        {
          step: 'ADIM 02',
          title: 'Gerçek Solana wire byte’ları çözülür',
          summary:
            'IntentDiff, @solana/kit ile imzasız işlemi derler ve zincir üzerinde gerçekten imzalanacak ham byte’ları çözümler.',
          why: 'Ayrıca eski Solana Stake Clock yerleşim kaymalarını yakalar ve ComputeBudget + ATA gibi 5 gürültülü komutu sRFC 41 ile tek net eyleme indirger.',
          exampleLabel: 'Çözümlenen On-Chain Byte’lar',
          exampleValue: 'amountIn: 100 USDC · minAmountOut: 620.000.000 lamport',
        },
        {
          step: 'ADIM 03',
          title: 'Byte’lar mutasyona uğratılıp cüzdan test edilir',
          summary:
            'IntentDiff gerçek Codama sRFC 39 cüzdan ekranını üretir; ardından kritik alanları bilerek bozar: slippage’ı yarıya indirir, alıcıyı değiştirir veya ekstra imzacı ekler.',
          why: 'Byte değiştiği halde donanım cüzdanındaki yazı aynı kalıyorsa, IntentDiff bunu anında Blind Spot (Kör Nokta) olarak yakalar.',
          exampleLabel: 'Kör Nokta Probu Örneği',
          exampleValue: 'Byte’ta 0.62 SOL → 0.31 SOL · Cüzdan yazısı sabit = YAKALANDI',
        },
        {
          step: 'ADIM 04',
          title: 'GitHub CI birleştirmeyi onaylar veya engeller',
          summary:
            'GitHub Actions doğrudan PR altına 3 katmanlı fark raporunu yazar: tüm kritik alanlar görünürse Exit 0 ile onaylar, kör nokta varsa Exit 1 ile merge’ü durdurur.',
          why: 'Hatalı Clear Signing ekranları tek bir Mainnet kullanıcısına bile ulaşmadan engellenir.',
          exampleLabel: 'PR Gate Kararı',
          exampleValue: 'ONAY (Exit 0 · 5/5 prob görünür) veya ENGEL (Exit 1)',
        },
      ],
    },
    liveGate: {
      eyebrow: 'ADIM 03 VE 04’Ü ŞİMDİ CANLI DENEYİN',
      titleLead: 'Kör Noktayı',
      titleEm: 'Canlı Yakalayın',
      subtitlePrefix: 'Aşağıdan ',
      subtitleHighlight: 'Blind Spot PR',
      subtitleMid:
        ' seçeneğine tıklayın: imzalanan byte’lar 0.62’den 0.31 SOL’a düşerken cüzdan ekranının bunu gizlediğini ve ',
      subtitleEnd: 'GitHub CI’ın merge’ü engellediğini görün.',
      healthyBtn: 'Sağlıklı PR · Exit 0',
      blindspotBtn: 'Blind Spot PR · Exit 1',
      walletHeader: 'Donanım Cüzdanı Ekranı · sRFC 39',
      passBadge: 'GEÇTİ · EXIT 0',
      failBadge: 'KÖR NOKTA · EXIT 1',
      row1Label: '1. Kullanıcı Niyeti',
      row2Label: '2. İmzalanan Byte',
      row2Pass: '0.62 SOL (620M lamport)',
      row2Fail: '0.31 SOL (%50 düşürüldü)',
      row3Label: '3. Cüzdan Ekranı',
      row3Pass: '0.62 SOL görünür',
      row3Fail: 'Gizlendi (skip: always)',
      passNote: '5 mutasyon probunun tamamı cüzdan ekranını görünür biçimde güncelledi.',
      failFallback:
        'İmzalanan byte’larda minAmountOut yarıya indi ancak donanım cüzdanı ekranı hiç değişmedi.',
      openStudio: 'Stüdyoyu Aç',
      tryLab: 'Mutasyon Laboratuvarı',
      layerCol: 'Katman',
      statusCol: 'Durum',
      detailCol: 'Detay',
      msgDetail: 'Wire byte’ları geçerli',
      prevPassDetail: '0.62 SOL görünüyor',
      prevFailDetail: 'minAmountOut gizli',
      mutPassStatus: '5/5 GÖRÜNÜR',
      mutPassDetail: 'Kör nokta yok',
      mutFailDetail: '0.62 → 0.31 görünmez',
      liveSwapProof: 'Canlı Swap Kanıtı ↗',
      testCustomIdl: 'Özel IDL Test Et',
    },
    studioSection: {
      eyebrow: 'WEB UYGULAMASININ İÇİNDE',
      titleLead: 'Her Adımı',
      titleEm: 'Kendiniz Deneyin',
      subtitle:
        'IntentDiff Studio içindeki 5 interaktif araç — doğrudan açmak için herhangi bir karta tıklayın.',
      openTool: 'Aracı Aç',
      tools: [
        {
          num: '01',
          title: 'Signing Inspector',
          desc: 'Kullanıcı niyeti, çözümlenmiş Solana byte’ları ve donanım cüzdanı ekranını yan yana görün.',
          tag: '3 Katman Fark',
        },
        {
          num: '02',
          title: 'Mutation Lab',
          desc: 'Slippage düşürme, alıcı değişimi veya skip:"always" enjekte edip kör noktaları canlı tetikleyin.',
          tag: '5 Prob',
        },
        {
          num: '03',
          title: 'sRFC 41 Collapse',
          desc: '5 ham Solana komutunun tek net niyete indirgenmesini ve gizli transferlerin durdurulmasını izleyin.',
          tag: '5 → 1',
        },
        {
          num: '04',
          title: 'Live Chain Auditor',
          desc: 'Herhangi bir Devnet veya Mainnet işlem imzasını yapıştırıp gerçek byte’ları RPC üzerinden denetleyin.',
          tag: 'Canlı RPC',
        },
        {
          num: '05',
          title: 'IDL & PR Studio',
          desc: 'Tarayıcıda Codama sRFC 39 JSON AST düzenleyin ve gerçek GitHub PR raporunu önizleyin.',
          tag: 'CI Gate',
        },
      ],
    },
    metrics: {
      eyebrow: 'SOLANA DEVNET’TE DOĞRULANDI',
      titleEm: 'Denetlenebilir',
      subtitle:
        '24 otomatik çekirdek test, 5 kör nokta mutasyon probu ve Solana Devnet’te canlı yayında olan gerçek Anchor kontratı ile desteklenir.',
      devnetBtnPrefix: 'Devnet Kontratı · ',
      cols: [
        { title: 'Çekirdek Testler', subtitle: 'Swap, Stake ve RPC çözücüler' },
        { title: 'Mutasyon Probları', subtitle: 'Slippage, alıcı ve imzacı' },
        { title: 'sRFC 41 İndirgeme', subtitle: 'Gürültülü komutlar temizlendi' },
        { title: 'Devnet Anchor', subtitle: 'On-chain CLEAR_SIGNED kanıtı' },
      ],
      ctaEyebrow: 'İNCELEMEYE HAZIR',
      ctaHeading: 'Stüdyoyu açın veya gerçek bir Devnet işlemini canlı denetleyin.',
      ctaAudit: 'Canlı Devnet İşlemi Denetle',
    },
    footer: {
      tagline: '· Solana Clear Signing CI',
      studio: 'Stüdyo',
      lab: 'Mutasyon Lab',
      live: 'Canlı Zincir',
      custom: 'IDL Testi',
    },
  },
};

export function LandingPage({ initialData }: LandingPageProps) {
  const { locale } = useLocale();
  const t = COPY[locale];

  const [heroMode, setHeroMode] = useState<'healthy' | 'blindspot'>('healthy');
  const [activeCard, setActiveCard] = useState<number>(1);
  const [replayKey, setReplayKey] = useState<number>(0);

  const healthyPreset = initialData?.presets.find((p) => p.id === 'swap-pass');
  const blindSpotPreset = initialData?.presets.find((p) => p.id === 'swap-blind-spot');
  const devnet = initialData?.devnet;

  const isHealthy = heroMode === 'healthy';
  const activePreset = isHealthy ? healthyPreset : blindSpotPreset;
  const previewText =
    activePreset?.report.previewLayer.preview?.interpolatedIntent ??
    (isHealthy
      ? 'Swap 100 USDC for at least 0.62 SOL to DbTxNudxvQENY5RCsXSMLjG9xnUkMqHNV3fkhmazoJYf'
      : 'Swap 100 USDC to DbTxNudxvQENY5RCsXSMLjG9xnUkMqHNV3fkhmazoJYf');

  const blindSpotFinding = blindSpotPreset?.report.mutations.findings.find(
    (f) => f.status === 'BLIND_SPOT',
  );

  const cycleCard = (dir: -1 | 1) => {
    setActiveCard((prev) => (prev + dir + STUDIO_TABS.length) % STUDIO_TABS.length);
  };

  return (
    <div className="min-h-screen bg-[#060608] text-[#F5F5F7] relative overflow-x-clip flex flex-col">
      {/* Noir Spotlight Preloader */}
      <SpotlightPreloader key={replayKey} forceOpen={replayKey > 0} />

      {/* Fixed 3-Piece Editorial Navbar + Top-Right TR/EN Toggle */}
      <motion.header
        initial={{ opacity: 0, y: -14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
        className="fixed top-5 inset-x-0 z-50 px-4 sm:px-8 pointer-events-none"
      >
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
          <Link
            href="/"
            className="pointer-events-auto inline-flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-white/92 backdrop-blur-xl text-[#0A0A0D] shadow-[0_10px_30px_-10px_rgba(0,0,0,0.35)] border border-black/[0.06] hover:bg-white transition-colors"
          >
            <span className="w-2.5 h-2.5 rounded-full bg-[#30D158]" />
            <span className="font-display font-bold tracking-[-0.03em] text-base">
              IntentDiff
            </span>
          </Link>

          <motion.nav
            initial={{ scaleX: 0.65, opacity: 0 }}
            animate={{ scaleX: 1, opacity: 1 }}
            transition={{ duration: 0.85, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
            aria-label="Primary"
            className="pointer-events-auto hidden md:flex items-center gap-1 px-3 py-2 rounded-xl bg-white/92 backdrop-blur-xl text-[#1D1D1F] shadow-[0_10px_30px_-10px_rgba(0,0,0,0.3)] border border-black/[0.06] font-sans text-sm font-medium origin-center"
          >
            <a
              href="#how-it-works"
              className="px-3.5 py-1.5 rounded-lg hover:bg-black/[0.06] transition-colors"
            >
              {t.nav.steps}
            </a>
            <a
              href="#live-diff"
              className="px-3.5 py-1.5 rounded-lg hover:bg-black/[0.06] transition-colors"
            >
              {t.nav.live}
            </a>
            <a
              href="#engines"
              className="px-3.5 py-1.5 rounded-lg hover:bg-black/[0.06] transition-colors"
            >
              {t.nav.studio}
            </a>
            <a
              href="#metrics"
              className="px-3.5 py-1.5 rounded-lg hover:bg-black/[0.06] transition-colors"
            >
              {t.nav.proof}
            </a>
          </motion.nav>

          <div className="flex items-center gap-2">
            <LanguageToggle variant="landing" />
            <Link
              href="/studio"
              className="pointer-events-auto inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0A0A0D] text-white font-sans text-sm font-semibold shadow-[0_12px_30px_-10px_rgba(0,0,0,0.55)] border border-white/15 hover:bg-[#1C1C22] transition-colors"
            >
              <span>{t.nav.launch}</span>
              <ArrowUpRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </motion.header>

      <main className="flex-1">
        {/* ================================================================
            HERO · PLAIN-ENGLISH / TURKISH PITCH (Fluted Glass WebGL)
        ================================================================ */}
        <section className="relative min-h-[94vh] w-full flex flex-col items-center justify-center overflow-hidden px-4 sm:px-6 pt-28 pb-20">
          <FlutedGlassCanvas alertMode={!isHealthy} />

          <div className="relative z-10 max-w-4xl mx-auto text-center space-y-6">
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
              className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/70 backdrop-blur-md border border-black/10 text-[#111114] font-mono text-xs font-medium"
            >
              <span className="w-2 h-2 rounded-full bg-[#16A34A]" />
              <span>{t.hero.badge}</span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 24, filter: 'blur(14px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              transition={{ duration: 1.0, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
              className="font-serif text-[56px] sm:text-[86px] lg:text-[108px] leading-[0.94] tracking-[-0.03em] text-[#0A0A0D]"
            >
              <span className="block">
                {t.hero.line1a} <em className="italic font-normal">{t.hero.line1b}</em>
              </span>
              <span className="block mt-1">
                <em className="italic font-normal">{t.hero.line2a}</em> {t.hero.line2b}
              </span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="font-sans text-base sm:text-lg text-[#141418]/90 max-w-2xl mx-auto leading-relaxed font-medium"
            >
              {t.hero.pitch}
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.34, ease: [0.16, 1, 0.3, 1] }}
              className="flex flex-wrap items-center justify-center gap-3.5 pt-1"
            >
              <Link
                href="/studio"
                className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl bg-[#0A0A0D] text-white font-sans text-base font-semibold shadow-[0_18px_40px_-14px_rgba(0,0,0,0.6)] hover:bg-[#1C1C22] transition-all hover:-translate-y-0.5"
              >
                <span>{t.hero.ctaPrimary}</span>
                <ArrowUpRight className="w-4 h-4" />
              </Link>
              <a
                href="#how-it-works"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-white/80 backdrop-blur-md text-[#0A0A0D] border border-black/12 font-sans text-base font-semibold hover:bg-white transition-all hover:-translate-y-0.5"
              >
                <span>{t.hero.ctaSecondary}</span>
                <ArrowDown className="w-4 h-4" />
              </a>
            </motion.div>

            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.65, delay: 0.46 }}
              className="pt-3 flex flex-wrap items-center justify-center gap-3"
            >
              <div className="inline-flex items-center gap-1 p-1 rounded-full bg-black/15 backdrop-blur-md border border-black/10">
                <button
                  type="button"
                  onClick={() => setHeroMode('healthy')}
                  className={`px-4 py-1.5 rounded-full font-mono text-xs transition-all cursor-pointer ${
                    isHealthy
                      ? 'bg-[#0A0A0D] text-white shadow'
                      : 'text-[#141418]/85 hover:text-[#0A0A0D]'
                  }`}
                >
                  {t.hero.healthy}
                </button>
                <button
                  type="button"
                  onClick={() => setHeroMode('blindspot')}
                  className={`px-4 py-1.5 rounded-full font-mono text-xs transition-all cursor-pointer ${
                    !isHealthy
                      ? 'bg-[#0A0A0D] text-white shadow'
                      : 'text-[#141418]/85 hover:text-[#0A0A0D]'
                  }`}
                >
                  {t.hero.blindspot}
                </button>
              </div>

              <button
                type="button"
                onClick={() => setReplayKey((k) => k + 1)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white/60 hover:bg-white/85 backdrop-blur-md border border-black/10 font-mono text-xs font-medium text-[#141418] cursor-pointer transition-colors"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                {t.hero.replay}
              </button>
            </motion.div>
          </div>
        </section>

        {/* STEPPED CURTAIN: FLUTED GLASS -> OBSIDIAN */}
        <SteppedCurtain
          topBg={isHealthy ? '#C7C3ED' : '#E77B4F'}
          bottomBg="#060608"
          barColor={isHealthy ? '#D3CFF4' : '#EE9168'}
        />

        {/* ================================================================
            SECTION 1 · STEP-BY-STEP WALKTHROUGH (Concrete 4-Step Story)
        ================================================================ */}
        <section
          id="how-it-works"
          className="relative bg-[#060608] text-white pt-20 sm:pt-28 pb-12 px-4 sm:px-8"
        >
          <ScrollExpandMedia
            compact
            initialWidthPct={86}
            badge={t.walkthrough.badge}
            title={t.walkthrough.title}
            subtitle={t.walkthrough.subtitle}
            mediaContent={
              <div className="p-5 sm:p-8 bg-[#0A0B10] space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {t.walkthrough.steps.map((item, idx) => {
                    const Icon = STEP_ICONS[idx];
                    const tone = STEP_TONES[idx];
                    const badgeTone =
                      tone === 'pass'
                        ? 'bg-[#30D158]/15 border-[#30D158]/35 text-[#30D158]'
                        : tone === 'alert'
                          ? 'bg-[#FF453A]/15 border-[#FF453A]/40 text-[#FF8A80]'
                          : tone === 'indigo'
                            ? 'bg-[#D3CFF4]/12 border-[#D3CFF4]/30 text-[#D3CFF4]'
                            : 'bg-white/[0.06] border-white/15 text-[#E5E5EA]';

                    return (
                      <div
                        key={item.step}
                        className="rounded-2xl bg-[#11121A] border border-white/10 p-5 sm:p-6 flex flex-col justify-between gap-4"
                      >
                        <div className="space-y-3.5">
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`inline-flex items-center gap-2 font-mono text-xs font-semibold px-3 py-1 rounded-full border ${badgeTone}`}
                            >
                              <Icon className="w-4 h-4" />
                              {item.step}
                            </span>
                          </div>

                          <h3 className="font-serif text-[32px] sm:text-[36px] leading-[1.08] text-white">
                            {item.title}
                          </h3>

                          <p className="font-sans text-base text-[#E5E5EA] leading-relaxed">
                            {item.summary}
                          </p>

                          <p className="font-sans text-sm text-[#A1A1A6] leading-relaxed">
                            {item.why}
                          </p>
                        </div>

                        <div className="rounded-xl bg-black/55 border border-white/[0.08] px-4 py-3.5 font-mono text-xs space-y-1.5">
                          <div className="text-xs uppercase tracking-[0.12em] text-[#8E8E93]">
                            {item.exampleLabel}
                          </div>
                          <div
                            className={`text-sm font-medium ${
                              tone === 'alert'
                                ? 'text-[#FF8A80]'
                                : tone === 'pass'
                                  ? 'text-[#30D158]'
                                  : 'text-white'
                            }`}
                          >
                            {item.exampleValue}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            }
          />
        </section>

        {/* ================================================================
            SECTION 2 · SEE IT CATCH A REAL BUG LIVE (3D ContainerScroll)
        ================================================================ */}
        <section id="live-diff" className="relative bg-[#060608] text-white pt-6 pb-10 px-4 sm:px-8">
          <ContainerScroll
            titleComponent={
              <div className="space-y-4">
                <div className="font-mono text-xs uppercase tracking-[0.18em] text-[#D3CFF4]">
                  {t.liveGate.eyebrow}
                </div>
                <h2 className="font-serif text-[44px] sm:text-[66px] leading-[1.0] tracking-[-0.03em] text-white">
                  {t.liveGate.titleLead}{' '}
                  <em className="italic font-normal text-[#D3CFF4]">{t.liveGate.titleEm}</em>
                </h2>
                <p className="font-sans text-sm sm:text-base text-[#A1A1A6] max-w-2xl mx-auto">
                  {t.liveGate.subtitlePrefix}
                  <strong className="text-white font-semibold">
                    {t.liveGate.subtitleHighlight}
                  </strong>
                  {t.liveGate.subtitleMid}
                  {t.liveGate.subtitleEnd}
                </p>

                <div className="inline-flex p-1 rounded-xl bg-white/[0.06] border border-white/10">
                  <button
                    type="button"
                    onClick={() => setHeroMode('healthy')}
                    className={`px-4 py-2 rounded-lg font-mono text-xs font-semibold transition-all cursor-pointer ${
                      isHealthy ? 'bg-white text-[#0A0A0D] shadow' : 'text-[#A1A1A6] hover:text-white'
                    }`}
                  >
                    {t.liveGate.healthyBtn}
                  </button>
                  <button
                    type="button"
                    onClick={() => setHeroMode('blindspot')}
                    className={`px-4 py-2 rounded-lg font-mono text-xs font-semibold transition-all cursor-pointer ${
                      !isHealthy
                        ? 'bg-[#FF453A] text-white shadow'
                        : 'text-[#A1A1A6] hover:text-white'
                    }`}
                  >
                    {t.liveGate.blindspotBtn}
                  </button>
                </div>
              </div>
            }
          >
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 p-4 sm:p-6 bg-[#0A0A0D] text-white h-full">
              {/* Left: Wallet Preview */}
              <div className="lg:col-span-6 rounded-2xl bg-[#121218] border border-white/10 p-5 sm:p-6 flex flex-col justify-between gap-5">
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-[#A1A1A6]">
                      <Lock className="w-3.5 h-3.5" />
                      {t.liveGate.walletHeader}
                    </span>
                    <span
                      className={`font-mono text-xs font-semibold px-3 py-1 rounded-full ${
                        isHealthy
                          ? 'bg-[#30D158]/15 text-[#30D158] border border-[#30D158]/35'
                          : 'bg-[#FF453A]/15 text-[#FF453A] border border-[#FF453A]/45'
                      }`}
                    >
                      {isHealthy ? t.liveGate.passBadge : t.liveGate.failBadge}
                    </span>
                  </div>

                  <AnimatePresence mode="wait">
                    <motion.div
                      key={heroMode}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.2 }}
                      className="space-y-4"
                    >
                      <p className="font-serif text-2xl sm:text-[28px] text-white leading-snug break-words">
                        {previewText}
                      </p>

                      <div className="rounded-xl bg-black/50 border border-white/[0.08] divide-y divide-white/[0.07] text-xs font-mono">
                        <div className="px-4 py-2.5 flex items-center justify-between">
                          <span className="text-[#A1A1A6]">{t.liveGate.row1Label}</span>
                          <span className="text-white font-semibold">100 USDC → min 0.62 SOL</span>
                        </div>
                        <div className="px-4 py-2.5 flex items-center justify-between">
                          <span className="text-[#A1A1A6]">{t.liveGate.row2Label}</span>
                          <span
                            className={
                              isHealthy
                                ? 'text-[#30D158] font-semibold'
                                : 'text-[#FF453A] font-semibold'
                            }
                          >
                            {isHealthy ? t.liveGate.row2Pass : t.liveGate.row2Fail}
                          </span>
                        </div>
                        <div className="px-4 py-2.5 flex items-center justify-between">
                          <span className="text-[#A1A1A6]">{t.liveGate.row3Label}</span>
                          <span
                            className={
                              isHealthy
                                ? 'text-white font-semibold'
                                : 'text-[#FF453A] font-semibold'
                            }
                          >
                            {isHealthy ? t.liveGate.row3Pass : t.liveGate.row3Fail}
                          </span>
                        </div>
                      </div>

                      {isHealthy ? (
                        <div className="rounded-xl bg-[#30D158]/12 border border-[#30D158]/30 px-4 py-2.5 flex items-center gap-2.5 text-xs text-[#B8F5C8]">
                          <CheckCircle2 className="w-4 h-4 text-[#30D158] shrink-0" />
                          <span>{t.liveGate.passNote}</span>
                        </div>
                      ) : (
                        <div className="rounded-xl bg-[#FF453A]/14 border border-[#FF453A]/45 px-4 py-2.5 flex items-start gap-2.5 text-xs text-[#FFD0CD]">
                          <AlertOctagon className="w-4 h-4 text-[#FF453A] shrink-0 mt-0.5" />
                          <span>
                            {locale === 'tr'
                              ? t.liveGate.failFallback
                              : (blindSpotFinding?.explanation ?? t.liveGate.failFallback)}
                          </span>
                        </div>
                      )}
                    </motion.div>
                  </AnimatePresence>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <Link
                    href="/studio"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white text-[#0A0A0D] font-sans text-xs font-semibold hover:bg-white/90 transition-colors"
                  >
                    <span>{t.liveGate.openStudio}</span>
                    <ArrowUpRight className="w-4 h-4" />
                  </Link>
                  <Link
                    href="/studio?tab=lab"
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/[0.08] border border-white/15 text-white font-sans text-xs font-semibold hover:bg-white/[0.14] transition-colors"
                  >
                    <span>{t.liveGate.tryLab}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>

              {/* Right: CI Output */}
              <div className="lg:col-span-6 rounded-2xl bg-[#101016] border border-white/10 overflow-hidden flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10 bg-white/[0.03]">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#FF5F56]" />
                      <span className="w-2.5 h-2.5 rounded-full bg-[#FFBD2E]" />
                      <span className="w-2.5 h-2.5 rounded-full bg-[#27C93F]" />
                    </div>
                    <span className="inline-flex items-center gap-1.5 font-mono text-xs text-[#A1A1A6]">
                      <Terminal className="w-3.5 h-3.5" />
                      GitHub Actions · intentdiff-gate
                    </span>
                    <span
                      className={`font-mono text-xs px-3 py-0.5 rounded-full ${
                        isHealthy
                          ? 'bg-[#30D158]/15 text-[#30D158]'
                          : 'bg-[#FF453A]/15 text-[#FF453A]'
                      }`}
                    >
                      {isHealthy ? 'EXIT 0' : 'EXIT 1'}
                    </span>
                  </div>

                  <div className="p-5 font-mono text-xs space-y-4">
                    <div className="text-[#A1A1A6]">$ npm run verify:signing -- --mutate</div>

                    <div className="rounded-xl border border-white/10 overflow-hidden">
                      <div className="grid grid-cols-3 bg-white/[0.04] px-4 py-2.5 text-xs uppercase text-[#8E8E93]">
                        <span>{t.liveGate.layerCol}</span>
                        <span>{t.liveGate.statusCol}</span>
                        <span>{t.liveGate.detailCol}</span>
                      </div>
                      <div className="divide-y divide-white/[0.07]">
                        <div className="grid grid-cols-3 px-4 py-3">
                          <span>01 Message</span>
                          <span className="text-[#30D158]">PASS</span>
                          <span className="text-[#A1A1A6]">{t.liveGate.msgDetail}</span>
                        </div>
                        <div className="grid grid-cols-3 px-4 py-3">
                          <span>02 Preview</span>
                          <span className={isHealthy ? 'text-[#30D158]' : 'text-[#FF453A]'}>
                            {isHealthy ? 'PASS' : 'FAIL'}
                          </span>
                          <span className={isHealthy ? 'text-[#A1A1A6]' : 'text-[#FFD0CD]'}>
                            {isHealthy ? t.liveGate.prevPassDetail : t.liveGate.prevFailDetail}
                          </span>
                        </div>
                        <div className="grid grid-cols-3 px-4 py-3">
                          <span>03 Mutate</span>
                          <span className={isHealthy ? 'text-[#30D158]' : 'text-[#FF453A]'}>
                            {isHealthy ? t.liveGate.mutPassStatus : 'BLIND_SPOT'}
                          </span>
                          <span className={isHealthy ? 'text-[#A1A1A6]' : 'text-[#FFD0CD]'}>
                            {isHealthy ? t.liveGate.mutPassDetail : t.liveGate.mutFailDetail}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="pt-1 text-xs text-[#A1A1A6] flex flex-wrap items-center justify-between gap-2">
                      <a
                        href={
                          devnet?.explorerUrl ??
                          'https://explorer.solana.com/address/A1s6upNL9nMgTxYTUhUzJWvXQ3dvybDBqG4xEisTxsP7?cluster=devnet'
                        }
                        target="_blank"
                        rel="noreferrer"
                        className="text-white underline decoration-white/30 hover:decoration-white"
                      >
                        Devnet:{' '}
                        {truncateAddress(
                          devnet?.programId ?? 'A1s6upNL9nMgTxYTUhUzJWvXQ3dvybDBqG4xEisTxsP7',
                          6,
                          5,
                        )}
                      </a>
                      {devnet?.sampleSwapSignature && (
                        <Link
                          href="/studio?tab=live"
                          className="text-[#30D158] underline decoration-[#30D158]/40 hover:decoration-[#30D158]"
                        >
                          {t.liveGate.liveSwapProof}
                        </Link>
                      )}
                    </div>
                  </div>
                </div>

                <div className="px-5 py-3.5 border-t border-white/10 bg-white/[0.02] flex items-center justify-between text-xs">
                  <span className="font-mono text-[#8E8E93]">@solana/kit · Codama sRFC 39</span>
                  <Link
                    href="/studio?tab=custom"
                    className="font-sans font-medium text-white hover:text-[#30D158] transition-colors inline-flex items-center gap-1"
                  >
                    {t.liveGate.testCustomIdl}
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          </ContainerScroll>
        </section>

        {/* ================================================================
            SECTION 3 · EXPLORE ALL 5 STUDIO WORKBENCHES (Midnight Navy Deck)
        ================================================================ */}
        <section
          id="engines"
          className="relative bg-[#07141E] text-white py-24 sm:py-28 px-4 sm:px-8 overflow-hidden border-t border-white/[0.06]"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[380px] rounded-full bg-sky-500/12 blur-[140px]"
          />

          <div className="relative z-10 max-w-6xl mx-auto">
            <Reveal className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-10">
              <div className="space-y-2">
                <div className="font-mono text-xs uppercase tracking-[0.18em] text-[#7DD3FC]">
                  {t.studioSection.eyebrow}
                </div>
                <h2 className="font-serif text-[44px] sm:text-[64px] leading-[1.0] tracking-[-0.025em] text-white">
                  {t.studioSection.titleLead}{' '}
                  <em className="italic font-normal">{t.studioSection.titleEm}</em>
                </h2>
                <p className="font-sans text-sm text-[#9BB0C1] max-w-lg">
                  {t.studioSection.subtitle}
                </p>
              </div>

              <div className="flex items-center gap-2.5 self-start sm:self-end">
                <button
                  type="button"
                  onClick={() => cycleCard(-1)}
                  aria-label="Previous tool"
                  className="w-10 h-10 rounded-full bg-white/[0.08] border border-white/15 flex items-center justify-center text-white hover:bg-white/[0.16] cursor-pointer transition-colors"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => cycleCard(1)}
                  aria-label="Next tool"
                  className="w-10 h-10 rounded-full bg-white/[0.08] border border-white/15 flex items-center justify-center text-white hover:bg-white/[0.16] cursor-pointer transition-colors"
                >
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </Reveal>

            <div
              style={{ perspective: 1400 }}
              className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4 items-stretch"
            >
              {t.studioSection.tools.map((card, idx) => {
                const isActive = activeCard === idx;
                const offset = idx - activeCard;
                const rotateY = Math.max(-18, Math.min(18, offset * -8));
                const translateY = Math.abs(offset) * 14;
                const tab = STUDIO_TABS[idx];

                return (
                  <motion.div
                    key={card.num}
                    onMouseEnter={() => setActiveCard(idx)}
                    animate={{
                      rotateY,
                      y: translateY,
                      scale: isActive ? 1.04 : 0.96,
                      opacity: Math.max(0.72, 1 - Math.abs(offset) * 0.1),
                    }}
                    transition={{ type: 'spring', stiffness: 250, damping: 24 }}
                    style={{ transformStyle: 'preserve-3d' }}
                    className="h-full"
                  >
                    <Link
                      href={`/studio?tab=${tab}`}
                      className={`group h-full min-h-[265px] rounded-2xl p-5 flex flex-col justify-between border transition-colors ${
                        isActive
                          ? 'bg-[#0C1E2D]/95 border-white/30 shadow-[0_32px_70px_-20px_rgba(0,0,0,0.9)]'
                          : 'bg-[#081722]/80 border-white/[0.08] hover:border-white/20'
                      }`}
                    >
                      <div className="space-y-3.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-xs text-[#9BB0C1]">• {card.num}</span>
                          <span className="font-mono text-xs uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-white/[0.06] border border-white/10 text-[#E2E8F0]">
                            {card.tag}
                          </span>
                        </div>

                        <h3 className="font-serif text-[28px] leading-[1.1] text-white tracking-[-0.015em]">
                          {card.title}
                        </h3>

                        <p className="font-sans text-sm text-[#B8C7D4] leading-relaxed">
                          {card.desc}
                        </p>
                      </div>

                      <div className="pt-4 mt-4 border-t border-white/[0.08] flex items-center justify-between font-sans text-sm font-medium text-white/95 group-hover:text-white">
                        <span>{t.studioSection.openTool}</span>
                        <ArrowUpRight className="w-4 h-4 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                      </div>
                    </Link>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ================================================================
            SECTION 4 · REAL ON-CHAIN & TEST PROOF (Jury Receipts)
        ================================================================ */}
        <section
          id="metrics"
          className="relative bg-[#060608] text-white py-24 sm:py-28 px-4 sm:px-8 border-t border-white/[0.06]"
        >
          <div className="max-w-6xl mx-auto space-y-14">
            <Reveal className="flex flex-col md:flex-row md:items-end justify-between gap-6">
              <div className="space-y-2">
                <div className="font-mono text-xs uppercase tracking-[0.18em] text-[#D3CFF4]">
                  {t.metrics.eyebrow}
                </div>
                <h2 className="font-serif text-[52px] sm:text-[78px] leading-[0.94] tracking-[-0.03em] text-white">
                  <CountUpNumber target={100} suffix="%" />{' '}
                  <em className="italic font-normal">{t.metrics.titleEm}</em>
                </h2>
                <p className="font-sans text-sm text-[#A1A1A6] max-w-lg">{t.metrics.subtitle}</p>
              </div>

              <a
                href={
                  devnet?.explorerUrl ??
                  'https://explorer.solana.com/address/A1s6upNL9nMgTxYTUhUzJWvXQ3dvybDBqG4xEisTxsP7?cluster=devnet'
                }
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-3 px-4 py-2.5 rounded-full bg-white/[0.05] border border-white/12 hover:border-[#30D158]/50 transition-colors self-start md:self-end"
              >
                <ShieldCheck className="w-4 h-4 text-[#30D158]" />
                <span className="font-mono text-xs text-white">
                  {t.metrics.devnetBtnPrefix}
                  {truncateAddress(
                    devnet?.programId ?? 'A1s6upNL9nMgTxYTUhUzJWvXQ3dvybDBqG4xEisTxsP7',
                    6,
                    5,
                  )}
                </span>
                <ArrowUpRight className="w-3.5 h-3.5 text-[#8E8E93]" />
              </a>
            </Reveal>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 items-end pt-2">
              <BarcodeMetricColumn
                numericTarget={24}
                suffix=" / 24"
                title={t.metrics.cols[0].title}
                subtitle={t.metrics.cols[0].subtitle}
                barHeightPx={96}
                delay={0.04}
              />
              <BarcodeMetricColumn
                numericTarget={5}
                suffix=" / 5"
                title={t.metrics.cols[1].title}
                subtitle={t.metrics.cols[1].subtitle}
                barHeightPx={148}
                delay={0.12}
              />
              <BarcodeMetricColumn
                staticValue="5 → 1"
                title={t.metrics.cols[2].title}
                subtitle={t.metrics.cols[2].subtitle}
                barHeightPx={204}
                delay={0.2}
              />
              <BarcodeMetricColumn
                numericTarget={181}
                suffix=" KB"
                title={t.metrics.cols[3].title}
                subtitle={t.metrics.cols[3].subtitle}
                barHeightPx={268}
                delay={0.28}
              />
            </div>

            {/* Clean Closing CTA Bar */}
            <div className="rounded-2xl bg-[#0D0E14] border border-white/10 p-6 sm:p-8 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
              <div className="space-y-2">
                <div className="font-mono text-xs uppercase tracking-[0.16em] text-[#30D158]">
                  {t.metrics.ctaEyebrow}
                </div>
                <h3 className="font-serif text-3xl sm:text-4xl text-white">
                  {t.metrics.ctaHeading}
                </h3>
              </div>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <Link
                  href="/studio"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white text-[#0A0A0D] font-sans text-base font-semibold hover:bg-white/90 transition-colors"
                >
                  <span>{t.nav.launch}</span>
                  <ArrowUpRight className="w-4 h-4" />
                </Link>
                <Link
                  href="/studio?tab=live"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white/[0.06] border border-white/15 text-white font-sans text-base font-semibold hover:bg-white/[0.12] transition-colors"
                >
                  <span>{t.metrics.ctaAudit}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Minimal 1-Row Footer */}
      <footer className="bg-[#060608] text-[#A1A1A6] border-t border-white/10">
        <div className="max-w-6xl mx-auto px-4 sm:px-8 py-7 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm">
          <div className="flex items-center gap-2.5 text-white">
            <span className="w-2 h-2 rounded-full bg-[#30D158]" />
            <span className="font-display font-semibold">IntentDiff Studio</span>
            <span className="text-[#8E8E93]">{t.footer.tagline}</span>
          </div>
          <div className="flex items-center gap-6 font-sans">
            <Link href="/studio" className="hover:text-white transition-colors">
              {t.footer.studio}
            </Link>
            <Link href="/studio?tab=lab" className="hover:text-white transition-colors">
              {t.footer.lab}
            </Link>
            <Link href="/studio?tab=live" className="hover:text-white transition-colors">
              {t.footer.live}
            </Link>
            <Link href="/studio?tab=custom" className="hover:text-white transition-colors">
              {t.footer.custom}
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
