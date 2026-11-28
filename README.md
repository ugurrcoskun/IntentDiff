# IntentDiff

**PR-time Clear Signing conformance, blind-spot mutation testing, sRFC 41 flow collapse, and live Solana chain auditing.**

[![Live App](https://img.shields.io/badge/Live_App-intentdiff--studio.vercel.app-0A0A0D?style=for-the-badge)](https://intentdiff-studio.vercel.app)
[![Solana Devnet](https://img.shields.io/badge/Solana_Devnet-A1s6up...xsP7-14F195?style=for-the-badge&logo=solana&logoColor=black)](https://explorer.solana.com/address/A1s6upNL9nMgTxYTUhUzJWvXQ3dvybDBqG4xEisTxsP7?cluster=devnet)
[![Solana Kit](https://img.shields.io/badge/@solana/kit-8.6.0-9945FF?style=for-the-badge)](https://www.npmjs.com/package/@solana/kit)
[![Codama](https://img.shields.io/badge/@codama/dynamic--instructions-1.0.0-6366F1?style=for-the-badge)](https://www.npmjs.com/package/@codama/dynamic-instructions)
[![Tests](https://img.shields.io/badge/Core_Tests-24%2F24_Passing-16A34A?style=for-the-badge)](#5-quick-start--cli-reference)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue?style=for-the-badge)](LICENSE)

> **When a user signs a Solana transaction, their wallet screen should never hide what the bytes actually do.**
> IntentDiff runs inside CI on every pull request to verify that **User Intent**, **compiled unsigned Solana wire bytes**, and the **Codama sRFC 39 hardware wallet prompt** agree — then deliberately mutates critical fields one by one to prove nothing critical is invisible to the signer.

**Quick Links:**
[Live Landing Page](https://intentdiff-studio.vercel.app) ·
[Interactive Studio](https://intentdiff-studio.vercel.app/studio) ·
[2-Min English Demo Video (`MP4`)](artifacts/intentdiff-demo.mp4) ·
[Devnet Anchor Program](https://explorer.solana.com/address/A1s6upNL9nMgTxYTUhUzJWvXQ3dvybDBqG4xEisTxsP7?cluster=devnet) ·
[Verified Devnet Swap Tx](https://explorer.solana.com/tx/4tiJr5FntvucyreUxjoNj718Fjiq5G9SsoJBeWj5iMBAHSKzWoZfHKcbm4XXqFRtwtjWA57DSNoYEtGEq7kJpuT6?cluster=devnet) ·
[Verified Devnet Stake Guard Tx](https://explorer.solana.com/tx/3gKCgRVBhiLhFJjJsDiFSpYE4sEdX1FZbqzdPHTcAG3p8GDYsWEzpq5WdZuWMF5nRGYWEbgbEvZRyLJZgf6KQGPW?cluster=devnet)

---

### Visual Tour

![IntentDiff Landing Page — Fluted Glass Editorial Hero with TR/EN Switcher](artifacts/screenshots/01-landing-hero.png)

![Signing Inspector — Soft-Mist Apple Liquid Glass & sRFC 39 Hardware Preview](artifacts/screenshots/02-studio-inspector.png)

![Mutation Lab — Live Blind-Spot Detection with iOS Fault Toggles](artifacts/screenshots/03-studio-mutation-lab.png)

> Also available: [Mobile Studio View (`480px`)](artifacts/screenshots/04-studio-mobile.png) · Full bilingual **TR / EN** switcher in the top-right navigation bar.

---

## Table of Contents

1. [The Problem: Why Blind-Signing Bugs Slip Past CI](#1-the-problem-why-blind-signing-bugs-slip-past-ci)
2. [How IntentDiff Works — 3-Layer Verification & Mutation Engine](#2-how-intentdiff-works--3-layer-verification--mutation-engine)
3. [Interactive Studio — All 5 Workbenches](#3-interactive-studio--all-5-workbenches)
4. [Live Solana Devnet Proof (On-Chain Receipts)](#4-live-solana-devnet-proof-on-chain-receipts)
5. [Quick Start & CLI Reference](#5-quick-start--cli-reference)
6. [GitHub Actions CI Gate Integration](#6-github-actions-ci-gate-integration)
7. [Repository Architecture & Tech Stack](#7-repository-architecture--tech-stack)
8. [Security Scope, Standards & Non-Goals](#8-security-scope-standards--non-goals)
9. [License](#9-license)

---

## 1. The Problem: Why Blind-Signing Bugs Slip Past CI

Solana applications already write Rust and TypeScript unit tests to verify that instructions execute on-chain. **Almost nobody tests what the user's hardware wallet actually displays before signing.**

A single silent regression in a transaction builder or Codama Clear Signing IDL can create a catastrophic WYSIWYG ("What You See Is What You Sign") violation while every existing test stays green:

| Failure Mode | What Changes Under the Hood | What Happens on a Hardware Wallet | Caught by Normal Tests? | Caught by IntentDiff? |
| --- | --- | --- | --- | --- |
| **Builder Drift** | User asks for `min 0.62 SOL`, builder compiles `0.60 SOL` | Wallet faithfully shows `0.60 SOL` — disagrees with user intent | Often missed | **YES — Layer 1 (`FAIL`)** |
| **Decimal Drift** | IDL scales lamports with `decimals: 8` instead of `9` | Bytes sign `0.62 SOL`, wallet displays **`6.2 SOL`** (10× error) | **NO** | **YES — Layer 2 (`FAIL`)** |
| **Blind-Spot Omission** | IDL adds `skip: "always"` on `minAmountOut` or `recipient` | Slippage halved (`0.62 → 0.31 SOL`) while wallet text stays identical | **NO** | **YES — Layer 3 (`BLIND_SPOT`)** |
| **Legacy Stake Clock Layout** | Legacy 5-account Stake `Withdraw` includes `SysvarClock` at index 2 | Modern parser mislabels `Clock` sysvar as Withdraw Authority | **NO** | **YES — Guarded (`UNSUPPORTED_STAKE_WITHDRAW_LAYOUT`)** |
| **Hidden Multi-Instruction Drain** | Unplanned `Approve` or `Transfer` hidden beside ComputeBudget + ATA setup | Signer approves boilerplate noise and drains tokens | **NO** | **YES — sRFC 41 (`RISK_DETECTED`)** |

---

## 2. How IntentDiff Works — 3-Layer Verification & Mutation Engine

```mermaid
flowchart LR
    F["Scenario Fixture<br/>(User Intent + Atomic Expectations)"] --> B["Candidate Transaction Builder<br/>(@solana/kit@8.6.0)"]
    F --> I["Independent Expected Values"]
    B --> M["Unsigned Solana Wire Bytes<br/>(Legacy or v0)"]
    M --> D["Wire Decoder & Account Role Guard<br/>(Stake Clock + ALT Checks)"]
    I --> L1["Layer 1: Intent vs. Message"]
    D --> L1
    D --> C["Codama sRFC 39 Renderer<br/>(@codama/dynamic-instructions@1.0.0)"]
    D --> L2["Layer 2: Message vs. Wallet Screen"]
    C --> L2
    U["Layer 3: Single-Field Mutation Probes<br/>(amountIn, minAmountOut, recipient, extraSigner)"] --> B
    L1 --> R["Exit 0 / Exit 1 Gate<br/>CLI · GitHub PR Comment · Studio"]
    L2 --> R
```

### Layer 1 — Intent vs. Compiled Wire Message (`packages/core/src/message.ts`)
- Fixtures pin expected values in **atomic units** (`100000000` atomic USDC, `620000000` lamports) completely independently of the instruction builder and Codama IDL.
- Compiles and decodes unsigned **legacy** and **v0** Solana messages via `@solana/kit@8.6.0`, verifying program ID, discriminator, decoded arguments, recipient, and exact signer set.
- Explicitly rejects unsafe/ambiguous layouts before parsing:
  - Legacy 5-account Solana Stake `Withdraw` containing `SysvarC1ock11111111111111111111111111111111` → `UNSUPPORTED_STAKE_WITHDRAW_LAYOUT`.
  - Unresolved v0 Address Lookup Tables → `UNSUPPORTED_V0_WITH_ALT`.

### Layer 2 — Decoded Wire Message vs. Codama Clear Signing Preview (`packages/core/src/preview.ts`)
- Feeds the exact compiled instruction bytes into **`getInstructionDisplay`** from `@codama/dynamic-instructions@1.0.0` (implementing **Solana sRFC 39**).
- Compares structured per-role display fields (never brittle substring matching, so swapped sender/recipient roles are always caught).
- Runs **independently** of Layer 1 so PR authors can immediately distinguish a *builder bug* from an *IDL metadata bug*.

### Layer 3 — Single-Field Blind-Spot Mutation Testing (`packages/core/src/mutate.ts`)
- Re-runs the transaction builder while mutating **one critical field at a time**:
  - `swap.exactIn`: `amountIn` (`100 → 1000 USDC`), `minAmountOut` (`0.62 → 0.31 SOL`), `recipient` (alternate address)
  - `stake.withdraw`: `amount` (`1.5 → 15 SOL`), `recipient` (alternate address)
  - Adversarial probe: `extraSigner` injection (`remainingAccounts`)
- Checks two invariants per probe:
  1. **Did the compiled wire bytes change?** (If not, the builder ignored the input → `UNVERIFIABLE`.)
  2. **Did the targeted Codama wallet display field visibly change with it?** (If bytes changed while the rendered prompt stayed frozen → **`BLIND_SPOT`**, blocking the PR with exit code `1`.)

### Multi-Instruction Flow Collapse (`packages/core/src/srfc41-flow.ts`)
- Models **Solana sRFC 41** user-intent collapsing: takes a realistic 5-instruction swap (`ComputeBudget::SetComputeUnitLimit`, `ComputeBudget::SetComputeUnitPrice`, `AssociatedToken::CreateIdempotent`, `IntentDiffSwap::SwapExactIn`, `Token::CloseAccount`) and collapses scaffolding into **1 clear net user intent** (`Spend -100 USDC · Receive ≥ +0.62 SOL`).
- Immediately halts with `RISK_DETECTED` if any undeclared `Approve` or unauthorized `Transfer` is mixed into the flow.

---

## 3. Interactive Studio — All 5 Workbenches

Open **[intentdiff-studio.vercel.app/studio](https://intentdiff-studio.vercel.app/studio)** (zero wallet connection required; includes live **TR / EN** switcher):

| # | Workbench | URL | What You Can Test |
| --- | --- | --- | --- |
| **01** | **Signing Inspector** | `/studio` | Inspect all 5 built-in scenarios across User Intent, decoded Solana wire bytes, hex dump, hardware wallet mock (`sRFC 39`), and slide-over GitHub PR Markdown report. |
| **02** | **Mutation Lab** | `/studio?tab=lab` | Flip interactive iOS fault toggles (`Cut min output by 50%`, `Hide field with skip: "always"`, `Redirect recipient`, `Corrupt decimals 9→8`, `Inject extra signer`) and watch live byte diffs vs. frozen hardware prompts. |
| **03** | **sRFC 41 Flow** | `/studio?tab=srfc41` | Inspect a 5-instruction swap collapsing cleanly into 1 net user intent, then toggle **Simulate Hidden Risk** (`Hidden Approve` / `Hidden Transfer`) to watch leakage detection halt collapse. |
| **04** | **Live Chain Auditor** | `/studio?tab=live` | Paste **any Solana Devnet or Mainnet transaction signature**, fetch finalized wire bytes over JSON-RPC, guard legacy Stake Clock layouts & ALTs, and render live Codama `sRFC 39` previews. |
| **05** | **IDL & PR Studio** | `/studio?tab=custom` | Edit any Codama `sRFC 39` JSON AST and fixture directly in the browser, inject faults, execute the full 3-layer engine, and copy the rendered GitHub PR Markdown report. |

### Built-In Demo Presets Matrix

| Preset | Layer 1 (Message) | Layer 2 (Preview) | Layer 3 (Mutations) | Verdict & Exit |
| --- | --- | --- | --- | --- |
| **Healthy Swap** (`100 USDC → min 0.62 SOL`) | `PASS` | `PASS` | `3/3 VISIBLE` | **`PASS` · Exit `0`** |
| **Builder Slippage Bug** (`Intent 0.62 → Msg 0.60 SOL`) | `FAIL` | `PASS` | `3/3 VISIBLE` | **`FAIL` · Exit `1`** |
| **IDL Decimals Drift** (`Msg 0.62 → Preview 6.2 SOL`) | `PASS` | `FAIL` | `3/3 VISIBLE` | **`FAIL` · Exit `1`** |
| **Hidden Slippage Blind Spot** (`minAmountOut` skipped) | `PASS` | `FAIL` | **`BLIND_SPOT`** | **`FAIL` · Exit `1`** |
| **Legacy Stake Withdraw** (Clock sysvar + extra signer) | `UNVERIFIABLE` | `UNVERIFIABLE` | Guarded | **`UNSUPPORTED_STAKE_WITHDRAW_LAYOUT` · Exit `1`** |

---

## 4. Live Solana Devnet Proof (On-Chain Receipts)

IntentDiff includes a real Rust **Anchor** program (`programs/intentdiff-swap`) deployed and verified on **Solana Devnet** — not a mock:

- **Devnet Program ID:** [`A1s6upNL9nMgTxYTUhUzJWvXQ3dvybDBqG4xEisTxsP7`](https://explorer.solana.com/address/A1s6upNL9nMgTxYTUhUzJWvXQ3dvybDBqG4xEisTxsP7?cluster=devnet) (`181,776 bytes`, Slot `526976222`)
- **Deploy Transaction:** [`47ZUpPcNh8dtT56WBMJiH3j2f9ThePummJ1H8jXWCWwM5BRcjApHyL4vjRxTpndjcLipwhhmzxCTvSyb3758SjSY`](https://explorer.solana.com/tx/47ZUpPcNh8dtT56WBMJiH3j2f9ThePummJ1H8jXWCWwM5BRcjApHyL4vjRxTpndjcLipwhhmzxCTvSyb3758SjSY?cluster=devnet)
- **Live Verified `swap_exact_in` (`CLEAR_SIGNED`):** [`4tiJr5FntvucyreUxjoNj718Fjiq5G9SsoJBeWj5iMBAHSKzWoZfHKcbm4XXqFRtwtjWA57DSNoYEtGEq7kJpuT6`](https://explorer.solana.com/tx/4tiJr5FntvucyreUxjoNj718Fjiq5G9SsoJBeWj5iMBAHSKzWoZfHKcbm4XXqFRtwtjWA57DSNoYEtGEq7kJpuT6?cluster=devnet)
- **Live Verified Legacy Stake Withdraw (`GUARDED_WARNING`):** [`3gKCgRVBhiLhFJjJsDiFSpYE4sEdX1FZbqzdPHTcAG3p8GDYsWEzpq5WdZuWMF5nRGYWEbgbEvZRyLJZgf6KQGPW`](https://explorer.solana.com/tx/3gKCgRVBhiLhFJjJsDiFSpYE4sEdX1FZbqzdPHTcAG3p8GDYsWEzpq5WdZuWMF5nRGYWEbgbEvZRyLJZgf6KQGPW?cluster=devnet)
  - Clear-Signs `IX #0` (`Deactivate`) live via `@codama/dynamic-instructions@1.0.0` and automatically guards `IX #1` (`UNSUPPORTED_STAKE_WITHDRAW_LAYOUT`) so legacy `SysvarClock` is never mislabeled as Withdraw Authority.

Reproduce both on-chain audits directly from the terminal:

```bash
# Audit our live Devnet Swap (returns CLEAR_SIGNED)
npx tsx packages/core/src/cli.ts --tx 4tiJr5FntvucyreUxjoNj718Fjiq5G9SsoJBeWj5iMBAHSKzWoZfHKcbm4XXqFRtwtjWA57DSNoYEtGEq7kJpuT6 --cluster devnet

# Audit a real Devnet Stake Clock-layout transaction (returns GUARDED_WARNING)
npx tsx packages/core/src/cli.ts --tx 3gKCgRVBhiLhFJjJsDiFSpYE4sEdX1FZbqzdPHTcAG3p8GDYsWEzpq5WdZuWMF5nRGYWEbgbEvZRyLJZgf6KQGPW --cluster devnet
```

---

## 5. Quick Start & CLI Reference

### Prerequisites
- **Node.js `24.13.0`** (`.nvmrc` included) & **npm `11.x`**

### Run Locally

```bash
git clone https://github.com/ugurrcoskun/IntentDiff.git
cd IntentDiff
npm ci
npm run dev:web
```

Open **[http://127.0.0.1:3000](http://127.0.0.1:3000)** for the step-by-step landing page (with top-right **TR / EN** switcher), then click **Launch Studio** (or visit `/studio`).

### Verification & Test Commands

```bash
npm run typecheck         # Type-check @intentdiff/core and @intentdiff/web (0 errors)
npm test                  # Run all 24 core conformance & mutation tests
npm run verify:signing    # Run baseline swap + stake conformance gate with --mutate
npm run build             # Build core library + production Next.js bundle
```

### CLI Options & Exit Codes

```bash
# Generate a GitHub PR Markdown report
npm run verify:signing -- --format markdown --out out/pr-comment.md

# Run a single fixture with JSON output and blind-spot mutation probes
npx tsx packages/core/src/cli.ts fixtures/swap-usdc-sol.json --check --mutate --format json

# Run all 5 Studio demo presets (includes intentional regressions -> exit 1)
npx tsx packages/core/src/cli.ts --preset all --format markdown
```

| Exit Code | Meaning |
| --- | --- |
| **`0`** | Every selected layer (`Message`, `Preview`, `Mutations`) passed with zero blind spots. |
| **`1`** | A conformance mismatch, blind spot, or guarded/unverifiable layout was detected (blocks PR merge). |
| **`2`** | Invalid CLI arguments, malformed fixture/IDL JSON, or runtime error. |

---

## 6. GitHub Actions CI Gate Integration

IntentDiff ships with a ready-to-use composite action ([`action.yml`](action.yml)) and two-job least-privilege workflow ([`.github/workflows/clear-signing.yml`](.github/workflows/clear-signing.yml)):

```yaml
name: Clear Signing Gate
on: [pull_request]

jobs:
  clear-signing:
    runs-on: ubuntu-latest
    permissions:
      contents: read
    steps:
      - uses: actions/checkout@v4
      - uses: ugurrcoskun/IntentDiff@main
        with:
          fixture: fixtures/swap-usdc-sol.json
          format: markdown
          output-file: out/clear-signing-report.md
```

- **Least-privilege security:** Verification runs with `contents: read` only; PR comment posting runs in a separate downstream job (`pull-requests: write`) using the uploaded Markdown artifact (`<!-- intentdiff-clear-signing -->`).

---

## 7. Repository Architecture & Tech Stack

```text
IntentDiff/
├── apps/web/                     # Next.js 15 + Tailwind v4 + Framer Motion WebGL Studio
│   └── src/
│       ├── app/                  # Landing (/), Studio (/studio), and 4 live API routes
│       ├── components/           # FlutedGlassCanvas, SpotlightPreloader, 5 Studio views
│       └── lib/                  # i18n (TR/EN), validation, formatting, server-core bridge
├── packages/core/                # Zero-browser verification engine, decoders & CLI
│   ├── src/
│   │   ├── builders/             # @solana/kit swap_exact_in & @solana-program/stake builders
│   │   ├── message.ts            # Legacy/v0 wire decoder + Stake Clock & ALT guards
│   │   ├── preview.ts            # Live @codama/dynamic-instructions@1.0.0 renderer
│   │   ├── mutate.ts             # Single-field blind-spot mutation engine
│   │   ├── srfc41-flow.ts        # 5 -> 1 multi-instruction collapser + drain detector
│   │   ├── rpc-inspect.ts        # Live Solana Devnet/Mainnet JSON-RPC transaction auditor
│   │   └── cli.ts                # Terminal / JSON / Markdown PR gate CLI
│   └── tests/                    # 24 automated unit & integration tests
├── programs/intentdiff-swap/     # Rust Anchor program deployed live on Solana Devnet
├── fixtures/                     # Pinned Swap & Stake fixtures + Codama sRFC 39 IDLs
├── artifacts/                    # Devnet deployment manifest & live UI screenshots
├── scripts/                      # Devnet deploy, live swap proof, and demo PR generator
├── action.yml                    # Reusable GitHub Composite Action
└── .github/workflows/            # Pull-request Clear Signing CI gate workflow
```

### Pinned Core Stack
- **Solana Wire & Programs:** `@solana/kit@8.6.0`, `@solana-program/stake@0.11.0`, Rust Anchor (`intentdiff-swap`)
- **Clear Signing Engine:** `@codama/dynamic-instructions@1.0.0`, `codama@1.11.0`
- **Web Studio:** Next.js `15.5`, React `19`, Tailwind CSS `v4`, Framer Motion, Raw WebGL Shaders

---

## 8. Security Scope, Standards & Non-Goals

- **Standards Implemented & Referenced:**
  - [Solana sRFC 39 — Transaction Display / Clear Signing](https://github.com/solana-foundation/SRFCs/discussions/4)
  - [Solana sRFC 41 — Multi-Instruction Flow Collapsing](https://github.com/solana-foundation/SRFCs/discussions/12)
  - [Solana Stake Program Processor Source](https://github.com/solana-program/stake/blob/main/program/src/processor.rs)
- **Scope:** IntentDiff verifies unsigned Solana messages, account layouts, Codama `sRFC 39` display outputs, and single-field mutation sensitivity at PR/CI time and via live JSON-RPC inspection.
- **Explicit Non-Goals:** The Studio hardware wallet panel is an interactive simulation powered by live Codama output — physical hardware firmware rendering, wallet private-key custody, and RPC node attestation remain outside the scope of CI verification.

---

## 9. License

[MIT](LICENSE)
