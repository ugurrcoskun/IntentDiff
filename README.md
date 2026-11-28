# IntentDiff

**Catch Solana Clear Signing regressions before a pull request ships.** IntentDiff runs the candidate transaction builder, decodes its unsigned Solana message, and checks what the pinned Codama renderer displays. It also mutates critical fields one at a time to expose blind spots a user could miss on a hardware wallet screen.

Solana Clear Signing CI · TypeScript · `@solana/kit` · Codama `sRFC 39` / `sRFC 41` · Next.js · MIT

**Live App:** [intentdiff-studio.vercel.app](https://intentdiff-studio.vercel.app) · **Studio:** [intentdiff-studio.vercel.app/studio](https://intentdiff-studio.vercel.app/studio) · **Devnet Program:** [`A1s6up…xsP7`](https://explorer.solana.com/address/A1s6upNL9nMgTxYTUhUzJWvXQ3dvybDBqG4xEisTxsP7?cluster=devnet) · **Live Swap Proof:** [`4tiJr5…puT6`](https://explorer.solana.com/tx/4tiJr5FntvucyreUxjoNj718Fjiq5G9SsoJBeWj5iMBAHSKzWoZfHKcbm4XXqFRtwtjWA57DSNoYEtGEq7kJpuT6?cluster=devnet)

![IntentDiff Landing Page — Fluted Glass Editorial Hero with TR/EN Switcher](artifacts/screenshots/01-landing-hero.png)

![Signing Inspector — Soft-Mist Apple Liquid Glass & sRFC 39 Hardware Preview](artifacts/screenshots/02-studio-inspector.png)

![Mutation Lab — Live Blind-Spot Detection with iOS Fault Toggles](artifacts/screenshots/03-studio-mutation-lab.png)

[Mobile Inspector](artifacts/screenshots/04-studio-mobile.png)

## Run the Studio

Use Node **24.13.0** and npm **11.6.2**.

```bash
npm ci
npm run dev:web
```

Open [localhost:3000](http://127.0.0.1:3000) for the step-by-step landing page (with top-right **TR / EN** switcher), then click **Launch Studio** (or visit [`/studio`](http://127.0.0.1:3000/studio)). Start with the healthy swap and switch to **Builder drift**. The input still asks for at least **0.62 SOL**, the message carries **0.60 SOL**, and Codama accurately renders that lower amount. The message comparison fails and the preview comparison passes.

| Studio view | What you can inspect |
| --- | --- |
| Signing Diff Inspector | Independent intent, decoded instruction and accounts, message hex, and a hardware-wallet-style mock sourced from the actual Codama output. |
| Blind-Spot Lab | Change the minimum output, recipient, or required signer. Toggle a hidden field or drift its display scale, then compare both messages and previews. |
| Flow Collapse | Inspect five local swap instructions and their net intent. Toggle a fixture with an unexpected authorization or transfer and inspect why the reducer flags it. |
| Live Chain Inspector | Fetch any real Solana Devnet or Mainnet transaction by signature over JSON-RPC, decode legacy/v0 wire bytes, guard unsafe Stake layouts & ALTs, and render supported instructions live through Codama. |
| IDL and PR Report | Paste a supported fixture and Codama IDL, run the same checks as the CLI, and copy the generated Markdown report. |

## Run it in CI

```bash
npm run typecheck
npm test
npm run verify:signing
npm run build
```

`verify:signing` gates the healthy swap and stake fixtures. The five Studio presets include deliberate regressions for the demo.

| Preset | Message | Preview | Result |
| --- | --- | --- | --- |
| Healthy swap | `0.62 SOL` minimum | `0.62 SOL` | `PASS`, exit `0` |
| Builder drift | `0.60 SOL` minimum against `0.62 SOL` intent | `0.6 SOL` | Message `FAIL`, preview `PASS`, exit `1` |
| Decimal drift | `0.62 SOL` minimum | `6.2 SOL` | Message `PASS`, preview `FAIL`, exit `1` |
| Hidden minimum output | Mutation changes `0.62` to `0.31 SOL` | Minimum absent in both renders | `BLIND_SPOT`, exit `1` |
| Legacy Stake Withdraw | Clock sysvar shifts the authority account | Legacy layout is guarded. A separate supported-layout probe finds a hidden extra signer. | `UNSUPPORTED_STAKE_WITHDRAW_LAYOUT`, exit `1` |

```bash
npm run verify:signing -- --format markdown --out out/pr-comment.md
npx tsx packages/core/src/cli.ts fixtures/swap-usdc-sol.json --check --mutate --format json
npx tsx packages/core/src/cli.ts --preset all --format markdown
npx tsx packages/core/src/cli.ts --tx 3gKCgRVBhiLhFJjJsDiFSpYE4sEdX1FZbqzdPHTcAG3p8GDYsWEzpq5WdZuWMF5nRGYWEbgbEvZRyLJZgf6KQGPW --cluster devnet
```

> **Live Devnet proof:** Running `--tx` against finalized Devnet transaction `3gKCgRVB…KQGPW` Clear-Signs `IX #0` (`Deactivate 6KCXf7…jrtk`) through `@codama/dynamic-instructions@1.0.0` and automatically blocks `IX #1` as `UNSUPPORTED_STAKE_WITHDRAW_LAYOUT` because its legacy Clock/StakeHistory sysvar layout would otherwise mislabel Clock as Withdraw Authority.

| Exit | Meaning |
| --- | --- |
| `0` | Every selected check passes. |
| `1` | A selected check fails, is unverifiable, or exposes a blind spot. |
| `2` | Invalid CLI input, fixture, or runtime error. |

The GitHub Actions workflow runs on pull requests and manual dispatches. The verification job runs with repository read access. A separate job posts or updates the report on same-repository pull requests. Every run has the job summary, and the generated Markdown is uploaded as an artifact. [Workflow](.github/workflows/clear-signing.yml) · [Composite action](action.yml)

## How it works

```mermaid
flowchart LR
    F["Fixture inputs"] --> B["Candidate instruction builder"]
    F --> I["Independent expected values"]
    B --> M["Unsigned Solana message"]
    M --> D["Decoded instruction and account roles"]
    I --> V["Intent vs. message"]
    D --> V
    D --> C["Codama display renderer"]
    D --> P["Message vs. rendered fields"]
    C --> P
    U["Single-field mutation"] --> B
    V --> R["CLI, PR Markdown, and Studio"]
    P --> R
```

- **Message.** The root fixtures pin amounts in atomic units independently of the builders and IDL. The decoder checks the program, instruction, amount, and recipient. It supports legacy messages and v0 messages with an empty address lookup table list.
- **Preview.** The same decoded instruction goes through `getInstructionDisplay` from `@codama/dynamic-instructions@1.0.0`. Comparisons use the structured display fields for the relevant argument or account role and still run when a decoded message disagrees with intent.
- **Mutation.** The builder runs again with one critical field changed. The report checks which decoded values changed and whether the targeted preview field changed with them.

## Scope and deployment

The built-in flows cover Exact-In Swap and the supported Solana Stake Withdraw account layout. The legacy Clock sysvar layout is classified as unverifiable to keep the current account roles from being applied to a different layout. The multi-instruction demo illustrates the sRFC 41 proposal with a supported local flow and risk fixtures. [sRFC 39 draft](https://github.com/solana-foundation/SRFCs/discussions/4) · [sRFC 41 proposal](https://github.com/solana-foundation/SRFCs/discussions/12) · [Stake Program source](https://github.com/solana-program/stake/blob/main/program/src/processor.rs)

IntentDiff verifies unsigned messages and Codama previews during development. The hardware wallet panel is a mock. Device display, wallet integrations, on-chain execution, and security attestations are outside the verification scope.

The Anchor quote/slippage program is **deployed and verified on Solana Devnet**:

- **Devnet Program ID:** [`A1s6upNL9nMgTxYTUhUzJWvXQ3dvybDBqG4xEisTxsP7`](https://explorer.solana.com/address/A1s6upNL9nMgTxYTUhUzJWvXQ3dvybDBqG4xEisTxsP7?cluster=devnet)
- **Deploy Signature:** [`47ZUpP…SjSY`](https://explorer.solana.com/tx/47ZUpPcNh8dtT56WBMJiH3j2f9ThePummJ1H8jXWCWwM5BRcjApHyL4vjRxTpndjcLipwhhmzxCTvSyb3758SjSY?cluster=devnet)
- **Live Devnet `swap_exact_in` (`100 USDC → min 0.62 SOL`):** [`4tiJr5…puT6`](https://explorer.solana.com/tx/4tiJr5FntvucyreUxjoNj718Fjiq5G9SsoJBeWj5iMBAHSKzWoZfHKcbm4XXqFRtwtjWA57DSNoYEtGEq7kJpuT6?cluster=devnet) — verified `CLEAR_SIGNED` live via `npx tsx packages/core/src/cli.ts --tx 4tiJr5FntvucyreUxjoNj718Fjiq5G9SsoJBeWj5iMBAHSKzWoZfHKcbm4XXqFRtwtjWA57DSNoYEtGEq7kJpuT6 --cluster devnet`.

The Studio runs locally without a wallet and also supports live JSON-RPC inspection on Devnet/Mainnet. [Anchor source](programs/intentdiff-swap) · [Deployment manifest](artifacts/devnet-deployment.json)

## License

[MIT](LICENSE)
