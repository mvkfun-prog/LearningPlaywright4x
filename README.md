# Learning Playwright 4x

Hands-on Playwright examples in TypeScript, built step by step while learning the framework. The lesson folders in [tests/](tests/) cover test basics, annotations, code generation, browser contexts, navigation, locators, session storage, custom reporting, handling multiple elements, and web tables.

## Setup

Requires Node.js 20 or newer.

```bash
git clone https://github.com/mvkfun-prog/LearningPlaywright4x.git
cd LearningPlaywright4x
npm install
npx playwright install
```

Optional, only for the session storage lesson (16): create a `.env` file with your own VWO login. `.env` is git-ignored.

```
VWO_USER=you@example.com
VWO_PASS=your-password
```

## Project Structure

```
LearningPlaywright4x/
├── tests/
│   ├── example.spec.ts
│   ├── 01_Playwright_Basic/
│   │   ├── 01_example.spec.ts
│   │   ├── 02_multiple_context.ts
│   │   ├── 03_normal_pw.ts
│   │   └── 04_tta-verify.spec.ts
│   ├── 02_Test_Annotations/
│   │   ├── 06_TTA_Annotations.spec.ts
│   │   └── 07_TTA_Describe.spec.ts
│   ├── 03_Playwright_Codegen/
│   │   └── 05_TTA_Cart_Codegen.spec.ts
│   ├── 04_BCP_Browser_BrowserContext_Page/
│   │   ├── 08_BCP_Example.spec.ts
│   │   └── 09_TC_TTA_Cart_FullHD_iPhone.spec.ts
│   ├── 05_Locator_Commands/
│   │   ├── 10_TC_Navigation.spec.ts
│   │   ├── 11_Project_VWO.spec.ts
│   │   ├── 12_Project2_VWO_Freetrial.spec.ts
│   │   ├── Project_login.spec.ts
│   │   └── xpath_practice.png
│   ├── 06_Playwright_Locators/
│   │   ├── 13_PW_Locators_Wingify.spec.ts
│   │   ├── 14_PW_Locators_CURA.spec.ts
│   │   └── 15_TTA_Cart.login.spec.ts
│   ├── 07_Session_Storage/
│   │   ├── SessionStorage.ts            # logs in once and saves user-session.json
│   │   └── 16_TestWingifyDashboard.spec.ts
│   ├── 08_CustomReporter/
│   │   ├── 17_TTACart_CurtomReporter.spec.ts
│   │   └── 17_TTACart_CurtomReporter.ts
│   ├── 09_Multiple_Element_Filter/
│   │   ├── 18_ME.spec.ts
│   │   ├── 19_ME_Footer.spec.ts
│   │   └── 20_ME_Filter.spec.ts
│   └── 10_Webtables/
│       ├── 21_WT.spec.ts
│       └── 22_WT_PW_Filter.spec.ts
├── utils/
│   ├── CustomTTAReporter.ts           # HTML report reporter (active)
│   └── CustomReporter.ts              # simple console-only reporter
├── playwright.config.ts              # Chromium project, Allure + TTA HTML reporters
├── tsconfig.json
├── .github/workflows/playwright.yml   # Tests on push / pull request
└── package.json
```

## Core Concept: Browser -> Context -> Page

```
Browser            (one launched Chromium / Firefox / WebKit process)
 └── BrowserContext  (an isolated, incognito-like session: own cookies, storage, cache)
      └── Page         (a single tab inside that context)
```

- **Browser**: expensive to start, so launch once and reuse.
- **BrowserContext**: cheap and fully isolated. Use one per user or per test.
- **Page**: the tab you drive (`goto`, `click`, `fill`, ...).

When you use `@playwright/test`, the runner shares a browser within each worker and gives each test a fresh context and page through fixtures. In library mode (plain `playwright`) you create and close all three yourself.

---

## Examples

### 01. First test with the Playwright Test runner

File: [tests/01_Playwright_Basic/01_example.spec.ts](tests/01_Playwright_Basic/01_example.spec.ts)

```ts
import { test, expect } from '@playwright/test';

test('has title', async ({ page }) => {
  // Browser, Context -> page
  await page.goto('https://playwright.dev/');
  await expect(page).toHaveTitle(/Playwright/);
});
```

What you learn:
- `test()` defines a test, `expect()` makes assertions.
- `{ page }` is a built-in fixture: a ready page in a fresh context.
- `toHaveTitle()` is a web-first assertion, it auto-retries until the title matches or the timeout is hit.

Run it:
```bash
npx playwright test tests/01_Playwright_Basic/01_example.spec.ts
```

### 02. Multiple browser contexts (two users, one browser)

