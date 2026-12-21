import { describe, expect, it } from 'vitest';
import { cleanSvg, iconDef, iconNames, registerIconSet, registerIcons } from '../../src/ui/base';

describe('icons', () => {
  it('cleans scripts, handlers and script links out of icon markup', () => {
    const out = cleanSvg('<circle r="4" onload="x()" ONCLICK=\'y()\'/><script>alert(1)</script><a href="javascript:alert(1)"><path d="M0 0"/></a><foreignObject><div/></foreignObject><use xlink:href="data:image/svg+xml,..."/>');
    expect(out).not.toMatch(/onload|onclick|<script|javascript:|foreignObject|data:/i);
    expect(out).toContain('<circle r="4"'); expect(out).toContain('<path d="M0 0"/>');
  });
  it('built-in names keep the 16 grid and stroke look', () => {
    const d = iconDef('check')!; expect(d.width).toBe(16); expect(d.body).toContain('stroke-width="1.5"');
  });
  it('registers custom markup and whole packs, resolving aliases', () => {
    registerIcons({ 'my-dot': { body: '<circle cx="12" cy="12" r="4"/>', width: 24, height: 24 }, _hidden: { body: '' } });
    expect(iconDef('my-dot')?.width).toBe(24); expect(iconNames()).toContain('my-dot'); expect(iconNames()).not.toContain('_hidden');
    registerIconSet('t', { width: 20, height: 20, icons: { a: '<path d="M1 1"/>', b: '=a', wide: ['<path/>', 30, 20] } });
    expect(iconDef('t:b')?.body).toBe('<path d="M1 1"/>'); expect(iconDef('t:a')?.width).toBe(20); expect(iconDef('t:wide')?.width).toBe(30); expect(iconDef('t:none')).toBeUndefined();
  });
});
