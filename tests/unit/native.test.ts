import { describe, expect, it } from 'vitest';
import { nativeTheme } from '../../src/native';

describe('nativeTheme', () => {
  it('gives the defaults for light', () => {
    const t = nativeTheme();
    expect(t.mode).toBe('light');
    expect(t.colors.accent).toBe('#1d6b57');
    expect(t.controlHeight).toBe(36);
    expect(t.fontFamily).toBe('System');
    expect(t.space(4)).toBe(16);
    expect(t.shadow.elevation).toBe(2);
  });
  it('follows the device in auto mode and uses dark colours', () => {
    const t = nativeTheme({ accent: '#123456', dark: { accent: '#abcdef' } }, 'dark');
    expect(t.mode).toBe('dark');
    expect(t.colors.accent).toBe('#abcdef');
    expect(t.colors.surface).toBe('#15191b');
  });
  it('a fixed mode wins over the device', () => {
    expect(nativeTheme({ mode: 'light' }, 'dark').mode).toBe('light');
  });
  it('cleans bad values and clamps numbers', () => {
    const t = nativeTheme({ accent: 'url(x)' as any, controlHeight: 999, font: '"Inter", sans-serif', shadow: 'none', animate: false });
    expect(t.colors.accent).toBe('#1d6b57');
    expect(t.controlHeight).toBe(56);
    expect(t.fontFamily).toBe('Inter');
    expect(t.shadow.shadowOpacity).toBe(0);
    expect(t.duration).toBe(0);
  });
});
