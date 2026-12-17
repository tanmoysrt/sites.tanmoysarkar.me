import { boxes, site, box, link, C, L } from './boxes.mjs'
{
  const ask = box('Central', 'asks for it')
  const api = box('Pilot API', 'checks the name', { stroke: C.red, fill: L.red })
  const task = box('Rename task', 'stops a call at 30 s', { stroke: C.red, fill: L.red })
  const names = box('Central', 'checks names'), routes = box('Central', 'sets the route')
  const d = boxes([ask, site('New server', [[api, task]]), [names, routes]], [
    link(ask, api, { label: 'rename' }),
    link(api, task, { label: 'queue' }),
    link(api, names, { label: 'needs DNS', stroke: C.red }),
    link(task, routes, { label: 'needs DNS', stroke: C.red }),
  ])
  d.print(); await d.save('today')
}
{
  const ask = box('Central', 'asks for it')
  const green = { stroke: C.green, fill: L.green }
  const api = box('Pilot API', 'queues the rename', green)
  const ping = box('Internet test', 'up to 2 min', green)
  const task = box('Rename', 'retries if no answer', green)
  const net = box('Internet', '1.1.1.1 or 8.8.8.8'), routes = box('Central', 'checks and routes')
  const d = boxes([ask, site('New server', [[api, ping, task]]), [net, routes]], [
    link(ask, api, { label: 'rename' }),
    link(api, ping, { label: 'queue' }),
    link(ping, task, { label: 'answers' }),
    link(ping, net, { label: 'connect', stroke: C.green }),
    link(task, routes, { label: 'route', stroke: C.green }),
  ])
  d.print(); await d.save('after')
}
