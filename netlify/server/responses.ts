import { getDatabase } from '@netlify/database';
import type { Config } from '@netlify/server';
import { desc } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/netlify-db';
import { responses } from '../../db/schema.js';

// Private, unguessable access key for the customer-only response page.
const ACCESS_KEY = 'WHo3aQGvYrtyYZNHzYCwczeDkge7cf2Ftayq7SmZ5Hk';
const connect = () => drizzle({ client: getDatabase() });
let database: ReturnType<typeof connect> | undefined;

export const config: Config = { path: '/api/customer-responses' };

export default async function customerResponses(request: Request) {
  const url = new URL(request.url);
  if (url.pathname !== '/api/customer-responses') return new Response(null, { status: 404 });
  if (request.method !== 'GET') return new Response(null, { status: 405, headers: { Allow: 'GET' } });
  if (url.searchParams.get('key') !== ACCESS_KEY) return Response.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    database ??= connect();
    const rows = await database.select().from(responses).orderBy(desc(responses.submittedAt));
    return Response.json({ responses: rows });
  } catch {
    console.error('Could not load customer RSVP responses');
    return Response.json({ error: 'Could not load responses' }, { status: 503 });
  }
}
