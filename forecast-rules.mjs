export const forecastOrigins = ['Oficial', 'Modelo meteorológico', 'Interpretación de terceros'];
export const probabilityKinds = ['No especificada', 'Alta según la fuente', 'Porcentaje publicado'];
// Fechas explícitas de Perú; evita interpretar las horas según la computadora.
export function limaTime(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) throw new Error('Indica fecha y hora completas (hora de Perú).');
  const [day, time] = value.split('T');
  if (Number.isNaN(Date.parse(day)) || new Date(day).toISOString().slice(0, 10) !== day || Number(time.slice(0, 2)) > 23 || Number(time.slice(3)) > 59) throw new Error('La fecha u hora del pronóstico no es válida.');
  return value + ':00-05:00';
}
export function validateForecast(input) {
  const str = key => typeof input[key] === 'string' ? input[key].trim().slice(0, 2000) : '';
  const result = Object.fromEntries(['forecastIssuer', 'forecastOrigin', 'forecastModel', 'probabilityKind', 'probabilityBasis', 'forecastIntensity'].map(key => [key, str(key)]));
  if (!forecastOrigins.includes(result.forecastOrigin) || !probabilityKinds.includes(result.probabilityKind)) throw new Error('Selecciona el origen y el tipo de probabilidad.');
  if (result.forecastIssuer.length < 3) throw new Error('Indica quién emitió el pronóstico o la interpretación.');
  if (!result.forecastIntensity) throw new Error('Indica la intensidad prevista o escribe «No especificada».');
  for (const key of ['forecastIssuedAt', 'forecastStart', 'forecastEnd']) { limaTime(input[key]); result[key] = input[key]; }
  if (Date.parse(limaTime(result.forecastStart)) >= Date.parse(limaTime(result.forecastEnd))) throw new Error('El fin de la vigencia debe ser posterior al inicio.');
  if (Date.parse(limaTime(result.forecastIssuedAt)) > Date.parse(limaTime(result.forecastEnd))) throw new Error('La emisión no puede ser posterior al fin del pronóstico.');
  result.probabilityPercent = null;
  if (result.probabilityKind === 'Porcentaje publicado') {
    const value = input.probabilityPercent;
    if (value === '' || value === null || value === undefined || !Number.isFinite(Number(value)) || Number(value) < 0 || Number(value) > 100) throw new Error('Indica un porcentaje entre 0 y 100 publicado por la fuente.');
    result.probabilityPercent = Number(value);
  }
  if (result.probabilityKind !== 'No especificada' && result.probabilityBasis.length < 15) throw new Error('Explica qué evento, umbral y periodo respalda la probabilidad publicada.');
  return result;
}
export function forecastWindow(event, now = Date.now()) {
  if (!event.forecastStart || !event.forecastEnd) return 'Sin vigencia documentada';
  const start = Date.parse(limaTime(event.forecastStart));
  const end = Date.parse(limaTime(event.forecastEnd));
  if (now >= end) return 'Vencido';
  return now < start ? 'Próximo' : 'Dentro de su vigencia';
}
export function highProbability(event) {
  return event.probabilityKind === 'Alta según la fuente' || (event.probabilityKind === 'Porcentaje publicado' && Number(event.probabilityPercent) >= 70);
}
export function probabilityLabel(event) {
  return event.probabilityKind === 'Porcentaje publicado' && event.probabilityPercent != null ? `${event.probabilityPercent}% según la fuente` : event.probabilityKind || 'No especificada';
}
