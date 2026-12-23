import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

// Serve the chalk edition, the same self-contained deck that presenters use offline.
export async function GET() {
  const deck = await readFile(resolve('../../index.html'));
  return new Response(deck, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}
