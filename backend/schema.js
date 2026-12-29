// Bump when statements are added. Every statement must be safe to run again.
export const SCHEMA_VERSION = 2;
export const SCHEMA = [
`create table if not exists zakat.meta (id int primary key, version int not null)`,
`create table if not exists zakat.settings (key text primary key, value jsonb not null, updated_at timestamptz not null default now())`,
`create table if not exists zakat.users (
  id serial primary key, email text not null unique, name text not null, password_hash text not null,
  role text not null default 'donor' check (role in ('donor','ngo','reviewer','admin')),
  phone text not null default '', city text not null default '', disabled boolean not null default false,
  created_at timestamptz not null default now())`,
`create table if not exists zakat.sessions (
  token_hash text primary key, user_id int not null references zakat.users(id) on delete cascade,
  expires_at timestamptz not null)`,
`create table if not exists zakat.rate_limits (key text primary key, count int not null, reset_at timestamptz not null)`,
`create table if not exists zakat.ngos (
  id serial primary key, owner_id int not null unique references zakat.users(id) on delete cascade,
  name text not null, registration_number text not null unique, email text not null, phone text not null,
  address text not null, focus_area text not null, description text not null, required_amount numeric not null default 0,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  comment text not null default '', created_at timestamptz not null default now())`,
`create table if not exists zakat.applications (
  id serial primary key, user_id int not null references zakat.users(id) on delete cascade,
  name text not null, cnic text not null, email text not null, phone text not null, address text not null,
  district text not null, scheme text not null, description text not null, amount numeric not null default 0,
  household int not null default 1, monthly_income numeric not null default 0,
  status text not null default 'pending' check (status in ('pending','in_review','needs_info','approved','rejected','withdrawn')),
  comment text not null default '', created_at timestamptz not null default now(), updated_at timestamptz not null default now())`,
`create index if not exists applications_user on zakat.applications(user_id)`,
`create table if not exists zakat.application_events (
  id serial primary key, application_id int not null references zakat.applications(id) on delete cascade,
  actor_id int references zakat.users(id) on delete set null, kind text not null, text text not null default '',
  internal boolean not null default false, created_at timestamptz not null default now())`,
`create table if not exists zakat.documents (
  id serial primary key, application_id int not null references zakat.applications(id) on delete cascade,
  user_id int not null references zakat.users(id) on delete cascade, kind text not null, filename text not null,
  mime text not null, size int not null, data bytea not null, created_at timestamptz not null default now())`,
`create table if not exists zakat.pledges (
  id serial primary key, reference text not null unique, user_id int references zakat.users(id) on delete set null,
  donor_name text not null default '', contact text not null default '', anonymous boolean not null default false,
  amount numeric not null check (amount > 0), cause text not null,
  application_id int references zakat.applications(id) on delete set null,
  ngo_id int references zakat.ngos(id) on delete set null, note text not null default '',
  status text not null default 'pledged' check (status in ('pledged','received','allocated','distributed','cancelled')),
  created_at timestamptz not null default now())`,
`create index if not exists pledges_user on zakat.pledges(user_id)`,
`create table if not exists zakat.pledge_events (
  id serial primary key, pledge_id int not null references zakat.pledges(id) on delete cascade,
  stage text not null, note text not null default '', created_at timestamptz not null default now())`,
`create table if not exists zakat.tickets (
  id serial primary key, user_id int not null references zakat.users(id) on delete cascade,
  subject text not null, description text not null, category text not null default 'general',
  priority text not null default 'medium', status text not null default 'open',
  created_at timestamptz not null default now(), updated_at timestamptz not null default now())`,
`create table if not exists zakat.ticket_replies (
  id serial primary key, ticket_id int not null references zakat.tickets(id) on delete cascade,
  user_id int references zakat.users(id) on delete set null, message text not null,
  created_at timestamptz not null default now())`,
`create table if not exists zakat.stories (
  id serial primary key, user_id int not null references zakat.users(id) on delete cascade,
  name text not null, message text not null, rating int not null check (rating between 1 and 5),
  approved boolean not null default false, created_at timestamptz not null default now())`,
`create table if not exists zakat.updates (
  id serial primary key, title text not null, body text not null, district text not null default '',
  image bytea, image_mime text, created_at timestamptz not null default now())`,
`create table if not exists zakat.notifications (
  id serial primary key, user_id int not null references zakat.users(id) on delete cascade,
  title text not null, body text not null default '', link text not null default '',
  read boolean not null default false, created_at timestamptz not null default now())`,
`create index if not exists notifications_user on zakat.notifications(user_id, read)`,
`create table if not exists zakat.calculations (
  id serial primary key, user_id int not null references zakat.users(id) on delete cascade,
  label text not null, net_wealth numeric not null, nisab numeric not null, zakat numeric not null,
  standard text not null, created_at timestamptz not null default now())`,
// Version 2: Zakat paid against a saved year, one-time password reset codes and the reviewer's registration check.
`create table if not exists zakat.payments (
  id serial primary key, user_id int not null references zakat.users(id) on delete cascade,
  calculation_id int not null references zakat.calculations(id) on delete cascade, paid_on date not null,
  amount numeric not null check (amount > 0), recipient text not null, category text not null, note text not null default '',
  created_at timestamptz not null default now())`,
`create index if not exists payments_user on zakat.payments(user_id)`,
`create table if not exists zakat.reset_codes (
  user_id int primary key references zakat.users(id) on delete cascade, code_hash text not null, expires_at timestamptz not null)`,
`alter table zakat.ngos add column if not exists check_note text not null default ''`,
`alter table zakat.ngos add column if not exists checked_by int references zakat.users(id) on delete set null`,
`alter table zakat.ngos add column if not exists checked_at timestamptz`,
];
