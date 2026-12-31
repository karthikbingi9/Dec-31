import React, { useRef, useState, useEffect } from 'react'
import { Plus, X, Trash2 } from 'lucide-react'
import { priorities, stages, stage, status } from './model'

export function Dialog({ title, close, children }) {
  const ref = useRef(null)
  useEffect(() => {
    ref.current.showModal()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
    >
      <div className="line">
        <h2>{title}</h2>
        <button aria-label="Close" onClick={close}>
          <X />
        </button>
      </div>
      {children}
    </dialog>
  )
}

export function Editor({
  initial,
  projects,
  close,
  save,
  remove,
  busy,
  error,
}) {
  const [task, set] = useState(initial)
  const [item, change] = useState('')
  function field(name) {
    return {
      value: task[name],
      onChange: (e) => set({ ...task, [name]: e.target.value }),
    }
  }
  const extra = item.trim() ? [{ text: item.trim(), done: false }] : []
  function add() {
    set({ ...task, checklist: [...task.checklist, ...extra] })
    change('')
  }
  return (
    <Dialog title={task.id ? 'Edit task' : 'New task'} close={close}>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          save({ ...task, checklist: [...task.checklist, ...extra] })
        }}
      >
        <fieldset disabled={busy}>
          <label>
            Task name
            <input
              required
              autoFocus
              maxLength={150}
              placeholder="What needs doing?"
              {...field('title')}
            />
          </label>
          <div className="pair">
            <label>
              Project
              <input
                required
                list="projects"
                maxLength={32}
                {...field('project')}
              />
            </label>
            <datalist id="projects">
              {projects.map((p) => (
                <option key={p}>{p}</option>
              ))}
            </datalist>
            <label>
              Due date
              <input type="date" {...field('due')} />
            </label>
            <label>
              Priority
              <select {...field('priority')}>
                {priorities.map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </select>
            </label>
            <label>
              Status
              <select
                value={stage(task)}
                onChange={(e) => set({ ...task, ...status(+e.target.value) })}
              >
                {stages.map((s, i) => (
                  <option key={s} value={i}>
                    {s}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label>
            Notes
            <textarea
              rows="2"
              placeholder="Add details…"
              maxLength={3000}
              {...field('notes')}
            />
          </label>
          <strong>Subtasks</strong>
          {task.checklist.map((c, i) => (
            <div className="sub" key={i}>
              <label>
                <input
                  type="checkbox"
                  checked={c.done}
                  onChange={() =>
                    set({
                      ...task,
                      checklist: task.checklist.map((v, j) =>
                        j === i ? { ...v, done: !v.done } : v,
                      ),
                    })
                  }
                />
                {c.text}
              </label>
              <button
                type="button"
                aria-label="Remove subtask"
                onClick={() =>
                  set({
                    ...task,
                    checklist: task.checklist.filter((_, j) => j !== i),
                  })
                }
              >
                <X />
              </button>
            </div>
          ))}
          {task.checklist.length < 30 && (
            <div className="sub">
              <input
                aria-label="Subtask"
                maxLength={120}
                value={item}
                placeholder="Add a subtask"
                onChange={(e) => change(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    add()
                  }
                }}
              />
              <button type="button" aria-label="Add subtask" onClick={add}>
                <Plus />
              </button>
            </div>
          )}
          {error && <p role="alert">{error}</p>}
          <div className="line footer">
            {task.id ? (
              <button
                className="danger"
                type="button"
                onClick={() => remove(task)}
              >
                <Trash2 /> Delete
              </button>
            ) : (
              <span />
            )}
            <button
              className="primary"
              disabled={!task.title.trim() || !task.project.trim()}
            >
              Save task
            </button>
          </div>
        </fieldset>
      </form>
    </Dialog>
  )
}
