import { getDatabase } from '@netlify/database';
import type { Config } from '@netlify/server';
import { drizzle } from 'drizzle-orm/netlify-db';
import { responses } from '../../db/schema.js';
import customerResponses from './responses.js';

const connect = () => drizzle({ client: getDatabase() });
let database: ReturnType<typeof connect> | undefined;

export const config: Config = {
  path: ['/api/rsvp', '/api/customer-responses']
};

export default async function server(request: Request) {
  const pathname = new URL(request.url).pathname;

  // Customer response list
  if (pathname === '/api/customer-responses') {
    return customerResponses(request);
  }

  // Save guest RSVP
  if (pathname !== '/api/rsvp') {
    return new Response(null, { status: 404 });
  }

  if (request.method !== 'POST') {
    return new Response(null, {
      status: 405,
      headers: { Allow: 'POST' }
    });
  }

  if (
    request.headers.get('content-type')?.split(';')[0].trim().toLowerCase()
    !== 'application/json'
  ) {
    return new Response(null, { status: 415 });
  }

  let submission: {
    fullName?: unknown;
    attendance?: unknown;
    guestCount?: unknown;
  } | null;

  try {
    const body = await request.text();
    if (body.length > 4096) {
      return new Response(null, { status: 413 });
    }
    submission = JSON.parse(body);
  } catch {
    return new Response(null, { status: 400 });
  }

  const fullName =
    typeof submission?.fullName === 'string'
      ? submission.fullName.trim()
      : '';

  const attendance = submission?.attendance;

  if (
    !fullName ||
    fullName.length > 120 ||
    (attendance !== 'yes' && attendance !== 'no')
  ) {
    return new Response(null, { status: 400 });
  }

  const attending = attendance === 'yes';

  const guestCount =
    attending && typeof submission?.guestCount === 'number'
      ? submission.guestCount
      : null;

  if (
    attending &&
    (guestCount === null ||
      !Number.isInteger(guestCount) ||
      guestCount < 1 ||
      guestCount > 2147483647)
  ) {
    return new Response(null, { status: 400 });
  }

  try {
    database ??= connect();
    await database.insert(responses).values({
      fullName,
      attending,
      guestCount
    });
  } catch {
    console.error('Could not save RSVP response');
    return new Response(null, { status: 503 });
  }

  return Response.json({ saved: true }, { status: 201 });
}
