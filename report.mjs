const state = s => s.jobs + (s.jobs === 1 ? ' job' : ' jobs') + (s.available ? ' · available' : ' · locked')
const safe = txt => String(txt).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"','&quot;')
const summary = r => r.pass + ' of ' + r.total + ' passed  ·  ' + r.fail + ' failed  ·  ' + r.error + ' errors'
const note = 'These synthetic cases check the observed job count and file access. Live payments, actual file delivery, identity verification and security are outside this test.'

export function textReport(report) {
  const lines = ['Checkout Delivery Kit  /  ' + report.source, summary(report), '']
  for (const item of report.results) {
    lines.push('[' + item.status.toUpperCase() + '] ' + item.name)
    for (const s of item.steps.filter(s => !s.ok)) {
      lines.push('  ' + s.title + ' — expected ' + state(s.expected) + ', saw ' + state(s.actual))
    }
    if (item.steps.some(s => !s.ok)) lines.push('  ' + item.advice)
    for (const error of item.issues) lines.push('  ' + error.guidance)
  }
  return [...lines, '', note].join('\n')
}

export function htmlReport(report) {
  const blocks = report.results.map(item => {
    const rows = item.steps.map(s => '<tr class="' + (s.ok ? '' : 'wrong') + '"><td>' + safe(s.title) + '</td><td>' + state(s.expected) + '</td><td>' + state(s.actual) + '</td></tr>').join('')
    const table = rows ? '<table><thead><tr><th>Checkpoint</th><th>Expected</th><th>Observed</th></tr></thead><tbody>' + rows + '</tbody></table>' : ''
    return '<section><h2><span class="' + item.status + '">' + item.status + '</span>' + safe(item.name) + '</h2><p>' + safe(item.detail) + '</p>' + table +
      (item.steps.some(s => !s.ok) ? '<p class="advice">' + safe(item.advice) + '</p>' : '') +
      item.issues.map(e => '<p class="advice">' + safe(e.guidance) + '</p>').join('') + '</section>'
  }).join('')
  return '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Delivery test report</title><style>' +
    '*{box-sizing:border-box}body{max-width:880px;margin:0 auto;padding:36px 5%;font:16px/1.5 system-ui,sans-serif;color:#153035;background:#fcfcfc}small{font-size:.77rem;letter-spacing:.07em;color:#44616a}h1{font:2em Georgia,serif;margin:.45em 0}section{border-top:1px solid #c5d5d4;margin:24px 0;break-inside:avoid}h2{font-size:1.15em}span{font-size:.72em;letter-spacing:.08em;text-transform:uppercase;display:inline-block;margin-right:12px;padding:3px 9px;border-radius:4px}p{margin:.65em 0}.pass{background:#d6f1e2;color:#03563e}.fail,.wrong,.error,.advice{background:#ffeddb;color:#86320b}.advice{padding:10px 12px}table{width:100%;border-collapse:collapse;font-size:.92em}td,th{border-bottom:1px solid #ccdcdc;vertical-align:top;text-align:left;padding:.5em;overflow-wrap:anywhere}th{background:#eef4f3}td:first-child{width:41%}@media(max-width:540px){table{font-size:.78rem}}@media print{body{font-size:11pt}*{print-color-adjust:exact}}' +
    '</style><body><small>CHECKOUT DELIVERY KIT &nbsp; / &nbsp; SYNTHETIC ORDERS</small><h1>' + summary(report) + '</h1><p>' + safe(report.source) + ' · ' + safe(report.created) + '</p><p>' + note + '</p>' + blocks + '</body></html>'
}
