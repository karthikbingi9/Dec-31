export const stages = ['To do', 'In progress', 'Completed']
export const priorities = ['High', 'Medium', 'Low']
export const stage = (t) => (t.done ? 2 : t.active ? 1 : 0)
export const status = (i) => ({
  done: Number(i === 2),
  active: Number(i === 1),
})
export const day = (d) =>
  [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
  ].join('-')
export const fmt = (d, options) => d.toLocaleDateString('en-US', options)
export function dueLabel(value, today) {
  if (!value) return 'No date'
  if (value === day(today)) return 'Today'
  const next = new Date(today)
  next.setDate(next.getDate() + 1)
  if (value === day(next)) return 'Tomorrow'
  return fmt(new Date(value + 'T12:00'), {
    month: 'short',
    day: 'numeric',
    ...(value.slice(0, 4) !== day(today).slice(0, 4)
      ? { year: 'numeric' }
      : {}),
  })
}
export function color(name) {
  const palette = ['#87e7da', '#c7b0ff', '#ffb6cc', '#ffc789', '#94ccff']
  return name === 'Creative'
    ? palette[1]
    : name === 'Work'
      ? palette[4]
      : name === 'Personal'
        ? palette[0]
        : palette[
            Array.from(name).reduce((s, c) => s + c.codePointAt(0), 0) %
              palette.length
          ]
}
export async function api(path = '/tasks', method = 'GET', data) {
  const response = await fetch('/api' + path, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  const result = await response.json()
  if (!response.ok) throw Error(result.error)
  return result
}
