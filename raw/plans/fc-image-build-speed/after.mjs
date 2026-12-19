import { boxes, site, box, group, item, link, C, L } from '<dot skills>/diagram/scripts/boxes.mjs'
const g = { factColor: C.gray }
const base = item('base', 'reused', g)
const py = item('Python deps', 'reused', g)
const fsrc = item('frappe source', 'new', { factColor: C.red })
const fas = item('frappe assets', 'from archive', { factColor: C.red })
const erp = item('erpnext', 'reused', g)
const hrms = item('hrms', 'reused', g)
const crm = item('crm', 'reused', g)
const layers = group('layers', [base, py, fsrc, fas, erp, hrms, crm], { stroke: C.green })
const reg = box('registry', 'new layers', { stroke: C.blue, fill: L.blue })
const app = box('app server', 'has the rest')
const d = boxes([
  site('Build server', [layers]),
  site('Registry', [reg]),
  site('App server', [app]),
], [
  link(fsrc, reg, { stroke: C.red, curve: true, label: '~200 MB est.' }), link(fas, reg, { stroke: C.red, curve: true }),
  link(reg, app, { stroke: C.blue, label: 'pull',  }),
])
d.print(); await d.save('./after')
