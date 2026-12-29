-- HotelPro relational storage for restaurant operations.
-- Run in the Supabase SQL editor. The app server calls the RPC below using
-- SUPABASE_SECRET_KEY; that key must never be sent to the browser.

create table if not exists public.backups (
  id text primary key,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.menu_items (
  hotel_id text not null,
  product_id text not null,
  name text not null default '',
  category text not null default '',
  unit_price numeric(12,2) not null default 0,
  is_bar boolean not null default false,
  stock numeric(14,3) not null default 0,
  counter_stock numeric(14,3) not null default 0,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (hotel_id, product_id)
);

create table if not exists public.restaurant_tables (
  hotel_id text not null,
  table_id text not null,
  table_name text not null default '',
  status text not null default 'available',
  waiter text not null default '',
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (hotel_id, table_id)
);

create table if not exists public.active_orders (
  hotel_id text not null,
  table_id text not null,
  waiter text not null default '',
  data jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (hotel_id, table_id)
);

create table if not exists public.bills (
  hotel_id text not null,
  invoice_id text not null,
  table_id text not null default '',
  waiter text not null default '',
  subtotal numeric(12,2) not null default 0,
  tax numeric(12,2) not null default 0,
  total numeric(12,2) not null default 0,
  payment_mode text not null default '',
  business_date date,
  receipt_time text not null default '',
  data jsonb not null,
  created_at timestamptz not null default now(),
  primary key (hotel_id, invoice_id)
);

create table if not exists public.bill_items (
  hotel_id text not null,
  invoice_id text not null,
  line_number integer not null,
  product_id text not null default '',
  item_name text not null default '',
  category text not null default '',
  quantity numeric(14,3) not null default 0,
  unit_price numeric(12,2) not null default 0,
  is_bar boolean not null default false,
  data jsonb not null default '{}'::jsonb,
  primary key (hotel_id, invoice_id, line_number),
  foreign key (hotel_id, invoice_id) references public.bills(hotel_id, invoice_id) on delete cascade
);

create table if not exists public.payments (
  hotel_id text not null,
  invoice_id text not null,
  amount numeric(12,2) not null default 0,
  payment_mode text not null default '',
  business_date date,
  data jsonb not null default '{}'::jsonb,
  received_at timestamptz not null default now(),
  primary key (hotel_id, invoice_id),
  foreign key (hotel_id, invoice_id) references public.bills(hotel_id, invoice_id) on delete cascade
);

create table if not exists public.kitchen_tickets (
  hotel_id text not null,
  kot_id text not null,
  table_id text not null default '',
  table_name text not null default '',
  waiter text not null default '',
  status text not null default '',
  business_date date,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (hotel_id, kot_id)
);

create table if not exists public.kitchen_ticket_items (
  hotel_id text not null,
  kot_id text not null,
  line_number integer not null,
  product_id text not null default '',
  item_name text not null default '',
  quantity numeric(14,3) not null default 0,
  data jsonb not null default '{}'::jsonb,
  primary key (hotel_id, kot_id, line_number),
  foreign key (hotel_id, kot_id) references public.kitchen_tickets(hotel_id, kot_id) on delete cascade
);

-- Typed transaction columns plus original JSON for fields that vary by entry type.
create table if not exists public.inventory_entries (
  hotel_id text not null,
  entry_id text not null,
  business_date date,
  item_name text not null default '',
  entry_type text not null default '',
  quantity numeric(14,3) not null default 0,
  unit_cost numeric(12,2) not null default 0,
  supplier text not null default '',
  data jsonb not null default '{}'::jsonb,
  primary key (hotel_id, entry_id)
);

create table if not exists public.accounting_entries (
  hotel_id text not null,
  entry_id text not null,
  business_date date,
  description text not null default '',
  entry_type text not null default '',
  category text not null default '',
  amount numeric(12,2) not null default 0,
  data jsonb not null default '{}'::jsonb,
  primary key (hotel_id, entry_id)
);

create table if not exists public.supplier_entries (
  hotel_id text not null,
  entry_id text not null,
  business_date date,
  supplier_name text not null default '',
  product_name text not null default '',
  quantity numeric(14,3) not null default 0,
  amount numeric(12,2) not null default 0,
  data jsonb not null default '{}'::jsonb,
  primary key (hotel_id, entry_id)
);

create table if not exists public.excise_entries (
  hotel_id text not null,
  entry_id text not null,
  business_date date,
  brand_id text not null default '',
  brand_name text not null default '',
  quantity_sold numeric(14,3) not null default 0,
  rate numeric(12,2) not null default 0,
  total_sale numeric(12,2) not null default 0,
  data jsonb not null default '{}'::jsonb,
  primary key (hotel_id, entry_id)
);

create table if not exists public.hotel_settings (
  hotel_id text primary key,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- Merge append-only histories by stable record id. The incoming copy wins for
-- mutable records such as KOT status, while a stale device cannot erase bills.
create or replace function public.merge_records_by_id(p_existing jsonb, p_incoming jsonb)
returns jsonb
language sql
immutable
set search_path = public
as $$
  with combined as (
    select coalesce(e.value->>'id', e.value::text) as record_key, e.value as payload, 0 as priority
    from jsonb_array_elements(case when jsonb_typeof(coalesce(p_existing, '[]'::jsonb)) = 'array' then coalesce(p_existing, '[]'::jsonb) else '[]'::jsonb end) as e(value)
    union all
    select coalesce(e.value->>'id', e.value::text) as record_key, e.value as payload, 1 as priority
    from jsonb_array_elements(case when jsonb_typeof(coalesce(p_incoming, '[]'::jsonb)) = 'array' then coalesce(p_incoming, '[]'::jsonb) else '[]'::jsonb end) as e(value)
  ), latest as (
    select distinct on (record_key) record_key, payload
    from combined
    order by record_key, priority desc
  )
  select coalesce(jsonb_agg(payload order by record_key), '[]'::jsonb) from latest;
$$;

-- The browser keeps a responsive local cache. Every snapshot is mirrored into
-- queryable tables here in one PostgreSQL transaction, so bills and their lines
-- cannot be partially written.
create or replace function public.sync_hotelpro_snapshot(p_hotel_id text, p_data jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  r jsonb;
  item jsonb;
  n integer;
  table_key text;
  prior_snapshot jsonb;
begin
  if coalesce(trim(p_hotel_id), '') = '' then
    raise exception 'hotel_id is required';
  end if;

  -- Serialize writers for this hotel and merge history before replacing the
  -- compatibility snapshot. This preserves bills written by other devices.
  perform pg_advisory_xact_lock(hashtext('hotelpro:' || p_hotel_id));
  select data into prior_snapshot from backups where id = p_hotel_id for update;
  p_data := coalesce(p_data, '{}'::jsonb);
  p_data := jsonb_set(p_data, '{orders}', public.merge_records_by_id(prior_snapshot->'orders', p_data->'orders'), true);
  p_data := jsonb_set(p_data, '{kots}', public.merge_records_by_id(prior_snapshot->'kots', p_data->'kots'), true);
  p_data := jsonb_set(p_data, '{inventory_logs}', public.merge_records_by_id(prior_snapshot->'inventory_logs', p_data->'inventory_logs'), true);
  p_data := jsonb_set(p_data, '{accounting}', public.merge_records_by_id(prior_snapshot->'accounting', p_data->'accounting'), true);
  p_data := jsonb_set(p_data, '{supplier_logs}', public.merge_records_by_id(prior_snapshot->'supplier_logs', p_data->'supplier_logs'), true);
  p_data := jsonb_set(p_data, '{excise_closing}', public.merge_records_by_id(prior_snapshot->'excise_closing', p_data->'excise_closing'), true);

  insert into backups(id, data, updated_at)
  values (p_hotel_id, p_data, now())
  on conflict (id) do update set data = excluded.data, updated_at = excluded.updated_at;

  for r in select value from jsonb_array_elements(coalesce(p_data->'products', '[]'::jsonb)) loop
    insert into menu_items(hotel_id, product_id, name, category, unit_price, is_bar, stock, counter_stock, data, updated_at)
    values (p_hotel_id, coalesce(r->>'id',''), coalesce(r->>'name',''), coalesce(r->>'category',''),
      coalesce(nullif(r->>'price','')::numeric,0), coalesce((r->>'isBar')::boolean,false),
      coalesce(nullif(r->>'stock','')::numeric,0), coalesce(nullif(r->>'counterStock','')::numeric,0), r, now())
    on conflict (hotel_id, product_id) do update set name=excluded.name, category=excluded.category,
      unit_price=excluded.unit_price, is_bar=excluded.is_bar, stock=excluded.stock,
      counter_stock=excluded.counter_stock, data=excluded.data, updated_at=now();
  end loop;

  for r in select value from jsonb_array_elements(coalesce(p_data->'tables', '[]'::jsonb)) loop
    insert into restaurant_tables(hotel_id, table_id, table_name, status, waiter, data, updated_at)
    values (p_hotel_id, coalesce(r->>'id',''), coalesce(r->>'number',''), coalesce(r->>'status','available'), coalesce(r->>'waiter',''), r, now())
    on conflict (hotel_id, table_id) do update set table_name=excluded.table_name, status=excluded.status,
      waiter=excluded.waiter, data=excluded.data, updated_at=now();
  end loop;

  delete from active_orders where hotel_id = p_hotel_id;
  for table_key, r in select key, value from jsonb_each(coalesce(p_data->'active_orders', '{}'::jsonb)) loop
    insert into active_orders(hotel_id, table_id, waiter, data, updated_at)
    values (p_hotel_id, table_key, coalesce(r->>'waiter',''), r, now());
  end loop;

  for r in select value from jsonb_array_elements(coalesce(p_data->'orders', '[]'::jsonb)) loop
    insert into bills(hotel_id, invoice_id, table_id, waiter, subtotal, tax, total, payment_mode, business_date, receipt_time, data)
    values (p_hotel_id, coalesce(r->>'id',''), coalesce(r->>'tableId',''), coalesce(r->>'waiter',''),
      coalesce(nullif(r->>'subtotal','')::numeric,0), coalesce(nullif(r->>'tax','')::numeric,0),
      coalesce(nullif(r->>'total','')::numeric,0), coalesce(r->>'paymentMode',''),
      case when coalesce(r->>'date','') ~ '^\d{4}-\d{2}-\d{2}$' then (r->>'date')::date else null end,
      coalesce(r->>'timestamp',''), r)
    on conflict (hotel_id, invoice_id) do update set table_id=excluded.table_id, waiter=excluded.waiter,
      subtotal=excluded.subtotal, tax=excluded.tax, total=excluded.total, payment_mode=excluded.payment_mode,
      business_date=excluded.business_date, receipt_time=excluded.receipt_time, data=excluded.data;

    insert into payments(hotel_id, invoice_id, amount, payment_mode, business_date, data)
    values (p_hotel_id, coalesce(r->>'id',''), coalesce(nullif(r->>'total','')::numeric,0),
      coalesce(r->>'paymentMode',''), case when coalesce(r->>'date','') ~ '^\d{4}-\d{2}-\d{2}$' then (r->>'date')::date else null end, r)
    on conflict (hotel_id, invoice_id) do update set amount=excluded.amount, payment_mode=excluded.payment_mode,
      business_date=excluded.business_date, data=excluded.data;

    delete from bill_items where hotel_id=p_hotel_id and invoice_id=coalesce(r->>'id','');
    n := 0;
    for item in select value from jsonb_array_elements(coalesce(r->'items','[]'::jsonb)) loop
      n := n + 1;
      insert into bill_items(hotel_id, invoice_id, line_number, product_id, item_name, category, quantity, unit_price, is_bar, data)
      values (p_hotel_id, coalesce(r->>'id',''), n, coalesce(item->>'id',''), coalesce(item->>'name',''),
        coalesce(item->>'category',''), coalesce(nullif(item->>'qty','')::numeric,0), coalesce(nullif(item->>'price','')::numeric,0),
        coalesce((item->>'isBar')::boolean,false), item);
    end loop;
  end loop;

  for r in select value from jsonb_array_elements(coalesce(p_data->'kots', '[]'::jsonb)) loop
    insert into kitchen_tickets(hotel_id, kot_id, table_id, table_name, waiter, status, business_date, data, updated_at)
    values (p_hotel_id, coalesce(r->>'id',''), coalesce(r->>'tableId',''), coalesce(r->>'tableName',''),
      coalesce(r->>'waiter',''), coalesce(r->>'status',''),
      case when coalesce(r->>'date','') ~ '^\d{4}-\d{2}-\d{2}$' then (r->>'date')::date else null end, r, now())
    on conflict (hotel_id, kot_id) do update set table_id=excluded.table_id, table_name=excluded.table_name,
      waiter=excluded.waiter, status=excluded.status, business_date=excluded.business_date, data=excluded.data, updated_at=now();
    delete from kitchen_ticket_items where hotel_id=p_hotel_id and kot_id=coalesce(r->>'id','');
    n := 0;
    for item in select value from jsonb_array_elements(coalesce(r->'items','[]'::jsonb)) loop
      n := n + 1;
      insert into kitchen_ticket_items(hotel_id, kot_id, line_number, product_id, item_name, quantity, data)
      values (p_hotel_id, coalesce(r->>'id',''), n, coalesce(item->>'id',''), coalesce(item->>'name',''), coalesce(nullif(item->>'qty','')::numeric,0), item);
    end loop;
  end loop;

  for r in select value from jsonb_array_elements(coalesce(p_data->'inventory_logs', '[]'::jsonb)) loop
    insert into inventory_entries(hotel_id, entry_id, business_date, item_name, entry_type, quantity, unit_cost, supplier, data)
    values (p_hotel_id, coalesce(r->>'id',''), case when coalesce(r->>'date','') ~ '^\d{4}-\d{2}-\d{2}$' then (r->>'date')::date else null end,
      coalesce(r->>'name',''), coalesce(r->>'type',''), coalesce(nullif(r->>'qty','')::numeric,0), coalesce(nullif(r->>'price','')::numeric,0), coalesce(r->>'supplier',''), r)
    on conflict (hotel_id, entry_id) do update set business_date=excluded.business_date, item_name=excluded.item_name,
      entry_type=excluded.entry_type, quantity=excluded.quantity, unit_cost=excluded.unit_cost, supplier=excluded.supplier, data=excluded.data;
  end loop;

  for r in select value from jsonb_array_elements(coalesce(p_data->'accounting', '[]'::jsonb)) loop
    insert into accounting_entries(hotel_id, entry_id, business_date, description, entry_type, category, amount, data)
    values (p_hotel_id, coalesce(r->>'id',''), case when coalesce(r->>'date','') ~ '^\d{4}-\d{2}-\d{2}$' then (r->>'date')::date else null end,
      coalesce(r->>'description',''), coalesce(r->>'type',''), coalesce(r->>'category',''), coalesce(nullif(r->>'amount','')::numeric,0), r)
    on conflict (hotel_id, entry_id) do update set business_date=excluded.business_date, description=excluded.description,
      entry_type=excluded.entry_type, category=excluded.category, amount=excluded.amount, data=excluded.data;
  end loop;

  for r in select value from jsonb_array_elements(coalesce(p_data->'supplier_logs', '[]'::jsonb)) loop
    insert into supplier_entries(hotel_id, entry_id, business_date, supplier_name, product_name, quantity, amount, data)
    values (p_hotel_id, coalesce(r->>'id',''), case when coalesce(r->>'date','') ~ '^\d{4}-\d{2}-\d{2}$' then (r->>'date')::date else null end,
      coalesce(r->>'supplierName',''), coalesce(r->>'productName',''), coalesce(nullif(r->>'qty','')::numeric,0), coalesce(nullif(r->>'amount','')::numeric,0), r)
    on conflict (hotel_id, entry_id) do update set business_date=excluded.business_date, supplier_name=excluded.supplier_name,
      product_name=excluded.product_name, quantity=excluded.quantity, amount=excluded.amount, data=excluded.data;
  end loop;

  for r in select value from jsonb_array_elements(coalesce(p_data->'excise_closing', '[]'::jsonb)) loop
    insert into excise_entries(hotel_id, entry_id, business_date, brand_id, brand_name, quantity_sold, rate, total_sale, data)
    values (p_hotel_id, coalesce(r->>'id',''), case when coalesce(r->>'date','') ~ '^\d{4}-\d{2}-\d{2}$' then (r->>'date')::date else null end,
      coalesce(r->>'brandId',''), coalesce(r->>'brandName',''), coalesce(nullif(r->>'qtySold','')::numeric,0),
      coalesce(nullif(r->>'rate','')::numeric,0), coalesce(nullif(r->>'totalSale','')::numeric,0), r)
    on conflict (hotel_id, entry_id) do update set business_date=excluded.business_date, brand_id=excluded.brand_id,
      brand_name=excluded.brand_name, quantity_sold=excluded.quantity_sold, rate=excluded.rate, total_sale=excluded.total_sale, data=excluded.data;
  end loop;

  insert into hotel_settings(hotel_id, data, updated_at)
  values (p_hotel_id, coalesce(p_data->'hotel_settings','{}'::jsonb), now())
  on conflict (hotel_id) do update set data=excluded.data, updated_at=now();

  return jsonb_build_object('status','ok','bills',jsonb_array_length(coalesce(p_data->'orders','[]'::jsonb)));
end;
$$;

revoke all on function public.sync_hotelpro_snapshot(text, jsonb) from public, anon, authenticated;
grant execute on function public.sync_hotelpro_snapshot(text, jsonb) to service_role;
revoke all on function public.merge_records_by_id(jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.merge_records_by_id(jsonb, jsonb) to service_role;

alter table public.backups enable row level security;
alter table public.menu_items enable row level security;
alter table public.restaurant_tables enable row level security;
alter table public.active_orders enable row level security;
alter table public.bills enable row level security;
alter table public.bill_items enable row level security;
alter table public.payments enable row level security;
alter table public.kitchen_tickets enable row level security;
alter table public.kitchen_ticket_items enable row level security;
alter table public.inventory_entries enable row level security;
alter table public.accounting_entries enable row level security;
alter table public.supplier_entries enable row level security;
alter table public.excise_entries enable row level security;
alter table public.hotel_settings enable row level security;
