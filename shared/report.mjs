// Reporte en forma de noticia: qué lugar de Piura y Tumbes está más golpeado por las lluvias de la temporada.
// Solo usa los antecedentes ya publicados (INDECI/SINPAD, GORE Piura) y la edición de SENAMHI; sin modelo ni red,
// así que el servidor lo usa como base y el navegador lo repite sin conexión. Lo que estos datos no traen
// (desbordes recientes, pistas inundadas) lo completa el servidor con una búsqueda en internet.
import { districtOutlook, isOutdated, riverLevel, RIVER_ALERTS } from './official-domain.mjs';

const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'setiembre', 'octubre', 'noviembre', 'diciembre'];
const TOP = 3;
const count = value => new Intl.NumberFormat('es-PE').format(value);
const people = year => (year.afectados || 0) + (year.damnificados || 0);
const place = district => district.name + ' (' + district.province + ')';
const monthText = key => {
  const [year, month] = String(key ?? '').split('-');
  return MONTHS[Number(month) - 1] ? MONTHS[Number(month) - 1] + ' de ' + year : null;
};
const dayText = day => {
  const [year, month, date] = String(day ?? '').split('-').map(Number);
  return year && MONTHS[month - 1] ? date + ' de ' + MONTHS[month - 1] : null;
};
const join = items => items.length < 2 ? items.join('') : items.slice(0, -1).join(', ') + ' y ' + items.at(-1);
const byPeople = (a, b) => b.people - a.people || b.eventos - a.eventos;

// El año más reciente con daños registrados: ahí está «lo que va de la temporada».
function seasonYear(history) {
  let latest = null;
  for (const years of Object.values(history?.emergencias ?? {})) {
    for (const [year, total] of Object.entries(years)) if (people(total) > 0 && (!latest || year > latest)) latest = year;
  }
  return latest;
}

// Daños del año por distrito, con los mismos totales sumados por departamento.
function damageByPlace(history, districts, year) {
  const byId = new Map(districts.map(d => [d.id, d]));
  const rows = [], departments = new Map();
  for (const [id, years] of Object.entries(history.emergencias ?? {})) {
    const total = years[year], district = byId.get(id);
    if (!total || !district) continue;
    rows.push({ district, people: people(total), eventos: total.eventos || 0, fallecidos: total.fallecidos || 0, carreteraKm: total.carreteraKm || 0 });
    const sum = departments.get(district.department) ?? { name: district.department, people: 0, eventos: 0, fallecidos: 0 };
    sum.people += people(total); sum.eventos += total.eventos || 0; sum.fallecidos += total.fallecidos || 0;
    departments.set(district.department, sum);
  }
  return { rows: rows.filter(r => r.people > 0).sort(byPeople), departments: [...departments.values()].sort(byPeople) };
}

function dengueParagraph(history, districts) {
  const casos = history.dengue?.casos;
  if (!casos) return null;
  const year = Object.values(casos).flatMap(Object.keys).sort().at(-1);
  const byId = new Map(districts.map(d => [d.id, d]));
  const rows = Object.entries(casos).map(([id, years]) => ({ district: byId.get(id), cases: years[year] || 0 })).filter(r => r.district && r.cases > 0).sort((a, b) => b.cases - a.cases);
  if (!rows.length) return null;
  const total = rows.reduce((sum, r) => sum + r.cases, 0), cut = dayText(history.dengue.corte);
  const next = rows[1] ? ', seguido de ' + place(rows[1].district) + ' con ' + count(rows[1].cases) : '';
  return 'En salud, la región Piura notificó ' + count(total) + ' casos de dengue en ' + year + (cut ? ' hasta el ' + cut : '') + '. ' + place(rows[0].district) + ' encabeza con ' + count(rows[0].cases) + next + '.';
}

