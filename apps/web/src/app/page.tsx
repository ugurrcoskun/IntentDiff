import React from 'react';
import { IntentDiffStudio } from '@/components/IntentDiffStudio';
import { getPresetsPayloadSafe } from '@/lib/server-core';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const initialData = await getPresetsPayloadSafe();
  return <IntentDiffStudio initialData={initialData} />;
}
