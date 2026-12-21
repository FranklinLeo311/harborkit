import { ex, page } from './kit';

const WEEKS = `{"labels":["Wk 1","Wk 2","Wk 3","Wk 4","Wk 5","Wk 6","Wk 7","Wk 8"],"series":[{"name":"Kenya","values":[320,340,310,380,420,410,450,480]},{"name":"Brazil","values":[510,490,530,520,560,600,580,620]},{"name":"Peru","values":[180,210,240,220,260,250,300,320]}]}`;
const QUARTERS = `{"labels":["Q1","Q2","Q3","Q4"],"series":[{"name":"Cafés","values":[42,48,51,60]},{"name":"Online","values":[28,35,33,41]},{"name":"Wholesale","values":[18,16,22,25]}]}`;
const BOARD = `[{"id":"todo","title":"To roast","cards":[{"id":"l118","title":"Lot 118 · Kenya AA","text":"60 kg, light roast for filter","tag":"Filter","tone":"info"},{"id":"l121","title":"Lot 121 · Huila","tag":"Espresso","tone":"warn"},{"id":"l122","title":"Lot 122 · Cerrado","text":"House blend base"}]},{"id":"roasting","title":"Roasting","limit":2,"cards":[{"id":"l114","title":"Lot 114 · Yirgacheffe","text":"Batch 2 of 3","tag":"Filter","tone":"info"}]},{"id":"resting","title":"Resting","cards":[{"id":"l110","title":"Lot 110 · Sumatra","text":"Ready Thursday","tag":"Espresso","tone":"warn"}]},{"id":"packed","title":"Packed","cards":[]}]`;
// Seeded numbers so the examples look the same on every visit.
const rand = (() => { let x = 7; return () => ((x = (x * 16807) % 2147483647) - 1) / 2147483646; })();
const normal = (m: number, sd: number) => m + sd * Math.sqrt(-2 * Math.log(rand() || 1e-9)) * Math.cos(2 * Math.PI * rand());
const round1 = (v: number) => Math.round(v * 10) / 10;
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], HOURS = Array.from({ length: 12 }, (_, k) => `${k + 7}:00`);
const HEAT = JSON.stringify({ labels: HOURS, series: DAYS.map((name, d) => ({ name, values: HOURS.map((_, k) => Math.round((k === 1 || k === 2 ? 38 : k === 5 || k === 6 ? 30 : 14) * (d > 4 ? 0.6 : 1) + rand() * 8)) })) });
const BAGS = JSON.stringify(Array.from({ length: 240 }, () => round1(normal(251, 2.6))));
const BOXES = JSON.stringify({ labels: ['Probat', 'Diedrich', 'Loring'], series: [{ name: 'This year', values: [11.2, 12.6, 10.1].map(m => Array.from({ length: 14 }, () => round1(normal(m, 0.7)))) }, { name: 'Last year', values: [11.8, 12.2, 10.9].map(m => Array.from({ length: 14 }, () => round1(normal(m, 1)))) }] });
const TIME = (() => { const labels: string[] = [], kg: number[] = [], avg: number[] = []; let lvl = 140; for (let d = 0; d < 150; d++) { const t = Date.UTC(2026, 1, 1) + d * 864e5, wd = new Date(t).getUTCDay(); lvl += normal(0.35, 2.2); labels.push(new Date(t).toISOString().slice(0, 10)); kg.push(Math.round(lvl * (wd === 0 ? 0.55 : wd === 6 ? 0.8 : 1) + normal(0, 6))); const w = kg.slice(-7); avg.push(Math.round(w.reduce((a, b) => a + b, 0) / w.length)); } return JSON.stringify({ labels, series: [{ name: 'Kilos sold', values: kg }, { name: '7-day average', values: avg, dashed: true }] }); })();
const SCATTER = JSON.stringify({ series: [{ name: 'Washed', points: Array.from({ length: 24 }, () => { const x = round1(8 + rand() * 6); return [x, round1(80 + (x - 8) * 0.9 + normal(0, 0.9))]; }) }, { name: 'Natural', points: Array.from({ length: 24 }, () => { const x = round1(8 + rand() * 6); return [x, round1(84.5 - (x - 8) * 0.6 + normal(0, 0.9))]; }) }] });
const BUBBLES = `{"series":[{"name":"Africa","points":[{"x":14.2,"y":88.5,"size":420,"label":"Kenya"},{"x":12.8,"y":89.2,"size":190,"label":"Ethiopia"},{"x":11.5,"y":85.1,"size":120,"label":"Rwanda"}]},{"name":"Americas","points":[{"x":7.9,"y":83.4,"size":610,"label":"Brazil"},{"x":10.4,"y":86.2,"size":280,"label":"Peru"},{"x":9.6,"y":85.6,"size":350,"label":"Colombia"}]},{"name":"Asia","points":[{"x":9.1,"y":84.0,"size":160,"label":"Sumatra"},{"x":16.5,"y":87.4,"size":60,"label":"Yunnan"}]}]}`;
const SUN = `{"name":"Sales","children":[{"name":"Europe","children":[{"name":"UK","children":[{"name":"Beans","value":120},{"name":"Gear","value":40}]},{"name":"Germany","children":[{"name":"Beans","value":95},{"name":"Gear","value":30}]},{"name":"France","value":60}]},{"name":"Americas","children":[{"name":"USA","children":[{"name":"Beans","value":180},{"name":"Gear","value":75}]},{"name":"Canada","value":55},{"name":"Brazil","value":40}]},{"name":"Asia","children":[{"name":"Japan","value":90},{"name":"India","value":45},{"name":"Korea","value":35}]}]}`;
const MONTHS = `["Jan","Feb","Mar","Apr","May","Jun"]`;
const ITEM = 'padding:10px 14px;border:1px solid var(--hk-line);border-radius:8px;background:var(--hk-surface)';

