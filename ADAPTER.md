# Adapter guide

An adapter connects the runner to your own checkout test helpers. The kit includes a runnable in-memory shop fixture, a blank adapter and two comparison examples.

## Keep the test isolated

Use a disposable local data store, synthetic files and a local fake payment handler. Disable outbound mail, real jobs, charge requests and external calls. Reject an unknown environment before creating data. The runner cannot enforce isolation inside your own code.

Copy adapter.mjs into your test project. Give the copy a descriptive name. Load it with the --adapter option. This is a path to code that you trust and control. No URL, secret key or personal information is required.

## Contract

The default export is an async factory receiving one frozen order.

    export default async function createOrder(order) {
      // Create one isolated unpaid order with order.id, sku, cents and currency.
      return {
        async send(event) { /* call your local test handler */ },
        async read() { /* return {jobs, available} */ },
        async close() { /* dispose of this order */ }
      }
    }

The id is newly generated each time. The example SKU is sample-pdf. The price is 1900 minor units in EUR. The same order object is available to every method in its case. Do not mix test orders. If setup fails before the factory returns, clean up anything created before rejecting.

## Map the events

- **confirmed** has a synthetic id. Feed it to the handler your test application uses after a successful, verified payment. The same event id can repeat.
- **pending** and **canceled** also have event IDs. Neither permits fulfillment.
- **receipt** is a browser visit. Its state can be paid, pending or canceled. Simulate opening your own receipt page. A client-supplied state must never grant access.

The runner sends events within a checkpoint together and waits until every send has settled before read. It does not enforce an order inside one checkpoint. A new checkpoint runs after the previous observation. For the race case, both confirmations refer to the same order but have different event IDs.

## Read the real outcome

Read runs once before any event and after every checkpoint. Return an object with two fields.

- **jobs** is a non-negative integer. Count the cumulative delivery jobs for this order, including completed jobs, using the test outbox or local fake worker. A queue length after processing could hide duplicates.
- **available** is a boolean. Check the buyer-facing entitlement or download path in the test fixture, independently of the order's payment status.

Drain your local test queue or wait for the fixture to reach a known state before returning. Use bounded timeouts inside your adapter for I/O and worker operations. Throw if a checkpoint cannot be observed. A fixed sleep can miss slow jobs and produce unreliable results. The runner does not forcibly interrupt your code.

close runs after every successfully initialized fixture, even if send or read threw. Remove only the synthetic order and its associated test records. On a cleanup error, inspect the test data and dispose of any residual records before rerunning.

## Typical corrections

A missing delivery after a closed tab suggests a browser dependency. A second delivery after a retry suggests that fulfillment needs a unique claim per order. A successful payment with no file access can indicate a stalled worker or a missing grant. Check your own traces before deciding which change to make. Keep claims and job creation durable, and support retrying a failed job without creating a second order.

## Integrate with a local test suite

    import {runSuite} from './suite.mjs'
    import createOrder from './shop-adapter.mjs'
    const report = await runSuite(createOrder)
    if (report.error || report.fail) {
      throw new Error('Investigate the delivery report')
    }

For a single case, pass its id as the second argument. The report's results list contains each case id, status, guidance and expected vs observed steps. The console command can write JSON and printable HTML to a new directory.
