// Prueba de carga: N clientes simultáneos piden una URL durante S segundos.
// Uso: node scripts/load-test.mjs http://127.0.0.1:4321/data/v1/avisos.json [clientes=100] [segundos=15]
const [url, clients = '100', seconds = '15'] = process.argv.slice(2);
if (!url) { console.error('Uso: node scripts/load-test.mjs URL [clientes=100] [segundos=15]'); process.exit(1); }
const end = Date.now() + Number(seconds) * 1000, times = [], errors = {};
let bytes = 0;

async function client() {
  while (Date.now() < end) {
    const started = performance.now();
    try {
      const response = await fetch(url, { headers: { 'Accept-Encoding': 'gzip' } });
      const body = await response.arrayBuffer(); // leer antes de sumar: bytes += await … pierde sumas entre clientes
      bytes += body.byteLength;
      if (!response.ok) throw Error('HTTP ' + response.status);
      times.push(performance.now() - started);
    } catch (error) { errors[error.message] = (errors[error.message] || 0) + 1; }
  }
}

await Promise.all(Array.from({ length: Number(clients) }, client));
times.sort((a, b) => a - b);
const percentile = q => times.length ? Number(times[Math.min(times.length - 1, Math.floor(q * times.length))].toFixed(1)) : null;
console.log(JSON.stringify({ url, clients: Number(clients), seconds: Number(seconds), requests: times.length, perSecond: Math.round(times.length / Number(seconds)), msP50: percentile(0.5), msP95: percentile(0.95), msP99: percentile(0.99), megabytes: Number((bytes / 1048576).toFixed(1)), errors }, null, 1));
