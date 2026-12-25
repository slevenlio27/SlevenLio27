-- Estrellas y descargas de www.slevenlio27.com.
-- Las tablas viven en el esquema «portafolio», que la API no expone. El sitio solo usa las tres
-- funciones public.portafolio_*, y ninguna devuelve votos individuales ni identificadores.
create schema if not exists portafolio;
revoke all on schema portafolio from public, anon, authenticated;

-- Un voto por navegador y proyecto; votar otra vez lo cambia.
create table portafolio.votos (
  proyecto text not null check (proyecto ~ '^[A-Za-z0-9_-]{1,60}$'),
  voter uuid not null,
  estrellas smallint not null check (estrellas between 1 and 5),
  creado timestamptz not null default now(),
  actualizado timestamptz not null default now(),
  primary key (proyecto, voter)
);
create index votos_creado_idx on portafolio.votos (proyecto, creado);

-- Una fila por proyecto y día (hora de Nicaragua), para ver cómo avanzan las descargas.
create table portafolio.descargas (
  proyecto text not null check (proyecto ~ '^[A-Za-z0-9_-]{1,60}$'),
  dia date not null,
  total integer not null default 0 check (total >= 0),
  primary key (proyecto, dia)
);

-- RLS sin políticas: nadie lee ni escribe las tablas directamente desde la API.
alter table portafolio.votos enable row level security;
alter table portafolio.descargas enable row level security;
revoke all on all tables in schema portafolio from public, anon, authenticated;

-- SECURITY DEFINER a propósito: son la única puerta de entrada, y las visitas del sitio no inician sesión.
create function public.portafolio_resumen()
returns table (proyecto text, promedio numeric, votos bigint, descargas bigint)
language sql stable security definer set search_path = ''
as $$
  select coalesce(v.proyecto, d.proyecto), v.promedio, coalesce(v.votos, 0), coalesce(d.total, 0)
  from (select x.proyecto, round(avg(x.estrellas), 2) as promedio, count(*) as votos
        from portafolio.votos x group by x.proyecto) v
  full join (select y.proyecto, sum(y.total) as total
        from portafolio.descargas y group by y.proyecto) d on d.proyecto = v.proyecto;
$$;

create function public.portafolio_votar(p_proyecto text, p_voter uuid, p_estrellas integer)
returns table (proyecto text, promedio numeric, votos bigint, descargas bigint)
language plpgsql security definer set search_path = ''
as $$
#variable_conflict use_column
begin
  if p_voter is null or p_estrellas is null or p_estrellas not between 1 and 5
     or p_proyecto is null or p_proyecto !~ '^[A-Za-z0-9_-]{1,60}$' then
    raise exception 'voto no válido' using errcode = '22023';
  end if;
  update portafolio.votos v set estrellas = p_estrellas, actualizado = now()
   where v.proyecto = p_proyecto and v.voter = p_voter;
  if not found then
    -- Topes contra abuso: 50 proyectos distintos y 200 votos nuevos por proyecto en 24 horas.
    if (select count(*) from portafolio.votos v
         where v.proyecto = p_proyecto and v.creado > now() - interval '1 day') >= 200
       or (not exists (select 1 from portafolio.votos v where v.proyecto = p_proyecto)
           and (select count(distinct v.proyecto) from portafolio.votos v) >= 50) then
      raise exception 'demasiados votos por hoy' using errcode = 'P0001';
    end if;
    insert into portafolio.votos as v (proyecto, voter, estrellas)
    values (p_proyecto, p_voter, p_estrellas)
    on conflict (proyecto, voter) do update set estrellas = excluded.estrellas, actualizado = now();
  end if;
  return query select r.proyecto, r.promedio, r.votos, r.descargas
    from public.portafolio_resumen() r where r.proyecto = p_proyecto;
end;
$$;

-- Suma una descarga al día de hoy y devuelve el total del proyecto. Tope de 1000 por proyecto y día.
create function public.portafolio_sumar_descarga(p_proyecto text)
returns bigint
language plpgsql security definer set search_path = ''
as $$
begin
  if p_proyecto is null or p_proyecto !~ '^[A-Za-z0-9_-]{1,60}$' then
    raise exception 'proyecto no válido' using errcode = '22023';
  end if;
  if not exists (select 1 from portafolio.descargas d where d.proyecto = p_proyecto)
     and (select count(distinct d.proyecto) from portafolio.descargas d) >= 50 then
    raise exception 'demasiados proyectos' using errcode = 'P0001';
  end if;
  insert into portafolio.descargas as d (proyecto, dia, total)
  values (p_proyecto, (now() at time zone 'America/Managua')::date, 1)
  on conflict (proyecto, dia) do update set total = d.total + 1 where d.total < 1000;
  return (select sum(d.total) from portafolio.descargas d where d.proyecto = p_proyecto);
end;
$$;

revoke all on function public.portafolio_resumen(), public.portafolio_votar(text, uuid, integer),
  public.portafolio_sumar_descarga(text) from public, anon, authenticated;
grant execute on function public.portafolio_resumen(), public.portafolio_votar(text, uuid, integer),
  public.portafolio_sumar_descarga(text) to anon;
