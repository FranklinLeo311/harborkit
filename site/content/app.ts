import { ex, page } from './kit';

// Times a little before the page was opened, so "5m ago" reads true on every visit.
const at = (min: number) => new Date(Date.now() - min * 60_000).toISOString().replace(/\.\d+Z$/, 'Z');
const NOTES = JSON.stringify([
  { id: 1, title: 'Your export is ready', text: 'The March sales report finished exporting. Download it from the Files page within 7 days.', time: at(4), type: 'Files', tone: 'good', href: '#/components/notifications' },
  { id: 2, title: 'Maya Chen commented on "Spring launch plan"', text: 'Looks good to me. Can we move the email send to Tuesday morning so it does not clash with the newsletter? I also left two notes on the budget sheet, mostly about the printing costs, which came in higher than we planned last quarter.', time: at(38), type: 'Comments', tone: 'info' },
  { id: 3, title: 'Storage almost full', text: 'You have used 92% of your 50 GB. Remove old files or upgrade your plan.', time: at(185), type: 'Billing', tone: 'warn', pinned: true },
  { id: 4, title: 'Payment failed', text: 'We could not charge the card ending 4242. Update your card to keep your plan.', time: at(60 * 26), type: 'Billing', tone: 'bad', read: true },
  { id: 5, title: 'Sam Okafor joined the Design team', time: at(60 * 50), type: 'Team', tone: 'info', read: true },
]);
const FEW = JSON.stringify([
  { id: 'a', title: 'Backup finished', text: 'All 1,204 files were copied.', time: at(12), tone: 'good' },
  { id: 'b', title: 'New sign-in from Firefox on Windows', text: 'If this was not you, change your password.', time: at(95), tone: 'warn' },
]);
const MENU = JSON.stringify([
  { label: 'Your profile', icon: 'user', value: 'profile' },
  { label: 'Settings', icon: 'settings', value: 'settings' },
  { label: 'Billing', icon: 'cart', value: 'billing' },
  { divider: true },
  { label: 'Help and support', icon: 'info', value: 'help' },
  { label: 'Sign out', icon: 'external', value: 'signout', danger: true },
]);
const BAR_ITEMS = '[{"label":"Projects","value":"projects"},{"label":"Tasks","value":"tasks"},{"label":"Reports","value":"reports"}]';

