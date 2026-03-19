-- CashFlow Database Schema
-- Run this in your Supabase SQL Editor (Dashboard > SQL Editor > New Query)

-- Enable UUID generation
create extension if not exists "uuid-ossp";

-- ============================================
-- ACCOUNTS
-- ============================================
create table public.accounts (
  id uuid default uuid_generate_v4() primary key,
  user_id text not null,
  name text not null,
  type text not null check (type in ('checking', 'savings', 'credit')),
  created_at timestamptz default now() not null
);

alter table public.accounts enable row level security;

create policy "Users can view own accounts"
  on public.accounts for select
  using (user_id = current_setting('request.jwt.claims', true)::json->>'sub');

create policy "Users can insert own accounts"
  on public.accounts for insert
  with check (user_id = current_setting('request.jwt.claims', true)::json->>'sub');

create policy "Users can update own accounts"
  on public.accounts for update
  using (user_id = current_setting('request.jwt.claims', true)::json->>'sub');

create policy "Users can delete own accounts"
  on public.accounts for delete
  using (user_id = current_setting('request.jwt.claims', true)::json->>'sub');

-- ============================================
-- CATEGORIES
-- ============================================
create table public.categories (
  id uuid default uuid_generate_v4() primary key,
  user_id text not null,
  name text not null,
  icon text not null default 'Tag',
  color text not null default '#94a3b8',
  is_default boolean default false,
  created_at timestamptz default now() not null
);

alter table public.categories enable row level security;

create policy "Users can view own categories"
  on public.categories for select
  using (user_id = current_setting('request.jwt.claims', true)::json->>'sub');

create policy "Users can insert own categories"
  on public.categories for insert
  with check (user_id = current_setting('request.jwt.claims', true)::json->>'sub');

create policy "Users can update own categories"
  on public.categories for update
  using (user_id = current_setting('request.jwt.claims', true)::json->>'sub');

create policy "Users can delete own categories"
  on public.categories for delete
  using (user_id = current_setting('request.jwt.claims', true)::json->>'sub');

-- ============================================
-- STATEMENTS
-- ============================================
create table public.statements (
  id uuid default uuid_generate_v4() primary key,
  user_id text not null,
  account_id uuid references public.accounts(id) on delete cascade,
  image_url text not null,
  month integer not null check (month between 1 and 12),
  year integer not null,
  status text not null default 'processing' check (status in ('processing', 'completed', 'failed')),
  created_at timestamptz default now() not null
);

alter table public.statements enable row level security;

create policy "Users can view own statements"
  on public.statements for select
  using (user_id = current_setting('request.jwt.claims', true)::json->>'sub');

create policy "Users can insert own statements"
  on public.statements for insert
  with check (user_id = current_setting('request.jwt.claims', true)::json->>'sub');

create policy "Users can update own statements"
  on public.statements for update
  using (user_id = current_setting('request.jwt.claims', true)::json->>'sub');

create policy "Users can delete own statements"
  on public.statements for delete
  using (user_id = current_setting('request.jwt.claims', true)::json->>'sub');

-- ============================================
-- TRANSACTIONS
-- ============================================
create table public.transactions (
  id uuid default uuid_generate_v4() primary key,
  user_id text not null,
  statement_id uuid references public.statements(id) on delete set null,
  account_id uuid references public.accounts(id) on delete cascade,
  category_id uuid references public.categories(id) on delete set null,
  date date not null,
  description text not null,
  amount numeric(12, 2) not null,
  type text not null check (type in ('income', 'expense')),
  is_confirmed boolean default false,
  created_at timestamptz default now() not null
);

alter table public.transactions enable row level security;

create policy "Users can view own transactions"
  on public.transactions for select
  using (user_id = current_setting('request.jwt.claims', true)::json->>'sub');

create policy "Users can insert own transactions"
  on public.transactions for insert
  with check (user_id = current_setting('request.jwt.claims', true)::json->>'sub');

create policy "Users can update own transactions"
  on public.transactions for update
  using (user_id = current_setting('request.jwt.claims', true)::json->>'sub');

create policy "Users can delete own transactions"
  on public.transactions for delete
  using (user_id = current_setting('request.jwt.claims', true)::json->>'sub');

-- ============================================
-- CATEGORY RULES
-- ============================================
create table public.category_rules (
  id uuid default uuid_generate_v4() primary key,
  user_id text not null,
  match_pattern text not null,
  category_id uuid references public.categories(id) on delete cascade,
  created_at timestamptz default now() not null
);

alter table public.category_rules enable row level security;

create policy "Users can view own rules"
  on public.category_rules for select
  using (user_id = current_setting('request.jwt.claims', true)::json->>'sub');

create policy "Users can insert own rules"
  on public.category_rules for insert
  with check (user_id = current_setting('request.jwt.claims', true)::json->>'sub');

create policy "Users can update own rules"
  on public.category_rules for update
  using (user_id = current_setting('request.jwt.claims', true)::json->>'sub');

create policy "Users can delete own rules"
  on public.category_rules for delete
  using (user_id = current_setting('request.jwt.claims', true)::json->>'sub');

-- ============================================
-- BUDGETS
-- ============================================
create table public.budgets (
  id uuid default uuid_generate_v4() primary key,
  user_id text not null,
  category_id uuid references public.categories(id) on delete cascade,
  monthly_limit numeric(12, 2) not null,
  created_at timestamptz default now() not null,
  unique (user_id, category_id)
);

alter table public.budgets enable row level security;

create policy "Users can view own budgets"
  on public.budgets for select
  using (user_id = current_setting('request.jwt.claims', true)::json->>'sub');

create policy "Users can insert own budgets"
  on public.budgets for insert
  with check (user_id = current_setting('request.jwt.claims', true)::json->>'sub');

create policy "Users can update own budgets"
  on public.budgets for update
  using (user_id = current_setting('request.jwt.claims', true)::json->>'sub');

create policy "Users can delete own budgets"
  on public.budgets for delete
  using (user_id = current_setting('request.jwt.claims', true)::json->>'sub');

-- ============================================
-- STORAGE BUCKET for statement images
-- ============================================
insert into storage.buckets (id, name, public)
values ('statements', 'statements', true)
on conflict (id) do nothing;

create policy "Users can upload statements"
  on storage.objects for insert
  with check (bucket_id = 'statements');

create policy "Anyone can view statements"
  on storage.objects for select
  using (bucket_id = 'statements');

-- ============================================
-- INDEXES for performance
-- ============================================
create index idx_transactions_user_date on public.transactions(user_id, date desc);
create index idx_transactions_category on public.transactions(category_id);
create index idx_transactions_account on public.transactions(account_id);
create index idx_category_rules_user on public.category_rules(user_id);
create index idx_budgets_user on public.budgets(user_id);
create index idx_statements_user on public.statements(user_id);
