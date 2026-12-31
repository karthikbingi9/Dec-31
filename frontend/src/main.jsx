import React, { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  LayoutDashboard,
  Columns3,
  CalendarDays,
  Search,
  Plus,
  SlidersHorizontal,
  X,
  ListTodo,
  ArrowDownToLine,
  ChevronDown,
  CheckCheck,
} from 'lucide-react'
import '@fontsource-variable/plus-jakarta-sans'
import './style.css'
import { api, day, fmt, priorities, status } from './model'
import { Dialog, Editor } from './dialogs'
import { Focus, Progress } from './widgets'
import { Board, Calendar, TaskList } from './views'

const tabs = ['Overview', 'Board', 'Calendar']
const icons = [LayoutDashboard, Columns3, CalendarDays]
const defaults = { project: '', priority: '', sort: 'Newest', query: '' }

function App() {
  const [now, tick] = useState(new Date())
  const [name, rename] = useState(
    localStorage.getItem('daylist-name') || 'Karthik',
  )
  const [tasks, setTasks] = useState([])
  const [busy, lock] = useState(true)
  const [error, warn] = useState('')
  const [view, go] = useState(0)
  const [editor, edit] = useState(null)
  const [modal, open] = useState('')
  const [tab, select] = useState('All')
  const [filters, set] = useState(defaults)
  const { project, priority, sort, query } = filters
  const projects = [...new Set(tasks.map((t) => t.project))].sort()
  const dirty = Object.keys(defaults).some((k) => filters[k] !== defaults[k])
  const visible = tasks.filter(
    (t) =>
      (!project || project === t.project) &&
      (!priority || priority === t.priority) &&
      [t.title, t.project, t.notes, ...t.checklist.map((c) => c.text)]
        .join(' ')
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  )
  if (sort === 'Priority')
    visible.sort(
      (a, b) => priorities.indexOf(a.priority) - priorities.indexOf(b.priority),
    )
  if (sort === 'Due date')
    visible.sort((a, b) => (a.due || 'z').localeCompare(b.due || 'z'))
  const rows = visible.filter(
    (t) => tab === 'All' || Boolean(t.done) === (tab === 'Completed'),
  )
  const greeting =
    now.getHours() < 12
      ? 'morning'
      : now.getHours() < 18
        ? 'afternoon'
        : 'evening'
  function close() {
    if (!busy) {
      edit(null)
      open('')
      warn('')
    }
  }
  async function run(work) {
    lock(true)
    warn('')
    try {
      await work()
      edit(null)
      open('')
    } catch (e) {
      warn(e.message || 'Could not connect. Refresh to retry.')
    } finally {
      lock(false)
    }
  }
  useEffect(() => {
    run(async () => setTasks(await api()))
    const interval = setInterval(() => tick(new Date()), 30000)
    return () => clearInterval(interval)
  }, [])
  function save(t) {
    if (busy) return
    run(async () => {
      const saved = await api(
        t.id ? '/tasks/' + t.id : '/tasks',
        t.id ? 'PUT' : 'POST',
        t,
      )
      setTasks(
        t.id
          ? tasks.map((v) => (v.id === t.id ? saved : v))
          : [saved, ...tasks],
      )
      if (!t.id) {
        select('All')
        set(defaults)
      }
    })
  }
  function remove(t) {
    if (confirm('Delete “' + t.title + '”?'))
      run(async () => {
        await api('/tasks/' + t.id, 'DELETE')
        setTasks(tasks.filter((v) => v.id !== t.id))
        if (!tasks.some((v) => v.id !== t.id && v.project === project))
          set({ ...filters, project: '' })
      })
  }
  function create(overrides = {}) {
    edit({
      title: '',
      project: project || 'Personal',
      priority: priority || 'Medium',
      due: day(now),
      notes: '',
      checklist: [],
      ...status(0),
      ...overrides,
    })
  }
  function clear() {
    if (
      confirm(
        'Remove all untouched example tasks? Your edits and new tasks will stay.',
      )
    )
      run(async () => {
        setTasks(await api('/starters', 'DELETE'))
        set(defaults)
      })
  }
  function exportData() {
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(tasks, null, 2)], { type: 'application/json' }),
    )
    const a = document.createElement('a')
    a.download = 'daylist-' + day(now) + '.json'
    a.href = url
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  const props = { tasks: visible, edit, save, busy, create, today: now }
  const filterButton = (
    <button
      className={'outline ' + (dirty ? 'active' : '')}
      onClick={() => open('Filters')}
    >
      <SlidersHorizontal /> Filter
    </button>
  )
  return (
    <main>
      <header>
        <div className="brand">
          <span>
            <CheckCheck />
          </span>{' '}
          Daylist
        </div>
        <nav>
          {tabs.map((t, i) => {
            const Icon = icons[i]
            return (
              <button key={t} aria-pressed={view === i} onClick={() => go(i)}>
                <Icon />
                {t}
              </button>
            )
          })}
        </nav>
        <div className="tools">
          <button
            className="round"
            aria-label="Search tasks"
            onClick={() => open('Search tasks')}
          >
            <Search />
          </button>
          <button aria-label="Preferences" onClick={() => open('Preferences')}>
            <b>{name.slice(0, 1).toUpperCase()}</b>
            <ChevronDown />
          </button>
        </div>
      </header>
      <div className="hero">
        <div>
          <p>
            <CalendarDays />
            {fmt(now, {
              weekday: 'long',
              month: 'long',
              day: 'numeric',
              year: 'numeric',
            })}
          </p>
          <h1>
            {view === 0 ? (
              <>
                Good {greeting}, <span>{name}</span>
              </>
            ) : view === 1 ? (
              'Task board'
            ) : (
              'Calendar'
            )}
          </h1>
        </div>
        <div className="inline">
          {view !== 0 && filterButton}
          <button className="primary" disabled={busy} onClick={() => create()}>
            <Plus /> New task
          </button>
        </div>
      </div>
      {dirty && (
        <button className="chip" onClick={() => set(defaults)}>
          {[query, project, priority, sort !== 'Newest' && sort]
            .filter(Boolean)
            .join(' · ')}{' '}
          <X />
        </button>
      )}
      {error && !editor && (
        <p role="alert">
          {error} <button onClick={() => location.reload()}>Refresh</button>
        </p>
      )}
      {view === 0 ? (
        <div className="dashboard">
          <section className="glass tasks">
            <div className="line">
              <h2>
                <ListTodo />
                My tasks <b>{visible.length}</b>
              </h2>
              {filterButton}
            </div>
            <div className="tabs">
              {['All', 'Open', 'Completed'].map((s) => (
                <button
                  key={s}
                  aria-pressed={tab === s}
                  onClick={() => select(s)}
                >
                  {s}
                </button>
              ))}
            </div>
            {busy && !tasks.length ? (
              <p>Loading…</p>
            ) : (
              <TaskList {...props} tasks={rows} />
            )}
            <button className="add" onClick={() => create()}>
              <Plus />
              Add task
            </button>
          </section>
          <aside>
            <Progress tasks={visible} />
            <Focus />
          </aside>
        </div>
      ) : view === 1 ? (
        <Board {...props} />
      ) : (
        <Calendar {...props} />
      )}
      {tasks.some((t) => t.starter === 1) && (
        <footer>
          Includes example tasks{' '}
          <button disabled={busy} onClick={clear}>
            Clear examples
          </button>
        </footer>
      )}
      {editor && (
        <Editor
          {...{ projects, close, save, remove, busy, error }}
          initial={editor}
        />
      )}
      {modal && (
        <Dialog title={modal} close={close}>
          {modal === 'Preferences' ? (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                const n = e.target.elements.display.value.trim()
                if (n) {
                  localStorage.setItem('daylist-name', n)
                  rename(n)
                  close()
                }
              }}
            >
              <label>
                Display name on this device
                <input
                  name="display"
                  defaultValue={name}
                  maxLength={24}
                  required
                  pattern=".*[^ ].*"
                />
              </label>
              <div className="line footer">
                <button type="button" onClick={exportData}>
                  <ArrowDownToLine />
                  Export JSON
                </button>
                <button className="primary">Save</button>
              </div>
            </form>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                set({
                  ...filters,
                  ...Object.fromEntries(new FormData(e.target)),
                })
                select('All')
                close()
              }}
            >
              {modal === 'Search tasks' ? (
                <label>
                  Search titles, projects, notes and subtasks
                  <input
                    autoFocus
                    name="query"
                    defaultValue={query}
                    maxLength={120}
                    placeholder="Search…"
                  />
                </label>
              ) : (
                <>
                  <label>
                    Project
                    <select name="project" defaultValue={project}>
                      <option value="">All projects</option>
                      {projects.map((p) => (
                        <option key={p}>{p}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Priority
                    <select name="priority" defaultValue={priority}>
                      <option value="">All priorities</option>
                      {priorities.map((p) => (
                        <option key={p}>{p}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Sort by
                    <select name="sort" defaultValue={sort}>
                      {['Newest', 'Priority', 'Due date'].map((p) => (
                        <option key={p}>{p}</option>
                      ))}
                    </select>
                  </label>
                </>
              )}
              <div className="line footer">
                <button
                  type="button"
                  onClick={() => {
                    set(defaults)
                    close()
                  }}
                >
                  Clear filters
                </button>
                <button className="primary">Apply</button>
              </div>
            </form>
          )}
        </Dialog>
      )}
    </main>
  )
}
createRoot(document.getElementById('root')).render(<App />)
