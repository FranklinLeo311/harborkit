import { ex, page } from './kit';

/** Values read from the made-up invoice in site/public/samples. Boxes are [x, y, width, height] in the units of the 850 by 1100 page. */
const FIELDS = JSON.stringify([
  {"id": "vendor", "label": "Supplier", "value": "Northwind Pump Supply", "confidence": 0.99, "page": 1, "box": [57, 66, 308, 34], "group": "Invoice", "required": true},
  {"id": "number", "label": "Invoice number", "value": "INV-20718", "confidence": 0.98, "page": 1, "box": [711, 174, 82, 21], "group": "Invoice", "required": true},
  {"id": "date", "label": "Invoice date", "value": "09/03/2026", "expected": "03/09/2026", "confidence": 0.62, "note": "Day and month may be swapped", "page": 1, "box": [707, 200, 86, 21], "group": "Invoice"},
  {"id": "po", "label": "Order number", "value": "", "confidence": 0.4, "note": "Not found", "page": 1, "group": "Invoice", "required": true},
  {"id": "customer", "label": "Customer", "value": "Lakeside Water Works", "confidence": 0.97, "page": 1, "box": [57, 198, 176, 21], "group": "Invoice"},
  {"id": "subtotal", "label": "Subtotal", "value": "3,471.00", "confidence": 0.96, "page": 1, "box": [711, 586, 68, 21], "group": "Amounts"},
  {"id": "tax", "label": "VAT", "value": "694.20", "confidence": 0.95, "page": 1, "box": [724, 616, 55, 21], "group": "Amounts"},
  {"id": "total", "label": "Total due", "value": "41,652.0", "confidence": 0.55, "note": "Decimal point looks misplaced", "page": 1, "box": [659, 660, 120, 24], "group": "Amounts", "required": true},
  {"id": "currency", "label": "Currency", "value": "GBP", "confidence": 0.93, "page": 1, "box": [659, 660, 40, 24], "group": "Amounts", "options": ["GBP", "EUR", "USD"]},
  {"id": "bank", "label": "Bank", "value": "Severn Mutual Bank", "confidence": 0.71, "page": 2, "box": [217, 124, 151, 21], "group": "Payment"},
  {"id": "terms", "label": "Terms", "value": "Payment within 30 days. Goods stay ours until they are paid for.", "confidence": 0.9, "page": 2, "box": [57, 272, 458, 21], "group": "Payment"}
]);
const PAGES = '["/samples/invoice-1.svg","/samples/invoice-2.svg"]';
const ORDER = '{"order":{"number":"SO-48213","id":90071992547409931234,"placed":"2026-09-03T10:24:00Z","paid":true,"customer":{"name":"Lakeside Water Works","city":"Derby","contact":null},"lines":[{"sku":"HP-40","name":"Hydraulic pump","qty":2,"price":1240},{"sku":"SK-40","name":"Seal kit, 40 mm","qty":12,"price":18.5},{"sku":"PG-250","name":"Pressure gauge","qty":4,"price":64.75}],"notes":"Deliver to the rear gate before 11:00. Call the site office on arrival, and leave the pallet under the covered bay if nobody answers within ten minutes."}}';
const BROKEN = '{ "name": "Pump",\n  "price": 12.50,\n  "stock": }';

