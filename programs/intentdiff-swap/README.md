# IntentDiff Swap Anchor demo

The reference program initializes a pool with a fixed rate. `swap_exact_in` checks the signer's minimum output against a checked quote and emits a `SwapExecuted` event. The program demonstrates the quote and event path. Token settlement requires a separate integration.

## Instruction

The `swap_exact_in` discriminator is `68688356a1bdb4d8`. Two little-endian `u64` arguments carry the input and minimum output in atomic units. The account order follows [the checked-in Codama IDL](../../fixtures/swap.idl.json).

| Order | Account | Writable | Signer |
| --- | --- | --- | --- |
| 1 | User | No | Yes |
| 2 | Source token account | Yes | No |
| 3 | Destination token account | Yes | No |
| 4 | Recipient | Yes | No |
| 5 | Pool PDA | Yes | No |

Initialize the pool with the input and output mint addresses as seeds. A rate of `25 / 4` quotes 625,000,000 output units for 100,000,000 input units. The demo account and blockhash values in the web fixtures support local decoding.

## Build and deploy

Toolchain versions are in [Anchor.toml](Anchor.toml). Run `cargo test` from this workspace to check quote arithmetic. From the repository root, install npm dependencies and run the following on a machine with Anchor and Solana CLI configured with a funded Devnet wallet.

```bash
npx --no-install tsx scripts/deploy-devnet.ts --deploy
```

The [deployment manifest](../../artifacts/devnet-deployment.json) records whether a Devnet deployment has been confirmed. A local fixture address is present before deployment.
