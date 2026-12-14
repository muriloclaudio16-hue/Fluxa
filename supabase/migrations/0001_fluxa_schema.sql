-- Fluxa — schema inicial (Supabase / Postgres)
-- Rode no SQL Editor do Supabase ou via `supabase db push`.
-- Valores monetários em centavos inteiros. RLS: cada usuário só acessa os próprios dados.

create extension if not exists pgcrypto;

-- ============ perfis / assinatura ============
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  name text,
  plan text not null default 'free' check (plan in ('free', 'premium')),
  premium_until timestamptz,
  asaas_customer_id text,
  asaas_subscription_id text,
  subscription_cycle text check (subscription_cycle in ('monthly', 'yearly')),
  subscription_status text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, name)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'name', null)
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.is_premium(uid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = uid
      and plan = 'premium'
      and (premium_until is null or premium_until > now())
  );
$$;

-- ============ entidades da planilha ============
create table if not exists public.incomes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  date date not null,
  description text not null check (char_length(description) between 1 and 160),
  category text not null,
  source text,
  amount_cents bigint not null check (amount_cents > 0),
  status text not null default 'received' check (status in ('received', 'pending')),
  created_at timestamptz not null default now()
);

create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  date date not null,
  description text not null check (char_length(description) between 1 and 160),
  category text not null,
  kind text not null default 'variable' check (kind in ('fixed', 'variable')),
  payment_method text not null,
  amount_cents bigint not null check (amount_cents > 0),
  due_date date,
  status text not null default 'pending' check (status in ('paid', 'pending')),
  created_at timestamptz not null default now()
);

create table if not exists public.cards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  bank text,
  limit_cents bigint not null check (limit_cents >= 0),
  closing_day int not null check (closing_day between 1 and 31),
  due_day int not null check (due_day between 1 and 31),
  created_at timestamptz not null default now()
);

create table if not exists public.card_purchases (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  card_id uuid not null references public.cards (id) on delete cascade,
  date date not null,
  description text not null check (char_length(description) between 1 and 160),
  amount_cents bigint not null check (amount_cents > 0),
  category text not null,
  note text,
  invoice_month text not null check (invoice_month ~ '^\d{4}-(0[1-9]|1[0-2])$'),
  created_at timestamptz not null default now()
);

create table if not exists public.installment_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  card_id uuid references public.cards (id) on delete set null,
  description text not null check (char_length(description) between 1 and 160),
  payment_method text not null,
  category text not null,
  total_cents bigint not null check (total_cents > 0),
  installments_count int not null check (installments_count between 2 and 120),
  first_due_date date not null,
  paid_count int not null default 0
    check (paid_count >= 0 and paid_count <= installments_count),
  created_at timestamptz not null default now()
);

create table if not exists public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  target_cents bigint not null check (target_cents > 0),
  saved_cents bigint not null default 0 check (saved_cents >= 0),
  saved_this_month_cents bigint not null default 0 check (saved_this_month_cents >= 0),
  deadline date,
  created_at timestamptz not null default now()
);

create index if not exists incomes_user_date_idx on public.incomes (user_id, date);
create index if not exists expenses_user_date_idx on public.expenses (user_id, date);
create index if not exists cards_user_idx on public.cards (user_id);
create index if not exists card_purchases_user_invoice_idx
  on public.card_purchases (user_id, invoice_month);
create index if not exists installment_plans_user_idx
  on public.installment_plans (user_id);
create index if not exists goals_user_idx on public.goals (user_id);
create unique index if not exists profiles_asaas_customer_idx
  on public.profiles (asaas_customer_id) where asaas_customer_id is not null;
create unique index if not exists profiles_asaas_subscription_idx
  on public.profiles (asaas_subscription_id) where asaas_subscription_id is not null;

-- ============ limites do plano grátis no banco ============
create or replace function public.enforce_free_card_limit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_premium(new.user_id)
     and (select count(*) from public.cards where user_id = new.user_id) >= 1 then
    raise exception 'FREE_PLAN_CARD_LIMIT';
  end if;
  return new;
end;
$$;

drop trigger if exists enforce_free_card_limit on public.cards;
create trigger enforce_free_card_limit
  before insert on public.cards
  for each row execute function public.enforce_free_card_limit();

create or replace function public.enforce_free_goal_limit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_premium(new.user_id)
     and (select count(*) from public.goals where user_id = new.user_id) >= 2 then
    raise exception 'FREE_PLAN_GOAL_LIMIT';
  end if;
  return new;
end;
$$;

drop trigger if exists enforce_free_goal_limit on public.goals;
create trigger enforce_free_goal_limit
  before insert on public.goals
  for each row execute function public.enforce_free_goal_limit();

-- ============ RLS ============
alter table public.profiles enable row level security;
alter table public.incomes enable row level security;
alter table public.expenses enable row level security;
alter table public.cards enable row level security;
alter table public.card_purchases enable row level security;
alter table public.installment_plans enable row level security;
alter table public.goals enable row level security;

-- Perfil: usuário lê e atualiza dados básicos, mas NÃO altera plano/assinatura.
-- (plan/premium_until/asaas_* só mudam via service role no webhook/checkout.)
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles
  for select using (auth.uid() = id);

drop policy if exists "profiles_update_own_name" on public.profiles;
create policy "profiles_update_own_name" on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);

revoke update on public.profiles from authenticated;
grant update (name) on public.profiles to authenticated;
grant select on public.profiles to authenticated;

do $$
declare
  t text;
begin
  foreach t in array array[
    'incomes', 'expenses', 'cards', 'card_purchases', 'installment_plans', 'goals'
  ]
  loop
    execute format('drop policy if exists "%s_own" on public.%I', t, t);
    execute format(
      'create policy "%s_own" on public.%I for all '
      'using (auth.uid() = user_id) with check (auth.uid() = user_id)',
      t, t
    );
    execute format(
      'grant select, insert, update, delete on public.%I to authenticated', t
    );
  end loop;
end;
$$;
