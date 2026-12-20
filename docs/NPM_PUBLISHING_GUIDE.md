# Publishing HarborKit: the full guide, A to Z

This is how HarborKit was put on npm, on GitHub and on the web (December 2026), written so that you can do every step yourself.
Each part says **what** to do, **where** (website or command), and **how to check** that it worked.

| What | Where |
|---|---|
| npm package | https://www.npmjs.com/package/harborkit (account `franklinleo311-org`) |
| Source code | https://github.com/FranklinLeo311/harborkit |
| Documentation site | https://harborkit.vercel.app (Vercel project `harborkit`) |
| Project folder on this PC | `C:\Azure-Devops\Gridwright` (the folder keeps its old name; everything inside is HarborKit) |
| Tokens | Windows Credential Manager: `ICDG/personal/npm/publish_token`, `ICDG/personal/github/token`, `ICDG/personal/vercel/token` |
| Register | `C:\Azure-Devops\Environment-Register\Application_Register.xlsx`, row "HarborKit (npm package)" |

Contents:

- [A. What you need](#a-what-you-need)
- [B. Create the npm account](#b-create-the-npm-account)
- [C. Choose and check the package name](#c-choose-and-check-the-package-name)
- [D. Prepare package.json](#d-prepare-packagejson)
- [E. Licence, README and changelog](#e-licence-readme-and-changelog)
- [F. Build and test](#f-build-and-test)
- [G. Look at the package before publishing](#g-look-at-the-package-before-publishing)
- [H. Sign in to npm from the command line](#h-sign-in-to-npm-from-the-command-line)
- [I. Publish](#i-publish)
- [J. Check the published package](#j-check-the-published-package)
- [K. Put the code on GitHub](#k-put-the-code-on-github)
- [L. Put the documentation site online (Vercel)](#l-put-the-documentation-site-online-vercel)
- [M. Search engines (SEO)](#m-search-engines-seo)
- [N. Release a new version](#n-release-a-new-version)
- [O. Fix a mistake after publishing](#o-fix-a-mistake-after-publishing)
- [P. Errors and what they mean](#p-errors-and-what-they-mean)
- [Q. Checklist for every release](#q-checklist-for-every-release)

---

## A. What you need

1. **Node.js 20 or newer** (this PC has Node 24). Check: `node --version` and `npm --version`.
2. **Git**. Check: `git --version`.
3. **Accounts** (all free):
   - npm: https://www.npmjs.com/signup
   - GitHub: https://github.com/signup
   - Vercel: https://vercel.com/signup (sign in with GitHub, the simplest)
4. The project builds and its tests pass (part F).

## B. Create the npm account

1. Go to https://www.npmjs.com/signup. Choose a **username** (it appears on the package page as the maintainer), an email and a password.
2. Open the email from npm and click the link to confirm the address. Publishing fails until the email is confirmed.
3. Turn on **two-factor authentication**: profile picture (top right) → **Account** → **Two-Factor Authentication** →
   **Enable 2FA** → choose **Authorization and publishing**. Scan the QR code with an authenticator app
   (Microsoft Authenticator, Google Authenticator...) and save the recovery codes somewhere safe.

## C. Choose and check the package name

1. The name must be lower case, without spaces, at most 214 characters, and not taken.
2. Check it: `npm view <name>`.
   - `404 Not Found` = the name is free.
   - Anything else = taken; choose another name, or publish under your scope: `@your-username/<name>`
     (scoped names are always free for you, and need `--access public` to be public).
3. Also check that the name is not too close to a well-known package (npm refuses names like `react-js` if `react` exists).
4. HarborKit: `npm view harborkit` returned 404 on 2026-12-19, so `harborkit` was used.

## D. Prepare package.json

These fields decide what people see on npm and what they get when they install. HarborKit's values are in brackets.

| Field | What it does |
|---|---|
| `name` | the package name (`harborkit`) |
| `version` | the version, `major.minor.patch` (`0.1.2`). Every publish needs a new one |
| `description` | one sentence shown in npm search results. Put the words people search for in it |
| `keywords` | list of search words. npm search uses them. HarborKit has 36 (`ui`, `ui-components`, `component-library`, `react`, `vue`, `angular`...) |
| `license` | `MIT` |
| `author` | `Franklin` |
| `homepage` | the documentation site (`https://harborkit.vercel.app`): the "Homepage" link on npm |
| `repository` | `{ "type": "git", "url": "git+https://github.com/FranklinLeo311/harborkit.git" }`: the "Repository" link on npm |
| `bugs` | `{ "url": "https://github.com/FranklinLeo311/harborkit/issues" }` |
| `files` | what goes into the package: `["dist", "README.md", "LICENSE", "CHANGELOG.md"]`. Source, tests and the site stay out |
| `exports` | the import paths people can use (`harborkit`, `harborkit/react`, `harborkit/grid`...) and which file each one loads |
| `type` | `module` (ES modules) |
| `sideEffects` | files that must not be removed by tree shaking (the ones that register the custom elements) |
| `peerDependencies` | `react` and `react-dom` (only needed by the React wrappers) |

Remove `"private": true` if it is there: npm refuses to publish a private package.

Check the file is valid: `node -e "JSON.parse(require('fs').readFileSync('package.json','utf8'))"` (no output = valid).

## E. Licence, README and changelog

1. **LICENSE**: the MIT text with your name: `Copyright (c) 2026 Franklin`. npm shows the licence from `package.json`; the file is the legal text.
2. **README.md**: this is the package page on npm and the front page on GitHub. Start with the name and one line saying what it is
   (with the search words), then badges, a link to the documentation, install commands and a small example for each framework.
3. **CHANGELOG.md**: one section per version, newest first. The documentation site shows it on its Changelog page.

## F. Build and test

Open a terminal in the project folder (`cd C:\Azure-Devops\Gridwright`), then:

| Command | What it checks | Expected |
|---|---|---|
| `npm ci` | installs exactly the versions in package-lock.json | no errors |
| `npm run build` | builds `dist/` (modules, script-tag bundles, types) | a size table |
| `npm run typecheck` | TypeScript | no output |
| `npm test` | 55 unit tests and colour contrast | `55 passed`, contrast all pass |
| `npm run check:site` | every docs example uses real tags and attributes | `0 problems` |
| `npm run test:package` | packs the package and installs it in React 18 and 19 apps | "work" for both |
| `npx playwright test` | the browser tests in Chromium, Firefox and WebKit (about 6 minutes) | all passed (2 skipped is normal) |

The first time, Playwright needs its browsers: `npx playwright install`.

## G. Look at the package before publishing

1. `npm pack --dry-run` lists every file that would be published, the size and the file count.
   Check that there is no `.env`, no `node_modules`, no test output, nothing private. (HarborKit: 90 files, about 544 kB.)
2. To try it like a user would: `npm pack` makes `harborkit-<version>.tgz`; in another folder run
   `npm install C:\Azure-Devops\Gridwright\harborkit-<version>.tgz` and use it.

## H. Sign in to npm from the command line

There are two ways. Use **one**.

### Way 1: `npm login` (simplest, when you are at the PC)

1. Open a normal **PowerShell or Command Prompt** window (not inside Claude: the browser step takes longer than Claude's command time limit).
2. Run `npm login`, press **Enter** when it shows a link, sign in on the npm page in the browser and approve.
3. Check: `npm whoami` prints your username.
4. The login is saved in `%USERPROFILE%\.npmrc`. Sign out later with `npm logout`.

### Way 2: an access token (what was used for HarborKit)

1. https://www.npmjs.com → profile picture → **Access Tokens** → **Generate New Token** → **Granular Access Token**.
2. Fill in:
   - **Token name**: `harborkit-publish`
   - **Expiration**: short, for example 7 or 30 days
   - **Bypass two-factor authentication**: tick it if you want to publish without typing a code each time
   - **Packages and scopes → Permissions**: **Read and write**; **All packages** for a new package
     (after the first publish you can limit it to `harborkit` only)
   - **Organizations**: No access
3. **Generate Token** and copy it (it starts with `npm_` and is shown only once).
4. Store it in Windows Credential Manager, never in a file or in git:
   `python C:\Azure-Devops\DataGuard\icsecrets.py set personal/npm/publish_token` and paste it at the hidden prompt.
   (Without the DataGuard tools: `cmdkey /generic:npm-token /user:npm /pass` and paste at the prompt.)
5. Check it, without saving it anywhere: in PowerShell
   ```powershell
   $t = python -c "import sys; sys.path.insert(0, r'C:\Azure-Devops\DataGuard'); from dataguard.credstore import get_secret; print(get_secret('personal/npm/publish_token'))"
   npm whoami "--//registry.npmjs.org/:_authToken=$t"
   ```
   It prints the npm username (`franklinleo311-org`).

Never paste a token into a chat, an email or a ticket. If that happens, delete it on npmjs.com (Access Tokens → the token → **Delete**) and make a new one.

## I. Publish

1. Make sure `version` in package.json is new (part N) and the build is fresh: `npm run build`.
2. Publish:
   - with Way 1: `npm publish --access public`
   - with Way 2: `npm publish --access public "--//registry.npmjs.org/:_authToken=$t"`
   - if your account asks for a 2FA code: add `--otp 123456` (the 6 digits from the authenticator app)
3. npm prints the file list and ends with `+ harborkit@<version>`.
4. **Staged publishing**: since late 2026 npm first shows a placeholder version `0.0.0-stage` for a new package
   and makes the real version visible one to two minutes later. This is normal; wait before checking.

## J. Check the published package

1. `npm view harborkit` shows the latest version, licence, homepage and repository.
   `npm view harborkit versions` lists every version.
2. Open https://www.npmjs.com/package/harborkit: README, version, links on the right, "Weekly downloads".
3. Install it in an empty folder, as a user:
   ```
   mkdir C:\Azure-Devops\HarborKit-install-check
   cd C:\Azure-Devops\HarborKit-install-check
   npm init -y
   npm install harborkit react react-dom
   node check.mjs      (checks every export file and the licence)
   node browser.cjs    (draws four components in Chromium and reports errors)
   ```
4. The script-tag version comes from a CDN within minutes: https://unpkg.com/harborkit/dist/harborkit.js

## K. Put the code on GitHub

1. **Create the repository**: https://github.com/new → name `harborkit`, **Public**, description
   "Free, fast MIT UI component library...", do **not** add a README or licence (the project already has them) → **Create repository**.
   (Done on 2026-12-19: https://github.com/FranklinLeo311/harborkit.)
2. **Keep your work email private**: GitHub shows the commit email publicly. In the project folder:
   ```
   git config user.name "Franklin"
   git config user.email "<id>+FranklinLeo311@users.noreply.github.com"
   ```
   The `<id>+...noreply` address is shown at https://github.com/settings/emails ("Keep my email addresses private").
3. **First commit** (already done):
   ```
   git init -b main
   git add -A
   git commit -m "HarborKit 0.1.0"
   git remote add origin https://github.com/FranklinLeo311/harborkit.git
   ```
   `.gitignore` keeps `node_modules`, `dist`, `site-dist`, test output, `shots`, `.env` and `*.tgz` out of git.
4. **Push**: `git push -u origin main`.
   - In a normal terminal, Git Credential Manager opens a browser window to sign in to GitHub the first time.
   - With a token instead: GitHub → Settings → Developer settings → **Personal access tokens → Fine-grained tokens** →
     the token → **Repository access**: *All repositories* (or add `harborkit`) → **Repository permissions → Contents: Read and write** → Save.
     A fine-grained token limited to "selected repositories" cannot push to a repository created after it; that is why the first push was refused (403).
5. **Topics** (search words on GitHub): repository page → gear next to **About** → Topics. HarborKit has
   ui, ui-components, component-library, web-components, react, vue, angular, svelte, design-system, data-grid, typescript, ui-kit, accessibility, dark-mode, frontend.
6. **Releases**: after each publish, `git tag v0.1.2` and `git push --tags`, then on GitHub → Releases → **Draft a new release** →
   choose the tag → paste the CHANGELOG section → Publish.

## L. Put the documentation site online (Vercel)

The site is built from `site/` into `site-dist/` by `npm run build:site`: it checks the examples, builds with Vite, then runs
`scripts/seo.mjs`, which writes a static page per component and guide, `sitemap.xml`, `robots.txt` and `404.html`.
It needs no browser, so any build server can run it.

### Option 1: Vercel builds from GitHub (best once the code is on GitHub: every push redeploys)

1. https://vercel.com → **Add New… → Project** → **Import** the `harborkit` repository.
2. Settings:
   - Framework Preset: **Other**
   - Root Directory: `./`
   - Build Command: `npm run build:site`
   - Output Directory: `site-dist`
   - Install Command: `npm ci`
   - Environment variables (optional): `HK_SITE_URL` = the site address if it is not `https://harborkit.vercel.app`;
     `HK_GOOGLE_VERIFY` and `HK_BING_VERIFY` (part M)
3. **Deploy**. The address is `https://<project name>.vercel.app`.
4. If the existing `harborkit` project (made by the upload in Option 2) is in the way: open it → Settings → **Git** → **Connect Git Repository** instead of creating a new one.

### Option 2: upload the built folder (what was used on 2026-12-19)

1. `npm run build:site`
2. Either the Vercel CLI: `npx vercel deploy site-dist --prod` (it asks you to log in the first time),
   or this PC's DeployKit script, which reads the Vercel token from Credential Manager:
   `python C:\Azure-Devops\DeployKit\deploy_vercel.py site-dist harborkit --static`
3. `site-dist/vercel.json` (copied from `site/public/vercel.json`) sets long caching for `/assets` and removes trailing slashes.

### Check

`node scripts/probe-seo.mjs https://harborkit.vercel.app` opens the main pages in a browser and prints each one's status,
heading and errors (all should be 200, a heading, 0 errors). Then open the site yourself, including on a phone.

### Your own domain (optional, helps SEO)

Buy a domain (for example `harborkit.dev`), then Vercel project → Settings → **Domains** → Add, and set the DNS records Vercel shows.
Then build with `HK_SITE_URL=https://harborkit.dev`, change `homepage` in package.json, and publish a new version.

## M. Search engines (SEO)

### What is already done

| Where | What |
|---|---|
| Docs site | One real page per component and guide (`/components/button`, `/docs/theming`...), not only `#/` links, which search engines ignore |
| Every page | Its own title ("Button component for React, Vue, Angular and HTML · HarborKit"), description, canonical link, social-share tags and picture (`og.png`), structured data (schema.org SoftwareSourceCode / TechArticle / BreadcrumbList) |
| Every page | The text in the HTML itself: intro, when to use, every example's code, the attribute table, and links to all other pages |
| Site | `sitemap.xml` (92 pages), `robots.txt`, IndexNow key file; 404 for unknown addresses |
| IndexNow | `npm run seo:submit` told Bing, Yandex, Seznam and Naver about all 92 pages (accepted 2026-12-19). Run it after each deploy |
| npm | description, 36 keywords, homepage, repository, bugs links, README with badges and links |
| GitHub | public repository, description, website link, 15 topics |

### Verification in place (2026-12-20)

- Google: the meta tag code is built into `scripts/seo.mjs` (`GOOGLE_VERIFY`) and the file `site/public/google9405c5fda357eae9.html` is on the site.
  **Never remove either one**: Google checks again from time to time and drops the site if both are gone.
- Bing: verified with the XML file `site/public/BingSiteAuth.xml` (keep it). A Bing meta code, if ever used, goes in `BING_VERIFY` in `scripts/seo.mjs`.

### What you need to do (needs your own Google and Microsoft sign-in)

1. **Google Search Console**: https://search.google.com/search-console → **Add property** → **URL prefix** → `https://harborkit.vercel.app`.
   - Verify with **HTML tag**: copy only the `content="..."` value, then build with it and redeploy:
     ```powershell
     $env:HK_GOOGLE_VERIFY = "<the value>"; npm run build:site
     python C:\Azure-Devops\DeployKit\deploy_vercel.py site-dist harborkit --static
     ```
     (With Vercel building from GitHub, add `HK_GOOGLE_VERIFY` as an environment variable in the Vercel project instead.)
     Then press **Verify**.
   - **Sitemaps** → enter `sitemap.xml` → Submit.
   - **URL inspection** → paste `https://harborkit.vercel.app/` → **Request indexing** (repeat for a few important pages).
2. **Bing Webmaster Tools**: https://www.bing.com/webmasters → sign in → **Import from Google Search Console** (easiest), or add the site and verify with `HK_BING_VERIFY` the same way. Bing also feeds DuckDuckGo and Yahoo.
3. Wait: new sites usually appear in Google within a few days to four weeks.

### Being first: what is realistic

No one can guarantee first place in Google or npm, and there is no legitimate way to pay for or force organic ranking.
- **Searching "harborkit"** (the brand): this should reach the top within days to weeks after part M.1, because the name is unique.
- **npm search "ui components"**: npm ranks by text match plus quality, popularity (downloads, dependants) and maintenance.
  Keywords and README are done; popularity only grows with real use.
- **Google "best UI component library"**: the first results are MUI, Ant Design, Chakra, shadcn and articles about them,
  backed by many years and millions of links. Getting there takes real users and links from other sites. What works:
  1. Get mentioned in lists: open pull requests to "awesome" lists (awesome-web-components, awesome-react-components, awesome-vue),
     and to "best UI libraries" articles that accept suggestions.
  2. Write articles that people search for: "HarborKit vs MUI vs Ant Design (size and speed)", "free data grid for React",
     "web components that work in React, Vue and Angular". Post them on dev.to, Medium, Hashnode, with a link to the site.
  3. Launch posts: Product Hunt, Hacker News "Show HN", Reddit (r/webdev, r/reactjs, r/javascript, r/vuejs, r/angular), following each forum's rules.
  4. Answer real Stack Overflow / GitHub questions where HarborKit solves the problem (say that you made it).
  5. Show it working: examples on StackBlitz or CodeSandbox, a short video, screenshots in the README.
  6. Keep releasing: regular versions, answered issues and a changelog raise npm's "maintenance" score and GitHub stars.
  7. A short own domain (part L) and links from your GitHub profile README and portfolio.

## N. Release a new version

Versions follow semantic versioning: `major.minor.patch`.
- **patch** (0.1.2 → 0.1.3): fixes only
- **minor** (0.1.3 → 0.2.0): new features, nothing breaks
- **major** (0.x → 1.0.0, 1.x → 2.0.0): changes that break existing code

Steps:

1. Make the change, then add a section at the top of `CHANGELOG.md`.
2. `npm version patch --no-git-tag-version` (or `minor` / `major`) changes the version in package.json and package-lock.json.
3. Part F (build and all tests) and part G (`npm pack --dry-run`).
4. Part I (`npm publish --access public ...`), then part J (check).
5. `npm run build:site`, deploy the site (part L), `npm run seo:submit`.
6. `git add -A`, `git commit -m "HarborKit <version>"`, `git tag v<version>`, `git push`, `git push --tags`, GitHub release (part K.6).
7. Update the Environment Register (`C:\Azure-Devops\Environment-Register`, skill `environment-register`).

## O. Fix a mistake after publishing

A published version can never be changed or reused. Instead:

| Problem | What to do |
|---|---|
| A bug or a missing file | publish a new patch version (this is what 0.1.2 did: the 0.1.1 keyword list was cut short) |
| A version must not be used | `npm deprecate harborkit@0.1.1 "Use 0.1.2 or later"` (people still can, but get the warning) |
| Point `latest` back to an older version | `npm dist-tag add harborkit@0.1.0 latest` |
| A beta for testers only | `npm version prerelease --preid beta` then `npm publish --tag beta`; users install `harborkit@beta` |
| Remove a version | `npm unpublish harborkit@0.1.1`, only within 72 hours and if nothing depends on it; the number can never be used again |
| A secret was published | delete or rotate the secret at once (assume it is copied), then publish a clean version and deprecate the bad one |

## P. Errors and what they mean

| Message | Meaning | Fix |
|---|---|---|
| `ENEEDAUTH` / `need auth` | not signed in | part H |
| `npm login` stops at `Username:` | the browser step ran in a window without a keyboard prompt, or timed out | run `npm login` in a normal terminal |
| `E403 ... You do not have permission to publish` | the name belongs to someone else, or is too close to another name | another name or `@your-username/<name>` |
| `E403 ... cannot publish over the previously published versions` | the version already exists | `npm version patch` |
| `EOTP` / `one-time password` | 2FA code needed | add `--otp <6 digits>` |
| `E402 Payment Required` | a scoped package published without `--access public` | add `--access public` |
| `0.0.0-stage` is the latest version | npm's staged publishing is still processing | wait 1-2 minutes |
| `git push` → 403 | the GitHub token does not cover this repository | part K.4 |
| Vercel page shows only the home page for `/components/x` | the site was built without `scripts/seo.mjs` | `npm run build:site` (it runs it), deploy again |

## Q. Checklist for every release

- [ ] Change made, CHANGELOG section written
- [ ] `npm version patch|minor|major --no-git-tag-version`
- [ ] `npm run build`, `npm run typecheck`, `npm test`, `npm run check:site`, `npm run test:package`, `npx playwright test`
- [ ] `npm pack --dry-run` file list looks right
- [ ] `npm publish --access public` (token or login), `npm view harborkit version` shows it
- [ ] Clean install check in `C:\Azure-Devops\HarborKit-install-check`
- [ ] `npm run build:site`, site deployed, `node scripts/probe-seo.mjs https://harborkit.vercel.app`, `npm run seo:submit`
- [ ] Commit, tag, push, GitHub release
- [ ] Environment Register updated
- [ ] Old tokens deleted on npmjs.com
