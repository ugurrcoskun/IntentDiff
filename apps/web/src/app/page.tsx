import React from 'react';
import { LandingPage } from '@/components/LandingPage';
import { getPresetsPayloadSafe } from '@/lib/server-core';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const initialData = await getPresetsPayloadSafe();
  return <LandingPage initialData={initialData} />;
}