File: [tests/01_Playwright_Basic/02_multiple_context.ts](tests/01_Playwright_Basic/02_multiple_context.ts)

```ts
import { chromium } from "playwright";

async function multiUserTest() {
    let browser = await chromium.launch({ headless: false });

    // Admin
    let adminContext = await browser.newContext();
    let adminPage = await adminContext.newPage();
    await adminPage.goto("https://app.vwo.com/login");

    // Viewer
    let viewerContext = await browser.newContext();
    let viewerPage = await viewerContext.newPage();
    await viewerPage.goto("https://app.vwo.com/login");

    await adminContext.close();
    await viewerContext.close();
    await browser.close();
}
multiUserTest();
```

What you learn:
- One browser can host many contexts, each with its own cookies and storage.
- Ideal for multi-role scenarios (admin + viewer, buyer + seller, chat between two users) without launching two browsers.
- `headless: false` opens a visible browser window.

Run it:
```bash
npx tsx tests/01_Playwright_Basic/02_multiple_context.ts
```

### 03. Plain Playwright library (manual lifecycle)

File: [tests/01_Playwright_Basic/03_normal_pw.ts](tests/01_Playwright_Basic/03_normal_pw.ts)

```ts
import { chromium, Browser, BrowserContext, Page } from "playwright";

async function run() {
    let browser: Browser = await chromium.launch({ headless: false });
    let context: BrowserContext = await browser.newContext();
    let page = await context.newPage();

    await page.goto("https://example.com");
    console.log("Title:", await page.title());

    // Cleanup, reverse order
    await page.close();
    await context.close();
    await browser.close();
}

run();
// Output -> Title: Example Domain
```

What you learn:
- Using Playwright as a library, without the test runner.
- The types `Browser`, `BrowserContext`, `Page`.
- Clean up in reverse order: page, then context, then browser.

Run it:
```bash
npx tsx tests/01_Playwright_Basic/03_normal_pw.ts
```

### 04. Verify a live site (The Testing Academy)

File: [tests/01_Playwright_Basic/04_tta-verify.spec.ts](tests/01_Playwright_Basic/04_tta-verify.spec.ts)

```ts
import { test, expect } from '@playwright/test'

test('Verify the TheTestingAcademy works', async ({ page }) => {
    await page.goto("https://sdet.live");
});
```

What you learn:
- The smallest possible test: navigate and pass if the page loads.
- Next step: add assertions such as `await expect(page).toHaveTitle(/.../)`.

Run it:
```bash
npx playwright test tests/01_Playwright_Basic/04_tta-verify.spec.ts
```

---

### 05. Generate a cart login test

File: [05_TTA_Cart_Codegen.spec.ts](tests/03_Playwright_Codegen/05_TTA_Cart_Codegen.spec.ts)

The recorded flow opens the TTA cart, fills the username and password fields, submits the login form, and checks the error message for invalid credentials. It demonstrates `locator()`, `click()`, `fill()`, and `toContainText()`.

```bash
npx playwright codegen https://app.thetestingacademy.com/playwright/ttacart/
npx playwright test tests/03_Playwright_Codegen/05_TTA_Cart_Codegen.spec.ts
```

### 06-07. Annotations and grouped tests

Files: [06_TTA_Annotations.spec.ts](tests/02_Test_Annotations/06_TTA_Annotations.spec.ts) and [07_TTA_Describe.spec.ts](tests/02_Test_Annotations/07_TTA_Describe.spec.ts).

- `test.skip()` skips a test; `test.fixme()` marks work that still needs fixing.
- `test.fail()` marks an expected failure. The lesson deliberately compares `90` with `100` to demonstrate it.
- `test.slow()` increases the test's timeout.
- `test.describe()` groups related scenarios.
- `test.only()` focuses a test during local development. The example is commented out because CI rejects focused tests through `forbidOnly`.

```bash
npx playwright test tests/02_Test_Annotations/
```

### 08-09. Browser, context, and page settings

Files: [08_BCP_Example.spec.ts](tests/04_BCP_Browser_BrowserContext_Page/08_BCP_Example.spec.ts) and [09_TC_TTA_Cart_FullHD_iPhone.spec.ts](tests/04_BCP_Browser_BrowserContext_Page/09_TC_TTA_Cart_FullHD_iPhone.spec.ts).

The first file defines a manual browser/context/page lifecycle function; it does not call the function or register a test. The second contains runnable tests that create contexts with a Full HD viewport, French locale, Paris timezone and geolocation, or a mobile viewport with touch support and a custom user agent. Each test closes its manually created context.

```bash
npx playwright test tests/04_BCP_Browser_BrowserContext_Page/09_TC_TTA_Cart_FullHD_iPhone.spec.ts
```

