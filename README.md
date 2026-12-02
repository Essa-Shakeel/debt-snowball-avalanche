# Debt Snowball vs Avalanche

Compare snowball, avalanche and your own order: payoff date, total interest, month by month.

**Live demo: [essa-shakeel.github.io/debt-snowball-avalanche/](https://essa-shakeel.github.io/debt-snowball-avalanche/)**

[![Debt Snowball vs Avalanche screenshot](assets/preview.png)](https://essa-shakeel.github.io/debt-snowball-avalanche/)

[![tests](https://github.com/Essa-Shakeel/debt-snowball-avalanche/actions/workflows/test.yml/badge.svg)](https://github.com/Essa-Shakeel/debt-snowball-avalanche/actions/workflows/test.yml) ![license: MIT](https://img.shields.io/badge/license-MIT-blue) ![dependencies: 0](https://img.shields.io/badge/dependencies-0-brightgreen)

Tool #13 of **[Finance 100](https://github.com/Essa-Shakeel/finance-100)**: 100 free, open-source money tools by [Essa Shakeel](https://www.essashakeel.com). Category: Debt.

## Features

- Compares snowball, avalanche and a custom payoff order side by side
- Shows debt-free date, total interest and total paid for each order
- Simulates month by month with freed minimums rolling over to the next debt
- Warns when a minimum never covers the monthly interest
- Chart of total balance owed by month, and your list saved in the browser

## How it works

Each month, interest is `balance x APR / 12` on every open debt. Minimums are paid first, then the extra amount plus freed minimums go to the first debt in the chosen order. Snowball sorts by smallest balance, avalanche by highest APR. The simulation stops at 600 months.

The full method, assumptions and limits are on the page under **How it works**.

## Run it locally

No build step and no dependencies. It is plain HTML, CSS and JavaScript modules.

```bash
git clone https://github.com/Essa-Shakeel/debt-snowball-avalanche.git
cd debt-snowball-avalanche
npx serve .            # or: python -m http.server 8000
```

Then open the URL it prints. Browsers block JavaScript modules on `file://`, so you need a local server rather than double-clicking `index.html`.

## Tests

```bash
node --test "test/*.test.mjs"
```

All the math lives in `js/calc.js` as pure functions with unit tests in `test/`. `js/app.js` connects them to the page, and GitHub Actions runs the tests on every push.

```
index.html        page and inputs
js/calc.js        the finance math (pure, tested)
js/app.js         UI wiring
js/fin.js         shared finance helpers (PMT, NPV, IRR, ...)
js/ui.js          formatting, forms, CSV, local storage
js/chart.js       tiny canvas charts, no libraries
test/             node:test unit tests
```

## Privacy

Everything runs in your browser. No accounts, no tracking, no server: nothing you type leaves your device.

## Disclaimer

This is an educational tool, not financial, tax, legal or investment advice. Check the results against official sources or a qualified professional before you make decisions.

## Contributing

Issues and pull requests are welcome. Keep the zero-dependency approach and add a test for any change to `js/calc.js`.

## License

[MIT](LICENSE) © 2026 [Essa Shakeel](https://www.essashakeel.com)
