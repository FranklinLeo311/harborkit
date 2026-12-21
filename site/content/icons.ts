import { ex, page } from './kit';

export const ICON_PAGES = [
  page('icon-picker', 'Data entry', 'Icon picker', ['hk-icon-picker'], 'star', 'A form field for choosing an icon from the built-in icons and the four icon packs. The value is the icon name, such as `tabler:rocket`.', ['Use it where people set up menus, categories, labels or dashboards and choose the icon for each.', 'Use `sets` to offer only the packs that match your design.'], [
    ex('Basic', 'Click the field, search, and pick with the mouse or the arrow keys and Enter. The value is the icon name, ready for any `icon` property.', `
      <hk-icon-picker id="ip-basic" label="Category icon" value="tabler:coffee" clearable style="max-width:320px"></hk-icon-picker>`, {
      js: `
        root.querySelector('#ip-basic').addEventListener('change', e => ui.toast('Icon: ' + (e.detail || 'none')));`,
      react: `
        import { useState } from 'react';
        import { IconPicker } from 'harborkit/react';

        export default function Example() {
          const [icon, setIcon] = useState('tabler:coffee');
          return <IconPicker label="Category icon" value={icon} clearable onChange={setIcon} style={{ maxWidth: 320 }} />;
        }` }),
    ex('Only some sets', '`sets` limits the choice, here to Lucide and the built-in icons (`hk`). It works in forms like every field: it has a `name`, `required` and an error message.', `
      <form id="ip-form" style="max-width:320px"><hk-stack gap="12">
        <hk-icon-picker name="icon" label="Menu icon" sets='["lucide","hk"]' required placeholder="Pick a Lucide icon"></hk-icon-picker>
        <hk-button type="submit">Save</hk-button>
      </hk-stack></form>`, {
      js: `
        root.querySelector('#ip-form').addEventListener('submit', e => { e.preventDefault(); ui.toast('Saved ' + new FormData(e.target).get('icon'), { tone: 'good' }); });`,
      react: `
        import { Button, IconPicker, Stack, toast } from 'harborkit/react';

        export default function Example() {
          const save = (e: React.FormEvent<HTMLFormElement>) => { e.preventDefault(); toast('Saved ' + new FormData(e.currentTarget).get('icon'), { tone: 'good' }); };
          return <form onSubmit={save} style={{ maxWidth: 320 }}><Stack gap={12}>
            <IconPicker name="icon" label="Menu icon" sets={['lucide', 'hk']} required placeholder="Pick a Lucide icon" />
            <Button type="submit">Save</Button>
          </Stack></form>;
        }` }),
  ]),
  page('icon-browser', 'Data display', 'Icon browser', ['hk-icon-browser'], 'grid', 'Search and scroll through every icon, with a menu for each pack. Only the rows in view are drawn, so 25,000 icons scroll smoothly.', ['Use it inside your own icon pickers, settings screens or design tools. For a form field, use the Icon picker.'], [
    ex('Basic', 'Fires `select` with the icon name. `query` sets the search words and `set` the pack.', `
      <hk-icon-browser id="ib-basic" query="arrow" set="tabler" height="300px"></hk-icon-browser>`, {
      js: `
        root.querySelector('#ib-basic').addEventListener('select', e => ui.toast('Picked ' + e.detail));`,
      react: `
        import { IconBrowser, toast } from 'harborkit/react';

        export default function Example() {
          return <IconBrowser query="arrow" set="tabler" height="300px" onSelect={(name: string) => toast('Picked ' + name)} />;
        }` }),
  ]),
];
