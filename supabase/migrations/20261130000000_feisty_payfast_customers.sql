-- ===========================================================================
--  FEISTY™ — Payfast payments, customer rows and durable rate limits
-- ===========================================================================
--
--  Runs after the storefront schema, and like it is safe to run any number
--  of times (`npm run db:migrate` applies every file, in order, each time).
--
--  • Orders can be paid with Payfast. Only the server, with the secret key,
--    can mark one paid — through record_payfast_payment, after it has
--    verified Payfast's notification (src/server/payfast.ts).
--  • Customer data is private to its owner: a signed-in customer sees only
--    their own profile and their own orders, and the catalog stays public
--    read-only. (The shop has no customer sign-in yet; these rules are in
--    place for when it does, and they lock everything down until then.)
--  • Rate limits for sign-in and checkout live in the database, so they
--    hold across Netlify's many short-lived servers.

-- ------------------------------------------------------- orders: Payfast

alter table public.orders drop constraint if exists orders_payment_method_check;
alter table public.orders add constraint orders_payment_method_check
  check (payment_method in ('cod', 'bank_transfer', 'whatsapp', 'payfast'));

-- Marks an order paid from a Payfast notification the server has already
-- verified (signature, source, amount and Payfast's own confirmation). The
-- amount and payment method are checked again here, under a row lock, so a
-- notification can never pay for a different order or a different total.
-- Returns what happened: paid, already-paid, noted, not-found,
-- wrong-method, amount-mismatch or not-unpaid.
create or replace function public.record_payfast_payment(
  p_order_id uuid,
  p_amount numeric,
  p_payment_status text,
  p_pf_payment_id text
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_order public.orders%rowtype;
  v_now text := to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"');
  v_reference text := left(regexp_replace(coalesce(p_pf_payment_id, ''), '[^A-Za-z0-9-]', '', 'g'), 40);
begin
  select * into v_order from public.orders where id = p_order_id for update;
  if not found then
    return 'not-found';
  end if;
  if v_order.payment_method <> 'payfast' then
    return 'wrong-method';
  end if;
  if p_amount is null or abs(v_order.total - p_amount) > 0.01 then
    return 'amount-mismatch';
  end if;

  if p_payment_status = 'COMPLETE' then
    if v_order.payment_status = 'paid' then
      return 'already-paid';
    end if;
    if v_order.payment_status <> 'unpaid' then
      return 'not-unpaid';
    end if;
    update public.orders
       set payment_status = 'paid',
           events = events || jsonb_build_array(jsonb_build_object(
             'at', v_now, 'kind', 'payment', 'from', 'unpaid', 'to', 'paid', 'by', 'payfast',
             'note', 'Paid with Payfast (payment ' || v_reference || '), verified with Payfast.'))
     where id = p_order_id;
    return 'paid';
  end if;

  if v_order.payment_status = 'unpaid' then
    update public.orders
       set events = events || jsonb_build_array(jsonb_build_object(
             'at', v_now, 'kind', 'note', 'by', 'payfast',
             'note', 'Payfast reported this payment as ' || left(regexp_replace(coalesce(p_payment_status, ''), '[^A-Z_]', '', 'g'), 20) || '.'))
     where id = p_order_id;
  end if;
  return 'noted';
end;
$$;

revoke all on function public.record_payfast_payment(uuid, numeric, text, text) from public, anon, authenticated;
grant execute on function public.record_payfast_payment(uuid, numeric, text, text) to service_role;

-- ------------------------------------------------------ customers' orders

-- Which customer account an order belongs to, when it was placed signed in.
-- Orders placed without an account (all of them, today) have none.
alter table public.orders add column if not exists customer_id uuid references auth.users (id) on delete set null;
create index if not exists orders_customer_idx on public.orders (customer_id) where customer_id is not null;

-- A customer's own orders, and only the columns meant for them: the
-- seller's internal note and the link secret never leave the database.
-- (A row policy on the table itself would expose every column of the row.)
create or replace function public.my_orders()
returns table (
  id uuid,
  number bigint,
  status text,
  payment_method text,
  payment_status text,
  currency text,
  items jsonb,
  subtotal numeric,
  shipping_fee numeric,
  total numeric,
  shipping_method jsonb,
  address jsonb,
  customer_note text,
  created_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select o.id, o.number, o.status, o.payment_method, o.payment_status, o.currency, o.items,
         o.subtotal, o.shipping_fee, o.total, o.shipping_method, o.address, o.customer_note, o.created_at
    from public.orders o
   where auth.uid() is not null
     and o.customer_id = auth.uid()
   order by o.created_at desc;
$$;

revoke all on function public.my_orders() from public, anon;
grant execute on function public.my_orders() to authenticated;

-- ---------------------------------------------------------------- profiles

create table if not exists public.profiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  full_name  text not null default '' check (length(full_name) <= 80),
  phone      text not null default '' check (length(phone) <= 30),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop trigger if exists profiles_updated_at on public.profiles;
create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

drop policy if exists "customers read their own profile" on public.profiles;
create policy "customers read their own profile" on public.profiles
  for select to authenticated using (id = auth.uid() or public.is_admin());
drop policy if exists "customers create their own profile" on public.profiles;
create policy "customers create their own profile" on public.profiles
  for insert to authenticated with check (id = auth.uid());
drop policy if exists "customers update their own profile" on public.profiles;
create policy "customers update their own profile" on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- Whatever the project's defaults grant on new tables: no public access,
-- and signed-in users may read, create and edit (never delete) — the rows
-- the policies above allow them.
revoke all on public.profiles from anon, authenticated;
grant select, insert, update on public.profiles to authenticated;
grant all on public.profiles to service_role;

-- ------------------------------------------------------------- rate limits

-- Fixed windows keyed by a SHA-256 of "<action>:<client address>": the
-- address itself is never stored. Only the server uses it, through the
-- function below; no API role can read or change the table.
create table if not exists public.rate_limits (
  key_hash          text primary key check (key_hash ~ '^[0-9a-f]{64}$'),
  window_started_at timestamptz not null,
  hits              integer not null check (hits >= 0)
);

alter table public.rate_limits enable row level security;
revoke all on public.rate_limits from anon, authenticated;
grant all on public.rate_limits to service_role;

-- Counts one attempt; true while the caller is within p_limit per window.
create or replace function public.hit_rate_limit(p_key_hash text, p_limit integer, p_window_seconds integer)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_hits integer;
  v_expired timestamptz := now() - make_interval(secs => greatest(p_window_seconds, 1));
begin
  insert into public.rate_limits as r (key_hash, window_started_at, hits)
  values (p_key_hash, now(), 1)
  on conflict (key_hash) do update
     set hits = case when r.window_started_at <= v_expired then 1 else r.hits + 1 end,
         window_started_at = case when r.window_started_at <= v_expired then now() else r.window_started_at end
  returning hits into v_hits;

  -- Now and then, forget windows that ended long ago.
  if random() < 0.02 then
    delete from public.rate_limits where window_started_at < now() - interval '1 day';
  end if;

  return v_hits <= p_limit;
end;
$$;

revoke all on function public.hit_rate_limit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.hit_rate_limit(text, integer, integer) to service_role;
