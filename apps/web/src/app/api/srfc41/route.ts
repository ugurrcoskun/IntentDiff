import { NextResponse } from 'next/server';
import { runLiveSrfc41 } from '@/lib/server-core';
import {
  PayloadValidationError,
  readValidatedJsonBody,
  validateSrfc41Payload,
} from '@/lib/validation';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const rawMalicious = url.searchParams.get('malicious');
    const rawRiskKind = url.searchParams.get('riskKind');

    const malicious =
      rawMalicious === 'true' || rawMalicious === '1'
        ? true
        : rawMalicious === 'false' || rawMalicious === '0' || rawMalicious === null
          ? false
          : (() => {
              throw new PayloadValidationError(
                'Query param "malicious" must be "true" or "false".',
              );
            })();

    const validated = validateSrfc41Payload({
      malicious,
      ...(rawRiskKind !== null ? { riskKind: rawRiskKind } : {}),
    });

    const result = await runLiveSrfc41(validated);
    return NextResponse.json(result, { status: 200 });
  } catch (err) {
    if (err instanceof PayloadValidationError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to run sRFC 41 analysis.' },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await readValidatedJsonBody(request);
    const validated = validateSrfc41Payload(body);
    const result = await runLiveSrfc41(validated);
    return NextResponse.json(result, { status: 200 });
  } catch (err) {
    if (err instanceof PayloadValidationError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to run sRFC 41 analysis.' },
      { status: 500 },
    );
  }
}
