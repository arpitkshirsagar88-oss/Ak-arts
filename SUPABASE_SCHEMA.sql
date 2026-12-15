-- AK Artworks minimal shared record store. Run in Supabase SQL editor.
create table if not exists public.ak_records (
  store text not null,
  record_id text not null,
  payload jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (store, record_id)
);
alter table public.ak_records enable row level security;
-- IMPORTANT: do not add an unrestricted anon write policy for a live business.
-- Use Supabase Auth + owner/customer policies, or route writes through Edge Functions
-- that validate customer input and authorize admin status/pricing changes.

-- Create a private Storage bucket named ak-media for reference photos, payment
-- screenshots, WIP images, QR and final artwork. Use signed URLs / Edge Functions
-- or authenticated policies. Do not make customer reference photos public.
