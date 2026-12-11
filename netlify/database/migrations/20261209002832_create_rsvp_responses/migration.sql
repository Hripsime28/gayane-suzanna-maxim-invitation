CREATE TABLE "rsvp_responses" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "rsvp_responses_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"full_name" text NOT NULL,
	"attending" boolean NOT NULL,
	"guest_count" integer,
	"submitted_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "rsvp_guest_count_matches_attendance" CHECK (
    ("attending" AND "guest_count" IS NOT NULL AND "guest_count" > 0)
    OR (NOT "attending" AND "guest_count" IS NULL)
  )
);