### 10. Navigation options

File: [10_TC_Navigation.spec.ts](tests/05_Locator_Commands/10_TC_Navigation.spec.ts)

This lesson calls `page.goto()` with a 4.5-second timeout, `waitUntil: 'load'`, and a `referer` header. It opens the TTA multiple-element filter practice page.

```bash
npx playwright test tests/05_Locator_Commands/10_TC_Navigation.spec.ts
```

### 11-12, Project login. Locate elements with CSS and XPath

Files: [11_Project_VWO.spec.ts](tests/05_Locator_Commands/11_Project_VWO.spec.ts), [12_Project2_VWO_Freetrial.spec.ts](tests/05_Locator_Commands/12_Project2_VWO_Freetrial.spec.ts) and [Project_login.spec.ts](tests/05_Locator_Commands/Project_login.spec.ts).

- **11:** logs in to the Wingify (VWO) app with wrong credentials using CSS id selectors (`#login-username`), then reads the error message.
- **12:** fills the Wingify free-trial form with an invalid email using XPath (`//input[@id='...']`, `contains(@class, ...)`) and attribute selectors (`[data-qa='...']`), then checks the error text.
- **Project_login:** opens the CURA Healthcare demo and clicks **Make Appointment**.
- `xpath_practice.png` is a reference image for XPath syntax.

```bash
npx playwright test tests/05_Locator_Commands/
```

### 13-15. Playwright's recommended locators

Files: [13_PW_Locators_Wingify.spec.ts](tests/06_Playwright_Locators/13_PW_Locators_Wingify.spec.ts), [14_PW_Locators_CURA.spec.ts](tests/06_Playwright_Locators/14_PW_Locators_CURA.spec.ts) and [15_TTA_Cart.login.spec.ts](tests/06_Playwright_Locators/15_TTA_Cart.login.spec.ts).

These use user-facing locators instead of CSS or XPath:

| Locator | Example |
|---|---|
| `getByRole` | `page.getByRole('button', { name: 'Login' })` |
| `getByLabel` | `page.getByLabel('Username')` |
| `getByPlaceholder` | `page.getByPlaceholder('Username', { exact: true })` |

- **14:** logs in to the CURA demo with its public demo credentials and checks that the **Make Appointment** heading appears.
- **15:** logs in to the TTA cart as `locked_out_user` and verifies the "locked out" alert.

```bash
npx playwright test tests/06_Playwright_Locators/
```

### 16. Reuse a logged-in session (storage state)

Files: [SessionStorage.ts](tests/07_Session_Storage/SessionStorage.ts) and [16_TestWingifyDashboard.spec.ts](tests/07_Session_Storage/16_TestWingifyDashboard.spec.ts).

1. `SessionStorage.ts` logs in once with `VWO_USER` / `VWO_PASS` from `.env`, then saves cookies and local storage with `context.storageState({ path: './user-session.json' })`.
2. The spec loads that file with `test.use({ storageState })` and opens dashboard pages directly, with no login step.

`user-session.json` contains your login session, so it is git-ignored. If it doesn't exist, the tests are skipped.

```bash
npm run session:save
npx playwright test tests/07_Session_Storage/
```

### 17. Steps and screenshots for the custom report

File: [17_TTACart_CurtomReporter.spec.ts](tests/08_CustomReporter/17_TTACart_CurtomReporter.spec.ts)

