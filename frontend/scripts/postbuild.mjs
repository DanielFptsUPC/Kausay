// widget.html es la portada con otro título: la aplicación detecta el nombre del archivo y muestra solo el aviso de hoy y mañana.
import { readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dist = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist');
const home = await readFile(path.join(dist, 'index.html'), 'utf8');
const widget = home.replace(/<title>.*?<\/title>/, '<title>Kausay · Lluvias por distrito</title>');
if (widget === home) throw Error('No se encontró el título de la portada.');
await writeFile(path.join(dist, 'widget.html'), widget);
await rm(path.join(dist, 'prerendered-routes.json'), { force: true });
console.log('widget.html listo en ' + dist);
