import { GENERAL, LAYOUT, NAVIGATION } from './general';
import { ENTRY } from './entry';
import { DISPLAY, FEEDBACK, OTHER } from './display';
import { ENTRY_MORE, DISPLAY_MORE, LAYOUT_MORE, NAV_MORE, GENERAL_MORE, FEEDBACK_MORE } from './more';
import { ICON_PAGES } from './icons';
import { EXTRA_PAGES } from './extra';
import { LAYOUT_PAGES } from './layouts';
import { APP_PAGES } from './app';
import { DOCUMENT_PAGES } from './documents';
import type { Page } from './kit';

export type { Page, Example } from './kit';
export const GROUPS = ['General', 'Layout', 'Navigation', 'Data entry', 'Data display', 'Feedback', 'Other'];
const all: Page[] = [...GENERAL, ...GENERAL_MORE, ...LAYOUT, ...LAYOUT_MORE, ...NAVIGATION, ...NAV_MORE, ...ENTRY, ...ENTRY_MORE, ...DISPLAY, ...DISPLAY_MORE, ...FEEDBACK, ...FEEDBACK_MORE, ...ICON_PAGES, ...EXTRA_PAGES, ...LAYOUT_PAGES, ...APP_PAGES, ...DOCUMENT_PAGES, ...OTHER];
/** Pages grouped in GROUPS order; within a group, the hand-written order, with the newer pages after. */
export const PAGES: Page[] = GROUPS.flatMap(g => all.filter(p => p.group === g));
