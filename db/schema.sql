-- ============================================================================
-- SOC Notes — CMS schema
--
-- One source of truth for the public site and the admin dashboard.
-- Migrations are applied with `npm run db:migrate` (direct, unpooled URL).
-- ============================================================================

create table if not exists categories (
  id          uuid primary key default gen_random_uuid(),
  slug        text not null unique,
  title       text not null,
  description text not null default '',
  accent      text not null default 'orange'
                check (accent in ('orange', 'blue', 'green', 'red', 'slate')),
  sort_order  integer not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table if not exists tags (
  id         uuid primary key default gen_random_uuid(),
  slug       text not null unique,
  name       text not null,
  created_at timestamptz not null default now()
);

create table if not exists posts (
  id              uuid primary key default gen_random_uuid(),
  category_id     uuid not null references categories (id) on delete restrict,
  slug            text not null,
  title           text not null,
  excerpt         text not null default '',
  body            text not null default '',
  dir             text not null default 'auto' check (dir in ('auto', 'ltr', 'rtl')),
  status          text not null default 'draft'
                    check (status in ('draft', 'published', 'scheduled')),
  published_at    timestamptz,
  scheduled_for   timestamptz,
  cover_image     text,
  seo_title       text,
  seo_description text,
  reading_minutes integer not null default 1 check (reading_minutes >= 1),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  unique (category_id, slug)
);

create index if not exists posts_status_published_idx
  on posts (status, published_at desc);
create index if not exists posts_category_idx on posts (category_id);

create table if not exists post_tags (
  post_id uuid not null references posts (id) on delete cascade,
  tag_id  uuid not null references tags (id) on delete restrict,
  primary key (post_id, tag_id)
);

create index if not exists post_tags_tag_idx on post_tags (tag_id);

create table if not exists projects (
  id          uuid primary key default gen_random_uuid(),
  slug        text not null unique,
  title       text not null,
  summary     text not null default '',
  body        text not null default '',
  tags        text[] not null default '{}',
  repo_url    text,
  demo_url    text,
  image       text,
  featured    boolean not null default false,
  sort_order  integer not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table if not exists experience (
  id         uuid primary key default gen_random_uuid(),
  period     text not null,
  role       text not null,
  org        text not null,
  points     text[] not null default '{}',
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists certifications (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  issuer     text not null,
  year       text not null,
  kind       text not null default 'certification'
               check (kind in ('certification', 'training')),
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Singleton rows: profile and site settings.
create table if not exists profile (
  id         integer primary key default 1 check (id = 1),
  data       jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists site_settings (
  id         integer primary key default 1 check (id = 1),
  data       jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists media (
  id         uuid primary key default gen_random_uuid(),
  path       text not null unique,
  url        text not null,
  mime       text not null,
  bytes      bigint not null default 0,
  width      integer,
  height     integer,
  alt        text not null default '',
  created_at timestamptz not null default now()
);

create or replace function set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'categories', 'posts', 'projects', 'experience', 'certifications',
    'profile', 'site_settings'
  ]
  loop
    execute format(
      'drop trigger if exists %I on %I',
      table_name || '_set_updated_at',
      table_name
    );
    execute format(
      'create trigger %I before update on %I
       for each row execute function set_updated_at()',
      table_name || '_set_updated_at',
      table_name
    );
  end loop;
end;
$$;

insert into profile (id) values (1) on conflict (id) do nothing;
insert into site_settings (id) values (1) on conflict (id) do nothing;
