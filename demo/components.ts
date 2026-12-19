import * as ui from '../src/ui';
import '../src/ui/grid';
import { lots, stages, type Lot } from './data';
const $ = <T = any>(q: string) => document.querySelector(q) as T;
ui.setTheme(JSON.parse(localStorage.getItem('hk-theme') ?? '{}'));
Object.assign(window, { ui });

const links = [...document.querySelectorAll<HTMLElement>('main>section')].map(s => { const a = document.createElement('a'); a.href = `#${s.id}`; a.textContent = s.querySelector('h2')!.textContent; $('#nav').append(a); return s; });
$('#find').addEventListener('input', (e: CustomEvent) => { if (e.target === $('#find')) { const q = String(e.detail).toLowerCase(); for (const s of links) s.hidden = !!q && !(s.textContent + s.innerHTML).toLowerCase().includes(q); } });
$('#dir').addEventListener('click', () => { const rtl = document.dir !== 'rtl'; document.dir = rtl ? 'rtl' : 'ltr'; $('#dir').textContent = rtl ? 'Left to right' : 'Right to left'; });
$('#look').addEventListener('click', () => { $('#aside').hidden = !$('#aside').hidden; });
$('#app').value = JSON.parse(localStorage.getItem('hk-theme') ?? '{}');
$('#app').addEventListener('change', (e: CustomEvent) => { localStorage.setItem('hk-theme', JSON.stringify(e.detail)); drawGrid(e.detail); });

$('#save').addEventListener('click', () => ui.toast('Order saved', { tone: 'good' }));
$('#form').addEventListener('submit', (e: SubmitEvent) => { e.preventDefault(); $('#sent').textContent = JSON.stringify(Object.fromEntries(new FormData(e.target as HTMLFormElement)), null, 1); ui.toast('Order placed', { tone: 'good', heading: 'Thank you' }); });
$('#huge').options = Array.from({ length: 100_000 }, (_, i) => ({ value: String(i), label: `Lot ${i + 1}`, note: ['Kenya', 'Brazil', 'Peru'][i % 3] }));
let timer = 0; const people = ['Ada Okafor', 'Bo Lindqvist', 'Cy Moreau', 'Dara Singh', 'Edda Novak', 'Adam Reyes'];
$('#remote').addEventListener('search', (e: CustomEvent) => { const s = $('#remote'); s.loading = true; clearTimeout(timer); timer = window.setTimeout(() => { s.options = people.filter(p => p.toLowerCase().includes(e.detail.toLowerCase())); s.loading = false; }, 250); });
$('#range').presets = [{ label: 'This week', value: '2026-12-14/2026-12-20' }, { label: 'December', value: '2026-12-01/2026-12-31' }, { label: 'This year', value: '2026-01-01/2026-12-31' }];
$('#ask').addEventListener('click', () => { $('#dlg').open = true; }); $('#side').addEventListener('click', () => { $('#drw').open = true; });
$('#sure').addEventListener('click', async () => { if (await ui.confirm('Lot 114 and its history will be removed.', { heading: 'Delete this lot?', yes: 'Delete', danger: true })) ui.toast('Lot deleted', { action: { label: 'Undo', run: () => ui.toast('Lot restored') } }); });
$('#toast').addEventListener('click', () => ui.toast('Label printer is offline', { tone: 'warn', heading: 'Check the printer' }));
$('#menu').addEventListener('select', (e: CustomEvent) => { if (e.target === $('#menu')) ui.toast(`You chose ${e.detail}`); });
$('#tree').items = Array.from({ length: 50 }, (_, a) => ({ id: `a${a}`, label: `Aisle ${a + 1}`, icon: 'folder', children: Array.from({ length: 999 }, (_, b) => ({ id: `a${a}b${b}`, label: `Shelf ${b + 1}` })) }));

const rows = lots(2000);
function drawGrid(theme: ui.Theme) { $('#g').options = { rows, theme, height: 420, checkboxes: true, ariaLabel: 'Coffee lots', columns: [{ key: 'lot', title: 'Lot', width: 110 }, { key: 'roaster', title: 'Roaster', width: 160 }, { key: 'origin', title: 'Origin', width: 130 }, { key: 'stage', title: 'Stage', type: 'select', options: stages, editable: true, width: 130, tones: { Roasting: 'warn', Packed: 'info', Shipped: 'good' } }, { key: 'kilos', title: 'Kilos', type: 'number', width: 140, editable: true, dataBar: true }, { key: 'due', title: 'Due', type: 'date', width: 130 }] as any, getRowId: (r: Lot) => (r as any).id }; }
drawGrid($('#app').value);
