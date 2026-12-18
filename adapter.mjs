// Replace the three methods with calls to your own isolated test fixture.
// This file never opens a connection. It intentionally reports errors until
// you implement it. Use example.mjs as an executable reference.
export default async function createOrder(order) {
  // Seed ONE unpaid test order. The order has id, sku, cents and currency.
  // Reject the operation here unless your fixture is isolated from live data.
  return {
    async send(event) {
      // The order ID is available above throughout this closure.
      // Route a synthetic 'confirmed', 'pending' or 'canceled' event to
      // your test payment handler. Route 'receipt' to your test receipt
      // page without authenticating or confirming a payment from that visit.
      // A repeated event.id is an intentional replay.
      throw new Error('Connect your local event fixture')
    },
    async read() {
      // Wait until work from this step has settled, with a bounded timeout.
      // Count all delivery jobs, including completed jobs, for this order.
      // Return {jobs: count, available: canRetrieveThisOrder}
      throw new Error('Connect your local read fixture')
    },
    async close() {
      // Remove only the synthetic fixture for order.id. Called after every case.
    }
  }
}
