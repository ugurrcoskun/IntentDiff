import { NextResponse } from 'next/server';
import {
  ScenarioValidationError,
  inspectLiveTransaction,
  type SolanaCluster,
} from '@intentdiff/core';
import { resolveRepoRoot } from '@/lib/server-core';

export const dynamic = 'force-dynamic';

const MAX_BODY_BYTES = 128_000;

export async function POST(request: Request) {
  try {
    const contentLength = Number(request.headers.get('content-length') ?? 0);
    if (contentLength > MAX_BODY_BYTES) {
      return NextResponse.json(
        { error: 'Request payload exceeds 128 KB limit.' },
        { status: 413 },
      );
    }

    const rawText = await request.text();
    if (Buffer.byteLength(rawText, 'utf8') > MAX_BODY_BYTES) {
      return NextResponse.json(
        { error: 'Request payload exceeds 128 KB limit.' },
        { status: 413 },
      );
    }

    let body: {
      signature?: unknown;
      cluster?: unknown;
      customIdl?: unknown;
    };
    try {
      body = JSON.parse(rawText) as typeof body;
    } catch {
      return NextResponse.json(
        { error: 'Invalid JSON request body.' },
        { status: 400 },
      );
    }

    if (typeof body.signature !== 'string' || !body.signature.trim()) {
      return NextResponse.json(
        { error: 'Provide a Base58 Solana transaction signature.' },
        { status: 400 },
      );
    }

    const cluster: SolanaCluster =
      body.cluster === 'mainnet-beta' ? 'mainnet-beta' : 'devnet';

    const customIdl =
      body.customIdl && typeof body.customIdl === 'object' && !Array.isArray(body.customIdl)
        ? (body.customIdl as Record<string, unknown>)
        : undefined;

    const report = await inspectLiveTransaction(body.signature.trim(), cluster, {
      customIdl,
      baseDir: resolveRepoRoot(),
      timeoutMs: 12_000,
    });

    return NextResponse.json(
      {
        report,
        generatedAt: new Date().toISOString(),
      },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (err) {
    if (err instanceof ScenarioValidationError) {
      const status =
        err.code === 'TX_NOT_FOUND'
          ? 404
          : err.code === 'RPC_NETWORK_ERROR' || err.code === 'RPC_HTTP_ERROR'
            ? 502
            : 400;
      return NextResponse.json(
        { error: err.message, code: err.code },
        { status },
      );
    }

    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : 'Unexpected error while inspecting on-chain transaction.',
      },
      { status: 500 },
    );
  }
}