export const APP_PAGES = [
  page('notifications', 'Feedback', 'Notifications', ['hk-notifications'], 'bell', 'A notification centre: a bell with the number of unread notifications that opens a panel with Unread, All and Pinned tabs. People can read, pin and remove each one, filter by type, or mark everything read at once.', ['Use it in the top bar of an app for things that happened while people were busy: finished jobs, comments, warnings about their account.', 'For a short message about something the person just did, use a toast instead.', 'Set `items` from your server; the `change` event gives the whole list after each change people make, ready to save back.'], [
    ex('Basic', 'Click the bell. Hover a notification (or tab onto it) for its actions: mark read or unread, pin, remove. Long text folds into two lines with Show more. `filters` adds a chip per `type`.', `<hk-notifications filters items='${NOTES}'></hk-notifications>`),
    ex('In a side drawer', '`mode="drawer"` opens the same panel along the side of the window, which leaves room for long lists. `tab` chooses the tab it opens on.', `<hk-notifications mode="drawer" tab="unread" items='${NOTES}'></hk-notifications>`),
    ex('Live updates', '`add()` puts a new notification at the top: the count pulses and screen readers hear its title. `itemclick` fires when a title is clicked and `change` after every change people make.', `
      <hk-stack row gap="16" align="center" wrap>
        <hk-notifications id="nt-live" items='${FEW}'></hk-notifications>
        <hk-button id="nt-add" variant="outline" icon="plus">Send a test notification</hk-button>
        <hk-button id="nt-read" variant="plain">Mark all read</hk-button>
        <span id="nt-log" style="color:var(--hk-muted)">Nothing yet</span>
      </hk-stack>`, {
      js: `
        const bell = root.querySelector('#nt-live'), log = root.querySelector('#nt-log');
        const texts = ['Invoice 1043 was paid', 'Priya shared "Q3 budget" with you', 'Your password expires in 5 days', 'Build 218 passed'];
        let n = 0;
        root.querySelector('#nt-add').addEventListener('click', () => bell.add({ title: texts[n++ % texts.length], tone: n % 3 === 0 ? 'warn' : 'info' }));
        root.querySelector('#nt-read').addEventListener('click', () => bell.markAllRead());
        bell.addEventListener('itemclick', e => { log.textContent = 'Opened: ' + e.detail.title; });
        bell.addEventListener('change', e => { log.textContent = e.detail.length + ' notifications, ' + e.detail.filter(i => !i.read).length + ' unread'; });`,
      react: `
        import { useRef, useState } from 'react';
        import { Button, Notifications, Stack } from 'harborkit/react';
        import type { HkNotifications, NotificationItem } from 'harborkit';

        const texts = ['Invoice 1043 was paid', 'Priya shared "Q3 budget" with you', 'Your password expires in 5 days', 'Build 218 passed'];
        const start: NotificationItem[] = ${FEW.replace(/"(\w+)":/g, '$1: ')};

        export default function Example() {
          const bell = useRef<HkNotifications>(null), count = useRef(0), [log, setLog] = useState('Nothing yet');
          const send = () => { const n = ++count.current; bell.current!.add({ title: texts[(n - 1) % texts.length], tone: n % 3 === 0 ? 'warn' : 'info' }); };
          return (
            <Stack row gap={16} align="center" wrap>
              <Notifications ref={bell} items={start}
                onItemclick={item => setLog('Opened: ' + item.title)}
                onChange={list => setLog(list.length + ' notifications, ' + list.filter(i => !i.read).length + ' unread')} />
              <Button variant="outline" icon="plus" onClick={send}>Send a test notification</Button>
              <Button variant="plain" onClick={() => bell.current!.markAllRead()}>Mark all read</Button>
              <span style={{ color: 'var(--hk-muted)' }}>{log}</span>
            </Stack>
          );
        }` }),
    ex('Empty and large counts', 'Each tab has its own empty message. Counts above `max` (99 by default) show as "99+".', `
      <hk-stack row gap="24" align="center">
        <hk-notifications label="Alerts" items='[]'></hk-notifications>
        <hk-notifications id="nt-many" label="Inbox"></hk-notifications>
      </hk-stack>`, {
      js: `
        const many = root.querySelector('#nt-many');
        many.items = Array.from({ length: 140 }, (_, i) => ({ id: i, title: 'Order ' + (5000 + i) + ' shipped', time: Date.now() - i * 3600000, tone: 'good' }));`,
      react: `
        import { Notifications, Stack } from 'harborkit/react';

        const many = Array.from({ length: 140 }, (_, i) => ({ id: i, title: 'Order ' + (5000 + i) + ' shipped', time: Date.now() - i * 3600000, tone: 'good' as const }));

        export default function Example() {
          return (
            <Stack row gap={24} align="center">
              <Notifications label="Alerts" items={[]} />
              <Notifications label="Inbox" items={many} />
            </Stack>
          );
        }` }),
  ], { keys: [['Enter or Space on the bell', 'Open or close the panel'], ['Left and Right arrows', 'Move between the tabs'], ['Up and Down arrows', 'Move between notifications'], ['Tab', 'Reach the actions of a notification'], ['Escape', 'Close the panel']] }),

  page('session-timeout', 'Feedback', 'Session timeout', ['hk-session-timeout'], 'clock', 'Warns people who have stopped using the app that they are about to be signed out, with a countdown. Moving the mouse, typing or scrolling starts the idle time again; with `channel`, activity in any tab of the site counts for all of them.', ['Use it in apps that sign people out after a time for safety, so nobody loses their work without warning.', 'Listen for `logout` and `expire` and sign the person out yourself; the element only tells you when.', 'Put one on each page, usually next to the top bar. It shows nothing until the warning.'], [
    ex('See the warning', '`warn()` shows the warning now, which is handy for a demo. Press Escape or Stay signed in to carry on; `stay`, `logout` and `expire` tell the page what happened. Here `disabled` stops the real idle timer so the docs page does not sign you out.', `
      <hk-stack row gap="12" align="center" wrap>
        <hk-session-timeout id="st-demo" disabled countdown="45"></hk-session-timeout>
        <hk-button id="st-show">Show the warning</hk-button>
        <span id="st-log" style="color:var(--hk-muted)">Waiting</span>
      </hk-stack>`, {
      js: `
        const st = root.querySelector('#st-demo'), log = root.querySelector('#st-log');
        root.querySelector('#st-show').addEventListener('click', () => st.warn());
        st.addEventListener('stay', () => { log.textContent = 'Stayed signed in'; });
        st.addEventListener('logout', () => { log.textContent = 'Logged out'; });
        st.addEventListener('expire', () => { log.textContent = 'Time ran out'; });`,
      react: `
        import { useRef, useState } from 'react';
        import { Button, SessionTimeout, Stack } from 'harborkit/react';
        import type { HkSessionTimeout } from 'harborkit';

        export default function Example() {
          const st = useRef<HkSessionTimeout>(null), [log, setLog] = useState('Waiting');
          return (
            <Stack row gap={12} align="center" wrap>
              <SessionTimeout ref={st} disabled countdown={45}
                onStay={() => setLog('Stayed signed in')} onLogout={() => setLog('Logged out')} onExpire={() => setLog('Time ran out')} />
              <Button onClick={() => st.current!.warn()}>Show the warning</Button>
              <span style={{ color: 'var(--hk-muted)' }}>{log}</span>
            </Stack>
          );
        }` }),
    ex('Try a short timeout', 'Turn it on, then keep still: after `timeout` seconds of no activity (10 here) the warning counts down `countdown` seconds (15 here). In a real app the defaults are 15 minutes and 60 seconds.', `
      <hk-stack gap="10">
        <hk-switch id="st-on" label="Watch for idle time"></hk-switch>
        <hk-session-timeout id="st-short" disabled timeout="10" countdown="15"></hk-session-timeout>
        <span id="st-state" style="color:var(--hk-muted)">Off</span>
      </hk-stack>`, {
      js: `
        const st = root.querySelector('#st-short'), on = root.querySelector('#st-on'), state = root.querySelector('#st-state');
        on.addEventListener('change', () => { st.disabled = !on.value; st.reset(); state.textContent = on.value ? 'On: keep still for 10 seconds' : 'Off'; });
        st.addEventListener('expire', () => { state.textContent = 'Signed out (in a real app you would go to the sign-in page)'; on.value = false; st.disabled = true; });
        st.addEventListener('stay', () => { state.textContent = 'On: keep still for 10 seconds'; });`,
      react: `
        import { useState } from 'react';
        import { SessionTimeout, Stack, Switch } from 'harborkit/react';

        export default function Example() {
          const [on, setOn] = useState(false), [state, setState] = useState('Off');
          return (
            <Stack gap={10}>
              <Switch label="Watch for idle time" value={on} onChange={v => { setOn(v); setState(v ? 'On: keep still for 10 seconds' : 'Off'); }} />
              <SessionTimeout disabled={!on} timeout={10} countdown={15}
                onExpire={() => { setOn(false); setState('Signed out (in a real app you would go to the sign-in page)'); }}
                onStay={() => setState('On: keep still for 10 seconds')} />
              <span style={{ color: 'var(--hk-muted)' }}>{state}</span>
            </Stack>
          );
        }` }),
    ex('Every tab at once', 'With `channel`, all tabs of the same site that use the same name share one idle time: working in one tab keeps the others signed in, and Stay signed in or Log out in one tab closes the warning in the rest. `logout` in the other tabs has `detail.source` set to `"tab"`.', `
      <hk-session-timeout channel="my-app" timeout="900" countdown="60" disabled></hk-session-timeout>
      <span style="color:var(--hk-muted)">Open this page in two tabs, turn the example above on in both, and work in one of them.</span>`),
  ], { keys: [['Tab', 'Move between Log out and Stay signed in (focus stays in the warning)'], ['Escape', 'Stay signed in'], ['Enter or Space', 'Press the focused button']] }),

  page('user-menu', 'Navigation', 'User menu', ['hk-user-menu'], 'user', 'The signed-in person in the top bar: their picture or initials opens a panel with their name, email, role and status, and a menu such as Profile, Settings and Sign out.', ['Use it at the end of the top bar of an app. It fits in the `actions` slot of Navigation bar.', 'Initials are coloured from the name, so the same person always gets the same colour, in light and dark mode.', 'Anything you put inside shows under the name, for example a theme switch.'], [
    ex('Basic', 'Click the avatar. `company` heads the panel, `userrole` shows as a small tag and `status` puts a dot on the avatar. `items` takes the same shape as menu items: `label`, `icon`, `value`, `href`, `danger`, `disabled`, or `{ "divider": true }` for a line.', `<hk-user-menu name="Alex Morgan" email="alex.morgan@example.com" userrole="Admin" company="Northwind Studio" status="online" items='${MENU}'></hk-user-menu>`),
    ex('In a navigation bar', 'Put it, and the notification bell, in the `actions` slot of `hk-navbar`.', `
      <hk-navbar value="projects" breakpoint="480" items='${BAR_ITEMS}'>
        <b slot="brand">Planner</b>
        <hk-notifications slot="actions" items='${FEW}'></hk-notifications>
        <hk-user-menu slot="actions" name="Jordan Lee" email="jordan@example.com" userrole="Editor" status="away" items='${MENU}'></hk-user-menu>
      </hk-navbar>`, { wide: true }),
    ex('Picture, name and extra content', '`src` shows a picture (initials stay as a fallback), `showname` puts the name beside it, and children appear under the name in the panel.', `
      <hk-user-menu showname name="Riya Patel" email="riya@example.com" src="./photos/face2.svg" status="busy" items='[{"label":"Your profile","icon":"user","value":"profile"},{"label":"Sign out","icon":"external","value":"signout","danger":true}]'>
        <hk-switch label="Dark mode"></hk-switch>
      </hk-user-menu>`),
    ex('Following the choice', '`select` fires with the chosen item. The panel closes and focus goes back to the avatar.', `
      <hk-stack row gap="16" align="center">
        <hk-user-menu id="um-demo" name="Sam Rivera" email="sam@example.com" items='${MENU}'></hk-user-menu>
        <span id="um-log" style="color:var(--hk-muted)">Choose something from the menu</span>
      </hk-stack>`, {
      js: `
        const menu = root.querySelector('#um-demo'), log = root.querySelector('#um-log');
        menu.addEventListener('select', e => { log.textContent = 'You chose ' + e.detail.label; });`,
      react: `
        import { useState } from 'react';
        import { Stack, UserMenu } from 'harborkit/react';
        import type { UserMenuItem } from 'harborkit';

        const items: UserMenuItem[] = [
          { label: 'Your profile', icon: 'user', value: 'profile' },
          { label: 'Settings', icon: 'settings', value: 'settings' },
          { label: 'Billing', icon: 'cart', value: 'billing' },
          { divider: true },
          { label: 'Help and support', icon: 'info', value: 'help' },
          { label: 'Sign out', icon: 'external', value: 'signout', danger: true },
        ];

        export default function Example() {
          const [log, setLog] = useState('Choose something from the menu');
          return (
            <Stack row gap={16} align="center">
              <UserMenu name="Sam Rivera" email="sam@example.com" items={items} onSelect={(item: UserMenuItem) => setLog('You chose ' + item.label)} />
              <span style={{ color: 'var(--hk-muted)' }}>{log}</span>
            </Stack>
          );
        }` }),
  ], { keys: [['Enter, Space or Down arrow', 'Open the menu on the first item'], ['Up arrow', 'Open the menu on the last item'], ['Up and Down arrows', 'Move between items'], ['Home and End', 'First and last item'], ['A letter', 'Next item that starts with it'], ['Escape', 'Close and go back to the avatar']] }),

  page('keytips', 'Other', 'Key tips', ['hk-keytips'], 'grid', 'Keyboard shortcuts people can see: hold Alt and a small letter shows on each button and field that has one; press the letter to click the button or go to the field. Alt+/ lists every shortcut on the page.', ['Use it in apps people use all day, such as forms and editors, so they can work without the mouse.', 'Mark any element inside with `data-keytip="S"`. Hidden and disabled elements are skipped; if two share a key, the first visible one wins and the console says so.', 'Shortcuts that the browser or the screen reader already use (Alt+D, Alt+F) are best left alone.'], [
    ex('Toolbar and fields', 'Click in the example, then hold Alt: the letters show. Alt+S saves, Alt+N goes to the name field, Alt+/ shows the list. Screen readers hear each shortcut through `aria-keyshortcuts`.', `
      <hk-keytips>
        <hk-stack gap="14">
          <hk-stack row gap="8" wrap>
            <hk-button data-keytip="S" id="kt-save" icon="check">Save</hk-button>
            <hk-button data-keytip="P" variant="outline" icon="eye">Preview</hk-button>
            <hk-button data-keytip="U" variant="outline" icon="upload">Publish</hk-button>
            <hk-button data-keytip="X" variant="outline" disabled>Delete (disabled, no key)</hk-button>
          </hk-stack>
          <hk-columns min="200" gap="12">
            <hk-input data-keytip="N" label="Name" placeholder="Alt+N"></hk-input>
            <hk-input data-keytip="E" label="Email" placeholder="Alt+E"></hk-input>
          </hk-columns>
          <span id="kt-log" style="color:var(--hk-muted)">Hold Alt to see the keys</span>
        </hk-stack>
      </hk-keytips>`, {
      js: `
        const log = root.querySelector('#kt-log');
        root.querySelector('#kt-save').addEventListener('click', () => { log.textContent = 'Saved at ' + new Date().toLocaleTimeString(); });`,
      react: `
        import { useState } from 'react';
        import { Button, Columns, Input, Keytips, Stack } from 'harborkit/react';

        export default function Example() {
          const [log, setLog] = useState('Hold Alt to see the keys');
          return (
            <Keytips>
              <Stack gap={14}>
                <Stack row gap={8} wrap>
                  <Button data-keytip="S" icon="check" onClick={() => setLog('Saved at ' + new Date().toLocaleTimeString())}>Save</Button>
                  <Button data-keytip="P" variant="outline" icon="eye">Preview</Button>
                  <Button data-keytip="U" variant="outline" icon="upload">Publish</Button>
                  <Button data-keytip="X" variant="outline" disabled>Delete (disabled, no key)</Button>
                </Stack>
                <Columns min={200} gap={12}>
                  <Input data-keytip="N" label="Name" placeholder="Alt+N" />
                  <Input data-keytip="E" label="Email" placeholder="Alt+E" />
                </Columns>
                <span style={{ color: 'var(--hk-muted)' }}>{log}</span>
              </Stack>
            </Keytips>
          );
        }` }),
    ex('A help screen of your own', '`HkKeytips.list()` gives every shortcut that can be used now (key, label, element), to build your own help. `help()` opens the built-in list.', `
      <hk-keytips id="kt-help">
        <hk-stack row gap="8" wrap>
          <hk-button data-keytip="R" variant="soft" data-keytip-label="Refresh the list">Refresh</hk-button>
          <hk-button id="kt-open" variant="outline">Open the shortcut list</hk-button>
          <hk-button id="kt-read" variant="plain">Read HkKeytips.list()</hk-button>
        </hk-stack>
        <pre id="kt-out" style="margin:12px 0 0;white-space:pre-wrap;color:var(--hk-muted)"></pre>
      </hk-keytips>`, {
      js: `
        const help = root.querySelector('#kt-help'), out = root.querySelector('#kt-out');
        root.querySelector('#kt-open').addEventListener('click', () => help.help());
        root.querySelector('#kt-read').addEventListener('click', () => { out.textContent = customElements.get('hk-keytips').list().map(t => t.modifier + '+' + t.key + '  ' + t.label).join('\\n'); });`,
      react: `
        import { useRef, useState } from 'react';
        import { Button, Keytips, Stack } from 'harborkit/react';
        import { HkKeytips } from 'harborkit';

        export default function Example() {
          const help = useRef<HkKeytips>(null), [out, setOut] = useState('');
          return (
            <Keytips ref={help}>
              <Stack row gap={8} wrap>
                <Button data-keytip="R" variant="soft" data-keytip-label="Refresh the list">Refresh</Button>
                <Button variant="outline" onClick={() => help.current!.help()}>Open the shortcut list</Button>
                <Button variant="plain" onClick={() => setOut(HkKeytips.list().map(t => t.modifier + '+' + t.key + '  ' + t.label).join('\\n'))}>Read HkKeytips.list()</Button>
              </Stack>
              <pre style={{ margin: '12px 0 0', whiteSpace: 'pre-wrap', color: 'var(--hk-muted)' }}>{out}</pre>
            </Keytips>
          );
        }` }),
    ex('Ctrl and Shift', '`modifier="ctrl-shift"` uses Ctrl+Shift instead of Alt, for apps where Alt is taken.', `
      <hk-keytips modifier="ctrl-shift">
        <hk-stack row gap="8" wrap>
          <hk-button data-keytip="B" variant="outline">Bold</hk-button>
          <hk-button data-keytip="I" variant="outline">Italic</hk-button>
          <hk-button data-keytip="L" variant="outline">Add a link</hk-button>
        </hk-stack>
      </hk-keytips>`),
  ], { keys: [['Hold Alt', 'Show the key letters'], ['Alt + letter', 'Click the button or focus the field with that letter'], ['Alt + /', 'List every shortcut'], ['Escape', 'Close the list']] }),
];
