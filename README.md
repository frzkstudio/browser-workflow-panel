# Playwright Checkout Lab

An end-to-end test suite for a local ticket reservation app. It exercises promotions, limited inventory, and interrupted checkout confirmations. The project is a new, self-contained portfolio demo based on browser automation skills such as headless execution, DOM checks, and screenshots.

![A Playwright capture of a successful reservation](docs/reservation.png)

[View the second buyer's sold-out screen](docs/sold-out.png) · [View the expired-promotion screen](docs/expired-promo.png)

## What the tests cover

| Scenario | Expected result |
| --- | --- |
| Apply a 20% promo | The page and server receipt agree on Rp200,000. |
| Promo expires before submission | The quote returns to Rp250,000 and waits for the customer to confirm. |
| Confirmation is interrupted | Retrying retrieves the same receipt. The inventory is decremented once. |
| Two contexts try the last ticket | One receives a receipt. The other sees a sold-out message. |
| Sold out on a phone viewport | The reserve button stays disabled and the page fits the screen. |

## Run the lab

Use Node.js 22 or later.

```sh
npm ci
npx playwright install chromium
npm test
```

`npm start` serves the local lab at `http://127.0.0.1:4173` for manual exploration. The automated tests start their own local server, use isolated browser contexts, verify the visible page and server state, and save screenshots in `artifacts/`.

The event, prices, checkout responses, and inventory are test fixtures. Reservations live in memory until the process stops. There is no payment provider or external store integration.
