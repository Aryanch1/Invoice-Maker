# Invoice Maker

A clean, free invoice builder for freelancers and small shops, built with
React and TypeScript. Create an invoice, watch the totals update live, save
it in your browser, and print it as a tidy document. No account, no server,
no data ever leaves your machine.

## Who it helps

- Freelancers who bill clients per project or per hour
- Small shops and solo traders who need a proper looking invoice fast
- Anyone who is tired of fighting a spreadsheet to add tax and a discount

## Features

- Your business details (name, address, email) and client details
- Invoice number, issue date, and due date
- Line items with description, quantity, and rate; add and remove rows freely
- Per invoice tax percentage and a flat discount
- Live computed subtotal, tax, discount, and grand total, always rounded
  correctly to 2 decimals
- Currency choice (USD, EUR, GBP, INR, CAD, AUD, JPY)
- Save invoices in the browser (localStorage), reopen them later, delete them
- Print button with a dedicated print stylesheet: the printed page is just
  the invoice document, with every editing control hidden

## Run it

You need Node.js 18 or newer.

```bash
npm install
npm run dev      # start the dev server, then open the printed URL
```

Other commands:

```bash
npm run build    # type-check and build for production into dist/
npm run preview  # serve the production build locally
npm test         # run the unit tests
```

## How to use it

1. **Your business** — type your business name, address, and email. They
   appear at the top of the invoice.
2. **Client** — type who you are billing.
3. **Invoice details** — set the invoice number, currency, issue date, and
   due date.
4. **Line items** — one row per thing you are charging for: a description,
   a quantity, and a rate. The amount for each row is computed for you.
   Use **Add item** for more rows and **Remove** to drop a row.
5. **Adjustments** — enter a tax percentage and, if you are giving one, a
   flat discount amount. Add notes such as payment terms or bank details.
6. **Check the preview** — the document on the right (or below, on a small
   screen) is exactly what prints.
7. **Save invoice** — stores the invoice in your browser. Saved invoices are
   listed at the bottom of the editor; click one to reopen it, or delete it.
8. **Print** — prints the clean invoice document, ready to hand over or
   save as a PDF from the print dialog.

## How it works

### Library first design

All money math lives in one pure TypeScript module, `src/lib/invoice.ts`.
It has no React imports and touches no DOM, so it can be tested on its own:

- `addItem`, `removeItem`, `updateItem` return a new invoice object instead
  of mutating the old one, which keeps React state updates predictable.
- `lineTotal` computes quantity × rate for one row, rounded to 2 decimals.
- `computeTotals` builds the subtotal from the line totals, applies the tax
  percentage, subtracts the flat discount, and never lets the total go
  below zero.
- `round2` rounds half up to 2 decimals and corrects floating point drift,
  so 0.1 + 0.2 comes out as exactly 0.30.
- `formatMoney` renders an amount with `Intl.NumberFormat` for a given
  currency code, e.g. `formatMoney(1234.5, "USD")` gives `$1,234.50`.

Components never add numbers themselves. The editor and the preview both
call `computeTotals` and render what it returns, so the screen, the saved
list, and the printed page can never disagree.

### State and storage

The invoice being edited is a single `InvoiceData` object in React state.
Every keystroke produces a new object through the library helpers, and the
preview re-renders from it. Saved invoices are kept as a JSON array in
`localStorage` under the key `invoice-maker:invoices`; saving an invoice
with the same id replaces the older copy. Because everything is local,
the app works fully offline and nothing is uploaded anywhere.

### Print stylesheet

`src/index.css` ends with a `@media print` block. Screen-only elements
(the top bar and the whole editor column) carry the `screen-only` class
and are hidden when printing; the invoice document loses its border and
shadow and prints at the page margins set by `@page`. What you see in the
preview is what lands on paper.

## Tests

The library is covered by Vitest unit tests in `src/lib/invoice.test.ts`:
totals for single, multiple, and empty invoices, tax alone, discount alone,
tax and discount together, fractional tax rates, rounding edge cases
(0.1 + 0.2 drift, 3 × 33.33, half-up rounding), quantity zero lines, a
discount larger than the bill, the immutability of add/remove/update, and
money formatting for several currencies.

Run them with:

```bash
npm test
```

Current result:

```
 Test Files  1 passed (1)
      Tests  20 passed (20)
```

## Project structure

```
invoice-maker-ts/
  index.html              Page shell, title "Invoice Maker"
  src/
    main.tsx              React entry point
    App.tsx               Editor, live preview, saved invoice list
    index.css             All styling, including the print stylesheet
    lib/
      invoice.ts          Pure library: types, totals, rounding, formatting
      invoice.test.ts     Vitest unit tests for the library
  LICENSE                 MIT
  README.md
```

## License

MIT. Copyright (c) 2026 Aryanmouli Cherupalli.
