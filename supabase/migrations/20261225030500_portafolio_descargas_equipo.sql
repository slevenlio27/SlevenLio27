-- De qué sistema operativo y tipo de equipo vienen las descargas: solo totales por día, sin IP ni datos de la persona.
-- portafolio.descargas sigue siendo el total que muestra el sitio; esta tabla es su desglose desde el 25 de diciembre de 2026.
create table portafolio.descargas_equipo (
  proyecto text not null check (proyecto ~ '^[A-Za-z0-9_-]{1,60}$'),
  dia date not null,
  sistema text not null check (sistema in ('Windows', 'Android', 'iPhone/iPad', 'Mac', 'Linux', 'Otro')),
  dispositivo text not null check (dispositivo in ('PC', 'Celular', 'Tablet', 'Otro')),
  total integer not null default 0 check (total >= 0),
  primary key (proyecto, dia, sistema, dispositivo)
);
alter table portafolio.descargas_equipo enable row level security;
revoke all on portafolio.descargas_equipo from public, anon, authenticated;

-- Versión con equipo. La de un solo parámetro se conserva para las páginas que alguien tenga abiertas o en caché;
-- sin valores por defecto aquí, para que la API distinga una de otra. Un valor desconocido se guarda como «Otro».
create function public.portafolio_sumar_descarga(p_proyecto text, p_sistema text, p_dispositivo text)
returns bigint
language plpgsql security definer set search_path = ''
as $$
declare
  v_total bigint := public.portafolio_sumar_descarga(p_proyecto);
begin
  insert into portafolio.descargas_equipo as d (proyecto, dia, sistema, dispositivo, total)
  values (p_proyecto, (now() at time zone 'America/Managua')::date,
    case when p_sistema in ('Windows', 'Android', 'iPhone/iPad', 'Mac', 'Linux') then p_sistema else 'Otro' end,
    case when p_dispositivo in ('PC', 'Celular', 'Tablet') then p_dispositivo else 'Otro' end, 1)
  on conflict (proyecto, dia, sistema, dispositivo) do update set total = d.total + 1 where d.total < 1000;
  return v_total;
end;
$$;
revoke all on function public.portafolio_sumar_descarga(text, text, text) from public, anon, authenticated;
grant execute on function public.portafolio_sumar_descarga(text, text, text) to anon;
