import { useMemo } from 'react'
import { Users, LogIn, Timer, ShieldAlert, MapPin, ScanFace } from 'lucide-react'
import { useStore } from '../data/store'
import { Who, StatusPill, Checks } from '../components/ui'
import { fmtDate, isWorkDay } from '../lib/geo'

export default function Dashboard({ go }) {
  const { projects, staff, records, today } = useStore()
  const active = projects.filter((p) => p.status === 'active')

  const todayIns = records.filter((r) => r.date === today && r.type === 'in')
  const expected = staff.filter((s) => active.some((p) => p.id === s.projectId && isWorkDay(p, new Date())))
  const onTime = todayIns.filter((r) => r.gpsOk && r.timeOk && r.liveness.passed).length
  const pending = records.filter((r) => r.status === 'pending')

  // last 10 days chart
  const days = useMemo(() => {
    const dates = [...new Set(records.map((r) => r.date))].sort().slice(-10)
    return dates.map((d) => {
      const ins = records.filter((r) => r.date === d && r.type === 'in')
      const valid = ins.filter((r) => r.status === 'valid').length
      const exc = ins.length - valid
      return { d, valid, exc }
    })
  }, [records])
  const maxV = Math.max(...days.map((x) => x.valid + x.exc), 1)

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Good {new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 17 ? 'afternoon' : 'evening'}, Admin</h1>
          <p>{fmtDate(today, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} · {active.length} active projects</p>
        </div>
        <div className="actions">
          <button className="btn" onClick={() => go('attendance')}>View all records</button>
          <button className="btn primary" onClick={() => go('projects', { create: true })}>+ New project</button>
        </div>
      </div>

      <div className="grid g4" style={{ marginBottom: 16 }}>
        <Stat icon={Users} label="Expected today" val={expected.length} foot="on active projects" />
        <Stat icon={LogIn} label="Clocked in" val={todayIns.length} of={expected.length} foot={`${expected.length - todayIns.length} not yet`} bar={todayIns.length / Math.max(expected.length, 1)} />
        <Stat icon={Timer} label="Fully verified" val={`${Math.round((onTime / Math.max(todayIns.length, 1)) * 100)}%`} foot="GPS + time + liveness passed" bar={onTime / Math.max(todayIns.length, 1)} />
        <Stat icon={ShieldAlert} label="Needs review" val={pending.length} foot="exceptions awaiting approval" tone={pending.length ? 'var(--bad)' : undefined} onClick={() => go('exceptions')} />
      </div>

      <div className="grid g-2-1" style={{ marginBottom: 16 }}>
        <div className="card">
          <div className="card-h"><h3>Today's live board</h3><span className="sub">Clock-in status per project</span></div>
          {active.map((p) => {
            const team = staff.filter((s) => s.projectId === p.id)
            return (
              <div key={p.id} style={{ borderBottom: '1px solid var(--line-2)' }}>
                <div className="card-b" style={{ paddingBottom: 6, display: 'flex', gap: 8, alignItems: 'center' }}>
                  <span style={{ width: 10, height: 10, borderRadius: 3, background: p.color }} />
                  <b style={{ fontSize: 14 }}>{p.name}</b>
                  <span className="sub" style={{ fontSize: 12, color: 'var(--ink-3)' }}>· in {p.clockIn.from}–{p.clockIn.to} · out {p.clockOut.from}–{p.clockOut.to} · {p.radius} m</span>
                </div>
                <table className="table">
                  <tbody>
                    {team.map((s) => {
                      const rin = records.find((r) => r.date === today && r.staffId === s.id && r.type === 'in')
                      const rout = records.find((r) => r.date === today && r.staffId === s.id && r.type === 'out')
                      return (
                        <tr key={s.id}>
                          <td style={{ width: '40%' }}><Who name={s.name} sub={s.role} /></td>
                          <td className="mono">{rin ? <b>{rin.time}</b> : <span style={{ color: 'var(--ink-3)' }}>—</span>}{rout && <span style={{ color: 'var(--ink-3)' }}> → {rout.time}</span>}</td>
                          <td>{rin ? <Checks rec={rin} /> : s.face !== 'enrolled' ? <span className="pill mute">Face not enrolled</span> : <span className="pill mute">Not clocked in</span>}</td>
                          <td style={{ textAlign: 'right' }}>{rin && <StatusPill status={rin.status} />}</td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )
          })}
        </div>

        <div className="grid" style={{ alignContent: 'start' }}>
          <div className="card">
            <div className="card-h"><h3>Clock-ins, last 10 days</h3></div>
            <div className="card-b">
              <svg viewBox="0 0 300 150" style={{ width: '100%' }}>
                {days.map((x, i) => {
                  const bw = 300 / days.length
                  const hv = (x.valid / maxV) * 118
                  const he = (x.exc / maxV) * 118
                  return (
                    <g key={x.d} transform={`translate(${i * bw + 4} 0)`}>
                      <rect y={125 - hv} width={bw - 8} height={hv} rx="3" fill="#2f7a57" />
                      <rect y={125 - hv - he - (he ? 2 : 0)} width={bw - 8} height={he} rx="3" fill="#e0a54a" />
                      <text x={(bw - 8) / 2} y="143" fontSize="9" textAnchor="middle" fill="#87918b">{fmtDate(x.d, { day: 'numeric' })}</text>
                    </g>
                  )
                })}
              </svg>
              <div className="legend"><span><i style={{ background: '#2f7a57' }} />Verified</span><span><i style={{ background: '#e0a54a' }} />Exception</span></div>
            </div>
          </div>

          <div className="card">
            <div className="card-h"><h3>Project periods</h3></div>
            <div className="card-b" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {projects.map((p) => {
                const s = new Date(p.start), e = new Date(p.end), n = new Date(today)
                const pct = Math.min(1, Math.max(0, (n - s) / (e - s)))
                const total = Math.round((e - s) / 864e5)
                return (
                  <div key={p.id} style={{ cursor: 'pointer' }} onClick={() => go('projects', { open: p.id })}>
                    <div style={{ display: 'flex', fontSize: 13, fontWeight: 700 }}>
                      {p.name}<span style={{ marginLeft: 'auto' }}>{p.status === 'scheduled' ? <span className="pill info">Starts {fmtDate(p.start, { day: 'numeric', month: 'short' })}</span> : <span className="mono" style={{ color: 'var(--ink-3)' }}>day {Math.round(pct * total)}/{total}</span>}</span>
                    </div>
                    <div className="bar"><i style={{ width: `${pct * 100}%`, background: p.color }} /></div>
                  </div>
                )
              })}
            </div>
          </div>

          <div className="card card-b" style={{ background: 'var(--ink)', color: '#fff', border: 0 }}>
            <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 6 }}><MapPin size={16} color="#c9f065" /><ScanFace size={16} color="#c9f065" /><b style={{ fontSize: 14 }}>How a clock-in is verified</b></div>
            <p style={{ fontSize: 12.5, color: '#c4cdc7', lineHeight: 1.55 }}>
              Each tap checks three things: the phone is inside the project geofence, the time is within the project's window, and an on-device liveness model confirms a real face (blink + head turn) that matches the enrolled photo. Anything that fails can be sent as an exception with a reason for you to approve.
            </p>
          </div>
        </div>
      </div>
    </>
  )
}

function Stat({ icon: Icon, label, val, of, foot, bar, tone, onClick }) {
  return (
    <div className="card stat" onClick={onClick} style={{ cursor: onClick ? 'pointer' : 'default' }}>
      <div className="lbl"><Icon size={14} />{label}</div>
      <div className="val mono" style={{ color: tone }}>{val}{of !== undefined && <small> / {of}</small>}</div>
      <div className="foot">{foot}</div>
      {bar !== undefined && <div className="bar"><i style={{ width: `${bar * 100}%` }} /></div>}
    </div>
  )
}
