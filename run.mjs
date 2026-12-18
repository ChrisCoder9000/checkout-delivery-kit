import {mkdir, writeFile} from 'node:fs/promises'
import {realpathSync} from 'node:fs'
import {resolve, join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {parseArgs} from 'node:util'
import {cases} from './cases.mjs'
import {createExample} from './example.mjs'
import {runSuite} from './suite.mjs'
import {textReport, htmlReport} from './report.mjs'

const help = [
  'Checkout Delivery Kit  /  local synthetic orders',
  '  node run.mjs --example browser',
  '  node run.mjs --example recovered --out ./new-report',
  '  node run.mjs --adapter ./my-fixture.mjs --case closed',
  '  node run.mjs --compare',
  '',
  'Cases  ·  ' + cases.map(s => s.id).join('  ·  '),
  'An adapter runs your own code. Use only a trusted, isolated test fixture.',
  'Use a fresh output directory for each report.'
].join('\n')

async function main() {
  const {values:v} = parseArgs({options:{
    help:{type:'boolean'}, compare:{type:'boolean'}, example:{type:'string'},
    adapter:{type:'string'}, case:{type:'string'}, out:{type:'string'}
  }})
  if (v.help) {console.log(help); return 0}
  if (v.case !== undefined && !cases.some(c => c.id === v.case)) throw Error('case')
  if (v.out !== undefined && !v.out.trim()) throw Error('out')
  if ([v.example, v.adapter, v.compare].filter(x => x !== undefined).length > 1) throw Error('mode')
  const modes = v.compare ? ['browser','recovered'] : [v.adapter !== undefined ? 'custom' : (v.example ?? 'recovered')]
  if (v.example !== undefined && !['browser','recovered'].includes(v.example)) throw Error('mode')
  if (v.adapter !== undefined) {
    // An adapter is trusted local code. Reject URL and network-share arguments.
    if (!v.adapter.trim() || /^(?:[a-z][a-z0-9+.-]*:\/\/|[\\/]{2})/i.test(v.adapter.trim())) {
      throw Error('Expected a local adapter file')
    }
  }
  if (v.out) await mkdir(resolve(v.out)) // no overwrite
  let code = 0
  for (const mode of modes) {
    const factory = mode === 'custom' ? (await import(pathToFileURL(resolve(v.adapter)).href)).default : createExample(mode)
    if (typeof factory !== 'function') throw Error('adapter')
    const report = await runSuite(factory, v.case)
    report.source = {custom:'Local adapter', browser:'Browser-only example', recovered:'Recovered example'}[mode]
    console.log(textReport(report))
    if (v.out) {
      const file = join(resolve(v.out), mode)
      await writeFile(file + '.json',JSON.stringify(report,null,2) + '\n',{flag:'wx'})
      await writeFile(file + '.html',htmlReport(report),{flag:'wx'})
      console.log('Saved ' + mode + '.json and ' + mode + '.html in the requested directory.')
    }
    // A comparison includes deliberately failed cases from the browser demo.
    if (report.error) code = 2
    else if (report.fail && !(v.compare && mode === 'browser')) code = Math.max(1,code)
    if (v.compare) console.log('')
  }
  return code
}

// Only a direct CLI invocation can load a custom adapter or write reports.
function invokedDirectly() {
  if (!process.argv[1]) return false
  try { return pathToFileURL(realpathSync(process.argv[1])).href === import.meta.url }
  catch { return false }
}

if (invokedDirectly()) main().then(code => {process.exitCode = code}).catch(error => {
  if (error?.code === 'EEXIST') console.error('Output directory already exists. Choose a new directory.')
  else console.error('Check CLI arguments, adapter export and output directory.\n' + help)
  process.exitCode = 2
})
