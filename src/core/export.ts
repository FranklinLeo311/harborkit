import type { GridStore } from './store';
import type { Column } from './types';
import { isBlank, readValue, toTime } from './values';

export interface ExportOptions { fileName?: string; /** Only the selected rows. */ selectedOnly?: boolean; /** Keys to include; defaults to the visible columns. */ columns?: string[]; sheetName?: string }
type Cell = { v: any; text: string; type: 'n' | 'd' | 'b' | 's' };
interface Table { columns: Column[]; widths: number[]; rows: { cells: Cell[]; depth: number; bold: boolean }[] }

/** Everything the current view holds (all pages, collapsed groups stay collapsed). */
export function tableOf(store: GridStore, o: ExportOptions = {}): Table {
  const laid = store.layout().all.filter(c => c.col.generated !== 'utility' && c.col.generated !== 'list' && c.col.exportable !== false);
  const cols = o.columns ? o.columns.map(k => ({ col: store.column(k)!, width: 140 })).filter(c => c.col) : laid.length ? laid : store.orderedColumns().map(col => ({ col, width: 140 }));
  const wrap = (c: Column, v: any, text: string): Cell => {
    if (isBlank(v)) return { v: '', text: '', type: 's' };
    if (typeof v === 'number' && c.type !== 'date') return { v, text, type: 'n' };
    if (c.type === 'date' && !Number.isNaN(toTime(v))) return { v, text: store.copyText({ ...c, value: () => v }, {}), type: 'd' };
    if (typeof v === 'boolean') return { v, text, type: 'b' };
    return { v: text, text, type: 's' };
  };
  const rows: Table['rows'] = [], paged = store.state.pageSize;
  const saved = store.state;
  // Read past the current page without telling subscribers.
  if (paged) store.state = { ...saved, pageSize: 0 };
  try {
    const line = (row: any, label: string, agg: Record<string, any> | null, depth: number) => cols.map(({ col }) => {
      if (col.generated === 'group') return wrap(col, label, '  '.repeat(0) + label);
      if (row !== null && !col.generated) { const v = readValue(col, row); if (!isBlank(v) || !agg) return wrap(col, v, store.copyText(col, row)); }
      const v = agg?.[col.key];
      return wrap({ ...col, type: typeof v === 'number' && col.type !== 'date' ? 'number' : col.type }, v, isBlank(v) ? '' : String(v));
    }).map(c => ({ ...c, depth }));
    const push = (row: any, label: string, agg: Record<string, any> | null, depth: number, bold = false) => rows.push({ cells: line(row, label, agg, depth), depth, bold });
    const pins = (ids: (string | number)[]) => ids.forEach(id => { const r = store.getRow(id); if (r !== undefined && (!o.selectedOnly || store.isSelected(id))) push(r, '', null, 0); });
    pins(saved.pinnedRows.top);
    for (let i = 0, n = store.count; i < n; i++) {
      const d = store.at(i)!;
      if (d.kind === 'row') { if (!o.selectedOnly || store.isSelected(d.id)) push(d.row, d.node?.label ?? '', d.node?.agg ?? null, d.depth); }
      else if (d.kind === 'group' && !o.selectedOnly) push(null, d.node.label, d.node.agg, d.depth, true);
    }
    pins(saved.pinnedRows.bottom);
    const totals = o.selectedOnly ? null : store.totals();
    if (totals) push(null, 'Total', totals, 0, true);
  } finally { store.state = saved; }
  return { columns: cols.map(c => c.col), widths: cols.map(c => c.width), rows };
}

const titles = (store: GridStore, t: Table) => {
  const { paths } = store.headerPaths();
  // Generated pivot columns need their group in the name to be told apart.
  return t.columns.map(c => (c.generated === 'pivot' && paths.get(c.key)?.length ? `${paths.get(c.key)!.join(' / ')} / ${c.title}` : c.title ?? c.key));
};

/** Text starting with a formula character is prefixed so a spreadsheet will not run it. */
const guard = (c: Cell) => (c.type === 's' && /^[=+\-@\t\r]/.test(c.text) ? `'${c.text}` : c.text);
const quote = (s: string) => (/[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);
export function toCsv(store: GridStore, o?: ExportOptions) {
  const t = tableOf(store, o);
  return [titles(store, t).map(quote).join(','), ...t.rows.map(r => r.cells.map(c => quote(guard(c))).join(','))].join('\r\n');
}
export function toMarkdown(store: GridStore, o?: ExportOptions) {
  const t = tableOf(store, o), esc = (s: string) => s.replace(/\|/g, '\\|').replace(/\r?\n/g, '<br>');
  const row = (c: string[]) => `| ${c.map(esc).join(' | ')} |`;
  return [row(titles(store, t)), `|${t.columns.map(c => (c.type === 'number' ? ' ---: ' : ' --- ')).join('|')}|`, ...t.rows.map(r => row(r.cells.map(c => c.text)))].join('\n');
}
export function toJson(store: GridStore, o?: ExportOptions) {
  const t = tableOf(store, o);
  return JSON.stringify(t.rows.map(r => Object.fromEntries(t.columns.map((c, i) => [c.key, r.cells[i].v === '' ? null : r.cells[i].v]))), null, 2);
}

const xml = (s: string) => s.replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const colName = (i: number) => { let s = ''; for (let n = i + 1; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + ((n - 1) % 26)) + s; return s; };
/** Excel day number, taken from local calendar fields so the date does not move with the time zone. */
const serial = (v: any) => {
  const d = new Date(toTime(v));
  return (Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), d.getHours(), d.getMinutes(), d.getSeconds()) - Date.UTC(1899, 11, 30)) / 864e5;
};

