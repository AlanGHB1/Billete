// Extrae las pantallas del mapa de diseño «Billete Simple · Mapa» (HTML con
// imágenes incrustadas) a archivos sueltos y genera un índice en Markdown.
//
//   pnpm design:extract [ruta-al-mapa.html]
//
// Salida:
//   docs/diseno/pantallas/<fila>-<col>-<id>.webp   (ignorado en git; se regenera)
//   docs/diseno/indice.md                           (se versiona)

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const mapPath = resolve(process.argv[2] ?? join(root, 'docs/diseno/Billete Simple · Mapa.html'));
const outDir = join(root, 'docs/diseno/pantallas');
const indexPath = join(root, 'docs/diseno/indice.md');

const html = readFileSync(mapPath, 'utf8');

// El mapa guarda sus datos en `const DATA={...}` dentro del único <script>.
const start = html.indexOf('const DATA=');
const end = html.indexOf('\nconst W=', start);
if (start < 0 || end < 0) {
  throw new Error(`No encontré «const DATA=» en ${mapPath}. ¿Cambió el formato del exporte?`);
}
/** @type {{ screens: Screen[], rows: Row[], edges: Edge[] }} */
const data = JSON.parse(
  html
    .slice(start + 'const DATA='.length, end)
    .trim()
    .replace(/;$/, ''),
);

// Navegación extra que el mapa define aparte de las flechas (const extra={...}).
const extraMatch = html.match(/const extra=(\{[^}]*\});/);
/** @type {Record<string, string[]>} */
const extra = extraMatch
  ? JSON.parse(extraMatch[1].replace(/([A-Za-z0-9_]+):/g, '"$1":').replace(/'/g, '"'))
  : {};

/**
 * @typedef {{ id: string, r: number, c: number, code: string, name: string, desc?: string,
 *   b?: string[], src?: string, h?: number, file?: string }} Screen
 * @typedef {{ id: string, t: string, sub: string, stl: string }} Row
 * @typedef {{ a: string, b: string, l: string }} Edge
 */

mkdirSync(outDir, { recursive: true });
const byId = Object.fromEntries(data.screens.map((s) => [s.id, s]));
const pad = (/** @type {number} */ n) => String(n).padStart(2, '0');
const cell = (/** @type {string} */ t) => t.replace(/\|/g, '\\|').replace(/\n/g, ' ');

/** @type {Map<string, string>} */
const files = new Map();
for (const s of data.screens) {
  const m = s.src?.match(/^data:image\/(\w+);base64,(.*)$/);
  if (!m) continue;
  const name = `${pad(s.r)}-${pad(s.c)}-${s.id}.${m[1]}`;
  writeFileSync(join(outDir, name), Buffer.from(m[2], 'base64'));
  files.set(s.id, name);
}

/** Pantallas a las que lleva `id`, con el texto del botón si el mapa lo indica. */
const outs = (/** @type {string} */ id) =>
  [
    ...data.edges.filter((e) => e.a === id).map((e) => ({ to: e.b, label: e.l })),
    ...(extra[id] ?? [])
      .filter((to) => !data.edges.some((e) => e.a === id && e.b === to))
      .map((to) => ({ to, label: '' })),
  ]
    .map(({ to, label }) => `${byId[to]?.code ?? to}${label ? ` («${label}»)` : ''}`)
    .join(', ');

let md = `# Índice del mapa «Billete Simple · Mapa»

> Generado con \`pnpm design:extract\` a partir de \`docs/diseno/Billete Simple · Mapa.html\`.
> No lo edites a mano: vuelve a generarlo si cambia el mapa.
> Las capturas quedan en \`docs/diseno/pantallas/\` (no se versionan).

${data.screens.length} pantallas en ${data.rows.length} secciones. «Captura» indica el archivo y, entre paréntesis, el \`id\` interno del mapa.
`;

data.rows.forEach((row, i) => {
  const screens = data.screens.filter((s) => s.r === i).sort((a, b) => a.c - b.c);
  md += `\n## ${row.t}\n\n${row.sub} · *${row.stl}*\n\n`;
  md += '| Código | Pantalla | Qué hace | Lleva a | Captura (id) |\n|---|---|---|---|---|\n';
  for (const s of screens) {
    const what = [s.desc, ...(s.b ?? [])].filter(Boolean).join(' · ');
    md += `| ${cell(s.code)} | ${cell(s.name)} | ${cell(what)} | ${cell(outs(s.id))} | ${files.get(s.id) ?? '—'} (${s.id}) |\n`;
  }
});

writeFileSync(indexPath, md);
console.log(
  `Listo: ${files.size} capturas en ${relative(root, outDir)} e índice en ${relative(root, indexPath)}`,
);
