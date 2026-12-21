import { dedent } from '../../src/ui/code';

export interface Example {
  id: string; title: string; text: string;
  /** Markup shown in the code tabs and, unless `demo` is set, drawn live. */ html: string;
  /** Runs after the markup is drawn, with `root` (the demo box) and `ui` (the package). Write `root.querySelector` for elements. */ js?: string;
  /** Hand-written React version; needed whenever `js` is set. */ react?: string;
  /** Live markup when it must differ from the code shown. */ demo?: string;
  wide?: boolean;
}
export interface Page { id: string; title: string; group: string; tags: string[]; icon: string; intro: string; when: string[]; keys?: [string, string][]; examples: Example[]; fn?: string[];
  /** Steps shown before the examples, such as installing a companion package. Each code entry is [tab label, language, text]. */
  setup?: { id: string; title: string; text: string; code: [string, string, string][] }[] }

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export const ex = (title: string, text: string, html: string, o: Partial<Example> = {}): Example => ({ id: slug(title), title, text, ...o, html: dedent(html), js: o.js && dedent(o.js), react: o.react && dedent(o.react), demo: o.demo && dedent(o.demo) });
export const page = (id: string, group: string, title: string, tags: string[], icon: string, intro: string, when: string[], examples: Example[], more: Partial<Page> = {}): Page => ({ id, group, title, tags, icon, intro, when, examples, ...more });
