# harboricon

Over **25,000 free SVG icons** in four packs, split into small JSON files so a page downloads only the icons it shows. They are the icon packs for [HarborKit](https://harborkit.vercel.app), and any app can also read them as plain JSON.

| Prefix | Pack | Icons | Style | Licence |
|---|---|---|---|---|
| `tabler:` | [Tabler Icons](https://github.com/tabler/tabler-icons) by Paweł Kuna | 7,009 | outline, 24 grid, 2px stroke | MIT |
| `lucide:` | [Lucide](https://github.com/lucide-icons/lucide) | 2,199 | outline, 24 grid, 2px stroke | ISC |
| `mdi:` | [Material Design Icons](https://github.com/Templarian/MaterialDesign) by Pictogrammers | 7,447 | filled, 24 grid | Apache-2.0 (Pictogrammers Free License) |
| `ph:` | [Phosphor](https://github.com/phosphor-icons/core) | 9,072 | six weights: `name`, `-thin`, `-light`, `-bold`, `-fill`, `-duotone` | MIT |

Browse them all, change colours and draw your own on the [Icons page](https://harborkit.vercel.app/docs/icons/).

## With HarborKit

Nothing to install: HarborKit fetches the icons from this package on jsDelivr the first time each one is used.

```html
<hk-icon name="tabler:rocket" size="32" color="#c2410c"></hk-icon>
<hk-icon name="ph:lightning-fill" background="#c2410c" color="#fff"></hk-icon>
<hk-button icon="lucide:download">Export</hk-button>
```

To keep every request on your own site, install this package and serve its `icons` folder yourself:

```bash
npm install harboricon
# copy node_modules/harboricon/icons to your public folder, for example public/icons
```

```js
import { setIconBase, registerIconSet } from 'harborkit';

setIconBase('/icons/');                     // files on your own site

// or bundle one whole pack into your app (no requests at all)
import tabler from 'harboricon/icons/tabler.json';
registerIconSet('tabler', tabler);
```

## Without HarborKit

```js
import { sets, total, CDN } from 'harboricon';
// sets: prefix, name, count, grid size, licence of each pack; CDN: the jsDelivr address of ./icons
```

Files in `icons/`:

| File | What it holds |
|---|---|
| `index.json` | every pack with its size, count and licence |
| `<prefix>.json` | a whole pack: `{ prefix, width, height, icons: { name: body } }` |
| `<prefix>/names.json` | every icon name in the pack |
| `<prefix>/<letter>.json` | icons whose name starts with that letter (`0` for digits): `{ width, height, icons }` |

`body` is the SVG markup inside `<svg viewBox="0 0 width height">`; it uses `currentColor`, so the icon takes the text colour. A value `[body, width, height]` is an icon with its own size, and `"=other"` is another name for the icon `other`.

```js
const { width, height, icons } = await (await fetch(CDN + 'tabler/r.json')).json();
el.innerHTML = `<svg viewBox="0 0 ${width} ${height}" width="24" height="24">${icons.rocket}</svg>`;
```

## Licences

The icons are made by the projects above and keep their own licences, which allow use in personal and commercial projects. Their full texts are in `licenses/` (with the Apache-2.0 text), and `icons/LICENSES.md` lists them. Keep these notices when you redistribute the files. The packaging (file layout and index files) is MIT, by Franklin.
