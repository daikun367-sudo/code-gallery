begin;

create extension if not exists pgcrypto with schema extensions;

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create function private.new_invite_code()
returns text
language sql
volatile
set search_path = ''
as $$
  select string_agg(
    substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', (get_byte(b.bytes, i) & 31) + 1, 1),
    '' order by i
  )
  from (select extensions.gen_random_bytes(10) as bytes) b,
       generate_series(0, 9) i;
$$;

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nickname text not null check (char_length(btrim(nickname)) between 1 and 20),
  bio text not null default '' check (char_length(bio) <= 300),
  role text not null default 'student' check (role in ('student', 'teacher')),
  is_creator boolean not null default false,
  status text not null default 'pending' check (status in ('pending', 'approved', 'suspended')),
  created_at timestamptz not null default now()
);

create table public.invites (
  id uuid primary key default gen_random_uuid(),
  code text not null unique default private.new_invite_code(),
  label text not null default '' check (char_length(label) <= 50),
  role text not null default 'student' check (role in ('student', 'teacher')),
  max_uses integer not null default 1 check (max_uses between 1 and 100),
  used_count integer not null default 0,
  auto_approve boolean not null default false,
  expires_at timestamptz not null default now() + interval '14 days',
  created_by uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now()
);

create table private.signup_labels (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  label text not null
);

create table public.works (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  title text not null check (char_length(btrim(title)) >= 1 and char_length(title) <= 50),
  description text not null check (char_length(btrim(description)) >= 1 and char_length(description) <= 2000),
  category text not null check (category in ('game', 'app', 'website', 'robot', 'movie', 'other')),
  tools text[] not null default '{}' check (
    cardinality(tools) <= 5
    and array_position(tools, null) is null
    and char_length(array_to_string(tools, '')) <= 150
  ),
  url text check (char_length(url) <= 500 and url ~* '^https?://[^[:space:]/]+[^[:space:]]*$'),
  image_path text unique check (
    image_path ~ ('^' || author_id::text || '/[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}\.webp$')
  ),
  like_count integer not null default 0,
  comment_count integer not null default 0,
  is_hidden boolean not null default false,
  search_text text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.likes (
  work_id uuid not null references public.works (id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (work_id, user_id)
);

create table public.comments (
  id uuid primary key default gen_random_uuid(),
  work_id uuid not null references public.works (id) on delete cascade,
  author_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  body text not null check (char_length(btrim(body)) >= 1 and char_length(body) <= 500),
  created_at timestamptz not null default now()
);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid default auth.uid() references public.profiles (id) on delete set null,
  work_id uuid references public.works (id) on delete set null,
  comment_id uuid references public.comments (id) on delete set null,
  reason text not null check (reason in ('unkind', 'personal', 'copy', 'danger', 'other')),
  detail text not null default '' check (char_length(detail) <= 500),
  snapshot text not null default '',
  status text not null default 'open' check (status in ('open', 'resolved')),
  handled_by uuid references public.profiles (id) on delete set null,
  handled_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.announcements (
  id uuid primary key default gen_random_uuid(),
  author_id uuid default auth.uid() references public.profiles (id) on delete set null,
  title text not null check (char_length(btrim(title)) >= 1 and char_length(title) <= 60),
  body text not null check (char_length(btrim(body)) >= 1 and char_length(body) <= 2000),
  created_at timestamptz not null default now()
);

create index works_new_idx on public.works (created_at desc, id);
create index works_popular_idx on public.works (like_count desc, created_at desc, id);
create index works_author_idx on public.works (author_id, created_at desc);
create index likes_user_idx on public.likes (user_id);
create index comments_work_idx on public.comments (work_id, created_at);
create index comments_author_idx on public.comments (author_id);
create index comments_new_idx on public.comments (created_at desc);
create index reports_status_idx on public.reports (status, created_at desc);
create index announcements_new_idx on public.announcements (created_at desc);
create unique index reports_open_work_idx on public.reports (reporter_id, work_id)
  where status = 'open' and work_id is not null;
create unique index reports_open_comment_idx on public.reports (reporter_id, comment_id)
  where status = 'open' and comment_id is not null;

create function private.is_approved()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and status = 'approved'
  );
$$;

create function private.is_teacher()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and status = 'approved' and role = 'teacher'
  );
