import React from 'react';
import { IntentDiffStudio, type StudioTab } from '@/components/IntentDiffStudio';
import { getPresetsPayloadSafe } from '@/lib/server-core';

export const dynamic = 'force-dynamic';

const VALID_TABS: ReadonlySet<StudioTab> = new Set([
  'inspector',
  'lab',
  'srfc41',
  'live',
  'custom',
]);

export default async function StudioPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const params = await searchParams;
  const requestedTab = params?.tab as StudioTab | undefined;
  const initialTab: StudioTab =
    requestedTab && VALID_TABS.has(requestedTab) ? requestedTab : 'inspector';

  const initialData = await getPresetsPayloadSafe();
  return <IntentDiffStudio initialData={initialData} initialTab={initialTab} />;
}