export async function toXlsx(store: GridStore, o: ExportOptions = {}): Promise<Uint8Array<ArrayBuffer>> {
  const t = tableOf(store, o), head = titles(store, t), last = colName(Math.max(0, head.length - 1));
  const sheetName = (o.sheetName ?? 'Data').replace(/[\\/?*[\]:]/g, ' ').slice(0, 31) || 'Data';
  const str = (ref: string, s: string, style: number) => `<c r="${ref}" s="${style}" t="inlineStr"><is><t xml:space="preserve">${xml(s.slice(0, 32767))}</t></is></c>`;
  const body = t.rows.map((r, i) => {
    const n = i + 2, cells = r.cells.map((c, k) => {
      const ref = colName(k) + n;
      if (c.text === '' && c.v === '') return '';
      if (c.type === 'n' && Number.isFinite(c.v)) return `<c r="${ref}" s="${r.bold ? 1 : 0}"><v>${c.v}</v></c>`;
      if (c.type === 'd') return `<c r="${ref}" s="${r.bold ? 3 : 2}"><v>${serial(c.v)}</v></c>`;
      if (c.type === 'b') return `<c r="${ref}" s="0" t="b"><v>${c.v ? 1 : 0}</v></c>`;
      return str(ref, c.text, r.bold ? 1 : 0);
    }).join('');
    return `<row r="${n}"${r.depth ? ` outlineLevel="${Math.min(7, r.depth)}"` : ''}>${cells}</row>`;
  });
  const ns = 'http://schemas.openxmlformats.org', decl = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
  const files: [string, string][] = [
    ['[Content_Types].xml', `<Types xmlns="${ns}/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`],
    ['_rels/.rels', `<Relationships xmlns="${ns}/package/2006/relationships"><Relationship Id="rId1" Type="${ns}/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ['xl/workbook.xml', `<workbook xmlns="${ns}/spreadsheetml/2006/main" xmlns:r="${ns}/officeDocument/2006/relationships"><sheets><sheet name="${xml(sheetName)}" sheetId="1" r:id="rId1"/></sheets></workbook>`],
    ['xl/_rels/workbook.xml.rels', `<Relationships xmlns="${ns}/package/2006/relationships"><Relationship Id="rId1" Type="${ns}/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="${ns}/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`],
    ['xl/styles.xml', `<styleSheet xmlns="${ns}/spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="yyyy\\-mm\\-dd"/></numFmts><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE9EEF0"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="5"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="164" fontId="1" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`],
    ['xl/worksheets/sheet1.xml', `<worksheet xmlns="${ns}/spreadsheetml/2006/main"><sheetPr><outlinePr summaryBelow="0"/></sheetPr><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${t.widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${(w / 7.5).toFixed(1)}" customWidth="1"/>`).join('')}</cols><sheetData><row r="1">${head.map((h, i) => str(`${colName(i)}1`, h, 4)).join('')}</row>${body.join('')}</sheetData><autoFilter ref="A1:${last}${t.rows.length + 1}"/></worksheet>`],
  ];
  return zip(files.map(([n, s]) => [n, decl + s]));
}

const CRC = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
const crc32 = (b: Uint8Array) => { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
async function zip(files: [string, string][]): Promise<Uint8Array<ArrayBuffer>> {
  const enc = new TextEncoder(), local: Uint8Array[] = [], central: Uint8Array[] = [];
  let offset = 0, dirSize = 0;
  for (const [name, text] of files) {
    const raw = enc.encode(text), path = enc.encode(name);
    const data = new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer());
    const common = (v: DataView, at: number) => {
      v.setUint16(at, 20, true); v.setUint16(at + 2, 0x800, true); v.setUint16(at + 4, 8, true); v.setUint16(at + 6, 0, true); v.setUint16(at + 8, 0x21, true);
      v.setUint32(at + 10, crc32(raw), true); v.setUint32(at + 14, data.length, true); v.setUint32(at + 18, raw.length, true); v.setUint16(at + 22, path.length, true);
    };
    const l = new Uint8Array(30 + path.length), lv = new DataView(l.buffer);
    lv.setUint32(0, 0x04034b50, true); common(lv, 4); l.set(path, 30);
    const c = new Uint8Array(46 + path.length), cv = new DataView(c.buffer);
    cv.setUint32(0, 0x02014b50, true); cv.setUint16(4, 20, true); common(cv, 6); cv.setUint32(42, offset, true); c.set(path, 46);
    local.push(l, data); central.push(c);
    offset += l.length + data.length; dirSize += c.length;
  }
  const end = new Uint8Array(22), ev = new DataView(end.buffer);
  ev.setUint32(0, 0x06054b50, true); ev.setUint16(8, files.length, true); ev.setUint16(10, files.length, true); ev.setUint32(12, dirSize, true); ev.setUint32(16, offset, true);
  const out = new Uint8Array(offset + dirSize + 22);
  let at = 0;
  for (const p of [...local, ...central, end]) { out.set(p, at); at += p.length; }
  return out;
}
