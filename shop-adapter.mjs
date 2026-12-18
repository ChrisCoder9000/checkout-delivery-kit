/**
 * A complete second example for adapting a shop's own test helpers.
 * Replace the local maps and functions with your isolated fixture boundaries.
 * No external services or real payment events are used in this example.
 */
const orders = new Map()
const deliveryQueue = new Map()

function seedOrder(order) {
  orders.set(order.id, {...order, paid:false, ready:false})
}
async function receiveConfirmation(id) {
  const record=orders.get(id)
  if (!record) throw new Error('Missing fixture')
  // An asynchronous step lets concurrent notifications arrive together.
  await Promise.resolve()
  if (deliveryQueue.has(id)) return
  // The synchronous fragment models a single durable transaction in a store.
  deliveryQueue.set(id,{sku:record.sku, state:'queued'})
  record.paid=true
}
function processLocalQueue(id) {
  const entry=deliveryQueue.get(id)
  if (entry?.state==='queued') {
    orders.get(id).ready=true
    entry.state='complete'
  }
}
function canDownload(id) {
  const row=orders.get(id)
  return row.paid && row.ready
}
export default async function createOrder(order) {
  seedOrder(order)
  return {
    async send(event) {
      switch (event.kind) {
        case 'confirmed': return receiveConfirmation(order.id)
        case 'receipt': return canDownload(order.id)
        case 'pending':
        case 'canceled': return
        default: throw new Error('Unsupported event')
      }
    },
    async read() {
      processLocalQueue(order.id)
      return {jobs:deliveryQueue.has(order.id)?1:0, available:canDownload(order.id)}
    },
    async close() {
      orders.delete(order.id)
      deliveryQueue.delete(order.id)
    }
  }
}
