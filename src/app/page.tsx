import { DishaApp } from '@/components/DishaApp';
import { API_CONFIG } from '@/lib/api';
import type { BackendChapterOut } from '@/lib/types';

async function fetchInitialChapters(): Promise<BackendChapterOut[]> {
  if (API_CONFIG.useMock) return [];
  try {
    const res = await fetch(
      `${API_CONFIG.baseUrl}${API_CONFIG.endpoints.chapters}`,
      {
        next: { revalidate: 300 },
        signal: AbortSignal.timeout(1500),
      }
    );
    if (!res.ok) return [];
    const json = (await res.json()) as {
      success?: boolean;
      data?: BackendChapterOut[] | null;
    };
    return json.success && Array.isArray(json.data) ? json.data : [];
  } catch {
    return [];
  }
}

export default async function HomePage() {
  const initialChapters = await fetchInitialChapters();
  return <DishaApp initialChapters={initialChapters} />;
}
