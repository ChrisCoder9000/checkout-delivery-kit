/**
 * A case contains ordered steps. The actions in a single step run concurrently.
 * The two final fields are the number of delivery jobs ever created for the
 * order and whether the buyer can retrieve the file at this checkpoint.
 */
export const cases = [
  {
    id: 'closed', name: 'Tab closed after payment',
    detail: 'The buyer pays, then leaves before the receipt page opens.',
    advice: 'Trigger delivery from a confirmed payment on the server. Keep an order reference the customer can use later.',
    steps: [
      { title: 'Payment confirmed without a return visit', events: [{kind:'confirmed', id:'payment-1'}], jobs:1, available:true }
    ]
  },
  {
    id: 'normal', name: 'Normal purchase',
    detail: 'The buyer opens the receipt and payment is confirmed.',
    advice: 'Check the order reference and connect the confirmed payment to a durable delivery job.',
    steps: [
      { title: 'Receipt opened and payment confirmed', events:[{kind:'receipt', state:'paid'}, {kind:'confirmed', id:'payment-1'}], jobs:1, available:true }
    ]
  },
  {
    id: 'cancel', name: 'Payment canceled',
    detail: 'The buyer cancels and comes back to the shop without paying.',
    advice: 'Keep access locked until a payment is confirmed. A return visit alone proves nothing about payment.',
    steps: [
      { title: 'Checkout canceled', events:[{kind:'canceled', id:'cancel-1'}], jobs:0, available:false },
      { title: 'Buyer returned to the shop', events:[{kind:'receipt', state:'canceled'}], jobs:0, available:false }
    ]
  },
  {
    id: 'delayed', name: 'Late confirmation',
    detail: 'The receipt initially shows a pending payment. Confirmation comes later.',
    advice: 'Hold delivery while payment is pending. Reconcile delayed confirmations even after the browser is closed.',
    steps: [
      { title: 'Payment still pending', events:[{kind:'pending', id:'pending-1'}, {kind:'receipt', state:'pending'}], jobs:0, available:false },
      { title: 'Payment confirmed later', events:[{kind:'confirmed', id:'payment-1'}], jobs:1, available:true }
    ]
  },
  {
    id: 'retry', name: 'Duplicate notification',
    detail: 'The same confirmation arrives twice. The buyer then reloads the receipt.',
    advice: 'Persist a unique delivery record keyed to the order. Repeated notifications and receipt visits should reuse it.',
    steps: [
      { title: 'First confirmed purchase', events:[{kind:'receipt',state:'paid'}, {kind:'confirmed',id:'payment-1'}], jobs:1, available:true },
      { title: 'Same notification retried', events:[{kind:'confirmed',id:'payment-1'}], jobs:1, available:true },
      { title: 'Receipt page reloaded', events:[{kind:'receipt',state:'paid'}], jobs:1, available:true }
    ]
  },
  {
    id: 'race', name: 'Simultaneous confirmations',
    detail: 'Two different confirmations for one order arrive together. The browser never comes back.',
    advice: 'Claim the order once with a unique database constraint or transaction. Multiple event IDs can point to the same order.',
    steps: [
      { title:'Two confirmations sent together', events:[{kind:'confirmed',id:'payment-1'}, {kind:'confirmed',id:'payment-2'}], jobs:1, available:true }
    ]
  }
]
