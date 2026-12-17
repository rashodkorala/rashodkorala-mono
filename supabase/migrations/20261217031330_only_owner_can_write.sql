-- Only the CMS owner may change content or files.
--
-- Until now any signed-in account passed the write policies: the table policies check only that a
-- row belongs to whoever writes it, and the storage policies check only that someone is signed in.
-- A stranger who signed up could publish entries to the portfolio and delete its images.
--
-- The policies below are restrictive, so they apply on top of the existing ones instead of
-- replacing them. Public reads are unchanged.

create schema if not exists private;

create table private.cms_owners (
  user_id uuid primary key references auth.users (id) on delete cascade
);
alter table private.cms_owners enable row level security;

-- The owner is whoever already owns the projects. Stop if that is not exactly one account.
do $$
begin
  if (select count(distinct user_id) from public.projects) <> 1 then
    raise exception 'Expected exactly one project owner';
  end if;
  insert into private.cms_owners (user_id) select distinct user_id from public.projects;
end
$$;

-- Security definer, because callers cannot read the owners table themselves.
create function private.is_cms_owner()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from private.cms_owners where user_id = (select auth.uid()));
$$;

revoke all on function private.is_cms_owner() from public;
grant usage on schema private to authenticated;
grant execute on function private.is_cms_owner() to authenticated;

do $$
declare
  target text;
begin
  foreach target in array array[
    'public.about_profiles',
    'public.case_studies',
    'public.case_study_projects',
    'public.media_library',
    'public.photos',
    'public.preview_tokens',
    'public.projects',
    'public.projects_archived',
    'storage.objects'
  ]
  loop
    execute format(
      'create policy only_owner_inserts on %s as restrictive for insert to authenticated with check ((select private.is_cms_owner()))',
      target
    );
    execute format(
      'create policy only_owner_updates on %s as restrictive for update to authenticated using ((select private.is_cms_owner())) with check ((select private.is_cms_owner()))',
      target
    );
    execute format(
      'create policy only_owner_deletes on %s as restrictive for delete to authenticated using ((select private.is_cms_owner()))',
      target
    );
  end loop;
end
$$;
