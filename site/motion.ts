// Motion for the docs site: pages ease in, content rises into view as you scroll, bars grow.
// Nothing is ever left hidden: elements are drawn normally and only animate once they come into view,
// so printing, screenshots and screen readers always see the full page. Reduced motion turns it all off.
import { reduced } from './util';

const EASE = 'cubic-bezier(.2,.8,.2,1)';
const REVEAL = '.ex, .feat, .bars, .gcard, .ocard, .why-table, .cz-demo, .anim, .showcase > *, .doc > table, .doc > hk-code, .doc > .tgrid, .when li';
const off = () => reduced() || getComputedStyle(document.documentElement).getPropertyValue('--hk-duration').trim().startsWith('0');

let io: IntersectionObserver | null = null;
const queue = new Set<Element>(); let tick = 0;
function play() {
  tick = 0; let n = 0;
  // Elements that arrive together rise one after another.
  for (const el of queue) {
    const delay = Math.min(n++ * 55, 330);
    el.animate([{ opacity: 0, transform: 'translateY(18px)' }, { opacity: 1, transform: 'none' }], { duration: 520, delay, easing: EASE, fill: 'backwards' });
    for (const bar of el.querySelectorAll<HTMLElement>('.bt i')) bar.animate([{ transform: 'scaleX(0)' }, { transform: 'none' }], { duration: 900, delay: delay + 150, easing: EASE, fill: 'backwards' });
  }
  queue.clear();
}
/** Animate the page that was just drawn, and watch its content for scrolling into view. */
export function enter(page: HTMLElement) {
  io?.disconnect(); queue.clear();
  if (off()) return;
  page.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: EASE });
  io = new IntersectionObserver(list => {
    for (const e of list) if (e.isIntersecting) { io!.unobserve(e.target); queue.add(e.target); }
    if (queue.size && !tick) tick = requestAnimationFrame(play);
  }, { rootMargin: '0px 0px -40px 0px' });
  // Wait a frame so what is already on screen is not observed as "arriving".
  requestAnimationFrame(() => { const vh = innerHeight; for (const el of page.querySelectorAll(REVEAL)) if (el.getBoundingClientRect().top > vh - 40) io!.observe(el); });
}
