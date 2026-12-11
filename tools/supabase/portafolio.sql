-- Valoraciones por estrellas y conteo de descargas por clics del portafolio.
-- Se ejecuta una vez en el SQL Editor de Supabase (o como migración). Se puede volver a ejecutar sin perder datos.
-- Las tablas viven en el esquema privado «portafolio», que la API no expone: el navegador solo puede usar
-- las tres funciones públicas de abajo con la clave pública (publishable/anon).

create schema if not exists portafolio;
revoke all on schema portafolio from public, anon, authenticated;

create table if not exists portafolio.descargas (
  proyecto text primary key check (proyecto ~ '^[A-Za-z0-9_-]{1,60}$'),
  total    bigint not null default 0 check (total >= 0)
);

create table if not exists portafolio.votos (
  proyecto  text not null check (proyecto ~ '^[A-Za-z0-9_-]{1,60}$'),
  voter     text not null check (length(voter) between 8 and 64),
  estrellas smallint not null check (estrellas between 1 and 5),
  creado    timestamptz not null default now(),
  primary key (proyecto, voter)
);

-- Último clic contado por red (huella con sal, nunca la IP en claro), para que recargar y volver a tocar
-- el botón no infle el total. Se limpian solos los registros de más de un día.
create table if not exists portafolio.ultimos_clics (
  proyecto text not null,
  huella   text not null,
  momento  timestamptz not null default now(),
  primary key (proyecto, huella)
);

-- Sal secreta para la huella: se crea una sola vez y nunca sale de la base.
create table if not exists portafolio.sal (id boolean primary key default true check (id), valor text not null);
insert into portafolio.sal (valor) values (gen_random_uuid()::text) on conflict (id) do nothing;

alter table portafolio.sal           enable row level security;
alter table portafolio.descargas     enable row level security;
alter table portafolio.votos         enable row level security;
alter table portafolio.ultimos_clics enable row level security;

create or replace function public.portafolio_resumen()
returns table (proyecto text, promedio numeric, votos bigint, descargas bigint)
language sql stable security definer set search_path = '' as $$
  select k.proyecto,
         round(avg(v.estrellas)::numeric, 2),
         count(v.voter),
         coalesce(max(d.total), 0)
  from (select d0.proyecto from portafolio.descargas d0 union select v0.proyecto from portafolio.votos v0) k
  left join portafolio.votos v on v.proyecto = k.proyecto
  left join portafolio.descargas d on d.proyecto = k.proyecto
  group by k.proyecto;
$$;

create or replace function public.portafolio_votar(p_proyecto text, p_voter text, p_estrellas int)
returns table (proyecto text, promedio numeric, votos bigint, descargas bigint)
language plpgsql security definer set search_path = '' as $$
begin
  if p_proyecto !~ '^[A-Za-z0-9_-]{1,60}$' or length(coalesce(p_voter, '')) not between 8 and 64 or p_estrellas not between 1 and 5 then
    raise exception 'datos no válidos';
  end if;
  insert into portafolio.votos as v (proyecto, voter, estrellas) values (p_proyecto, p_voter, p_estrellas)
  on conflict on constraint votos_pkey do update set estrellas = excluded.estrellas, creado = now();
  return query select r.* from public.portafolio_resumen() r where r.proyecto = p_proyecto;
end;
$$;

create or replace function public.portafolio_sumar_descarga(p_proyecto text)
returns bigint
language plpgsql security definer set search_path = '' as $$
declare
  ip text := split_part(coalesce(current_setting('request.headers', true)::json ->> 'x-forwarded-for', ''), ',', 1);
  h text;
  n bigint;
begin
  if p_proyecto !~ '^[A-Za-z0-9_-]{1,60}$' then raise exception 'proyecto no válido'; end if;
  if ip <> '' then
    select md5(s.valor || ':' || p_proyecto || ':' || trim(ip)) into h from portafolio.sal s;
    if exists (select 1 from portafolio.ultimos_clics c where c.proyecto = p_proyecto and c.huella = h and c.momento > now() - interval '10 minutes') then
      select d.total into n from portafolio.descargas d where d.proyecto = p_proyecto;
      return coalesce(n, 0);
    end if;
    insert into portafolio.ultimos_clics (proyecto, huella) values (p_proyecto, h)
    on conflict (proyecto, huella) do update set momento = now();
    delete from portafolio.ultimos_clics c where c.momento < now() - interval '1 day';
  end if;
  insert into portafolio.descargas as d (proyecto, total) values (p_proyecto, 1)
  on conflict (proyecto) do update set total = d.total + 1
  returning d.total into n;
  return n;
end;
$$;

revoke all on function public.portafolio_resumen() from public;
revoke all on function public.portafolio_votar(text, text, int) from public;
revoke all on function public.portafolio_sumar_descarga(text) from public;
grant execute on function public.portafolio_resumen() to anon, authenticated;
grant execute on function public.portafolio_votar(text, text, int) to anon, authenticated;
grant execute on function public.portafolio_sumar_descarga(text) to anon, authenticated;
