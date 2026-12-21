import { ex, page } from './kit';

const FIELD_KEYS: [string, string][] = [['Tab', 'Move to the next field; leaving a field shows its error']];
export const ENTRY = [
  page('form', 'Data entry', 'Form', ['hk-form', 'hk-form-actions'], 'edit', 'Lays out fields, checks them all when sent, and gives you the values as one object with real types: numbers stay numbers, multi-selects are lists, checkboxes are true or false.', ['Use it around any set of fields that are saved together.', 'Use a plain `<form>` instead when the browser should post to a server page; every field works there too.'], [
    ex('Order form', 'Press *Place order* with empty fields to see the checks, then fill them in. `finish` fires with the values; `busy` shows the button as loading while you save.', `
      <hk-form id="order" columns="240" summary>
        <hk-input name="name" label="Contact name" required></hk-input>
        <hk-input name="email" type="email" label="Email" required></hk-input>
        <hk-number name="kilos" label="Weight" value="12" min="1" max="60" unit="kg"></hk-number>
        <hk-select name="origins" label="Origins" multiple options='["Kenya","Brazil","Peru","Ethiopia"]' required></hk-select>
        <hk-date name="due" label="Delivery date" min="2026-12-01" required></hk-date>
        <hk-radio-group name="ship" label="Shipping" value="van" inline options='[{"value":"van","label":"Our van"},{"value":"post","label":"Post"}]'></hk-radio-group>
        <hk-checkbox name="terms" label="I agree to the terms" required wide></hk-checkbox>
        <hk-stack row gap="8" wide><hk-button type="submit">Place order</hk-button><hk-button type="reset" variant="outline">Clear</hk-button></hk-stack>
      </hk-form>
      <hk-code id="order-out" language="json" code="// The values appear here" style="margin-top:16px"></hk-code>`, {
      wide: true,
      js: `
        const form = root.querySelector('#order');
        form.addEventListener('finish', e => {
          form.busy = true;
          setTimeout(() => {
            form.busy = false;
            root.querySelector('#order-out').code = JSON.stringify(e.detail, null, 2);
            ui.toast('Order placed', { tone: 'good' });
          }, 800);
        });`,
      react: `
        import { useState } from 'react';
        import { Button, Checkbox, Code, DateInput, Form, Input, NumberInput, RadioGroup, Select, Stack, toast } from 'harborkit/react';

        export default function Example() {
          const [busy, setBusy] = useState(false), [out, setOut] = useState('// The values appear here');
          const finish = (values: Record<string, any>) => {
            setBusy(true);
            setTimeout(() => { setBusy(false); setOut(JSON.stringify(values, null, 2)); toast('Order placed', { tone: 'good' }); }, 800);
          };
          return (
            <>
              <Form columns={240} summary busy={busy} onFinish={finish}>
                <Input name="name" label="Contact name" required />
                <Input name="email" type="email" label="Email" required />
                <NumberInput name="kilos" label="Weight" defaultValue={12} min={1} max={60} unit="kg" />
                <Select name="origins" label="Origins" multiple options={['Kenya', 'Brazil', 'Peru', 'Ethiopia']} required />
                <DateInput name="due" label="Delivery date" min="2026-12-01" required />
                <RadioGroup name="ship" label="Shipping" defaultValue="van" inline options={[{ value: 'van', label: 'Our van' }, { value: 'post', label: 'Post' }]} />
                <Checkbox name="terms" label="I agree to the terms" required wide />
                <Stack row gap={8} wide><Button type="submit">Place order</Button><Button type="reset" variant="outline">Clear</Button></Stack>
              </Form>
              <Code language="json" code={out} style={{ marginTop: 16 }} />
            </>
          );
        }` }),
    ex('Long form with sticky buttons', 'Put the buttons in `<hk-form-actions sticky>`. While the form is longer than the space it scrolls in, the buttons stay at the bottom, with a line and a shadow; at the end of the form they settle back in place. It works for the page, dialogs, drawers and any box that scrolls. The `start` slot holds text on the other side. Scroll the box.', `
      <div style="height:380px;overflow:auto;border:1px solid var(--hk-line);border-radius:var(--hk-radius);padding:20px 20px 0">
        <hk-form id="long" columns="2">
          <hk-input name="first" label="First name" required></hk-input>
          <hk-input name="last" label="Last name" required></hk-input>
          <hk-input name="email" type="email" label="Email" required wide></hk-input>
          <hk-input name="phone" type="tel" label="Phone"></hk-input>
          <hk-date name="born" label="Date of birth"></hk-date>
          <hk-input name="street" label="Street" wide></hk-input>
          <hk-input name="city" label="Town or city"></hk-input>
          <hk-input name="post" label="Postcode"></hk-input>
          <hk-select name="country" label="Country" value="United Kingdom" options='["United Kingdom","Ireland","France","Germany","Kenya","India"]'></hk-select>
          <hk-select name="lang" label="Language" value="English" options='["English","French","German","Swahili","Hindi"]'></hk-select>
          <hk-textarea name="notes" label="Notes for the courier" wide></hk-textarea>
          <hk-checkbox-group name="news" label="Send me" wide options='["Order updates","Offers","The monthly letter"]'></hk-checkbox-group>
          <hk-checkbox name="terms" label="I agree to the terms" required wide></hk-checkbox>
          <hk-form-actions sticky>
            <span slot="start" id="long-note">Fill in the fields marked *</span>
            <hk-button type="reset" variant="outline">Cancel</hk-button>
            <hk-button type="submit" icon="check">Save profile</hk-button>
          </hk-form-actions>
        </hk-form>
      </div>`, {
      wide: true,
      js: `
        const form = root.querySelector('#long'), note = root.querySelector('#long-note');
        form.addEventListener('valueschange', () => { note.textContent = 'Unsaved changes'; });
        form.addEventListener('finish', () => { note.textContent = 'Saved'; ui.toast('Profile saved', { tone: 'good' }); });`,
      react: `
        import { useState } from 'react';
        import { Button, Checkbox, CheckboxGroup, DateInput, Form, FormActions, Input, Select, Textarea, toast } from 'harborkit/react';

        export default function Example() {
          const [note, setNote] = useState('Fill in the fields marked *');
          return (
            <div style={{ height: 380, overflow: 'auto', border: '1px solid var(--hk-line)', borderRadius: 'var(--hk-radius)', padding: '20px 20px 0' }}>
              <Form columns={2} onValuesChange={() => setNote('Unsaved changes')} onFinish={() => { setNote('Saved'); toast('Profile saved', { tone: 'good' }); }}>
                <Input name="first" label="First name" required />
                <Input name="last" label="Last name" required />
                <Input name="email" type="email" label="Email" required wide />
                <Input name="phone" type="tel" label="Phone" />
                <DateInput name="born" label="Date of birth" />
                <Input name="street" label="Street" wide />
                <Input name="city" label="Town or city" />
                <Input name="post" label="Postcode" />
                <Select name="country" label="Country" defaultValue="United Kingdom" options={['United Kingdom', 'Ireland', 'France', 'Germany', 'Kenya', 'India']} />
                <Select name="lang" label="Language" defaultValue="English" options={['English', 'French', 'German', 'Swahili', 'Hindi']} />
                <Textarea name="notes" label="Notes for the courier" wide />
                <CheckboxGroup name="news" label="Send me" wide options={['Order updates', 'Offers', 'The monthly letter']} />
                <Checkbox name="terms" label="I agree to the terms" required wide />
                <FormActions sticky>
                  <span slot="start">{note}</span>
                  <Button type="reset" variant="outline">Cancel</Button>
                  <Button type="submit" icon="check">Save profile</Button>
                </FormActions>
              </Form>
            </div>
          );
        }` }),
    ex('Fill from data', '`setValues` fills fields from an object, for example a record loaded for editing. `valueschange` fires on every change.', `
      <hk-form id="edit" columns="200">
        <hk-input name="lot" label="Lot"></hk-input>
        <hk-select name="roast" label="Roast" options='["Light","Medium","Dark"]'></hk-select>
        <hk-switch name="organic" label="Organic"></hk-switch>
        <hk-stack row gap="8" wide><hk-button id="edit-load" variant="outline" icon="download">Load lot 114</hk-button></hk-stack>
      </hk-form>
      <p id="edit-out"></p>`, {
      js: `
        const form = root.querySelector('#edit');
        root.querySelector('#edit-load').addEventListener('click', () => form.setValues({ lot: 'Kenya AA 114', roast: 'Dark', organic: true }));
        form.addEventListener('valueschange', e => { root.querySelector('#edit-out').textContent = JSON.stringify(e.detail); });`,
      react: `
        import { useRef, useState } from 'react';
        import { Button, Form, Input, Select, Stack, Switch } from 'harborkit/react';
        import type { HkForm } from 'harborkit';

        export default function Example() {
          const form = useRef<HkForm>(null), [values, setValues] = useState({});
          return (
            <>
              <Form ref={form} columns={200} onValuesChange={setValues}>
                <Input name="lot" label="Lot" />
                <Select name="roast" label="Roast" options={['Light', 'Medium', 'Dark']} />
                <Switch name="organic" label="Organic" />
                <Stack row gap={8} wide>
                  <Button variant="outline" icon="download" onClick={() => form.current?.setValues({ lot: 'Kenya AA 114', roast: 'Dark', organic: true })}>Load lot 114</Button>
                </Stack>
              </Form>
              <p>{JSON.stringify(values)}</p>
            </>
          );
        }` }),
    ex('With a plain form', 'Every field also works in a normal `<form>`: `required`, reset and posting to a server, with no script.', `
      <form action="#/components/form" method="get" style="display:grid;gap:12px;max-width:320px">
        <hk-input name="q" label="Search" required></hk-input>
        <hk-button type="submit">Search</hk-button>
      </form>`),
  ], { keys: [['Enter in a text field', 'Send the form'], ['Tab', 'Next field']] }),

  page('input', 'Data entry', 'Input', ['hk-input'], 'edit', 'A single line of text: plain, email, password, search, web address, phone number or time.', ['Use it for short answers. For several lines use a textarea; for a fixed list of answers use a select.'], [
    ex('Basic', '`label` above, `hint` below, `placeholder` inside.', `
      <hk-input label="Contact name" placeholder="Ada Okafor" hint="As it appears on the invoice" style="max-width:320px"></hk-input>`),
    ex('Types', '`type` sets the keyboard on phones and the built-in checks. Passwords get a show button.', `
      <hk-columns min="220">
        <hk-input type="email" label="Email" value="ada@example"></hk-input>
        <hk-input type="password" label="Password" value="espresso"></hk-input>
        <hk-input type="url" label="Website" placeholder="https://"></hk-input>
        <hk-input type="tel" label="Phone"></hk-input>
      </hk-columns>`, { wide: true }),
    ex('Icons and extras', 'Put anything in the `start` and `end` slots. `clearable` adds a clear button.', `
      <hk-stack gap="12" style="max-width:320px">
        <hk-input type="search" placeholder="Search orders" clearable value="Kenya"><hk-icon slot="start" name="search"></hk-icon></hk-input>
        <hk-input label="Price"><span slot="start">$</span><span slot="end">per kg</span></hk-input>
      </hk-stack>`),
    ex('Prefix, suffix, icon and counter', '`prefix` and `suffix` add text inside the box; `icon` adds an icon. `counter` with `maxlength` counts characters. `transform` changes what is typed: `upper`, `lower`, `capitalize` or `trim`.', `
      <hk-stack gap="12" style="max-width:320px">
        <hk-input label="Website" prefix="https://" suffix=".com" value="roastery"></hk-input>
        <hk-input label="Email" icon="mail" type="email" placeholder="ada@example.com"></hk-input>
        <hk-input label="Lot code" transform="upper" maxlength="8" counter value="ke-114"></hk-input>
        <hk-input label="Name" transform="capitalize" value="ada okafor"></hk-input>
      </hk-stack>`),
    ex('Checks and errors', '`required`, `pattern`, `maxlength` and the type are checked once someone leaves the field. `error` shows your own message, such as one from the server.', `
      <hk-stack gap="12" style="max-width:320px">
        <hk-input label="Lot code" pattern="[A-Z]{2}-[0-9]{3}" title="Two capitals, a dash and three digits" placeholder="KE-114" required></hk-input>
        <hk-input label="Username" value="ada" error="That name is already taken"></hk-input>
      </hk-stack>`),
    ex('Sizes and disabled', '`size` is `sm`, `md` or `lg`.', `
      <hk-stack gap="12" style="max-width:320px">
        <hk-input size="sm" placeholder="Small"></hk-input>
        <hk-input placeholder="Medium"></hk-input>
        <hk-input size="lg" placeholder="Large"></hk-input>
        <hk-input disabled value="Disabled"></hk-input>
      </hk-stack>`),
  ], { keys: FIELD_KEYS }),

  page('textarea', 'Data entry', 'Textarea', ['hk-textarea'], 'edit', 'Several lines of text. It grows with what is typed, up to a limit.', ['Use it for notes, messages and descriptions.'], [
    ex('Basic', '`rows` is the starting height.', `<hk-textarea label="Notes" rows="3" placeholder="Anything the driver should know" style="max-width:420px"></hk-textarea>`),
    ex('Length limit', '`maxlength` stops typing at the limit and shows a counter.', `<hk-textarea label="Review" maxlength="140" value="Bright and sweet, with blackcurrant." style="max-width:420px"></hk-textarea>`),
  ]),

  page('number', 'Data entry', 'Number', ['hk-number'], 'plus', 'A number with buttons to step it up and down. The value is a real number, or null when empty.', ['Use it for amounts and counts. Use a slider when the exact value matters less than the rough position.'], [
    ex('Limits and units', '`min`, `max`, `step` and `unit`. Typing above the limit is pulled back when the field is left.', `<hk-number label="Weight" value="12.5" min="1" max="60" step="0.5" unit="kg" style="max-width:220px"></hk-number>`),
    ex('Money', 'Decimals follow the step.', `<hk-number label="Price per kg" value="18.40" step="0.05" min="0" unit="USD" style="max-width:220px"></hk-number>`),
    ex('Currencies', '`format="currency"` with `currency` shows the amount the way the `locale` writes money. `currencies` puts a currency picker in the field; it fires `currencychange`. `decimals` fixes the decimal places.', `
      <hk-columns min="220">
        <hk-number label="Price (US)" format="currency" currency="USD" locale="en-US" value="1234.5"></hk-number>
        <hk-number label="Preis (Deutschland)" format="currency" currency="EUR" locale="de-DE" value="1234.5"></hk-number>
        <hk-number label="Price (India)" format="currency" currency="INR" locale="en-IN" value="123456.75"></hk-number>
        <hk-number label="Any currency" format="currency" currencies='["USD","EUR","GBP","JPY","INR","AED"]' currency="GBP" value="99.9"></hk-number>
      </hk-columns>`, { wide: true }),
    ex('Percent, decimals and grouping', '`format="percent"` adds the percent sign the way the locale writes it: the value 12.5 shows as 12.5%. `decimals` rounds what people type. `nogrouping` drops the thousands separator; `prefix` and `suffix` add any text; `nocontrols` hides the buttons.', `
      <hk-columns min="200">
        <hk-number label="Moisture" format="percent" decimals="1" value="12.5" step="0.5"></hk-number>
        <hk-number label="Lot number" nogrouping nocontrols value="20261218"></hk-number>
        <hk-number label="Altitude" prefix="≈ " suffix=" m" value="1850" step="50"></hk-number>
        <hk-number label="Weight" decimals="3" value="2.5" unit="kg"></hk-number>
      </hk-columns>`, { wide: true }),
  ], { keys: [['Up and Down arrows', 'Step by one'], ['Page Up and Page Down', 'Step by ten']] }),

  page('pin', 'Data entry', 'Code input', ['hk-pin'], 'lock', 'A one-time code typed into separate boxes. It is one real field underneath, so pasting and phone autofill work.', ['Use it for sign-in and confirmation codes.'], [
    ex('Six digits', '`change` fires once every box is filled.', `<hk-pin label="Code from your phone" length="6"></hk-pin>`),
    ex('Hidden', '`masked` shows dots, as for a PIN.', `<hk-pin label="Card PIN" length="4" masked></hk-pin>`),
  ]),

  page('select', 'Data entry', 'Select', ['hk-select'], 'down', 'Choose one or more items from a list. Search, groups, your own entries and server search are built in, and only the options in view are drawn, so 100,000 options stay fast.', ['Use it when there are more than five choices. For fewer, radio buttons show them all at once.', 'Turn on `searchable` for long lists.'], [
    ex('Basic', 'Options can be plain `<option>` elements, which also work before the script loads.', `
      <hk-select label="Roast" placeholder="Choose a roast" style="max-width:280px">
        <option value="light">Light</option>
        <option value="medium">Medium</option>
        <option value="dark">Dark</option>
        <option value="french" disabled>French (sold out)</option>
      </hk-select>`),
    ex('Several choices with search', '`multiple` gives a list as the value. `max-tags` limits the chips shown.', `
      <hk-select label="Origins" multiple searchable clearable max-tags="3" value='["ke","co"]' style="max-width:360px" options='[{"value":"ke","label":"Kenya","group":"Africa"},{"value":"et","label":"Ethiopia","group":"Africa"},{"value":"rw","label":"Rwanda","group":"Africa"},{"value":"co","label":"Colombia","group":"Americas"},{"value":"br","label":"Brazil","group":"Americas"},{"value":"pe","label":"Peru","group":"Americas"},{"value":"id","label":"Indonesia","group":"Asia","note":"New"}]'></hk-select>`),
    ex('Drag to put them in order', 'With `sortable`, people drag the chosen tags to rank them, and the value keeps that order. From the keyboard, focus a tag and press Alt with an arrow key to move it, or Delete to remove it. Every tag shows, so `max-tags` does not apply.', `
      <hk-stack gap="12">
        <hk-select id="rank" label="Your top destinations, best first" multiple sortable searchable value='["Lisbon","Kyoto","Cape Town"]' options='["Lisbon","Kyoto","Cape Town","Reykjavik","Lima","Hanoi","Marrakesh","Vancouver","Tbilisi","Oaxaca"]' style="max-width:520px"></hk-select>
        <span id="rank-out" style="color:var(--hk-muted)">Order: Lisbon, Kyoto, Cape Town</span>
      </hk-stack>`, {
      js: `
        const s = root.querySelector('#rank'), out = root.querySelector('#rank-out');
        s.addEventListener('change', () => { out.textContent = 'Order: ' + s.value.join(', '); });`,
      react: `
        import { useState } from 'react';
        import { Select, Stack } from 'harborkit/react';

        const places = ['Lisbon', 'Kyoto', 'Cape Town', 'Reykjavik', 'Lima', 'Hanoi', 'Marrakesh', 'Vancouver', 'Tbilisi', 'Oaxaca'];

        export default function Example() {
          const [order, setOrder] = useState<string[]>(['Lisbon', 'Kyoto', 'Cape Town']);
          return (
            <Stack gap={12}>
              <Select label="Your top destinations, best first" multiple sortable searchable value={order} options={places} onChange={v => setOrder(v)} style={{ maxWidth: 520 }} />
              <span style={{ color: 'var(--hk-muted)' }}>Order: {order.join(', ')}</span>
            </Stack>
          );
        }` }),
    ex('Your own entries', '`creatable` adds whatever is typed. Good for tags.', `
      <hk-select label="Tags" multiple creatable placeholder="Type and press Enter" options='["Organic","Washed","Natural"]' style="max-width:360px"></hk-select>`),
    ex('Search on a server', 'With `remote` the list is not filtered here: listen for `search` and set `options` from your server.', `
      <hk-select id="sel-remote" label="Customer" remote clearable placeholder="Type a name" style="max-width:320px"></hk-select>`, {
      js: `
        const people = ['Ada Okafor', 'Bo Lindqvist', 'Cy Moreau', 'Dara Singh', 'Edda Novak', 'Adam Reyes'];
        const select = root.querySelector('#sel-remote');
        let timer;
        select.addEventListener('search', e => {
          select.loading = true;
          clearTimeout(timer);
          timer = setTimeout(() => {   // stands in for a fetch() to your server
            select.options = people.filter(p => p.toLowerCase().includes(e.detail.toLowerCase()));
            select.loading = false;
          }, 300);
        });`,
      react: `
        import { useRef, useState } from 'react';
        import { Select } from 'harborkit/react';

        const people = ['Ada Okafor', 'Bo Lindqvist', 'Cy Moreau', 'Dara Singh', 'Edda Novak', 'Adam Reyes'];

        export default function Example() {
          const [options, setOptions] = useState<string[]>([]), [loading, setLoading] = useState(false), timer = useRef(0);
          const search = (q: string) => {
            setLoading(true);
            clearTimeout(timer.current);
            timer.current = window.setTimeout(() => { setOptions(people.filter(p => p.toLowerCase().includes(q.toLowerCase()))); setLoading(false); }, 300);
          };
          return <Select label="Customer" remote clearable placeholder="Type a name" options={options} loading={loading} onSearch={search} style={{ maxWidth: 320 }} />;
        }` }),
    ex('100,000 options', 'Only the rows in view are drawn, so opening and scrolling stay instant.', `
      <hk-select id="sel-big" label="Lot" searchable clearable placeholder="Search 100,000 lots" style="max-width:320px"></hk-select>`, {
      js: `root.querySelector('#sel-big').options = Array.from({ length: 100000 }, (_, i) => ({ value: String(i + 1), label: 'Lot ' + (i + 1), note: ['Kenya', 'Brazil', 'Peru'][i % 3] }));`,
      react: `
        import { Select } from 'harborkit/react';

        const lots = Array.from({ length: 100000 }, (_, i) => ({ value: String(i + 1), label: 'Lot ' + (i + 1), note: ['Kenya', 'Brazil', 'Peru'][i % 3] }));

        export default function Example() {
          return <Select label="Lot" searchable clearable placeholder="Search 100,000 lots" options={lots} style={{ maxWidth: 320 }} />;
        }` }),
  ], { keys: [['Down arrow, Enter or Space', 'Open the list'], ['Up and Down arrows', 'Move through options'], ['Enter', 'Choose the marked option'], ['Home and End', 'First and last option'], ['A letter (without search)', 'Jump to an option'], ['Backspace (several choices)', 'Remove the last choice'], ['Escape', 'Close the list']] }),

  page('date', 'Data entry', 'Date', ['hk-date'], 'calendar', 'A date, typed or picked from a calendar, as `YYYY-MM-DD`. With `range` it is a start and an end.', ['Use it for any date. Typing is often faster than clicking for dates far away.'], [
    ex('Basic', 'People can type `2026-12-24`, `24 Dec 2026` or pick a day.', `<hk-date label="Delivery date" value="2026-12-18" clearable style="max-width:260px"></hk-date>`),
    ex('Display formats', '`format` changes how the date is shown when the field is not being typed in: `numeric`, `medium`, `long`, `full` or `iso`. `locale` picks the language. The value stays `YYYY-MM-DD`.', `
      <hk-columns min="220">
        <hk-date label="numeric" format="numeric" value="2026-12-18"></hk-date>
        <hk-date label="long" format="long" value="2026-12-18"></hk-date>
        <hk-date label="full, French" format="full" locale="fr-FR" value="2026-12-18"></hk-date>
        <hk-date label="iso" format="iso" value="2026-12-18"></hk-date>
      </hk-columns>`, { wide: true }),
    ex('Range with shortcuts', 'The value is `start/end`. `presets` adds one-click choices.', `<hk-date label="Report period" range clearable style="max-width:300px" presets='[{"label":"This week","value":"2026-12-14/2026-12-20"},{"label":"December","value":"2026-12-01/2026-12-31"},{"label":"This year","value":"2026-01-01/2026-12-31"}]'></hk-date>`),
    ex('Limits and blocked days', '`min` and `max` limit the range. `isBlocked` turns off any day you choose; here, weekends.', `<hk-date id="dt-work" label="Collection day" min="2026-12-01" max="2027-02-28" hint="Weekdays only" style="max-width:260px"></hk-date>`, {
      js: `root.querySelector('#dt-work').isBlocked = d => [0, 6].includes(new Date(d + 'T00:00').getDay());`,
      react: `
        import { useEffect, useRef } from 'react';
        import { DateInput } from 'harborkit/react';
        import type { HkDate } from 'harborkit';

        export default function Example() {
          const ref = useRef<HkDate>(null);
          useEffect(() => { ref.current!.isBlocked = d => [0, 6].includes(new Date(d + 'T00:00').getDay()); }, []);
          return <DateInput ref={ref} label="Collection day" min="2026-12-01" max="2027-02-28" hint="Weekdays only" style={{ maxWidth: 260 }} />;
        }` }),
    ex('Languages', '`locale` sets month names and the first day of the week.', `
      <hk-columns min="200">
        <hk-date label="Deutsch" locale="de" value="2026-12-24"></hk-date>
        <hk-date label="日本語" locale="ja" value="2026-12-24"></hk-date>
        <hk-date label="العربية" locale="ar" value="2026-12-24" dir="rtl"></hk-date>
      </hk-columns>`, { wide: true }),
  ], { keys: [['Down arrow', 'Open the calendar'], ['Arrow keys', 'Move by day and week'], ['Page Up and Page Down', 'Previous and next month (with Shift: year)'], ['Home and End', 'Start and end of the week'], ['Enter', 'Choose the day'], ['Escape', 'Close']] }),

  page('time', 'Data entry', 'Time', ['hk-time'], 'clock', 'A time of day as `HH:MM`, typed or picked from columns.', ['Use it with a date field for appointments and deliveries.'], [
    ex('Basic', 'Type `9:30`, `9.30pm` or pick from the columns and press *OK*.', `<hk-time label="Pick-up time" value="09:30" clearable style="max-width:220px"></hk-time>`),
    ex('12-hour clock', '`hour12` shows AM and PM. The value stays in 24-hour form.', `<hk-time label="Meeting" value="14:15" hour12 style="max-width:220px"></hk-time>`),
    ex('Steps, seconds and limits', '`step` is minutes between choices; `min` and `max` grey out times outside opening hours.', `
      <hk-columns min="200">
        <hk-time label="Booking" step="15" min="08:00" max="17:30" hint="Open 8:00 to 17:30"></hk-time>
        <hk-time label="Lap time" seconds value="00:04:31"></hk-time>
      </hk-columns>`, { wide: true }),
  ], { keys: [['Down arrow', 'Open the columns'], ['Up and Down arrows', 'Change the value in a column'], ['Left and Right arrows', 'Move between columns'], ['Enter', 'Keep and close'], ['Escape', 'Close without changing']] }),

  page('checkbox', 'Data entry', 'Checkbox', ['hk-checkbox'], 'check', 'A yes or no choice, or one of several choices that can all be on.', ['Use a checkbox when the choice takes effect when the form is sent; use a switch when it takes effect at once.'], [
    ex('Basic', '`checked` turns it on; `disabled` greys it out.', `
      <hk-stack gap="8">
        <hk-checkbox label="Decaf" checked></hk-checkbox>
        <hk-checkbox label="Gift wrap"></hk-checkbox>
        <hk-checkbox label="Sold out" disabled></hk-checkbox>
      </hk-stack>`),
    ex('Select all', '`indeterminate` shows a dash when only some are on.', `
      <hk-stack gap="8" id="cb">
        <hk-checkbox id="cb-all" label="All origins" indeterminate></hk-checkbox>
        <hk-stack gap="8" style="padding-inline-start:28px">
          <hk-checkbox label="Kenya" checked></hk-checkbox>
          <hk-checkbox label="Brazil"></hk-checkbox>
          <hk-checkbox label="Peru"></hk-checkbox>
        </hk-stack>
      </hk-stack>`, {
      js: `
        const all = root.querySelector('#cb-all'), items = [...root.querySelectorAll('#cb hk-stack hk-checkbox')];
        const sync = () => { const n = items.filter(i => i.checked).length; all.checked = n === items.length; all.indeterminate = n > 0 && n < items.length; };
        all.addEventListener('change', e => { for (const i of items) i.checked = e.detail; sync(); });
        for (const i of items) i.addEventListener('change', sync);`,
      react: `
        import { useState } from 'react';
        import { Checkbox, Stack } from 'harborkit/react';

        const origins = ['Kenya', 'Brazil', 'Peru'];

        export default function Example() {
          const [on, setOn] = useState<string[]>(['Kenya']);
          const all = on.length === origins.length;
          return (
            <Stack gap={8}>
              <Checkbox label="All origins" checked={all} indeterminate={on.length > 0 && !all} onChange={v => setOn(v ? origins : [])} />
              <Stack gap={8} style={{ paddingInlineStart: 28 }}>
                {origins.map(o => <Checkbox key={o} label={o} checked={on.includes(o)} onChange={v => setOn(v ? [...on, o] : on.filter(x => x !== o))} />)}
              </Stack>
            </Stack>
          );
        }` }),
  ], { keys: [['Space', 'Turn on or off']] }),

  page('switch', 'Data entry', 'Switch', ['hk-switch'], 'settings', 'Turns a setting on or off straight away.', ['Use a switch for settings that apply at once, like notifications.'], [
    ex('Basic', 'Listen for `change` to apply the setting.', `
      <hk-stack gap="12">
        <hk-switch label="Email me when an order ships" checked></hk-switch>
        <hk-switch label="Weekly summary"></hk-switch>
        <hk-switch label="Text messages (needs a phone number)" disabled></hk-switch>
      </hk-stack>`),
  ], { keys: [['Space', 'Turn on or off']] }),

  page('radio-group', 'Data entry', 'Radio group', ['hk-radio-group'], 'check', 'Choose exactly one of a few options, all shown at once.', ['Use it for two to five choices. For more, use a select.'], [
    ex('Basic', '`options` lists the choices and `value` holds the chosen one.', `<hk-radio-group label="Shipping" value="van" options='[{"value":"van","label":"Our van, free"},{"value":"post","label":"Post, $6"},{"value":"pickup","label":"Collect in person"}]'></hk-radio-group>`),
    ex('In a row', '`inline` puts the choices side by side; one is disabled here.', `<hk-radio-group label="Grind" inline value="filter" options='[{"value":"beans","label":"Whole beans"},{"value":"filter","label":"Filter"},{"value":"espresso","label":"Espresso"},{"value":"turkish","label":"Turkish","disabled":true}]'></hk-radio-group>`),
  ], { keys: [['Arrow keys', 'Move to and choose the next option'], ['Tab', 'Leave the group']] }),

  page('segmented', 'Data entry', 'Segmented', ['hk-segmented'], 'menu', 'A short set of choices as one joined control.', ['Use it to switch a view, such as list or grid, or a period, such as day or week.'], [
    ex('Basic', 'Works like a radio group.', `<hk-segmented value="week" options='[{"value":"day","label":"Day"},{"value":"week","label":"Week"},{"value":"month","label":"Month"}]'></hk-segmented>`),
    ex('With icons', 'Add `icon` to an option.', `<hk-segmented label="View" value="list" options='[{"value":"list","label":"List","icon":"menu"},{"value":"grid","label":"Grid","icon":"grid"}]'></hk-segmented>`),
  ], { keys: [['Arrow keys', 'Choose the next option']] }),

  page('rating', 'Data entry', 'Rating', ['hk-rating'], 'star', 'A score out of a few stars.', ['Use it for reviews and quick feedback.'], [
    ex('Basic', 'The value is the number of stars, as text.', `<hk-rating label="How was it?" value="4"></hk-rating>`),
    ex('More stars', '`max` sets how many.', `<hk-rating label="Cupping score" max="10" value="7"></hk-rating>`),
    ex('Icons and colour', '`icon` is any icon name and `color` any CSS colour.', `
      <hk-stack gap="12">
        <hk-rating label="Loved it" icon="heart" color="#c2185b" value="3"></hk-rating>
        <hk-rating label="Strength" icon="chart" color="#8a5200" value="2"></hk-rating>
      </hk-stack>`),
  ], { keys: [['Arrow keys', 'More or fewer stars']] }),

  page('slider', 'Data entry', 'Slider', ['hk-slider'], 'settings', 'Pick a number, or a range of numbers, by dragging.', ['Use it when the rough position matters more than the exact number, such as volume or a price range.'], [
    ex('Basic', '`min`, `max`, `step` and `unit`.', `<hk-slider label="Grind" value="35" style="max-width:360px"></hk-slider>`),
    ex('Range', '`range` gives two handles; the value is `[low, high]`.', `<hk-slider label="Price" range min="0" max="80" value="[20,55]" unit=" USD" style="max-width:360px"></hk-slider>`),
    ex('Marks', '`marks` puts labels under the rail: numbers, or `{ value, label }`.', `<hk-slider label="Roast" value="50" step="25" marks='[{"value":0,"label":"Light"},{"value":25,"label":"City"},{"value":50,"label":"Full city"},{"value":75,"label":"Vienna"},{"value":100,"label":"French"}]' style="max-width:420px"></hk-slider>`),
  ], { keys: [['Arrow keys', 'Step up or down'], ['Page Up and Page Down', 'Bigger steps'], ['Home and End', 'Lowest and highest']] }),

  page('color', 'Data entry', 'Colour', ['hk-color'], 'palette', 'A colour field: a swatch and the value, with a picker for the rest. Type `#hex`, `rgb()` or `hsl()`, or open the picker for a saturation and brightness area, hue and opacity sliders, HEX, RGB and HSL inputs, an eyedropper, swatches and recent colours. The value is `#rrggbb` unless you ask for another format.', ['Use it for brand colours, labels, charts and themes.', 'Give people `swatches` when only a few colours fit your design; add `nopicker` to allow only those.'], [
    ex('Basic', 'Type a colour, or press the swatch to open the picker. Drag in the area and on the hue bar; the arrow keys move them too (Shift for bigger steps).', `<hk-color label="Label colour" value="#a8482a" style="max-width:280px"></hk-color>`),
    ex('With opacity', '`alpha` adds an opacity slider; a see-through colour is written as `#rrggbbaa`. `recent` keeps the last colours chosen, in this browser.', `<hk-color label="Overlay" alpha recent value="#1d6b5799" style="max-width:280px"></hk-color>`),
    ex('Swatches', '`swatches` shows ready-made colours under the field and in the picker.', `<hk-color label="Tag colour" value="#1d6b57" swatches='["#1d6b57","#a8482a","#27407a","#8a5200","#6b3fa0","#0b6f74","#b42850","#384657"]' style="max-width:280px"></hk-color>`),
    ex('Swatches only', 'With `nopicker` the picker holds only the swatches (and recent colours), so people choose from your set.', `<hk-color label="Status colour" nopicker value="#2a62b0" swatches='["#1b7052","#2a62b0","#8a5200","#b3372b","#6b3fa0","#52605b","#0b6f74","#b42850"]' style="max-width:280px"></hk-color>`),
    ex('Inline panel', '`inline` puts the picker on the page, with no pop-up. Useful in settings screens and side panels.', `<hk-color label="Brand colour" inline recent value="#2a62b0" swatches='["#1d6b57","#2a62b0","#4542c9","#6b3fc0","#b42850","#9a5100","#0b6f74","#384657"]'></hk-color>`),
    ex('Formats', '`format` sets how the value is written: `hex` (the default), `rgb` or `hsl`. The picker can show any of them while you edit.', `
      <hk-stack gap="12" style="max-width:280px">
        <hk-color label="Hex" value="#2a62b0"></hk-color>
        <hk-color label="RGB" format="rgb" value="rgb(42, 98, 176)"></hk-color>
        <hk-color label="HSL with opacity" format="hsl" alpha value="hsla(215, 61%, 43%, 0.8)"></hk-color>
      </hk-stack>`),
    ex('In a form', 'It joins forms like any field: `name`, `required` and the browser checks. A colour it cannot read shows a message. Clear the first field and send.', `
      <hk-form id="color-form" columns="2">
        <hk-color name="primary" label="Primary" required value="#1d6b57"></hk-color>
        <hk-color name="highlight" label="Highlight" alpha value="#ffe08a"></hk-color>
        <hk-stack row gap="8" wide><hk-button type="submit">Save colours</hk-button><hk-button type="reset" variant="outline">Reset</hk-button></hk-stack>
      </hk-form>
      <hk-code id="color-out" language="json" code="// The values appear here" style="margin-top:16px"></hk-code>`, {
      wide: true,
      js: `
        root.querySelector('#color-form').addEventListener('finish', e => {
          root.querySelector('#color-out').code = JSON.stringify(e.detail, null, 2);
        });`,
      react: `
        import { useState } from 'react';
        import { Button, Code, ColorInput, Form, Stack } from 'harborkit/react';

        export default function Example() {
          const [out, setOut] = useState('// The values appear here');
          return (
            <>
              <Form columns={2} onFinish={values => setOut(JSON.stringify(values, null, 2))}>
                <ColorInput name="primary" label="Primary" required defaultValue="#1d6b57" />
                <ColorInput name="highlight" label="Highlight" alpha defaultValue="#ffe08a" />
                <Stack row gap={8} wide><Button type="submit">Save colours</Button><Button type="reset" variant="outline">Reset</Button></Stack>
              </Form>
              <Code language="json" code={out} style={{ marginTop: 16 }} />
            </>
          );
        }` }),
    ex('Disabled and read-only', '`disabled` greys it out; `readonly` shows the colour and allows copying the text, but no changes.', `
      <hk-stack gap="12" style="max-width:280px">
        <hk-color label="Disabled" disabled value="#6b3fa0"></hk-color>
        <hk-color label="Read-only" readonly value="#0b6f74"></hk-color>
      </hk-stack>`),
  ], { keys: [['Alt + Down arrow', 'Open the picker from the text'], ['Arrow keys', 'Move in the area, or along the hue and opacity bars'], ['Shift + arrow keys', 'Steps of 10'], ['Page Up and Page Down', 'Brightness, or hue in steps of 30'], ['Home and End', 'Start and end of a bar'], ['Escape', 'Close the picker']] }),

  page('upload', 'Data entry', 'Upload', ['hk-upload'], 'upload', 'Choose files or drop them in. Files of the wrong type or size are refused with a message.', ['Use it inside a form; the files are sent with it.'], [
    ex('Basic', 'One file at a time.', `<hk-upload label="Invoice" accept=".pdf" hint="PDF only" style="max-width:420px"></hk-upload>`),
    ex('Several files with limits', '`multiple`, `accept` and `max-size` in bytes.', `<hk-upload label="Lab reports" multiple accept=".pdf,image/*" max-size="2000000" hint="PDF or images, up to 2 MB each" style="max-width:420px"></hk-upload>`),
  ]),

  page('transfer', 'Data entry', 'Transfer', ['hk-transfer'], 'right', 'Move items between two lists, such as people in and out of a team. The value is the list on the right.', ['Use it to choose many items from a long list, where people need to see both what is chosen and what is left.'], [
    ex('Basic', 'Tick items and press an arrow, or double-click one.', `<hk-transfer label="Roasters on shift" value='["Bo","Dara"]' titles='["Team","On shift"]' options='["Ada","Bo","Cy","Dara","Edda","Femi","Gus"]'></hk-transfer>`, { wide: true }),
    ex('Searchable and long', '`searchable` adds a search box per list. Only rows in view are drawn.', `<hk-transfer id="tr-big" label="Customers in this campaign" searchable height="220"></hk-transfer>`, {
      wide: true,
      js: `root.querySelector('#tr-big').options = Array.from({ length: 2000 }, (_, i) => ({ value: 'c' + i, label: 'Customer ' + (i + 1), note: ['Retail', 'Cafe', 'Office'][i % 3] }));`,
      react: `
        import { Transfer } from 'harborkit/react';

        const customers = Array.from({ length: 2000 }, (_, i) => ({ value: 'c' + i, label: 'Customer ' + (i + 1), note: ['Retail', 'Cafe', 'Office'][i % 3] }));

        export default function Example() {
          return <Transfer label="Customers in this campaign" searchable height={220} options={customers} />;
        }` }),
  ], { keys: [['Up and Down arrows', 'Move in a list'], ['Space', 'Tick or untick'], ['Ctrl + A', 'Tick every item'], ['Enter', 'Move ticked items across']] }),
];
