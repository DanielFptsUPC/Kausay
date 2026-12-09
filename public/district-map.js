// Mapa propio de distritos en SVG: sin teselas externas, liviano y disponible sin conexión.
const WIDTH = 600;

export function createDistrictMap(container, shapes, onSelect) {
  const points = shapes.flatMap(s => s.polygons.flat(2));
  const xs = points.map(p => p[0]), ys = points.map(p => p[1]);
  const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
  const k = Math.cos((minY + maxY) / 2 * Math.PI / 180), scale = WIDTH / ((maxX - minX) * k), height = Math.ceil((maxY - minY) * scale);
  const xy = ([x, y]) => ((x - minX) * k * scale).toFixed(1) + ' ' + ((maxY - y) * scale).toFixed(1);
  const d = polygons => polygons.map(polygon => polygon.map(ring => 'M' + ring.map(xy).join('L') + 'Z').join('')).join('');
  container.innerHTML = `<svg viewBox="0 0 ${WIDTH} ${height}" role="img" aria-label="Mapa de distritos de Piura y Tumbes">${shapes.map(s => `<path data-id="${s.id}" d="${d(s.polygons)}" fill-rule="evenodd"><title></title></path>`).join('')}</svg>`;
  container.addEventListener('click', event => { const id = event.target.closest('path')?.dataset.id; if (id) onSelect(id); });
  const paths = [...container.querySelectorAll('path')];
  return {
    update(levels, labels, selected) {
      for (const path of paths) {
        const id = path.dataset.id;
        path.setAttribute('class', 'level-' + (levels[id] || 0) + (id === selected ? ' selected' : ''));
        path.firstChild.textContent = labels[id] || '';
      }
      const current = paths.find(path => path.dataset.id === selected);
      if (current) current.parentNode.append(current); // el borde del distrito elegido queda encima
    }
  };
}
