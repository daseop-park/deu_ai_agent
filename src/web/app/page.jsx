import { connection } from 'next/server';
import App from '../src/main.jsx';
import { todayInSeoul } from '../src/campusData.js';
import { upstreamUrl } from './upstream.js';

async function getWebData() {
  try {
    const response = await fetch(upstreamUrl('/api/web-data'), {
      next: { revalidate: 60 },
      signal: AbortSignal.timeout(4000),
    });
    if (response.ok) return await response.json();
  } catch {
    // The search form remains available when the campus API is temporarily down.
  }
  return null;
}

export default async function Home() {
  await connection();
  return <App data={await getWebData()} today={todayInSeoul()} />;
}
