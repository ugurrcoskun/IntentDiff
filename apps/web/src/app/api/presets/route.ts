import { NextResponse } from 'next/server';
import { getPresetsPayload } from '@/lib/server-core';
import { PayloadValidationError, validatePresetId } from '@/lib/validation';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const rawId = url.searchParams.get('id');
    const presetId = rawId !== null ? validatePresetId(rawId) : undefined;

    const payload = await getPresetsPayload(presetId);
    return NextResponse.json(payload, { status: 200 });
  } catch (err) {
    if (err instanceof PayloadValidationError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    const message = err instanceof Error ? err.message : 'Failed to run live presets.';
    const status = /unknown preset|not found/i.test(message) ? 404 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