export const DOCUMENT_PAGES = [
  page('doc-review', 'Data entry', 'Document review', ['hk-doc-review'], 'file', 'A document beside the values read from it. People see where each value came from, fix it in place, and go straight to the ones that need a look.', ['Use it to check what OCR, an AI model or an import read from invoices, forms, IDs or statements.', 'Give each field a `confidence` or a `status`: only doubtful and missing values ask for a check, so a clean document takes seconds.', 'It shows images as they are. For PDF files, pass your own copy of pdf.js.'], [
    ex('Basic', 'Press **Next to check**, fix the value and press Enter: it is marked as checked and the next doubtful one opens. Click a box on the page to go to its field. The invoice is made up.', `<hk-doc-review pages='${PAGES}' fields='${FIELDS}'></hk-doc-review>`, { wide: true }),
    ex('Save the result', '`change` fires on every edit, `accept` when a value is checked, and `finish` gives one entry per field: the final value, the original, and whether a person or the confidence settled it.', `
      <hk-stack gap="12">
        <hk-doc-review id="dr-save" height="520px" pages='${PAGES}' fields='${FIELDS}'></hk-doc-review>
        <span id="dr-log" style="color:var(--hk-muted)">4 values to check</span>
      </hk-stack>`, { wide: true,
      js: `
        const review = root.querySelector('#dr-save'), log = root.querySelector('#dr-log');
        review.addEventListener('accept', () => { log.textContent = review.remaining + ' values to check, ' + review.changes.length + ' changed'; });
        review.addEventListener('finish', e => { log.textContent = 'Finished: ' + e.detail.filter(f => f.by === 'person').length + ' of ' + e.detail.length + ' values settled by a person'; });`,
      react: `
        import { useRef, useState } from 'react';
        import { DocReview, Stack } from 'harborkit/react';
        import type { HkDocReview, ReviewField } from 'harborkit';

        const pages = ['/samples/invoice-1.svg', '/samples/invoice-2.svg'];
        const fields: ReviewField[] = [
          { id: 'number', label: 'Invoice number', value: 'INV-20718', confidence: 0.98, page: 1, box: [711, 174, 82, 21] },
          { id: 'date', label: 'Invoice date', value: '09/03/2026', expected: '03/09/2026', confidence: 0.62, page: 1, box: [707, 200, 86, 21] },
          { id: 'bank', label: 'Bank', value: 'Severn Mutual Bank', confidence: 0.71, page: 2, box: [217, 124, 151, 21] },
        ];

        export default function Example() {
          const review = useRef<HkDocReview>(null), [log, setLog] = useState('2 values to check');
          return (
            <Stack gap={12}>
              <DocReview ref={review} height="520px" pages={pages} fields={fields}
                onAccept={() => setLog(review.current!.remaining + ' values to check, ' + review.current!.changes.length + ' changed')}
                onFinish={result => setLog('Finished: ' + result.filter(f => f.by === 'person').length + ' of ' + result.length + ' values settled by a person')} />
              <span style={{ color: 'var(--hk-muted)' }}>{log}</span>
            </Stack>
          );
        }` }),
    ex('Read a marked area', 'Choose a field, press **Mark area** and drag over the value on the page. `area` gives the place as parts of the page; set `read` to send it to your OCR and the text fills the field. Here a stand-in function answers.', `<hk-doc-review id="dr-read" height="520px" pages='${PAGES}' fields='[{"id":"due","label":"Payment due","value":"","required":true,"page":1},{"id":"customer","label":"Customer","value":"Lakeside Water Works","confidence":0.97,"page":1,"box":[57,198,176,21]}]'></hk-doc-review>`, { wide: true,
      js: `
        const review = root.querySelector('#dr-read');
        review.read = async area => { await new Promise(done => setTimeout(done, 400)); return '02/10/2026'; };
        review.select('due');`,
      react: `
        import { DocReview } from 'harborkit/react';
        import type { ReviewArea, ReviewField } from 'harborkit';

        const pages = ['/samples/invoice-1.svg', '/samples/invoice-2.svg'];
        const fields: ReviewField[] = [
          { id: 'due', label: 'Payment due', value: '', required: true, page: 1 },
          { id: 'customer', label: 'Customer', value: 'Lakeside Water Works', confidence: 0.97, page: 1, box: [57, 198, 176, 21] },
        ];
        // Send area.page and area.box to your OCR service and return the text.
        const read = async (area: ReviewArea) => { await new Promise(done => setTimeout(done, 400)); return '02/10/2026'; };

        export default function Example() {
          return <DocReview height="520px" pages={pages} fields={fields} read={read} />;
        }` }),
    ex('Read only', '`readonly` shows the values and where they came from, without editing. With no pages the fields fill the whole width.', `<hk-doc-review readonly height="420px" pages='${PAGES}' fields='${FIELDS}'></hk-doc-review>`, { wide: true }),
  ], { keys: [['Enter', 'Mark the value as checked and go to the next one to check'], ['Arrow up / down', 'Previous or next field'], ['Escape', 'Put back the first value, or stop marking an area'], ['Ctrl + wheel', 'Zoom the page']],
    setup: [{ id: 'pdf', title: 'PDF files', text: 'Images need nothing more. To show PDF files, install pdf.js and hand it over once; it stays out of the package for everyone who does not need it.', code: [['Terminal', 'bash', 'npm install pdfjs-dist'], ['JavaScript', 'js', "import * as pdfjs from 'pdfjs-dist';\npdfjs.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.mjs', import.meta.url).href;\n\nconst review = document.querySelector('hk-doc-review');\nreview.pdfjs = pdfjs;\nreview.src = '/files/invoice.pdf';\nreview.fields = fields;"]] }] }),
  page('json', 'Data display', 'JSON viewer', ['hk-json'], 'code', 'Shows JSON of any size as a tree or as text. Only the rows in view are drawn, and search runs in short steps, so a file with millions of values still scrolls smoothly.', ['Use it for API answers, logs, settings and extraction output.', 'Give it a value, JSON text, JSON Lines, a `src` address, or a File with `load()`.', 'Whole numbers too long for JavaScript keep every digit instead of being rounded.'], [
    ex('Basic', 'Click a row to see its path; click the arrow (or the row again) to open it. The long `id` keeps all 20 digits.', `<hk-json expand="3" data='${ORDER}'></hk-json>`),
    ex('Search', '`search` finds names and values in the whole file, open or not. Enter goes to the next match, the filter button shows only matches, and `/…/` is a regular expression.', `<hk-json height="300px" search="pump" data='${ORDER}'></hk-json>`),
    ex('Edit values', 'With `editable`, double-click a value or press Enter. `change` gives the path, both values and the new data; the object you passed in stays as it was.', `
      <hk-stack gap="12">
        <hk-json id="js-edit" editable height="300px" expand="2" data='${ORDER}'></hk-json>
        <span id="js-log" style="color:var(--hk-muted)">Nothing changed</span>
      </hk-stack>`, {
      js: `
        const log = root.querySelector('#js-log');
        root.querySelector('#js-edit').addEventListener('change', e => { log.textContent = e.detail.path + ': ' + e.detail.previous + ' is now ' + e.detail.value; });`,
      react: `
        import { useState } from 'react';
        import { JsonViewer, Stack } from 'harborkit/react';

        const data = { order: { number: 'SO-48213', paid: true, customer: { name: 'Lakeside Water Works', city: 'Derby' } } };

        export default function Example() {
          const [log, setLog] = useState('Nothing changed');
          return (
            <Stack gap={12}>
              <JsonViewer editable height="300px" expand={3} data={data} onChange={c => setLog(c.path + ': ' + c.previous + ' is now ' + c.value)} />
              <span style={{ color: 'var(--hk-muted)' }}>{log}</span>
            </Stack>
          );
        }` }),
    ex('A million values', 'This makes 250,000 records, one million values, in your browser. Open all of them, search, or drag the scrollbar.', `
      <hk-stack gap="12">
        <hk-button id="js-make" variant="outline">Make a million values</hk-button>
        <hk-json id="js-big" height="360px"></hk-json>
      </hk-stack>`, {
      js: `
        root.querySelector('#js-make').addEventListener('click', () => {
          root.querySelector('#js-big').data = Array.from({ length: 250000 }, (_, i) => ({ id: i, name: 'Item ' + i, price: i % 997 / 10 }));
        });`,
      react: `
        import { useState } from 'react';
        import { Button, JsonViewer, Stack } from 'harborkit/react';

        export default function Example() {
          const [data, setData] = useState<object[]>();
          const make = () => setData(Array.from({ length: 250000 }, (_, i) => ({ id: i, name: 'Item ' + i, price: i % 997 / 10 })));
          return (
            <Stack gap={12}>
              <Button variant="outline" onClick={make}>Make a million values</Button>
              <JsonViewer height="360px" data={data} />
            </Stack>
          );
        }` }),
    ex('As text', '`view="text"` shows formatted text with line numbers. People can switch with the toolbar.', `<hk-json view="text" height="300px" data='${ORDER}'></hk-json>`),
    ex('Text that is not valid', 'Broken text shows the line and column of the mistake, and a `fail` event carries the same message.', `<hk-json height="180px" data='${BROKEN}'></hk-json>`),
  ], { keys: [['Arrow up / down', 'Move between rows'], ['Arrow right / left', 'Open or close, or go to the first child or the parent'], ['Home / End', 'First or last row'], ['Enter or F2', 'Open or close; edit a value when `editable`'], ['Ctrl + F', 'Search'], ['Ctrl + C', 'Copy the value']] }),
];
