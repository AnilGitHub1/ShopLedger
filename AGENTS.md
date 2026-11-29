# Repository Guidelines

## Project Structure

- `server.js` configures Express, serves `public/`, mounts the four routers under `/api`, and serves printable invoices at `/orders/:id/invoice`.
- `routes/` handles HTTP requests. `lib/` contains pricing, GST, coupons, inventory, orders, Khata, invoices, reports, date handling, and persistence.
- `public/index.html`, `public/js/app.js`, and `public/css/style.css` make up the browser UI. `config.js` holds shop settings, tax rates, and coupon rules. `data/db.json` holds mutable application data.

## Local Development

- `npm install` installs the dependencies declared in `package.json`.
- `npm start` runs `node server.js`. Open `http://localhost:3000` or set `PORT` to use another port.
- `npm test` runs a placeholder that exits with an error. The repository has no separate build step, test framework, coverage target, or configured linter.

## Coding Style

Use two-space indentation, single-quoted JavaScript strings, and camelCase names such as `computeTotals`. Match the surrounding CommonJS style with `require()` and `exports`. Keep HTTP handling in `routes/` and reuse the business rules in `lib/`.

## Verification and Data Handling

Use a disposable copy of `data/db.json` for write-path checks. Order placement, cancellation, and Khata settlements rewrite the file. Keep local transaction data and customer details out of commits.

For pricing changes, compare the cart preview, saved order, and printable invoice on the same inputs. Check a mixed-HSN cart, a coupon minimum or cap, and rounding to two decimal places. Checkout uses `lib/pricing.js`, while the printable invoice recalculates figures in `lib/invoice.js`. For inventory or Khata changes, inspect the saved stock and customer balance after placement and cancellation.

## Commits and Pull Requests

Follow the history's short, descriptive, lowercase commit subjects, such as `express routes for products and orders`. In pull requests, describe the behavior change, link the relevant issue if one exists, and list the verification performed. Include a screenshot for browser or printable invoice layout changes.
