import React, { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Check, Plus, Pencil, Trash2, X, ListChecks, Sunrise } from 'lucide-react'
import './style.css'

async function request(path = '', method = 'GET', task) {
  const res = await fetch('/api/tasks' + path, {
    method, headers: {'Content-Type':'application/json'}, body: JSON.stringify(task)
  })
  const data = await res.json()
  if (!res.ok) throw new Error(data.error)
  return data
}

function App() {
  const [tasks, setTasks] = useState([])
  const [filter, setFilter] = useState('All')
  const [editing, setEditing] = useState(null)
  const [title, setTitle] = useState('')
  const [busy, setBusy] = useState(true)
  const [error, setError] = useState('')
  useEffect(() => {
    request().then(setTasks).catch(() => setError('Could not load tasks. Refresh to retry.'))
      .finally(() => setBusy(false))
  }, [])
  const completed = tasks.filter(t => t.done).length
  const visible = tasks.filter(t => filter === 'All' || Boolean(t.done) === (filter === 'Completed'))

  function edit(task) {
    setEditing(task)
    setTitle(task?.title ?? '')
    document.querySelector('#title').focus()
  }

  async function save(method, task) {
    setBusy(true)
    setError('')
    try {
      const result = await request(task.id ? '/' + task.id : '', method, task)
      if (method === 'POST') {
        setTasks([result, ...tasks])
        setFilter('All')
      } else if (method === 'DELETE') {
        setTasks(tasks.filter(t => t.id !== task.id))
      } else {
        setTasks(tasks.map(t => t.id === task.id ? result : t))
      }
      if (method === 'POST' || task.id === editing?.id) {
        setEditing(null)
        setTitle('')
      }
    } catch (err) {
      setError(err.message || 'Could not save. Try again.')
    } finally {
      setBusy(false)
    }
  }

  return <main>
    <header><ListChecks size={30}/> Daylist <time>{new Date().toLocaleDateString('en-US',
      {weekday:'short', month:'short', day:'numeric'})}</time></header>
    <section>
      <Sunrise size={112} strokeWidth={1.2}/>
      <h1>My tasks</h1>
      <p>{completed} of {tasks.length} completed</p>
      <progress aria-label="Completion" value={completed} max={tasks.length || 1}/>
    </section>
    <form onSubmit={e => {
      e.preventDefault()
      save(editing ? 'PUT' : 'POST', {...editing, title})
    }}>
      <input id="title" aria-label="Task title" placeholder="What needs doing?" maxLength={150}
        value={title} disabled={busy} onChange={e => setTitle(e.target.value)}/>
      {editing && <button type="button" aria-label="Cancel" onClick={() => edit(null)}><X/></button>}
      <button className="primary" disabled={busy || !title.trim()}>{editing ? 'Save' : <><Plus/> Add</>}</button>
    </form>
    {error && <p role="alert">{error}</p>}
    <nav>{['All','Active','Completed'].map(f => <button key={f} aria-pressed={filter === f}
      onClick={() => setFilter(f)}>{f}</button>)}</nav>
    {!visible.length && <aside>{busy ? 'Loading…' : tasks.length ? 'No tasks in this view.' :
      'Your list is empty. Add your first task above.'}</aside>}
    {visible.map(t => <article key={t.id}>
      <button className="box" role="checkbox" aria-checked={!!t.done} aria-label={t.title}
        disabled={busy || !!editing} onClick={() => save('PUT', {...t,done:1-t.done})}>
        {!!t.done && <Check size={17}/>}</button>
      <span>{t.done ? <s>{t.title}</s> : t.title}</span>
      <button aria-label="Edit" disabled={busy || !!editing} onClick={() => edit(t)}><Pencil/></button>
      <button aria-label="Delete" disabled={busy || !!editing}
        onClick={() => confirm('Delete this task?') && save('DELETE', t)}><Trash2/></button>
    </article>)}
  </main>
}
createRoot(document.getElementById('root')).render(<App/>)
