// HarborKit without React: plain markup, importing only the groups this screen uses.
import '../../../dist/ui/display.js'; import '../../../dist/ui/inputs.js'; import '../../../dist/ui/choices.js'; import '../../../dist/ui/select.js'; import '../../../dist/ui/date.js'; import '../../../dist/ui/form.js';
import { ORIGINS, done, lines } from './shared';
const o = JSON.stringify(ORIGINS).replace(/"/g, '&quot;');
const t = performance.now();
document.getElementById('root')!.innerHTML = `<div style="padding:24px;display:grid;gap:16px"><hk-card heading="New order"><hk-form columns="2">
<hk-input name="name" label="Customer" value="Ada Okafor" required></hk-input><hk-select name="origin" label="Coffee" options="${o}" value="Kenya AA"></hk-select>
<hk-number name="kilos" label="Kilos" min="1" value="12"></hk-number><hk-date name="due" label="Deliver by"></hk-date>
<hk-segmented name="grind" label="Grind" options='["Whole bean","Filter","Espresso"]' value="Filter"></hk-segmented><hk-switch name="rush" label="Rush"></hk-switch>
</hk-form><hk-button slot="footer">Place order</hk-button></hk-card>
${lines.map(l => `<div style="display:flex;gap:8px;align-items:center"><hk-input value="${l.name}" aria-label="Lot"></hk-input><hk-select options="${o}" value="${l.origin}" aria-label="Origin"></hk-select><hk-number value="${l.kilos}" aria-label="Kilos"></hk-number><hk-switch ${l.rush ? 'checked' : ''} aria-label="Rush"></hk-switch><hk-tag>${l.origin}</hk-tag><hk-button variant="outline">Remove</hk-button></div>`).join('')}</div>`;
done(t);
