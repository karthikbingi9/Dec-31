import React, { useState, useEffect } from 'react'
import {
  ChartNoAxesColumn,
  Timer,
  RotateCcw,
  Play,
  Pause,
  Check,
} from 'lucide-react'
import { stage, stages } from './model'

export function Progress({ tasks }) {
  const counts = stages.map(
    (_, i) => tasks.filter((t) => stage(t) === i).length,
  )
  const percent = Math.round((100 * counts[2]) / (tasks.length || 1))
  return (
    <section className="glass progress">
      <h2>
        <ChartNoAxesColumn />
        Progress
      </h2>
      <div className="stats">
        <svg viewBox="0 0 120 120" aria-label={percent + '% complete'}>
          <defs>
            <linearGradient id="hue" x1="0" x2="1" y1="1" y2="0">
              <stop stopColor="#85eadf" />
              <stop offset=".6" stopColor="#b8a6ff" />
              <stop offset="1" stopColor="#ffbbdf" />
            </linearGradient>
          </defs>
          <circle cx="60" cy="60" r="52" stroke="#ffffff22" />
          <circle
            cx="60"
            cy="60"
            r="52"
            stroke="url(#hue)"
            pathLength="100"
            strokeDasharray={percent + ' 100'}
            transform="rotate(-90 60 60)"
            strokeLinecap="round"
          />
          <text x="60" y="62">
            {percent}%
          </text>
          <text x="60" y="80">
            Complete
          </text>
        </svg>
        <div>
          {stages.map((s, i) => (
            <p key={s}>
              <i className={'dot d' + i} />
              {s}
              <b>{counts[i]}</b>
            </p>
          ))}
        </div>
      </div>
    </section>
  )
}

const initial = (m) => ({ minutes: m, left: m * 60, end: 0 })
export function Focus() {
  const [timer, set] = useState(
    () => JSON.parse(localStorage.getItem('focus')) || initial(25),
  )
  const [now, tick] = useState(Date.now)
  const left = timer.end
    ? Math.max(0, Math.ceil((timer.end - now) / 1000))
    : timer.left
  useEffect(() => {
    localStorage.setItem('focus', JSON.stringify(timer))
    if (!timer.end) return
    const id = setInterval(() => tick(Date.now()), 300)
    return () => clearInterval(id)
  }, [timer])
  useEffect(() => {
    if (!left && timer.end) set({ ...timer, end: 0, left: 0 })
  }, [left, timer])
  function toggle() {
    const time = Date.now()
    tick(time)
    set({
      ...timer,
      left,
      end: timer.end ? 0 : time + (left || timer.minutes * 60) * 1000,
    })
  }
  return (
    <section className="glass focus">
      <div className="line">
        <h2>
          <Timer />
          Focus timer
        </h2>
        <select
          aria-label="Timer length"
          disabled={!!timer.end}
          value={timer.minutes}
          onChange={(e) => set(initial(+e.target.value))}
        >
          {[5, 15, 25, 45, 60].map((m) => (
            <option key={m} value={m}>
              {m} min
            </option>
          ))}
        </select>
      </div>
      <div className="digits">
        {String(Math.floor(left / 60)).padStart(2, '0')}:
        {String(left % 60).padStart(2, '0')}
      </div>
      <div className="controls">
        <button className="primary" onClick={toggle}>
          {timer.end ? <Pause /> : left ? <Play /> : <Check />}
          {timer.end
            ? 'Pause'
            : !left
              ? 'Finished · Restart'
              : left === timer.minutes * 60
                ? 'Start focus'
                : 'Resume'}
        </button>
        <button
          className="round"
          onClick={() => set(initial(timer.minutes))}
          aria-label="Reset timer"
        >
          <RotateCcw />
        </button>
      </div>
    </section>
  )
}
