import { NextResponse } from 'next/server';
import { getTemplateBundle, runLiveAnalysis } from '@/lib/server-core';
import {
  PayloadValidationError,
  readValidatedJsonBody,
  validateAnalyzePayload,
  validateFlow,
} from '@/lib/validation';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const rawTemplate = url.searchParams.get('template') ?? 'swap.exactIn';
    const flow = validateFlow(rawTemplate);
    const bundle = getTemplateBundle(flow);
    return NextResponse.json(bundle, { status: 200 });
  } catch (err) {
    if (err instanceof PayloadValidationError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to load template.' },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await readValidatedJsonBody(request);
    const validated = validateAnalyzePayload(body);
    const result = await runLiveAnalysis(validated);
    return NextResponse.json(result, { status: 200 });
  } catch (err) {
    if (err instanceof PayloadValidationError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Live analysis failed.' },
      { status: 500 },
    );
  }
}
