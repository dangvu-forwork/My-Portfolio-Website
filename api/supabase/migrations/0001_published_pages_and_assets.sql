create table if not exists public.published_pages (
    id uuid primary key default gen_random_uuid(),
    title text not null check (char_length(title) between 1 and 120),
    slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 64),
    document jsonb not null,
    published_at timestamptz not null default now()
);

alter table public.published_pages enable row level security;
revoke all on table public.published_pages from anon, authenticated;
grant all on table public.published_pages to service_role;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
    'webpage-assets',
    'webpage-assets',
    true,
    26214400,
    array['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/avif']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public can read published webpage assets" on storage.objects;
create policy "Public can read published webpage assets"
on storage.objects
for select
to anon, authenticated
using (bucket_id = 'webpage-assets');
