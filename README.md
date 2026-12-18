# Checkout Delivery Kit

Does a customer still get their download if they close the tab after paying?

Six small tests check for missing files, duplicate deliveries and access granted too early. Run them offline with Node.js. The examples use fictional orders and have no external dependencies.

[Try the browser demo](https://kit.beldenlane.com/) · [Connect a local fixture](ADAPTER.md) · [Review template](HANDOFF.md)

## Reproduce the closed-tab bug

Download and extract the project or [clone the repository](https://github.com/ChrisCoder9000/checkout-delivery-kit). In the directory containing `run.mjs`, use Node.js 18.3 or later to compare two example shops.

```sh
node run.mjs --compare --case closed
```

The relevant output is shown below.

```text
Checkout Delivery Kit  /  Browser-only example
0 of 1 passed  ·  1 failed  ·  0 errors

[FAIL] Tab closed after payment
  Payment confirmed without a return visit — expected 1 job · available, saw 0 jobs · locked

Checkout Delivery Kit  /  Recovered example
1 of 1 passed  ·  0 failed  ·  0 errors

[PASS] Tab closed after payment
```

The first shop waits for the receipt page to issue the file. The second shop grants access after a confirmed payment and records one delivery job per order. See [both implementations](example.mjs).

## Run the whole suite

```sh
node run.mjs --compare
```

| Case | What happens | Browser only | With recovery |
| --- | --- | --- | --- |
| `closed` | Buyer leaves before the receipt page opens | Fail | Pass |
| `normal` | Receipt opens and payment is confirmed | Pass | Pass |
| `cancel` | Buyer cancels and returns to the shop | Pass | Pass |
| `delayed` | Payment clears after a pending receipt | Fail | Pass |
| `retry` | Confirmation repeats and the receipt reloads | Fail | Pass |
| `race` | Two confirmations arrive together for one order | Fail | Pass |

A fresh unpaid order starts every case. The runner checks the cumulative number of delivery jobs and whether the buyer can get the file at each checkpoint. The two example shops pass **2 of 6** and **6 of 6** respectively. Your own shop is covered only after you connect a test fixture.

## Try a local shop adapter

```sh
node run.mjs --adapter ./shop-adapter.mjs --out sample-shop
```

This command runs the [included in-memory shop](shop-adapter.mjs). Open `sample-shop/custom.html` in a browser or inspect `sample-shop/custom.json`. Choose a fresh directory for each report. Without `--out`, the runner only prints results.

To check your application, copy [adapter.mjs](adapter.mjs) and implement three methods in a disposable local environment.

- `send(event)` forwards a synthetic payment event or receipt visit to your local handler.
- `read()` observes the total jobs created and actual download access for that buyer.
- `close()` removes only this test order and its fixtures.

[The adapter guide](ADAPTER.md) covers the event contract, concurrent delivery and bounded waits. A custom adapter executes local JavaScript with your permissions. Inspect it before using it. Keep live credentials, real payments, customer data and outbound messages out of the test.

## Tests and exit codes

```sh
node --test test.mjs
node run.mjs --help
```

| Exit | Meaning |
| --- | --- |
| 0 | All chosen cases passed, or the comparison completed with only expected browser-example failures |
| 1 | At least one assertion failed |
| 2 | A fixture, argument or output error prevented a reliable result |

The reports omit raw events, order identifiers and adapter error messages. Custom adapters remain responsible for their own logs.

## Scope

The local examples assume verified payment signals and simulate access in memory. They cannot establish that a payment provider, email delivery, download permissions, generated files or restart recovery work in production. The race case runs concurrent JavaScript calls and cannot cover every possible database interleaving.

For help checking a specific test checkout, [request a human delivery review](https://checkout.beldenlane.com/). The review is optional. All six tests run locally without an account or payment.

## License

[MIT](LICENSE) · Copyright © 2026 Christian Alexander Nonis.
