import { boxes, site, box, group, item, link, C, L } from '<dot skills>/diagram/scripts/boxes.mjs'
const a = item('group A'), b = item('group B'), c = item('group C')
const builds = group('builds', [a, b, '...', c], { stroke: C.green })
const sch = box('scheduler', 'rank by hash', { stroke: C.blue, fill: L.blue })
const s1 = item('server 1', 'cache of A, C'), s2 = item('server 2', 'cache of B')
const servers = group('warm caches', [s1, s2, '...'], { stroke: C.green })
const d = boxes([
  site('Press', [builds, sch]),
  site('Build servers', [servers]),
], [
  link(a, sch, { curve: true }), link(b, sch, { curve: true }), link(c, sch, { curve: true }),
  link(sch, s1, { stroke: C.blue, curve: true, label: 'A, C' }), link(sch, s2, { stroke: C.blue, curve: true }),
])
d.print(); await d.save('./sched')
