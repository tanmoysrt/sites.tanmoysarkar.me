import { boxes, site, box, group, item, link, C, L } from '<dot skills>/diagram/scripts/boxes.mjs'
const base = box('base', 'apt, Python')
const fr = item('frappe', 'code, assets'), er = item('erpnext', 'code, assets'), hr = item('hrms', 'code, assets')
const apps = group('app stages', [fr, er, hr])
const py = box('Python stages', 'core + group')
const img = box('image', 'group order', { stroke: C.blue, fill: L.blue })
const drawing = boxes([site('Generated Dockerfile', [base, [apps, py], img])], [
  link(base, apps, { label: 'parallel' }), link(base, py),
  link(fr, img, { curve: true }), link(er, img, { curve: true }), link(hr, img, { curve: true }), link(py, img, { curve: true }),
])
drawing.print(); await drawing.save('./stages')
