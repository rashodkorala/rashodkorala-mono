-- Page text that the CMS edits: the CV, and the About page of the photo site.
-- packages/site-content owns the shape of `content` for each page.
create table public.page_content (
  page text primary key check (page in ('cv', 'photos-about')),
  content jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.page_content enable row level security;

create policy page_content_public_read on public.page_content
  for select to anon, authenticated using (true);
create policy page_content_owner_insert on public.page_content
  for insert to authenticated with check ((select private.is_cms_owner()));
create policy page_content_owner_update on public.page_content
  for update to authenticated
  using ((select private.is_cms_owner())) with check ((select private.is_cms_owner()));

create trigger set_page_content_updated_at
  before update on public.page_content
  for each row execute function handle_updated_at();

-- Where a project sits on /projects. Null until it is placed, and those come first, newest first.
alter table public.projects add column position integer;

-- Moving a project is not an edit, so it must not count as one in "recently edited" or the sitemap.
drop trigger set_projects_updated_at on public.projects;
create trigger set_projects_updated_at
  before update on public.projects
  for each row when (old.position is not distinct from new.position)
  execute function handle_updated_at();

-- One statement, so the order can never be half saved. Runs as the caller, so row policies apply.
create function public.set_project_order(project_ids uuid[])
returns void
language sql
security invoker
set search_path = ''
as $$
  update public.projects
  set position = placed.position
  from unnest(project_ids) with ordinality as placed (id, position)
  where projects.id = placed.id
    and projects.position is distinct from placed.position;
$$;

revoke all on function public.set_project_order(uuid[]) from public, anon;
grant execute on function public.set_project_order(uuid[]) to authenticated;
