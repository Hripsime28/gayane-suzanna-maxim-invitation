import { getStore } from '@netlify/blobs';
import type { Config } from '@netlify/server';

const store = () => getStore({ name: 'gayane-suzanna-maxim-rsvp', consistency: 'strong' });

export const config: Config = {
  path: ['/api/rsvp', '/api/customer-responses']
};

export default async function server(request: Request) {
  const pathname = new URL(request.url).pathname;

  if (pathname === '/api/customer-responses') {
    if (request.method !== 'GET' && request.method !== 'DELETE') return new Response(null, { status: 405, headers: { Allow: 'GET, DELETE' } });
    const accessKey = process.env.CUSTOMER_RESPONSES_KEY;
    if (!accessKey || new URL(request.url).searchParams.get('key') !== accessKey) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }
    try {
      const blobs = store();
      const { blobs: entries } = await blobs.list({ prefix: 'rsvp/' });
      if (request.method === 'DELETE') {
        await Promise.all(entries.map(entry => blobs.delete(entry.key)));
        return Response.json({ cleared: true, deleted: entries.length });
      }
      const rows = await Promise.all(entries.map(entry =>
        blobs.get(entry.key, { type: 'json', consistency: 'strong' })
      ));
      const responses = rows
        .filter(row => row && typeof row === 'object')
        .sort((a, b) => String(b.submittedAt).localeCompare(String(a.submittedAt)));
      return Response.json({ responses });
    } catch {
      console.error('Could not load customer RSVP responses');
      return Response.json({ error: 'Could not load responses' }, { status: 503 });
    }
  }

  if (pathname !== '/api/rsvp') return new Response(null, { status: 404 });
  if (request.method !== 'POST') return new Response(null, { status: 405, headers: { Allow: 'POST' } });
  if (request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json') {
    return new Response(null, { status: 415 });
  }

  let submission;
  try {
    const body = await request.text();
    if (body.length > 4096) return new Response(null, { status: 413 });
    submission = JSON.parse(body);
  } catch {
    return new Response(null, { status: 400 });
  }

  const fullName = typeof submission?.fullName === 'string' ? submission.fullName.trim() : '';
  const attendance = submission?.attendance;
  if (!fullName || fullName.length > 120 || (attendance !== 'yes' && attendance !== 'no')) {
    return new Response(null, { status: 400 });
  }

  const attending = attendance === 'yes';
  const guestCount = attending && typeof submission?.guestCount === 'number' ? submission.guestCount : null;
  if (attending && (guestCount === null || !Number.isInteger(guestCount) || guestCount < 1 || guestCount > 100)) {
    return new Response(null, { status: 400 });
  }

  try {
    const submittedAt = new Date().toISOString();
    const id = crypto.randomUUID();
    await store().setJSON(`rsvp/${id}.json`, { id, fullName, attending, guestCount, submittedAt });
  } catch {
    console.error('Could not save RSVP response');
    return new Response(null, { status: 503 });
  }

  return Response.json({ saved: true }, { status: 201 });
}
