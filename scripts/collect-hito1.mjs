import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export function inspectResponse(status, contentType, body, document) {
  if (status !== 200) return { usable: false, reason: 'HTTP ' + status };
  if (/captcha|access denied|just a moment|verifying you are human|<title>[^<]*(?:403|404|503|error)/i.test(body)) return { usable: false, reason: 'Página de bloqueo o error' };
  if (document.format === 'json') {
    try {
      const data = JSON.parse(body);
      if (data.status !== true || data.data?.weatherWarning?.id !== document.expectedId) return { usable: false, reason: 'Identidad o estructura JSON no coincide' };
      return { usable: true, reason: 'JSON con identidad comprobada; revisión editorial pendiente' };
    } catch { return { usable: false, reason: 'JSON inválido' }; }
  }
  if (!/html|text/i.test(contentType)) return { usable: false, reason: 'Formato no esperado' };
  if (!document.markers.every(marker => body.toLocaleLowerCase().includes(marker.toLocaleLowerCase()))) return { usable: false, reason: 'No se encontró el contenido identificador esperado' };
  return { usable: true, reason: 'HTML con identificadores presentes; revisión editorial pendiente' };
}
export function htmlText(body) {
  return body.replace(/<(script|style|noscript)\b[^>]*>[\s\S]*?<\/\1>/gi, '')
    .replace(/<\/(?:p|div|h[1-6]|tr|li|article|section)>/gi, '\n')
    .replace(/<[^>]+>/g, ' ').replace(/&nbsp;|&#160;/g, ' ')
    .replace(/&amp;/g, '&').replace(/&quot;/g, '"')
    .replace(/[ \t]+/g, ' ').replace(/\n\s*\n/g, '\n').trim();
}
async function main() {
  const manifest = JSON.parse(await readFile(path.join(root, 'data/hito1/documents.json'), 'utf8'));
  const runId = new Date().toISOString().replace(/[:.]/g, '-');
  const target = path.join(root, 'data/hito1/runs', runId);
  await mkdir(target, { recursive: true });
  const results = [];
  // Tres trabajadores como máximo; una instantánea por documento y corrida.
  const queue = [...manifest.documents];
  async function worker() {
    while (queue.length) {
      const doc = queue.shift();
      const startedAt = new Date().toISOString();
      const receipt = { id: doc.id, url: doc.url, requestedAt: startedAt, checkedAt: null, httpStatus: null, usable: false, attempts: [], reviewStatus: 'Pendiente', finalUrl: null };
      for (let attempt = 1; attempt <= 2; attempt++) {
        try {
          const response = await fetch(doc.url, { signal: AbortSignal.timeout(25000), headers: { 'User-Agent': 'Kausay-research/0.3 milestone-1', Accept: doc.format === 'json' ? 'application/json' : 'text/html' } });
          const raw = Buffer.from(await response.arrayBuffer());
          if (raw.length > 12000000) throw new Error('Respuesta mayor de 12 MB');
          const body = raw.toString('utf8');
          Object.assign(receipt, { httpStatus: response.status, finalUrl: response.url, contentType: response.headers.get('content-type') || '', bytes: raw.length, sha256: createHash('sha256').update(raw).digest('hex') });
          Object.assign(receipt, inspectResponse(response.status, receipt.contentType, body, doc));
          receipt.attempts.push({ attempt, status: response.status, usable: receipt.usable });
          const extension = doc.format === 'json' ? 'json' : 'html';
          receipt.rawPath = doc.id + '.' + extension;
          await writeFile(path.join(target, receipt.rawPath), raw);
          if (receipt.usable) {
            const text = doc.format === 'json' ? JSON.stringify(JSON.parse(body), null, 2) : htmlText(body);
            await writeFile(path.join(target, doc.id + '.txt'), text);
            break;
          }
          if (response.status < 500) break;
        } catch (error) { receipt.reason = [error.message, error.cause?.code, error.cause?.message].filter(Boolean).join(' | '); receipt.attempts.push({ attempt, error: receipt.reason }); }
      }
      receipt.checkedAt = new Date().toISOString();
      results.push(receipt);
      console.log(doc.id + ': ' + (receipt.usable ? 'contenido recuperado' : receipt.reason));
    }
  }
  await Promise.all([worker(), worker(), worker()]);
  results.sort((a,b) => a.id.localeCompare(b.id));
  const audit = { capturedAt: new Date().toISOString(), runId, note: 'Acceso en esta corrida, no disponibilidad de siete días ni verificación de los hechos.', total: results.length, recovered: results.filter(x => x.usable).length, results };
  await writeFile(path.join(target, 'audit.json'), JSON.stringify(audit, null, 2));
  await writeFile(path.join(root, 'data/hito1/latest.json'), JSON.stringify(audit, null, 2));
  const inventory = results.map(r => {
    const d = manifest.documents.find(x => x.id === r.id);
    return { id: r.id, resourceType: d.resourceType, source: d.source, title: d.title, url: r.url, retrieved: r.usable, checkedAt: r.checkedAt, httpStatus: r.httpStatus ?? '', sha256: r.sha256 ?? '', rawPath: r.rawPath ? 'runs/' + runId + '/' + r.rawPath : '', reason: r.reason };
  });
  const keys = Object.keys(inventory[0]);
  const escape = v => '"' + String(v ?? '').replaceAll('"', '""') + '"';
  await writeFile(path.join(root, 'data/hito1/inventory.csv'), '\uFEFF' + [keys, ...inventory.map(x => keys.map(k => x[k]))].map(row => row.map(escape).join(',')).join('\r\n'));
  await writeFile(path.join(root, 'data/hito1/corpus.json'), JSON.stringify({ runId, description: 'Documentos recuperados; excluye catálogos y fallos. No equivale a emergencias independientes.', documents: inventory.filter(x => x.retrieved && x.resourceType === 'Documento') }, null, 2));
  console.log(JSON.stringify({ runId, total: audit.total, recovered: audit.recovered }));
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
