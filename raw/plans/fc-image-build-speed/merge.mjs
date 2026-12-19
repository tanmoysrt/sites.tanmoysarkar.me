import { boxes, site, box, group, item, link, C, L } from '<dot skills>/diagram/scripts/boxes.mjs'
const base = box('base', 'empty env')
const core = item('core', 'frappe pins'), common = item('common', 'shared'), rest = item('rest', 'this group')
const parts = group('one stage per part', [core, common, rest])
const env = box('final env', 'no file twice', { stroke: C.blue, fill: L.blue })
const drawing = boxes([site('Python layers', [base, parts, env])], [
  link(base, core, { curve: true, label: 'install' }), link(base, common, { curve: true }), link(base, rest, { curve: true }),
  link(core, env, { curve: true, label: 'stack' }), link(common, env, { curve: true }), link(rest, env, { curve: true }),
])
drawing.print(); await drawing.save('./merge')