export const EXTRA_PAGES = [
  page('chart', 'Data display', 'Chart', ['hk-chart'], 'chart', 'Line, area, bar, combo, pie, donut, sparkline, scatter, bubble, heatmap, box plot, histogram, waterfall, sunburst, time series, radar and funnel charts drawn as SVG, with no other package. Colours follow the theme, dark mode included, and every part can be changed.', ['Use it for numbers people compare at a glance: trends over time, shares of a whole, totals by group, spreads and links between two measures.', 'Every chart carries a table of its numbers for screen readers (add `table` to show it on screen), and each point can be reached with the keyboard.', 'Change anything with `options` (axis titles and formats, grid, legend, data labels, line width, point size, curve, bar radius and gap, horizontal bars, reference lines, notes, animation), with CSS custom properties such as `--hk-chart-1` or `--hk-chart-grid`, or with `::part()` (bar, line, point, slice, cell, arc, box, grid, tick, axis-title, reference, annotation, tooltip, legend, table, brush).'], [
    ex('Line', 'Hover or tab onto a point for the values. Click a legend entry to hide that series. `smooth` draws curves that never overshoot.', `<hk-chart type="line" smooth label="Kilos roasted per week" unit=" kg" data='${WEEKS}'></hk-chart>`),
    ex('Bars', 'Series sit side by side, or on top of each other with `stacked`.', `
      <hk-columns min="300" gap="24">
        <hk-chart type="bar" label="Sales by channel (thousands)" data='${QUARTERS}'></hk-chart>
        <hk-chart type="bar" stacked label="Stacked" legend="none" data='${QUARTERS}'></hk-chart>
      </hk-columns>`),
    ex('Area', 'Stacked areas show how parts add up over time.', `<hk-chart type="area" stacked smooth height="260" label="Kilos by origin" unit=" kg" data='${WEEKS}'></hk-chart>`),
    ex('Pie and donut', 'One series; each label is a slice. The donut shows the total in the middle.', `
      <hk-columns min="260" gap="24">
        <hk-chart type="pie" label="Orders by size" data='{"labels":["250 g","500 g","1 kg","5 kg"],"series":[{"name":"Orders","values":[540,320,160,40]}]}'></hk-chart>
        <hk-chart type="donut" label="Stock by origin" unit=" kg" colors='["#1d6b57","#c7883a","#7a4fb5","#2a62b0"]' data='{"labels":["Kenya","Brazil","Peru","Ethiopia"],"series":[{"name":"Stock","values":[420,610,280,190]}]}'></hk-chart>
      </hk-columns>`),
    ex('Sparkline', 'A small line without axes, to sit in text or a table cell. `data` can be a plain list of numbers.', `
      <hk-stack gap="10">
        <hk-stack row gap="12"><span style="width:120px">Kenya AA</span><hk-chart type="sparkline" label="Kenya AA orders" data='[12,14,11,18,21,19,24,27]'></hk-chart><b>27</b></hk-stack>
        <hk-stack row gap="12"><span style="width:120px">Huila</span><hk-chart type="sparkline" label="Huila orders" data='[22,20,21,17,15,16,12,11]' colors='["#b3372b"]'></hk-chart><b>11</b></hk-stack>
      </hk-stack>`),
    ex('Horizontal bars', '`horizontal` turns the bars on their side, which leaves room for long labels. `options.labels` writes each value at the end of its bar.', `<hk-chart type="bar" horizontal label="Kilos sold by blend" unit=" kg" legend="none" options='{"labels":true,"barRadius":4}' data='{"labels":["House espresso","Morning filter","Decaf Swiss water","Single origin of the month","Cold brew blend"],"series":[{"name":"Kilos","values":[820,640,210,380,150]}]}'></hk-chart>`),
    ex('Bar and line', '`type="combo"`: each series picks `type: "bar"`, `"line"` or `"area"`, and `axis: "right"` puts it on a second axis with its own scale and `format`.', `<hk-chart type="combo" height="280" label="Kilos and average price" data='{"labels":${MONTHS},"series":[{"name":"Kilos","values":[1180,1240,1410,1520,1490,1650]},{"name":"Price per kg","type":"line","axis":"right","values":[18.4,18.9,19.6,19.2,20.4,21.1],"format":{"style":"currency","currency":"USD"}}]}' options='{"y":{"title":"Kilos"},"y2":{"title":"Price per kg","format":{"style":"currency","currency":"USD","decimals":0}},"curve":"smooth"}'></hk-chart>`),
    ex('Scatter', 'Two measures per point: give each series `points` as `[x, y]` pairs or `{ x, y, label }`. Axis titles name the measures in the tooltip too.', `<hk-chart type="scatter" height="300" label="Roast time against cup score" data='${SCATTER}' options='{"x":{"title":"Roast time (min)"},"y":{"title":"Cup score"}}'></hk-chart>`),
    ex('Bubble', 'A third number, `size`, sets the area of each bubble. `options.labels` writes the point labels beside them.', `<hk-chart type="bubble" height="320" label="Price, score and volume by origin" data='${BUBBLES}' options='{"labels":true,"x":{"title":"Price per kg","format":{"style":"currency","currency":"USD","decimals":0}},"y":{"title":"Cup score"},"names":{"size":"Kilos"}}'></hk-chart>`),
    ex('Heatmap', 'Each series is a row and each label a column. The colour runs from `--hk-chart-heat-low` to `--hk-chart-heat-high` (or `options.heat` with two or three colours); values are written in the cells when they fit.', `<hk-chart type="heatmap" height="280" label="Orders per hour" data='${HEAT}' options='{"x":{"title":"Hour of the day"}}'></hk-chart>`),
    ex('Box plot', 'Give the raw numbers per label and the chart works out the quartiles, the whiskers (1.5 × IQR) and the outliers. Precomputed `{ min, q1, median, q3, max }` objects work too.', `<hk-chart type="boxplot" height="280" label="Roast time by roaster" unit=" min" data='${BOXES}' options='{"y":{"title":"Minutes"}}'></hk-chart>`),
    ex('Histogram', 'A plain list of raw numbers; `bins` sets about how many bars (with round edges). The tooltip shows the range and the count.', `<hk-chart type="histogram" bins="12" label="Weight of 240 bags of beans" data='${BAGS}' options='{"x":{"title":"Grams"},"y":{"title":"Bags"},"references":[{"value":"250","axis":"x","label":"250 g"}]}'></hk-chart>`),
    ex('Waterfall', 'Changes float from the running total, with connectors between them. `totals` lists the indexes of bars that show the total so far. Colours come from `--hk-chart-up`, `--hk-chart-down` and `--hk-chart-total`.', `<hk-chart type="waterfall" height="300" label="From sales to profit (May)" data='{"labels":["Café sales","Wholesale","Green beans","Wages","Rent","Gross profit","Tax","Net profit"],"series":[{"name":"Amount","values":[52000,18000,-21000,-16000,-6000,0,-5400,0]}],"totals":[5,7]}' options='{"format":{"style":"currency","currency":"USD","decimals":0}}'></hk-chart>`, { wide: true }),
    ex('Sunburst', 'Hierarchical data as rings. Click a ring (or press Enter on it) to zoom in; click the middle (or press Backspace) to zoom out. A node\'s size is its `value`, or the sum of its children.', `<hk-chart type="sunburst" label="Sales by region (thousands)" data='${SUN}'></hk-chart>`),
    ex('Time series', 'Dates as labels (or `points: [[date, value]]`) give a time axis with round ticks: days, weeks, months or years. Drag the range slider underneath, its handles, or select a stretch on it to zoom; double-click it to see everything. `zoom` sets the range and the `zoom` event reports it.', `<hk-chart type="timeseries" label="Kilos sold per day" zoom='["2026-04-01","2026-06-30"]' data='${TIME}'></hk-chart>`, { wide: true }),
    ex('Radar', 'One spoke per label, one shape per series. Good for comparing a few profiles on the same scale.', `<hk-chart type="radar" label="Cup profile" data='{"labels":["Acidity","Body","Sweetness","Aroma","Finish","Balance"],"series":[{"name":"Kenya AA","values":[9,6,7,9,8,7]},{"name":"Brazil Cerrado","values":[5,8,8,6,7,8]}]}' options='{"y":{"min":0,"max":10}}'></hk-chart>`),
    ex('Funnel', 'Stages in order, each with its share of the first. The tooltip adds the share of the stage before.', `<hk-chart type="funnel" height="260" label="Web shop, last 30 days" data='{"labels":["Visits","Viewed a coffee","Added to cart","Started checkout","Paid"],"series":[{"name":"People","values":[12000,7400,2600,1500,1180]}]}'></hk-chart>`),
    ex('Chart with a table', '`table` adds a "Show table" button that puts the numbers on screen under the chart; `table="open"` starts with it open and `table="always"` shows it with no button. The table is always there for screen readers either way.', `
      <hk-columns min="300" gap="24">
        <hk-chart type="bar" table label="Sales by channel (thousands)" data='${QUARTERS}'></hk-chart>
        <hk-chart type="donut" table="open" label="Stock by origin" unit=" kg" data='{"labels":["Kenya","Brazil","Peru","Ethiopia"],"series":[{"name":"Stock","values":[420,610,280,190]}]}'></hk-chart>
      </hk-columns>`, { wide: true }),
    ex('Change the values', 'Set `data`, `type` and `options` from your own controls and the chart redraws at once. Drag the sliders, type a target, or switch the chart type.', `
      <hk-stack gap="16">
        <hk-segmented id="cv-type" label="Chart" value="bar" options='[{"value":"bar","label":"Bar"},{"value":"line","label":"Line"},{"value":"area","label":"Area"},{"value":"pie","label":"Pie"},{"value":"donut","label":"Donut"},{"value":"funnel","label":"Funnel"}]'></hk-segmented>
        <hk-columns min="180" gap="16">
          <hk-slider id="cv-s0" label="Kenya" min="0" max="800" step="10" value="420" unit=" kg"></hk-slider>
          <hk-slider id="cv-s1" label="Brazil" min="0" max="800" step="10" value="610" unit=" kg"></hk-slider>
          <hk-slider id="cv-s2" label="Peru" min="0" max="800" step="10" value="280" unit=" kg"></hk-slider>
          <hk-slider id="cv-s3" label="Ethiopia" min="0" max="800" step="10" value="190" unit=" kg"></hk-slider>
          <hk-number id="cv-target" label="Target" value="400" min="0" max="800" step="10" unit="kg"></hk-number>
        </hk-columns>
        <hk-chart id="cv-chart" type="bar" label="Stock by origin" unit=" kg" legend="none"></hk-chart>
      </hk-stack>`, { wide: true,
      js: `
        const chart = root.querySelector('#cv-chart'), kind = root.querySelector('#cv-type'), target = root.querySelector('#cv-target');
        const names = ['Kenya', 'Brazil', 'Peru', 'Ethiopia'], sliders = names.map((_, i) => root.querySelector('#cv-s' + i));
        const draw = () => {
          chart.data = { labels: names, series: [{ name: 'Stock', values: sliders.map(s => s.value) }] };
          chart.options = { labels: true, references: [{ value: target.value ?? 0, label: 'Target' }] };
        };
        for (const s of sliders) s.addEventListener('input', draw);
        target.addEventListener('input', draw);
        kind.addEventListener('change', () => { chart.type = kind.value; chart.legend = ['pie', 'donut'].includes(kind.value) ? 'right' : 'none'; });
        draw();`,
      react: `
        import { useState } from 'react';
        import { Chart, Columns, NumberInput, Segmented, Slider, Stack } from 'harborkit/react';
        import type { ChartType } from 'harborkit';

        const names = ['Kenya', 'Brazil', 'Peru', 'Ethiopia'];
        const types = [{ value: 'bar', label: 'Bar' }, { value: 'line', label: 'Line' }, { value: 'area', label: 'Area' }, { value: 'pie', label: 'Pie' }, { value: 'donut', label: 'Donut' }, { value: 'funnel', label: 'Funnel' }];
        export default function Example() {
          const [type, setType] = useState<ChartType>('bar');
          const [values, setValues] = useState([420, 610, 280, 190]);
          const [target, setTarget] = useState<number | null>(400);
          const pie = type === 'pie' || type === 'donut';
          return (
            <Stack gap={16}>
              <Segmented label="Chart" value={type} options={types} onChange={v => setType(v as ChartType)} />
              <Columns min={180} gap={16}>
                {names.map((n, i) => <Slider key={n} label={n} min={0} max={800} step={10} unit=" kg" value={values[i]} onInput={(v: number) => setValues(vs => vs.map((x, k) => (k === i ? v : x)))} />)}
                <NumberInput label="Target" value={target} min={0} max={800} step={10} unit="kg" onInput={setTarget} />
              </Columns>
              <Chart type={type} label="Stock by origin" unit=" kg" legend={pie ? 'right' : 'none'}
                data={{ labels: names, series: [{ name: 'Stock', values }] }}
                options={{ labels: true, references: [{ value: target ?? 0, label: 'Target' }] }} />
            </Stack>
          );
        }` }),
    ex('Customise everything', 'One `options` object sets axis titles and number formats, a second axis, data labels, bar radius and gap, line width, point size, curve, legend place, a reference line and a note. CSS custom properties set the palette, grid, axis text and font size, `styles` reaches inside, and `::part(bar)`, `::part(tooltip)` and the other parts work from your own stylesheet. A `formatTooltip` function can write the tooltip.', `
      <hk-chart type="combo" height="320" label="Revenue and margin" legend="top"
        style="--hk-chart-1:#2a62b0;--hk-chart-2:#c7883a;--hk-chart-grid:color-mix(in srgb,var(--hk-text) 6%,transparent);--hk-chart-font-size:13px;--hk-chart-line-width:3px"
        styles=".tip{border-color:var(--hk-accent);border-width:2px}"
        data='{"labels":${MONTHS},"series":[{"name":"Revenue","values":[31000,34500,38200,46400,42800,49100]},{"name":"Margin","type":"line","axis":"right","values":[31,33,30,38,36,41],"format":{"style":"percent"},"labels":false}]}'
        options='{"x":{"title":"Month (2026)"},"y":{"title":"Revenue","format":{"style":"currency","currency":"USD","decimals":0}},"y2":{"title":"Margin","format":"percent","min":0,"max":50},"format":{"style":"currency","currency":"USD","decimals":0},"labels":true,"barRadius":8,"barGap":0.45,"pointSize":5,"curve":"smooth","references":[{"value":40000,"label":"Target $40K","color":"var(--hk-warn)","position":"start"}],"annotations":[{"x":"Apr","y":38,"axis":"y2","text":"Spring promo"}]}'></hk-chart>`, { wide: true }),
  ], { keys: [['Tab', 'Move to the chart'], ['Left and Right arrows', 'Previous or next point'], ['Up and Down arrows', 'The same point in another series'], ['Home and End', 'First or last point'], ['Enter', 'Sunburst: zoom into the focused ring'], ['Backspace', 'Sunburst: zoom out'], ['Left and Right arrows on a range handle', 'Time series: move that end of the range (Shift for bigger steps)'], ['Escape', 'Hide the tooltip']] }),

  page('sortable', 'Data display', 'Sortable list', ['hk-sortable'], 'menu', 'A list whose items people put in order by dragging them, with a mouse, a pen or a finger, or with the keyboard. Any elements can be the items.', ['Use it for priorities, playlists, steps and favourites: short lists where the order is the point. To move cards between groups, use Kanban.'], [
    ex('Basic', 'Drag an item, or focus it and press Space, then the arrows, then Space again. `change` fires with the new order.', `
      <hk-sortable label="Roast queue">
        <div data-id="kenya" style="${ITEM}">Kenya AA · 60 kg</div>
        <div data-id="huila" style="${ITEM}">Huila · 45 kg</div>
        <div data-id="cerrado" style="${ITEM}">Cerrado · 120 kg</div>
        <div data-id="sumatra" style="${ITEM}">Sumatra · 30 kg</div>
      </hk-sortable>`),
    ex('With a handle', '`handle` is a selector for the part that drags, so the rest of the item stays usable (text can be selected, buttons clicked).', `
      <hk-sortable handle=".grip" gap="6" label="Steps">
        <div style="${ITEM};display:flex;gap:10px;align-items:center"><span class="grip" style="color:var(--hk-muted)">⋮⋮</span>Weigh the green beans</div>
        <div style="${ITEM};display:flex;gap:10px;align-items:center"><span class="grip" style="color:var(--hk-muted)">⋮⋮</span>Preheat the drum to 200 °C</div>
        <div style="${ITEM};display:flex;gap:10px;align-items:center"><span class="grip" style="color:var(--hk-muted)">⋮⋮</span>Charge and log first crack</div>
        <div style="${ITEM};display:flex;gap:10px;align-items:center"><span class="grip" style="color:var(--hk-muted)">⋮⋮</span>Cool and bag</div>
      </hk-sortable>`),
    ex('In a row', '`direction="horizontal"` lays items in a row that wraps.', `
      <hk-sortable direction="horizontal" label="Tasting notes">
        <hk-tag>Blackcurrant</hk-tag><hk-tag>Grapefruit</hk-tag><hk-tag>Honey</hk-tag><hk-tag>Cocoa</hk-tag><hk-tag>Jasmine</hk-tag>
      </hk-sortable>`),
    ex('Read the order', 'The `order` property and the `change` event give each item\'s `data-id` (or `id`, or text).', `
      <hk-stack gap="10">
        <hk-sortable id="so-read" label="Favourite origins">
          <div data-id="ethiopia" style="${ITEM}">Ethiopia</div>
          <div data-id="kenya" style="${ITEM}">Kenya</div>
          <div data-id="colombia" style="${ITEM}">Colombia</div>
        </hk-sortable>
        <span id="so-out" style="color:var(--hk-muted)">Order: ethiopia, kenya, colombia</span>
      </hk-stack>`, {
      js: `root.querySelector('#so-read').addEventListener('change', e => { root.querySelector('#so-out').textContent = 'Order: ' + e.detail.order.join(', '); });`,
      react: `
        import { useState } from 'react';
        import { Sortable, Stack } from 'harborkit/react';

        const item = { padding: '10px 14px', border: '1px solid var(--hk-line)', borderRadius: 8, background: 'var(--hk-surface)' };
        export default function Example() {
          const [order, setOrder] = useState(['ethiopia', 'kenya', 'colombia']);
          // Render the items once; the element moves them. Read the new order from the event.
          return (
            <Stack gap={10}>
              <Sortable label="Favourite origins" onChange={c => setOrder(c.order)}>
                <div data-id="ethiopia" style={item}>Ethiopia</div>
                <div data-id="kenya" style={item}>Kenya</div>
                <div data-id="colombia" style={item}>Colombia</div>
              </Sortable>
              <span style={{ color: 'var(--hk-muted)' }}>Order: {order.join(', ')}</span>
            </Stack>
          );
        }` }),
  ], { keys: [['Space', 'Pick up the focused item, or drop it'], ['Arrows', 'Move the picked-up item'], ['Home and End', 'Move it to the start or end'], ['Escape', 'Put it back where it was']] }),

  page('kanban', 'Data display', 'Kanban board', ['hk-kanban'], 'grid', 'Columns of cards that people move between stages by dragging or with the keyboard. A column can have a limit, shown as count/limit.', ['Use it for work that moves through stages: orders, tickets, batches. For one list in order, use a sortable list.'], [
    ex('Basic', '"Roasting" takes at most two cards; the header turns red when a drag would go over. Cards move with the mouse, a finger, or Space and the arrows.', `<hk-kanban label="Roastery" columns='${BOARD}'></hk-kanban>`, { wide: true }),
    ex('Save the moves', '`move` fires before a move with the card, columns and positions; call `preventDefault()` to refuse it. `change` fires after with every column.', `
      <hk-stack gap="10">
        <hk-kanban id="kb-save" column-width="220" columns='[{"id":"new","title":"New","cards":[{"id":"o1","title":"Order 1042"},{"id":"o2","title":"Order 1043"}]},{"id":"done","title":"Shipped","cards":[{"id":"o0","title":"Order 1041"}]}]'></hk-kanban>
        <span id="kb-out" style="color:var(--hk-muted)">Move a card</span>
      </hk-stack>`, {
      js: `root.querySelector('#kb-save').addEventListener('move', e => { const m = e.detail; root.querySelector('#kb-out').textContent = m.card.title + ': ' + m.from + ' → ' + m.to + ', position ' + (m.index + 1); });`,
      react: `
        import { useState } from 'react';
        import { Kanban, Stack } from 'harborkit/react';
        import type { KanbanColumn } from 'harborkit';

        export default function Example() {
          const [columns, setColumns] = useState<KanbanColumn[]>([{ id: 'new', title: 'New', cards: [{ id: 'o1', title: 'Order 1042' }, { id: 'o2', title: 'Order 1043' }] }, { id: 'done', title: 'Shipped', cards: [{ id: 'o0', title: 'Order 1041' }] }]);
          const [note, setNote] = useState('Move a card');
          return (
            <Stack gap={10}>
              <Kanban columnWidth={220} columns={columns} onChange={setColumns} onMove={m => setNote(m.card.title + ': ' + m.from + ' → ' + m.to + ', position ' + (m.index + 1))} />
              <span style={{ color: 'var(--hk-muted)' }}>{note}</span>
            </Stack>
          );
        }` }),
  ], { keys: [['Tab', 'Move to a card'], ['Arrows', 'Move focus between cards'], ['Space', 'Pick up the card, or drop it'], ['Up and Down arrows', 'Move the picked-up card in its column'], ['Left and Right arrows', 'Move it to the next column'], ['Escape', 'Put it back'], ['Enter', 'Open (fires `open`)']] }),

  page('signature', 'Data entry', 'Signature pad', ['hk-signature'], 'edit', 'A pad to sign with a finger, a pen or the mouse. Strokes are smoothed and follow pen pressure. The value is a PNG; `toSVG()` gives the strokes as SVG.', ['Use it for delivery receipts, consent and sign-offs. It works inside a form like any field, `required` included.'], [
    ex('Basic', 'Undo takes off the last stroke. The value is a `data:image/png` URL, empty until someone signs.', `<hk-signature label="Signature" hint="Sign with your finger, a pen or the mouse." required></hk-signature>`),
    ex('Ink, width and background', '`color` and `pen-width` change the ink; `background` fills behind it in the PNG (transparent by default).', `<hk-signature label="Received by" color="#2a62b0" pen-width="3.5" background="white" height="220" placeholder="Courier: sign here"></hk-signature>`),
    ex('Save it', 'Read `value` for the PNG, or call `toSVG()`.', `
      <hk-stack gap="10">
        <hk-signature id="sg-save" label="Sign to approve the roast plan"></hk-signature>
        <hk-stack row gap="8"><hk-button id="sg-png" variant="soft">Show the PNG</hk-button><hk-button id="sg-svg" variant="plain">Copy as SVG</hk-button></hk-stack>
        <img id="sg-img" alt="Signature preview" hidden style="max-width:240px;border:1px solid var(--hk-line);border-radius:8px">
      </hk-stack>`, {
      js: `
        const pad = root.querySelector('#sg-save'), img = root.querySelector('#sg-img');
        root.querySelector('#sg-png').addEventListener('click', () => { img.src = pad.value; img.hidden = !pad.value; });
        root.querySelector('#sg-svg').addEventListener('click', () => navigator.clipboard.writeText(pad.toSVG()));`,
      react: `
        import { useRef, useState } from 'react';
        import { Button, Signature, Stack } from 'harborkit/react';
        import type { HkSignature } from 'harborkit';

        export default function Example() {
          const pad = useRef<HkSignature>(null), [png, setPng] = useState('');
          return (
            <Stack gap={10}>
              <Signature ref={pad} label="Sign to approve the roast plan" />
              <Stack row gap={8}>
                <Button variant="soft" onClick={() => setPng(pad.current!.value)}>Show the PNG</Button>
                <Button variant="plain" onClick={() => navigator.clipboard.writeText(pad.current!.toSVG())}>Copy as SVG</Button>
              </Stack>
              {png && <img src={png} alt="Signature preview" style={{ maxWidth: 240, border: '1px solid var(--hk-line)', borderRadius: 8 }} />}
            </Stack>
          );
        }` }),
  ], { keys: [['Ctrl+Z (⌘Z)', 'Undo the last stroke, with the pad focused']] }),

  page('editor', 'Data entry', 'Rich text editor', ['hk-editor'], 'file', 'A small editor for formatted text: bold, italic, headings, lists, quotes, code and links. The value is clean HTML.', ['Use it for descriptions, notes and messages that need a little formatting. Everything that comes in, typed, pasted or set, is cleaned: scripts, styles, event handlers, images and unsafe links are removed.'], [
    ex('Basic', 'Select text and use the toolbar, or Ctrl+B, Ctrl+I, Ctrl+U and Ctrl+K for a link.', `<hk-editor label="Lot description" placeholder="Describe the lot" value="<h2>Kenya AA, lot 118</h2><p>Grown on the slopes of <strong>Mount Kenya</strong> and washed at Gatomboya.</p><ul><li>Blackcurrant</li><li>Grapefruit</li></ul>"></hk-editor>`),
    ex('Fewer buttons', '`toolbar` lists the buttons by name; `|` adds a divider. `rows` sets the height.', `<hk-editor label="Note to the courier" toolbar="bold italic | ul | link" rows="3" placeholder="Gate code, opening hours…"></hk-editor>`),
    ex('Safe by default', 'This value has an image with `onerror` and a `javascript:` link. Both are removed; the value below is what you would save.', `
      <hk-stack gap="10">
        <hk-editor id="ed-safe" label="Pasted content" rows="3" value="<p>Hello <a href=&quot;javascript:alert(1)&quot;>click me</a><img src=&quot;x&quot; onerror=&quot;alert(1)&quot;> and <a href=&quot;https://example.com&quot;>a safe link</a>.</p>"></hk-editor>
        <code id="ed-out" style="white-space:pre-wrap;font-size:.86em;color:var(--hk-muted)"></code>
      </hk-stack>`, {
      js: `
        const ed = root.querySelector('#ed-safe'), out = root.querySelector('#ed-out');
        const show = () => { out.textContent = ed.value; };
        ed.addEventListener('input', show); requestAnimationFrame(show);`,
      react: `
        import { useState } from 'react';
        import { Editor, Stack } from 'harborkit/react';
        import { sanitizeHtml } from 'harborkit';

        const pasted = '<p>Hello <a href="javascript:alert(1)">click me</a><img src="x" onerror="alert(1)"> and <a href="https://example.com">a safe link</a>.</p>';
        export default function Example() {
          const [html, setHtml] = useState(() => sanitizeHtml(pasted));
          return (
            <Stack gap={10}>
              <Editor label="Pasted content" rows={3} defaultValue={pasted} onInput={setHtml} />
              <code style={{ whiteSpace: 'pre-wrap', fontSize: '.86em', color: 'var(--hk-muted)' }}>{html}</code>
            </Stack>
          );
        }` }),
  ], { keys: [['Ctrl+B, Ctrl+I, Ctrl+U', 'Bold, italic, underline'], ['Ctrl+K', 'Add or change a link'], ['Ctrl+Z, Ctrl+Y', 'Undo, redo'], ['Left and Right arrows', 'Move between toolbar buttons']] }),

  page('cropper', 'Data entry', 'Image cropper', ['hk-cropper'], 'image', 'Choose part of a picture: move and resize the box, zoom and turn the picture, then take the result as a canvas or a data URL.', ['Use it for profile pictures, product photos and banners that must have a set shape. It runs in the browser; nothing is uploaded.'], [
    ex('Square', '`aspect="1"` keeps the box square. Drag the box to move it, a corner to resize it, the picture to pan when zoomed. `crop()` returns a canvas.', `
      <hk-stack gap="12">
        <hk-cropper id="cr-sq" src="./photos/crop.svg" aspect="1" alt="Hills at sunrise"></hk-cropper>
        <hk-stack row gap="12" align="center"><hk-button id="cr-go">Crop to 160 × 160</hk-button><img id="cr-out" alt="Cropped result" width="80" height="80" hidden style="border-radius:50%"></hk-stack>
      </hk-stack>`, {
      js: `
        const cr = root.querySelector('#cr-sq'), out = root.querySelector('#cr-out');
        root.querySelector('#cr-go').addEventListener('click', () => { out.src = cr.toDataURL('image/png', undefined, { width: 160 }); out.hidden = false; });`,
      react: `
        import { useRef, useState } from 'react';
        import { Button, Cropper, Stack } from 'harborkit/react';
        import type { HkCropper } from 'harborkit';

        export default function Example() {
          const cr = useRef<HkCropper>(null), [out, setOut] = useState('');
          return (
            <Stack gap={12}>
              <Cropper ref={cr} src="./photos/crop.svg" aspect="1" alt="Hills at sunrise" />
              <Stack row gap={12} align="center">
                <Button onClick={() => setOut(cr.current!.toDataURL('image/png', undefined, { width: 160 }))}>Crop to 160 × 160</Button>
                {out && <img src={out} alt="Cropped result" width={80} height={80} style={{ borderRadius: '50%' }} />}
              </Stack>
            </Stack>
          );
        }` }),
    ex('Free shape and wide', '`aspect="free"` lets the box take any shape; `16/9` or `4:3` fix one. `change` fires with the box in picture pixels.', `
      <hk-columns min="300" gap="24">
        <hk-cropper src="./photos/crop.svg" aspect="free" height="240" alt="Hills at sunrise"></hk-cropper>
        <hk-cropper src="./photos/crop.svg" aspect="16/9" height="240" rotation="90" alt="Hills at sunrise, turned"></hk-cropper>
      </hk-columns>`),
  ], { keys: [['Arrows', 'Move the box (Shift: 10 pixels)'], ['Arrows on a corner', 'Resize from that corner'], ['+ and -', 'Zoom in and out'], ['Ctrl + mouse wheel', 'Zoom']] }),
];
