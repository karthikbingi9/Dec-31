import React, { useState } from 'react'
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Flag,
  Check,
  ListChecks,
  Plus,
  Ellipsis,
} from 'lucide-react'
import { day, color, stage, stages, status, fmt, dueLabel } from './model'

function Tag({ project }) {
  return <small style={{ '--color': color(project) }}>{project}</small>
}
function Due({ task, today }) {
  return (
    <span
      className={
        'due ' + (task.due && !task.done && task.due < day(today) ? 'late' : '')
      }
    >
      <CalendarDays />
      {dueLabel(task.due, today)}
    </span>
  )
}
function Priority({ task }) {
  return (
    <Flag
      aria-label={task.priority + ' priority'}
      className={task.priority}
      fill="currentColor"
    />
  )
}
export function TaskList({ tasks, today, edit, save, busy }) {
  return tasks.length ? (
    tasks.map((t) => (
      <article key={t.id} className={'row s' + stage(t)}>
        <button
          role="checkbox"
          aria-label={'Complete ' + t.title}
          aria-checked={!!t.done}
          disabled={busy}
          onClick={() => save({ ...t, ...status(t.done ? 0 : 2) })}
        >
          {!!t.done && <Check />}
        </button>
        <button className="taskname" onClick={() => edit(t)}>
          <span>{t.title}</span>
          {!!t.checklist.length && (
            <em>
              <ListChecks />
              {t.checklist.filter((c) => c.done).length}/{t.checklist.length}
            </em>
          )}
        </button>
        <Tag project={t.project} />
        <Priority task={t} />
        <Due task={t} today={today} />
        <button aria-label={'Edit ' + t.title} onClick={() => edit(t)}>
          <Ellipsis />
        </button>
      </article>
    ))
  ) : (
    <p className="empty">No tasks here. Add one or change the filters.</p>
  )
}
export function Board({ tasks, save, edit, create, today, busy }) {
  const [drag, setDrag] = useState(null)
  return (
    <div className="board">
      {stages.map((s, i) => {
        const cards = tasks.filter((t) => stage(t) === i)
        return (
          <section
            key={s}
            className="glass"
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault()
              if (drag && !busy && stage(drag) !== i)
                save({ ...drag, ...status(i) })
              setDrag(null)
            }}
          >
            <div className="line">
              <h2>
                <i className={'dot d' + i} />
                {s} <b>{cards.length}</b>
              </h2>
              <button
                aria-label={'Add to ' + s}
                onClick={() => create(status(i))}
              >
                <Plus />
              </button>
            </div>
            {cards.map((t) => (
              <article
                className="card"
                key={t.id}
                draggable={!busy}
                onDragStart={(e) => {
                  e.dataTransfer.setData('text/plain', String(t.id))
                  setDrag(t)
                }}
                onDragEnd={() => setDrag(null)}
              >
                <div className="line">
                  <Tag project={t.project} />
                  <Priority task={t} />
                </div>
                <button className="cardTitle" onClick={() => edit(t)}>
                  {t.title}
                </button>
                <div className="line">
                  <Due task={t} today={today} />
                  <select
                    disabled={busy}
                    aria-label={'Status of ' + t.title}
                    value={i}
                    onChange={(e) => save({ ...t, ...status(+e.target.value) })}
                  >
                    {stages.map((s, j) => (
                      <option key={s} value={j}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </article>
            ))}
          </section>
        )
      })}
    </div>
  )
}
export function Calendar(props) {
  const { tasks, today, create } = props
  const [selected, set] = useState(today)
  const year = selected.getFullYear(),
    month = selected.getMonth()
  const start = new Date(year, month, 1).getDay()
  const days = new Date(year, month + 1, 0).getDate()
  const key = day(selected)
  const [undated, show] = useState(false)
  function choose(d) {
    set(d)
    show(false)
  }
  return (
    <div className="calendar">
      <section className="glass">
        <div className="line">
          <h2>{fmt(selected, { month: 'long', year: 'numeric' })}</h2>
          <div className="inline">
            <button onClick={() => choose(today)}>Today</button>
            {[-1, 1].map((n) => (
              <button
                key={n}
                aria-label={n < 0 ? 'Previous month' : 'Next month'}
                onClick={() => choose(new Date(year, month + n, 1))}
              >
                {n < 0 ? <ChevronLeft /> : <ChevronRight />}
              </button>
            ))}
          </div>
        </div>
        <div className="grid">
          {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d) => (
            <strong key={d}>{d}</strong>
          ))}
          {Array.from({ length: days }, (_, i) => {
            const date = new Date(year, month, i + 1),
              value = day(date)
            const matches = tasks.filter((t) => t.due === value)
            return (
              <button
                key={value}
                style={!i ? { gridColumnStart: start + 1 } : undefined}
                aria-label={value + ' • ' + matches.length + ' tasks'}
                aria-pressed={!undated && key === value}
                className={day(today) === value ? 'today' : ''}
                onClick={() => choose(date)}
              >
                {i + 1}
                <span>
                  {matches.slice(0, 3).map((t) => (
                    <i
                      key={t.id}
                      className="dot"
                      style={{ background: color(t.project) }}
                    />
                  ))}
                </span>
              </button>
            )
          })}
        </div>
        <button aria-pressed={undated} onClick={() => show(!undated)}>
          Unscheduled ({tasks.filter((t) => !t.due).length})
        </button>
      </section>
      <section className="glass agenda">
        <div className="line">
          <h2>
            {undated
              ? 'Unscheduled'
              : fmt(selected, {
                  weekday: 'long',
                  month: 'short',
                  day: 'numeric',
                })}
          </h2>
          <button
            aria-label="Add for this date"
            onClick={() => create({ due: undated ? '' : key })}
          >
            <Plus />
          </button>
        </div>
        <TaskList
          {...props}
          tasks={tasks.filter((t) => t.due === (undated ? '' : key))}
        />
      </section>
    </div>
  )
}
