import test from 'node:test'
import assert from 'node:assert/strict'
import {runSuite} from './suite.mjs'
import {createExample} from './example.mjs'
import {htmlReport,textReport} from './report.mjs'

test('browser-only example exposes four independent failure patterns', async () => {
  const report = await runSuite(createExample('browser'))
  assert.equal(report.pass, 2)
  assert.deepEqual(report.results.filter(r=>r.status==='fail').map(r=>r.id),['closed','delayed','retry','race'])
  const reload = report.results.find(r=>r.id==='retry').steps.at(-1)
  assert.equal(reload.actual.jobs,2)
})

test('recovered example passes all checkpoints',async () => {
  const report = await runSuite(createExample('recovered'))
  assert.equal(report.pass,6)
  assert.equal(report.results.flatMap(r=>r.steps).length,16)
})

test('one isolated order per case, identical event IDs only for retry',async () => {
  const ids = [], requests = [], closed = []
  const report = await runSuite(order => {
    ids.push(order.id)
    const fixture = createExample('recovered')(order)
    return {
      async send(e){ if(e.id) requests.push(e.id); await fixture.send(e) },
      read:fixture.read,
      async close(){closed.push(order.id); await fixture.close()}
    }
  })
  assert.equal(report.pass,6)
  assert.equal(new Set(ids).size,6)
  assert.equal(requests.length - new Set(requests).size,1)
  assert.deepEqual(ids,closed)
})

test('a duplicate-prone implementation fails on repeated and concurrent signals',async () => {
  const report = await runSuite(() => {
    let count=0
    return {send(e){if(e.kind==='confirmed') count++}, read(){return {jobs:count,available:count>0}}, close(){}}
  })
  assert.deepEqual(report.results.filter(r=>r.status==='fail').map(r=>r.id),['retry','race'])
})

test('concurrent signals share one order and can be in flight together',async () => {
  let active=0, peak=0
  await runSuite(order => {
    const fixture = createExample('recovered')(order)
    return {...fixture, async send(e){active++; peak=Math.max(peak,active); await fixture.send(e); active--}}
  },'race')
  assert.equal(peak,2)
})

test('invalid reads become errors, no raw fixture values escape, cleanup runs',async () => {
  let cleaned=false
  const report=await runSuite(()=>({send(){},read(){return {jobs:'private-value',available:true}},close(){cleaned=true}}),'closed')
  assert.equal(report.error,1)
  assert.equal(cleaned,true)
  assert(!JSON.stringify(report).includes('private-value'))
})

test('handler failure still runs cleanup and omits the message in the report',async () => {
  let cleaned=false
  const report = await runSuite(()=>({send(){throw Error('private-detail')},read(){return {jobs:0,available:false}},close(){cleaned=true}}),'closed')
  assert.equal(report.error,1)
  assert(cleaned)
  assert(!JSON.stringify(report).includes('private-detail'))
  assert(!htmlReport(report).includes('private-detail'))
  assert.match(textReport(report),/event handler failed/)
})

test('cleanup failures remain visible even after a successful case',async () => {
  const report=await runSuite(order=>({...createExample('recovered')(order),close(){throw Error('failure')}}),'closed')
  assert.equal(report.error,1)
  assert.equal(report.results[0].issues[0].stage,'close')
})

test('out-of-scope test case is rejected',async () => {
  await assert.rejects(runSuite(createExample('recovered'),'unknown'), RangeError)
})

test('the example shop grants exactly one delivery after confirmation',async () => {
  const {default:createShop} = await import('./shop-adapter.mjs')
  const report = await runSuite(createShop)
  assert.equal(report.pass, 6)
  assert.equal(report.error, 0)
})

test('an order with a delivery job but no access fails the closed-tab check',async () => {
  const report = await runSuite(() => {
    let count = 0
    return {
      send(event) { if (event.kind === 'confirmed') count++ },
      read() { return {jobs:count, available:false} },
      close() {}
    }
  }, 'closed')
  assert.equal(report.fail, 1)
  assert.equal(report.results[0].steps.at(-1).actual.jobs, 1)
})

test('the CLI does not run on module import',async () => {
  const {spawnSync} = await import('node:child_process')
  const url = new URL('./run.mjs',import.meta.url)
  const child = spawnSync(process.execPath,['--input-type=module','-e',
    'await import(' + JSON.stringify(url.href) + ')'],{encoding:'utf8'})
  assert.equal(child.status,0)
  assert.equal(child.stdout,'')
  assert.equal(child.stderr,'')
})
