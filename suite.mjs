import {randomUUID} from 'node:crypto'
import {cases} from './cases.mjs'

const baseline = {title:'Fresh order', events:[], jobs:0, available:false}

function validateFixture(fixture) {
  if (!fixture || !['send','read','close'].every(name => typeof fixture[name] === 'function')) {
    throw new TypeError('Expected send, read and close')
  }
}

// Only these two non-sensitive fields leave the adapter.
function readState(value) {
  if (!Number.isSafeInteger(value?.jobs) || value.jobs < 0 || typeof value.available !== 'boolean') {
    throw new TypeError('Expected a non-negative integer jobs and a boolean available')
  }
  return {jobs:value.jobs, available:value.available}
}

const guidance = {
  setup: 'Check createOrder and confirm it returns send, read and close methods.',
  send: 'An event handler failed. Inspect your local fixture and its test queue.',
  read: 'Inspect the read method. Return jobs as a non-negative integer and available as a boolean.',
  close: 'Cleanup failed. Check your isolated fixture and remove any remaining synthetic data.'
}

async function runOne(createOrder, spec) {
  const order = Object.freeze({id:'demo-' + randomUUID(), sku:'sample-pdf', cents:1900, currency:'EUR'})
  const result = {id:spec.id, name:spec.name, detail:spec.detail, status:'pass', steps:[], issues:[], advice:spec.advice}
  let fixture, phase = 'setup'
  function fail(stage) {
    result.status = 'error'
    result.issues.push({stage, guidance:guidance[stage]})
  }
  try {
    fixture = await createOrder(order)
    validateFixture(fixture)
    for (const step of [baseline, ...spec.steps]) {
      phase = 'send'
      const outcomes = await Promise.allSettled(step.events.map(async event => {
        // Make event IDs globally distinct for this run, except intentional retries.
        const action = event.id ? {...event, id:order.id + '-' + event.id} : {...event}
        await fixture.send(Object.freeze(action))
      }))
      if (outcomes.some(item => item.status === 'rejected')) throw new Error('Event failed')
      phase = 'read'
      const actual = readState(await fixture.read())
      const expected = readState(step)
      const ok = expected.jobs === actual.jobs && expected.available === actual.available
      result.steps.push({title:step.title, expected, actual, ok})
      if (!ok) result.status = 'fail'
    }
  } catch {
    fail(phase)
  } finally {
    if (typeof fixture?.close === 'function') {
      try { await fixture.close() } catch { fail('close') }
    }
  }
  return result
}

export async function runSuite(createOrder, caseId) {
  const specs = caseId ? cases.filter(item => item.id === caseId) : cases
  if (!specs.length) throw new RangeError('Unknown case')
  const results = []
  for (const spec of specs) results.push(await runOne(createOrder, spec))
  const count = status => results.filter(row => row.status === status).length
  return {
    version:1,
    created:new Date().toISOString(),
    total:results.length, pass:count('pass'), fail:count('fail'), error:count('error'),
    results
  }
}