$$;

create function private.require_teacher()
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.is_teacher() then
    raise exception 'forbidden' using errcode = '42501';
  end if;
end;
$$;

create function private.can_upload(object_name text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.is_approved()
    and object_name ~ ('^' || auth.uid()::text || '/[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}\.webp$')
    and (
      select count(*)
      from storage.objects o
      where o.bucket_id = 'work-images'
        and o.name like auth.uid()::text || '/%'
        and not exists (select 1 from public.works w where w.image_path = o.name)
    ) < 5;
$$;

create function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  invite public.invites;
  new_nickname text := btrim(coalesce(new.raw_user_meta_data ->> 'nickname', ''));
begin
  if new.email is null or new.email !~ '^[a-z0-9_]{3,20}@users\.code-gallery\.invalid$' then
    raise exception 'invalid_login_id';
  end if;

  update public.invites
  set used_count = used_count + 1
  where code = upper(btrim(coalesce(new.raw_user_meta_data ->> 'invite_code', '')))
    and used_count < max_uses
    and expires_at > now()
  returning * into invite;

  if invite.id is null then
    raise exception 'invalid_invite';
  end if;

  insert into public.profiles (id, nickname, role, status)
  values (
    new.id,
    new_nickname,
    invite.role,
    case when invite.auto_approve then 'approved' else 'pending' end
  );

  insert into private.signup_labels (user_id, label) values (new.id, invite.label);
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function private.handle_new_user();

create function private.works_before_write()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.url := nullif(btrim(new.url), '');
  if tg_op = 'INSERT'
    or (new.title, new.description, new.category, new.tools, new.url, new.image_path)
      is distinct from (old.title, old.description, old.category, old.tools, old.url, old.image_path)
  then
    new.search_text := lower(normalize(
      new.title || ' ' || new.description || ' ' || array_to_string(new.tools, ' '), NFKC
    ));
    new.updated_at := now();
  end if;
  return new;
end;
$$;

create trigger works_before_write
before insert or update on public.works
for each row execute function private.works_before_write();

create function private.sync_like_count()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    update public.works set like_count = like_count + 1 where id = new.work_id;
  else
    update public.works set like_count = greatest(like_count - 1, 0) where id = old.work_id;
  end if;
  return null;
end;
$$;

create trigger likes_sync_count
after insert or delete on public.likes
for each row execute function private.sync_like_count();

create function private.sync_comment_count()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    update public.works set comment_count = comment_count + 1 where id = new.work_id;
  else
    update public.works set comment_count = greatest(comment_count - 1, 0) where id = old.work_id;
  end if;
  return null;
end;
$$;

create trigger comments_sync_count
after insert or delete on public.comments
for each row execute function private.sync_comment_count();

create function private.reports_before_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.comment_id is not null then
    select c.body into new.snapshot from public.comments c where c.id = new.comment_id;
  elsif new.work_id is not null then
    select w.title || E'\n' || w.description into new.snapshot from public.works w where w.id = new.work_id;
  end if;
  new.snapshot := coalesce(new.snapshot, '');
  return new;
end;
$$;

create trigger reports_before_insert
before insert on public.reports
for each row execute function private.reports_before_insert();

create function private.reports_before_update()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status is distinct from old.status then
    new.handled_by := case when new.status = 'resolved' then auth.uid() end;
    new.handled_at := case when new.status = 'resolved' then now() end;
  end if;
  return new;
end;
$$;

create trigger reports_before_update
before update on public.reports
for each row execute function private.reports_before_update();

alter table public.profiles enable row level security;
alter table public.invites enable row level security;
alter table public.works enable row level security;
alter table public.likes enable row level security;
alter table public.comments enable row level security;
alter table public.reports enable row level security;
alter table public.announcements enable row level security;
alter table private.signup_labels enable row level security;

create policy profiles_select on public.profiles for select to authenticated
using (
  id = (select auth.uid())
  or (select private.is_teacher())
  or (status <> 'pending' and (select private.is_approved()))
);

create policy profiles_update on public.profiles for update to authenticated
using (id = (select auth.uid()) and (select private.is_approved()))
with check (id = (select auth.uid()) and (select private.is_approved()));

create policy invites_select on public.invites for select to authenticated
using ((select private.is_teacher()));

create policy invites_insert on public.invites for insert to authenticated
with check ((select private.is_teacher()) and created_by = (select auth.uid()));

create policy invites_delete on public.invites for delete to authenticated
using ((select private.is_teacher()));

create policy works_select on public.works for select to authenticated
using (
  (select private.is_approved())
  and (not is_hidden or author_id = (select auth.uid()) or (select private.is_teacher()))
);

create policy works_insert on public.works for insert to authenticated
with check ((select private.is_approved()) and author_id = (select auth.uid()));

create policy works_update on public.works for update to authenticated
using ((select private.is_approved()) and author_id = (select auth.uid()))
with check ((select private.is_approved()) and author_id = (select auth.uid()));

create policy works_delete on public.works for delete to authenticated
using (
  (select private.is_teacher())
  or ((select private.is_approved()) and author_id = (select auth.uid()))
);

create policy likes_select on public.likes for select to authenticated
using ((select private.is_approved()) and user_id = (select auth.uid()));

create policy likes_insert on public.likes for insert to authenticated
with check (
  (select private.is_approved())
  and user_id = (select auth.uid())
  and exists (select 1 from public.works w where w.id = work_id)
);

create policy likes_delete on public.likes for delete to authenticated
using ((select private.is_approved()) and user_id = (select auth.uid()));

create policy comments_select on public.comments for select to authenticated
using (
  (select private.is_approved())
  and exists (select 1 from public.works w where w.id = work_id)
);

create policy comments_insert on public.comments for insert to authenticated
with check (
  (select private.is_approved())
  and author_id = (select auth.uid())
  and exists (select 1 from public.works w where w.id = work_id)
);

create policy comments_delete on public.comments for delete to authenticated
using (
  (select private.is_teacher())
  or ((select private.is_approved()) and author_id = (select auth.uid()))
);

create policy reports_select on public.reports for select to authenticated
using ((select private.is_teacher()));

create policy reports_insert on public.reports for insert to authenticated
with check (
  (select private.is_approved())
  and reporter_id = (select auth.uid())
  and num_nonnulls(work_id, comment_id) = 1
  and (work_id is null or exists (select 1 from public.works w where w.id = work_id))
  and (comment_id is null or exists (select 1 from public.comments c where c.id = comment_id))
);

create policy reports_update on public.reports for update to authenticated
using ((select private.is_teacher()))
with check ((select private.is_teacher()));

create policy announcements_select on public.announcements for select to authenticated
using ((select private.is_approved()));

create policy announcements_insert on public.announcements for insert to authenticated
with check ((select private.is_teacher()) and author_id = (select auth.uid()));

create policy announcements_update on public.announcements for update to authenticated
using ((select private.is_teacher()))
with check ((select private.is_teacher()));

create policy announcements_delete on public.announcements for delete to authenticated
using ((select private.is_teacher()));

revoke all on public.profiles, public.invites, public.works, public.likes,
  public.comments, public.reports, public.announcements from anon, authenticated;

grant usage on schema public to authenticated;
grant select on public.profiles, public.invites, public.works, public.likes,
  public.comments, public.reports, public.announcements to authenticated;
grant update (nickname, bio) on public.profiles to authenticated;
grant insert (label, role, max_uses, expires_at) on public.invites to authenticated;
grant delete on public.invites to authenticated;
grant insert (title, description, category, tools, url, image_path) on public.works to authenticated;
grant update (title, description, category, tools, url, image_path) on public.works to authenticated;
grant delete on public.works to authenticated;
grant insert (work_id) on public.likes to authenticated;
grant delete on public.likes to authenticated;
grant insert (work_id, body) on public.comments to authenticated;
grant delete on public.comments to authenticated;
grant insert (work_id, comment_id, reason, detail) on public.reports to authenticated;
grant update (status) on public.reports to authenticated;
grant insert (title, body) on public.announcements to authenticated;
grant update (title, body) on public.announcements to authenticated;
grant delete on public.announcements to authenticated;

create function private.set_password(target_login_id text, new_password text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_id uuid;
begin
  if new_password is null or char_length(new_password) < 8 or octet_length(new_password) > 72 then
    raise exception 'invalid_password' using errcode = '22023';
  end if;
  update auth.users
  set encrypted_password = extensions.crypt(new_password, extensions.gen_salt('bf', 10)),
      updated_at = now()
  where email = lower(target_login_id) || '@users.code-gallery.invalid'
  returning id into target_id;
  if target_id is null then
    raise exception 'user_not_found' using errcode = 'P0002';
  end if;
  delete from auth.sessions where user_id = target_id;
end;
$$;

create function private.create_teacher_code()
returns text
language sql
volatile
set search_path = ''
as $$
  insert into public.invites (label, role, auto_approve, expires_at, created_by)
  values ('SQL Editorで発行', 'teacher', true, now() + interval '1 day', null)
  returning code;
$$;

create function public.admin_list_users()
returns table (
  id uuid,
  login_id text,
  nickname text,
  role text,
  is_creator boolean,
  status text,
  invite_label text,
  created_at timestamptz,
  last_sign_in_at timestamptz,
  work_count bigint,
  image_bytes bigint
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.require_teacher();
  return query
  select p.id, split_part(u.email, '@', 1), p.nickname, p.role, p.is_creator, p.status,
    coalesce(l.label, ''), p.created_at, u.last_sign_in_at,
    coalesce(w.work_count, 0), coalesce(w.image_bytes, 0)::bigint
  from public.profiles p
  join auth.users u on u.id = p.id
  left join private.signup_labels l on l.user_id = p.id
  left join (
    select wk.author_id, count(*) as work_count, sum((o.metadata ->> 'size')::bigint) as image_bytes
    from public.works wk
    left join storage.objects o on o.bucket_id = 'work-images' and o.name = wk.image_path
    group by wk.author_id
  ) w on w.author_id = p.id
  order by (p.status = 'pending') desc, p.created_at desc;
end;
$$;

create function public.admin_user_labels()
returns table (user_id uuid, label text)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.require_teacher();
  return query
  select l.user_id, l.label from private.signup_labels l where l.label <> '';
end;
$$;

create function public.admin_set_user_label(target_id uuid, new_label text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.require_teacher();
  if new_label is null or char_length(new_label) > 50 then
    raise exception 'invalid_label' using errcode = '22023';
  end if;
  insert into private.signup_labels (user_id, label)
  values (target_id, btrim(new_label))
  on conflict (user_id) do update set label = excluded.label;
end;
$$;

create function public.admin_set_user_status(target_id uuid, new_status text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.require_teacher();
  if target_id = auth.uid() then
    raise exception 'cannot_change_self' using errcode = '42501';
  end if;
  if new_status is null or new_status not in ('approved', 'suspended') then
    raise exception 'invalid_status' using errcode = '22023';
  end if;
  update public.profiles set status = new_status where id = target_id;
end;
$$;

create function public.admin_set_user_role(target_id uuid, new_role text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.require_teacher();
  if target_id = auth.uid() then
    raise exception 'cannot_change_self' using errcode = '42501';
  end if;
  update public.profiles set role = new_role where id = target_id;
end;
$$;

create function public.admin_reset_password(target_id uuid, new_password text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_login_id text;
begin
  perform private.require_teacher();
  select split_part(u.email, '@', 1) into target_login_id
  from auth.users u
  join public.profiles p on p.id = u.id
  where u.id = target_id and p.role = 'student';
  if target_login_id is null then
    raise exception 'students_only' using errcode = '42501';
  end if;
  perform private.set_password(target_login_id, new_password);
end;
$$;

create function public.admin_delete_user(target_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.require_teacher();
  if target_id = auth.uid() then
    raise exception 'cannot_change_self' using errcode = '42501';
  end if;
  delete from auth.users where id = target_id;
end;
$$;

create function public.admin_set_work_hidden(target_id uuid, hidden boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.require_teacher();
  update public.works set is_hidden = hidden where id = target_id;
end;
$$;

create function public.admin_usage()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.require_teacher();
  return jsonb_build_object(
    'database_bytes', pg_database_size(current_database()),
    'storage_bytes', (select coalesce(sum((metadata ->> 'size')::bigint), 0) from storage.objects),
    'image_count', (select count(*) from storage.objects where bucket_id = 'work-images'),
    'active_users', (select count(*) from auth.users where last_sign_in_at > now() - interval '30 days'),
    'work_count', (select count(*) from public.works),
    'pending_users', (select count(*) from public.profiles where status = 'pending'),
    'open_reports', (select count(*) from public.reports where status = 'open')
  );
end;
$$;

create function public.list_unused_images()
returns setof text
language sql
stable
security definer
set search_path = ''
as $$
  select o.name
  from storage.objects o
  where o.bucket_id = 'work-images'
    and o.created_at < now() - interval '10 minutes'
    and not exists (select 1 from public.works w where w.image_path = o.name)
    and (
      private.is_teacher()
      or (private.is_approved() and o.name like auth.uid()::text || '/%')
    )
  order by o.created_at
  limit 500;
$$;

revoke all on all functions in schema private from public, anon, authenticated;
grant usage on schema private to authenticated;
grant execute on function private.is_approved(), private.is_teacher(),
  private.can_upload(text), private.new_invite_code() to authenticated;

revoke all on function
  public.admin_list_users(),
  public.admin_user_labels(),
  public.admin_set_user_label(uuid, text),
  public.admin_set_user_status(uuid, text),
  public.admin_set_user_role(uuid, text),
  public.admin_reset_password(uuid, text),
  public.admin_delete_user(uuid),
  public.admin_set_work_hidden(uuid, boolean),
  public.admin_usage(),
  public.list_unused_images()
from public, anon;
grant execute on function
  public.admin_list_users(),
  public.admin_user_labels(),
  public.admin_set_user_label(uuid, text),
  public.admin_set_user_status(uuid, text),
  public.admin_set_user_role(uuid, text),
  public.admin_reset_password(uuid, text),
  public.admin_delete_user(uuid),
  public.admin_set_work_hidden(uuid, boolean),
  public.admin_usage(),
  public.list_unused_images()
to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('work-images', 'work-images', false, 204800, array['image/webp'])
on conflict (id) do update
set public = false, file_size_limit = 204800, allowed_mime_types = array['image/webp'];

create policy work_images_select on storage.objects for select to authenticated
using (
  bucket_id = 'work-images'
  and (select private.is_approved())
  and (
    (storage.foldername(name))[1] = (select auth.uid())::text
    or (select private.is_teacher())
    or exists (select 1 from public.works w where w.image_path = objects.name)
  )
);

create policy work_images_insert on storage.objects for insert to authenticated
with check (bucket_id = 'work-images' and private.can_upload(name));

create policy work_images_delete on storage.objects for delete to authenticated
using (
  bucket_id = 'work-images'
  and (select private.is_approved())
  and (
    (storage.foldername(name))[1] = (select auth.uid())::text
    or (select private.is_teacher())
  )
);

commit;
