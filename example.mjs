/**
 * Two in-memory examples, starting fresh for each order.
 * Only 'confirmed' represents an already verified payment in these fixtures.
 * 'receipt' describes a browser visit. Never use it to authenticate payment.
 */
export function createExample(model) {
  if (!['browser', 'recovered'].includes(model)) throw new Error('Unknown example')
  return function createOrder(order) {
    const outbox = new Map()
    const access = new Set()
    return {
      async send(event) {
        if (model === 'browser') {
          // Deliberately incomplete. Grants on receipt loads and misses closed tabs.
          if (event.kind === 'receipt' && event.state === 'paid') {
            outbox.set(outbox.size, order.id)
            access.add(order.id)
          }
          return
        }
        // Model a unique claim per order in one synchronous operation.
        // In a real store persist the claim, grant and outbox atomically.
        if (event.kind === 'confirmed' && !outbox.has(order.id)) {
          outbox.set(order.id, order.id)
          access.add(order.id)
        }
      },
      async read() {
        return {jobs: outbox.size, available: access.has(order.id)}
      },
      async close() {
        outbox.clear()
        access.clear()
      }
    }
  }
}