// Lo que SENAMHI dice ahora: distritos con aviso fuerte o extremo y ríos en alerta naranja o roja.
function todayParagraph(edition, districts, now) {
  const avisos = edition?.avisos;
  const parts = [];
  if (avisos?.lastSuccessAt && !isOutdated(avisos, now)) {
    const levels = districts.map(d => districtOutlook(avisos.items, d, { period: 'today', now }).level);
    const extreme = levels.filter(l => l === 4).length, strong = levels.filter(l => l === 3).length;
    if (extreme || strong) parts.push('SENAMHI mantiene aviso de lluvia ' + join([extreme && 'extrema en ' + extreme + (extreme === 1 ? ' distrito' : ' distritos'), strong && 'fuerte en ' + strong + (strong === 1 ? ' distrito' : ' distritos')].filter(Boolean)));
    else parts.push('SENAMHI no tiene hoy avisos fuertes ni extremos de lluvia');
  }
  const rivers = (edition?.rios?.stations ?? []).filter(s => riverLevel(s, now) >= 3);
  if (rivers.length) {
    const names = [...new Set(rivers.map(s => (s.river || 'Río') + ' en ' + s.name + ' (alerta ' + RIVER_ALERTS[riverLevel(s, now)].toLowerCase() + ')'))].slice(0, TOP);
    parts.push('hay ' + (rivers.length === 1 ? 'un río' : count(rivers.length) + ' estaciones de ríos') + ' en alerta: ' + join(names));
  }
  return parts.length ? 'Hoy: ' + parts.join('; ') + '.' : null;
}

export function affectedReport({ history, districts, edition = null, focus = null, now = Date.now() }) {
  const year = seasonYear(history);
  if (!year || !districts?.length) return null;
  const { rows, departments } = damageByPlace(history, districts, year);
  if (!rows.length) return null;
  const cut = history.emergenciasCorte?.startsWith(year + '-') ? monthText(history.emergenciasCorte) : null;
  const until = cut ? 'hasta ' + cut : 'en ' + year;
  const [first, second] = departments;
  const paragraphs = [];

  const deaths = departments.reduce((sum, d) => sum + d.fallecidos, 0);
  paragraphs.push(first.name + ' suma ' + count(first.people) + ' personas afectadas y damnificadas por lluvias ' + until + ', en ' + count(first.eventos) + ' emergencias'
    + (second ? '; ' + second.name + ' registra ' + count(second.people) : '') + (deaths ? '. Entre ambas se reportan ' + count(deaths) + (deaths === 1 ? ' fallecido' : ' fallecidos') : '') + '.');

  const top = rows.slice(0, TOP);
  paragraphs.push('Por distrito, ' + place(top[0].district) + ' es el más golpeado, con ' + count(top[0].people) + ' personas'
    + (top.length > 1 ? '; le siguen ' + join(top.slice(1).map(r => place(r.district) + ', con ' + count(r.people))) : '') + '.');

  const roads = rows.filter(r => r.carreteraKm >= 1).sort((a, b) => b.carreteraKm - a.carreteraKm).slice(0, 2);
  if (roads.length) paragraphs.push('Las vías también sufren: ' + join(roads.map((r, i) => place(r.district) + (i ? '' : ' reporta') + ' ' + count(r.carreteraKm) + ' km')) + ' de carretera dañada o destruida.');

  const dengue = dengueParagraph(history, districts);
  if (dengue) paragraphs.push(dengue);

  const picked = focus && rows.find(r => r.district.id === focus.id);
  if (focus && (!picked || picked.district.id !== top[0].district.id)) {
    paragraphs.push(picked ? place(focus) + ' ocupa el puesto ' + (rows.indexOf(picked) + 1) + ' de ' + rows.length + ' con ' + count(picked.people) + ' personas.' : 'En ' + place(focus) + ' no hay daños por lluvias registrados ' + until + '.');
  }

  const today = todayParagraph(edition, districts, now);
  if (today) paragraphs.push(today);
  paragraphs.push('Fuentes: ' + join(['INDECI (SINPAD)', dengue && 'GORE Piura', today && 'SENAMHI'].filter(Boolean)) + '.');

  return {
    year,
    headline: first.name + ', lo más golpeado por las lluvias de ' + year,
    leader: { department: first.name, district: place(top[0].district) },
    text: paragraphs.join('\n\n')
  };
}
