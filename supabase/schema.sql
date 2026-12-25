-- Run once in the Supabase SQL editor.
-- Visitors can read published content and send enquiries. They can never read enquiries.
-- Dashboard access requires a signed-in user listed in public.admins.

create table public.companies (
  id text primary key check (id ~ '^[a-z0-9-]+$'),
  content jsonb not null default '{}'::jsonb,
  notify_email text,
  updated_at timestamptz not null default now()
);
insert into public.companies (id, notify_email) values ('promech', 'support@promechtools.com');

create table public.admins (
  user_id uuid not null references auth.users (id) on delete cascade,
  company_id text references public.companies (id) on delete cascade, -- null = everything
  unique nulls not distinct (user_id, company_id)
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  company_id text not null references public.companies (id) on delete cascade,
  slug text not null check (slug ~ '^[a-z0-9-]+$'),
  name text not null check (length(name) between 1 and 160),
  category text, description text,
  applications jsonb not null default '[]'::jsonb,
  specs jsonb not null default '[]'::jsonb,
  model text, model_url text, image_url text, video_url text, brochure_url text,
  sort int not null default 0,
  published boolean not null default true,
  unique (company_id, slug)
);

create table public.enquiries (
  id uuid primary key,
  company_id text not null references public.companies (id),
  full_name text not null check (length(full_name) between 2 and 160),
  company_name text not null check (length(company_name) between 1 and 200),
  phone text not null check (length(phone) between 6 and 40),
  email text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]{2,}$' and length(email) <= 200),
  location text not null check (length(location) between 1 and 200),
  interest text check (length(interest) <= 200),
  requirements text not null check (length(requirements) between 10 and 5000),
  attachment_path text check (length(attachment_path) <= 300),
  source_path text check (length(source_path) <= 200),
  status text not null default 'new' check (status in ('new', 'contacted', 'quoted', 'closed')),
  created_at timestamptz not null default now(),
  notified_at timestamptz
);
create index on public.enquiries (company_id, created_at desc);

-- True when the signed-in user may manage this company
create function public.is_admin(c text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admins a where a.user_id = auth.uid() and (a.company_id is null or a.company_id = c));
$$;

alter table public.companies enable row level security;
alter table public.admins enable row level security;
alter table public.products enable row level security;
alter table public.enquiries enable row level security;

-- Column privileges keep the notification address private and stop visitors setting internal fields
revoke all on public.companies, public.admins, public.products, public.enquiries from anon, authenticated;
grant select (id, content) on public.companies to anon, authenticated;
grant update (content, updated_at) on public.companies to authenticated;
grant select on public.admins to authenticated;
grant select on public.products to anon, authenticated;
grant insert, update, delete on public.products to authenticated;
grant insert (id, company_id, full_name, company_name, phone, email, location, interest, requirements, attachment_path, source_path) on public.enquiries to anon, authenticated;
grant select, delete on public.enquiries to authenticated;
grant update (status) on public.enquiries to authenticated;

create policy "content is public" on public.companies for select using (true);
create policy "admins edit their company" on public.companies for update to authenticated using (public.is_admin(id)) with check (public.is_admin(id));
create policy "see own access" on public.admins for select to authenticated using (user_id = auth.uid());
create policy "published products are public" on public.products for select using (published or public.is_admin(company_id));
create policy "admins add products" on public.products for insert to authenticated with check (public.is_admin(company_id));
create policy "admins edit products" on public.products for update to authenticated using (public.is_admin(company_id)) with check (public.is_admin(company_id));
create policy "admins delete products" on public.products for delete to authenticated using (public.is_admin(company_id));
create policy "anyone can enquire" on public.enquiries for insert to anon, authenticated with check (attachment_path is null or attachment_path like company_id || '/' || id || '/%');
create policy "admins read enquiries" on public.enquiries for select to authenticated using (public.is_admin(company_id));
create policy "admins update enquiries" on public.enquiries for update to authenticated using (public.is_admin(company_id)) with check (public.is_admin(company_id));
create policy "admins delete enquiries" on public.enquiries for delete to authenticated using (public.is_admin(company_id));

-- Files. Every path starts with the company id, which decides who may write it.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('media', 'media', true, 52428800, array['image/jpeg','image/png','image/webp','image/svg+xml','video/mp4','video/webm','application/pdf','model/gltf-binary','model/gltf+json']),
  ('enquiry-files', 'enquiry-files', false, 10485760, array['application/pdf','image/jpeg','image/png','image/webp','application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet']);

create policy "admins add media" on storage.objects for insert to authenticated with check (bucket_id = 'media' and public.is_admin(split_part(name, '/', 1)));
create policy "admins see media" on storage.objects for select to authenticated using (bucket_id = 'media' and public.is_admin(split_part(name, '/', 1)));
create policy "admins replace media" on storage.objects for update to authenticated using (bucket_id = 'media' and public.is_admin(split_part(name, '/', 1)));
create policy "admins delete media" on storage.objects for delete to authenticated using (bucket_id = 'media' and public.is_admin(split_part(name, '/', 1)));
create policy "visitors attach a file" on storage.objects for insert to anon, authenticated with check (bucket_id = 'enquiry-files' and split_part(name, '/', 1) in (select id from public.companies) and split_part(name, '/', 2) ~ '^[0-9a-f-]{36}$');
create policy "admins read attachments" on storage.objects for select to authenticated using (bucket_id = 'enquiry-files' and public.is_admin(split_part(name, '/', 1)));
create policy "admins delete attachments" on storage.objects for delete to authenticated using (bucket_id = 'enquiry-files' and public.is_admin(split_part(name, '/', 1)));

-- After creating your user under Authentication > Users, give it access:
-- insert into public.admins (user_id) select id from auth.users where email = 'you@example.com';
-- Then turn off public sign-ups under Authentication > Sign In / Providers.
