import { sql } from 'drizzle-orm';
import { boolean, check, integer, pgTable, text, timestamp } from 'drizzle-orm/pg-core';

export const responses = pgTable('rsvp_responses', {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  fullName: text('full_name').notNull(),
  attending: boolean().notNull(),
  guestCount: integer('guest_count'),
  submittedAt: timestamp('submitted_at', { withTimezone: true }).notNull().defaultNow(),
}, table => [
  check('rsvp_guest_count_matches_attendance', sql`
    (${table.attending} AND ${table.guestCount} IS NOT NULL AND ${table.guestCount} > 0)
    OR (NOT ${table.attending} AND ${table.guestCount} IS NULL)
  `),
]);
