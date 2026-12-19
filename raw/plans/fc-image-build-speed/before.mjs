import { boxes, site, box, group, item, link, C, L } from '<dot skills>/diagram/scripts/boxes.mjs'
const base = item('base', 'cached', { factColor: C.gray })
const fr = item('frappe', 'new commit', { factColor: C.red })
const erp = item('erpnext', 'rebuilt', { factColor: C.red })
const hrms = item('hrms', 'rebuilt', { factColor: C.red })
const crm = item('crm', 'rebuilt', { factColor: C.red })
const layers = group('layer chain', [base, fr, erp, hrms, crm], { stroke: C.green })
const reg = box('registry', 'new layers', { stroke: C.blue, fill: L.blue })
const app = box('app server', 'new bench')
const d = boxes([
  site('Build server', [layers]),
  site('Registry', [reg]),
  site('App server', [app]),
], [
  link(fr, reg, { stroke: C.red, curve: true, label: 'push 2.4 GB' }), link(erp, reg, { stroke: C.red, curve: true }),
  link(hrms, reg, { stroke: C.red, curve: true }), link(crm, reg, { stroke: C.red, curve: true }),
  link(reg, app, { stroke: C.blue, label: 'pull', below: '173 s' }),
])
d.print(); await d.save('./before')