Wraps each action in `test.step()` and attaches a screenshot to every step with `step.attach()`. The [custom HTML report](#reports) then shows each step with its own screenshot.

```bash
npx playwright test tests/08_CustomReporter/
```

### 18-20. Handle multiple elements

Files: [18_ME.spec.ts](tests/09_Multiple_Element_Filter/18_ME.spec.ts), [19_ME_Footer.spec.ts](tests/09_Multiple_Element_Filter/19_ME_Footer.spec.ts) and [20_ME_Filter.spec.ts](tests/09_Multiple_Element_Filter/20_ME_Filter.spec.ts).

- `locator.allInnerTexts()` returns the text of every match as a `string[]`.
- `locator.all()` returns a `Locator[]` you can loop over, for example to read each link's `href`.
- `locator.filter({ hasText: '...' })` narrows a list of matches down to the one you want.

```bash
npx playwright test tests/09_Multiple_Element_Filter/
```

### 21-22. Web tables

Files: [21_WT.spec.ts](tests/10_Webtables/21_WT.spec.ts) and [22_WT_PW_Filter.spec.ts](tests/10_Webtables/22_WT_PW_Filter.spec.ts).

Both find which country "Helen Bennett" is in, two different ways:

- **21:** builds an XPath for every cell (`//table[@id='customers']/tbody/tr[i]/td[j]`), loops over rows and columns, then reads the next cell with `following-sibling::td`.
- **22:** does it in two lines: `page.locator('#customers tr').filter({ hasText: 'Helen Bennett' })`, then `.locator('td').nth(2)`, and asserts `toHaveText('UK')`.

```bash
npx playwright test tests/10_Webtables/
```

## Test Runner vs Library Mode

| | `@playwright/test` (01, 04-07, 09-22) | `playwright` library (02, 03, 08, SessionStorage) |
|---|---|---|
| File naming | `*.spec.ts` | any `.ts` |
| Browser / context / page | created for you (fixtures) | you create and close them |
| Assertions | built-in `expect` with auto-retry | none, add your own |
| Reports, retries, parallel | yes | no |
| Run with | `npx playwright test` | `npx tsx <file>` |

## Configuration Highlights

From [playwright.config.ts](playwright.config.ts):

- `testDir: './tests'`: where tests live.
- `fullyParallel: true`: tests run in parallel.
- `forbidOnly: !!process.env.CI`: CI rejects accidental `test.only()` calls.
- `retries`: 2 on CI, 0 locally.
- `reporter`: [Allure](#allure-report) and the [custom TTA HTML reporter](#custom-tta-html-report). When you run with `--list`, it switches to the plain `list` reporter.
- `trace: 'on-first-retry'`: records a trace when a test is retried.
- `screenshot: 'on'` and `video: 'on'`: every test records a screenshot and a video, which appear in the reports.
- `projects`: only Chromium is enabled. Firefox, WebKit, and the mobile and branded-browser projects are commented out.

## Reports

### Custom TTA HTML report

[utils/CustomTTAReporter.ts](utils/CustomTTAReporter.ts) is adapted from the reporter in [PramodDutta/AdvancePlaywrightFramework2x](https://github.com/PramodDutta/AdvancePlaywrightFramework2x/blob/main/src/utils/CustomReporter.ts). The original's AI features (AI Verdict, AI Data and Self-Heal tabs) need AI agent code this project doesn't have, so they were removed. The Flaky tab still works: it compares each run with the previous one, without the AI summary.

During a run it prints a step-by-step summary in the terminal. At the end it prints a link:

```
✅ Report generated: tta-report/report_20261214_214004.html
🔗 Open: file:///C:/.../tta-report/report_20261214_214004.html
```

| Output | What it is |
|---|---|
| `tta-report/report_<date_time>.html` | the report for one run, with filters, steps, screenshots and videos. It refreshes every 5 seconds while tests are running. |
| `tta-report/index.html` | always opens the latest report (`start tta-report/index.html` on Windows) |
| `tta-report/history.html` | list of every past run |
| `reports/runs/run-<date_time>.json` | each test's status for that run, used by the Flaky tab |

Both folders grow with every run and are git-ignored. Delete them when they get large.

[utils/CustomReporter.ts](utils/CustomReporter.ts) is a smaller reporter that only prints results to the terminal. To use it instead, change the reporter path in `playwright.config.ts`.

### Allure report

`allure-playwright` writes raw results to `allure-results/`. Building the report needs Java installed:

```bash
npx allure serve allure-results
```

## Running a Single File on Windows

Playwright treats the file argument as a regular expression, not as a path. In PowerShell, Tab completion fills in backslashes (`.\tests\06_...`), and in a regex `\t` means a tab character. The pattern then matches nothing, and you get **0 tests** with no clear error. Use forward slashes, or just part of the file name:

```powershell
npx playwright test tests/06_Playwright_Locators/14_PW_Locators_CURA.spec.ts
npx playwright test 14_PW_Locators_CURA
```

## Useful Commands

```bash
npx playwright test                  # run all spec files
npx playwright test --list           # list discovered tests
CI=1 npx playwright test --list       # check discovery and reject focused tests
npx playwright test --headed         # run with a visible browser
npx playwright test --ui             # interactive UI mode
npx playwright test --debug          # step through with the inspector
start tta-report/index.html          # open the latest TTA report (Windows)
npx allure serve allure-results      # open the Allure report
npm run session:save                 # save a logged-in VWO session (lesson 16)
npx playwright codegen https://sdet.live   # record actions into code
```

## CI

[.github/workflows/playwright.yml](.github/workflows/playwright.yml) runs the suite on every push and pull request to `main` / `master`. It installs dependencies and Playwright browsers, runs `npx playwright test`, and uploads the `tta-report/` folder as a build artifact. The session storage tests are skipped in CI because `user-session.json` isn't there.

The browser examples visit public practice sites and require internet access. The annotation lessons include intentional skips and an expected failure, so those outcomes are part of the examples.
