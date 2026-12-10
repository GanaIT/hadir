import { useMemo, useState } from 'react'
import { Download, MapPin, Clock, ScanFace, Check, X, Smartphone } from 'lucide-react'
import { useStore } from '../data/store'
import { Who, StatusPill, Checks, Avatar } from '../components/ui'
import SiteMap from '../components/SiteMap'
import { fmtDate, offsetLatLng } from '../lib/geo'

/* ---------------- Attendance log ---------------- */
export function Attendance() {
  const { records, staff, projects } = useStore()
  const [proj, setProj] = useState('all')
  const [status, setStatus] = useState('all')
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(null)

  const rows = useMemo(() => records
    .filter((r) => (proj === 'all' || r.projectId === proj) && (status === 'all' || r.status === status))
    .map((r) => ({ ...r, s: staff.find((s) => s.id === r.staffId), p: projects.find((p) => p.id === r.projectId) }))
    .filter((r) => !q || r.s.name.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time)), [records, staff, projects, proj, status, q])

  const exportCsv = () => {
    const head = 'id,date,type,time,staff,project,distance_m,gps_ok,time_ok,liveness_score,status,reason'
    const lines = rows.map((r) => [r.id, r.date, r.type, r.time, r.s.name, r.p.name, r.distance, r.gpsOk, r.timeOk, r.liveness.score, r.status, `"${r.reason || ''}"`].join(','))
    const blob = new Blob([[head, ...lines].join('\n')], { type: 'text/csv' })
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'attendance.csv'; a.click()
  }

  return (
    <>
      <div className="page-head">
        <div><h1>Attendance records</h1><p>Every clock-in and clock-out with its verification result.</p></div>
        <div className="actions"><button className="btn" onClick={exportCsv}><Download size={15} />Export CSV</button></div>
      </div>
      <div className="card">
        <div className="card-h" style={{ flexWrap: 'wrap' }}>
          <input className="input" style={{ maxWidth: 220 }} placeholder="Search staff…" value={q} onChange={(e) => setQ(e.target.value)} />
          <select className="input" style={{ maxWidth: 260 }} value={proj} onChange={(e) => setProj(e.target.value)}>
            <option value="all">All projects</option>
            {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <select className="input" style={{ maxWidth: 180 }} value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="all">All statuses</option><option value="valid">Valid</option><option value="pending">Needs review</option><option value="approved">Approved</option><option value="rejected">Rejected</option>
          </select>
          <span className="sub right">{rows.length} records</span>
        </div>
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Date</th><th>Staff</th><th>Project</th><th>Type</th><th>Time</th><th>Distance</th><th>Checks</th><th>Status</th></tr></thead>
            <tbody>
              {rows.slice(0, 200).map((r) => (
                <tr key={r.id} onClick={() => setOpen(r)} style={{ cursor: 'pointer' }}>
                  <td className="mono">{fmtDate(r.date, { day: 'numeric', month: 'short' })}</td>
                  <td><Who name={r.s.name} sub={r.s.id} /></td>
                  <td style={{ maxWidth: 200 }}><span style={{ display: 'inline-block', width: 8, height: 8, borderRadius: 2, background: r.p.color, marginRight: 6 }} />{r.p.name}</td>
                  <td><span className={`pill ${r.type === 'in' ? 'ok' : 'info'}`}>{r.type === 'in' ? 'IN' : 'OUT'}</span></td>
                  <td className="mono"><b>{r.time}</b></td>
                  <td className="mono" style={{ color: r.gpsOk ? 'inherit' : 'var(--bad)' }}>{r.distance} m</td>
                  <td><Checks rec={r} /></td>
                  <td><StatusPill status={r.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      {open && <RecordDetail rec={open} onClose={() => setOpen(null)} />}
    </>
  )
}

/* ---------------- Exceptions queue ---------------- */
export function Exceptions() {
  const { records, staff, projects, review, notify } = useStore()
  const [open, setOpen] = useState(null)
  const pending = records.filter((r) => r.status === 'pending').map((r) => ({ ...r, s: staff.find((s) => s.id === r.staffId), p: projects.find((p) => p.id === r.projectId) }))
  const recent = records.filter((r) => ['approved', 'rejected'].includes(r.status)).slice(-8).reverse()

  const act = (r, st) => { review(r.id, st); notify(`${r.s.name}'s clock-${r.type} ${st}`) }

  return (
    <>
      <div className="page-head"><div><h1>Exceptions</h1><p>Clock-ins that failed a check and were submitted with a reason.</p></div></div>
      <div className="card" style={{ marginBottom: 16 }}>
        <div className="card-h"><h3>Awaiting review</h3><span className="pill warn">{pending.length}</span></div>
        {pending.length === 0 && <div className="empty">All clear — nothing to review.</div>}
        {pending.map((r) => (
          <div key={r.id} className="exc">
            <div>
              <div className="row" style={{ flexWrap: 'wrap' }}>
                <Who name={r.s.name} sub={`${r.p.name} · clock-${r.type} ${fmtDate(r.date, { day: 'numeric', month: 'short' })} at ${r.time}`} />
              </div>
              <div className="row" style={{ marginTop: 10, flexWrap: 'wrap', gap: 6 }}>
                <span className={`pill ${r.gpsOk ? 'ok' : 'bad'}`}><MapPin size={12} />{r.distance} m {r.gpsOk ? 'inside' : `outside (limit ${r.p.radius} m)`}</span>
                <span className={`pill ${r.timeOk ? 'ok' : 'bad'}`}><Clock size={12} />{r.time} {r.timeOk ? 'in window' : `outside ${r.type === 'in' ? r.p.clockIn.from + '–' + r.p.clockIn.to : r.p.clockOut.from + '–' + r.p.clockOut.to}`}</span>
                <span className={`pill ${r.liveness.passed ? 'ok' : 'bad'}`}><ScanFace size={12} />Liveness {r.liveness.score}</span>
              </div>
              <div className="reason">“{r.reason}”</div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <button className="btn ok" onClick={() => act(r, 'approved')}><Check size={15} />Approve</button>
              <button className="btn bad" onClick={() => act(r, 'rejected')}><X size={15} />Reject</button>
              <button className="btn sm" onClick={() => setOpen(r)}>Details</button>
            </div>
          </div>
        ))}
      </div>
      <div className="card">
        <div className="card-h"><h3>Recently decided</h3></div>
        <table className="table"><tbody>
          {recent.map((r) => { const s = staff.find((x) => x.id === r.staffId); return (
            <tr key={r.id}><td><Who name={s.name} sub={r.reason} /></td><td className="mono">{fmtDate(r.date, { day: 'numeric', month: 'short' })} {r.time}</td><td><Checks rec={r} /></td><td><StatusPill status={r.status} /></td></tr>
          ) })}
        </tbody></table>
      </div>
      {open && <RecordDetail rec={open} onClose={() => setOpen(null)} />}
    </>
  )
}

/* ---------------- Record detail ---------------- */
function RecordDetail({ rec, onClose }) {
  const { staff, projects } = useStore()
  const s = staff.find((x) => x.id === rec.staffId)
  const p = projects.find((x) => x.id === rec.projectId)
  // reconstruct an illustrative user position from stored distance
  const user = offsetLatLng(p.lat, p.lng, rec.distance * 0.6, rec.distance * 0.8)
  return (
    <div className="drawer-bg" onClick={onClose}>
      <div className="drawer" style={{ width: 'min(560px, 100%)' }} onClick={(e) => e.stopPropagation()}>
        <div className="drawer-h"><h2 style={{ fontSize: 18 }}>{rec.id}</h2><StatusPill status={rec.status} /><button className="btn" style={{ marginLeft: 'auto' }} onClick={onClose}><X size={16} /></button></div>
        <div className="drawer-b">
          <div className="card card-b"><Who name={s.name} sub={`${s.role} · ${p.name}`} size={40} /></div>
          <div className="card" style={{ overflow: 'hidden' }}><SiteMap center={p} radius={p.radius} user={user} height={220} seed={p.id.charCodeAt(6)} color={p.color} /></div>
          <div className="grid g2">
            <div className="card card-b" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
              <div style={{ width: 110, height: 140, borderRadius: 16, background: 'linear-gradient(160deg,#3a463f,#121a15)', display: 'grid', placeItems: 'center' }}><Avatar name={s.name} size={64} /></div>
              <span style={{ fontSize: 11.5, color: 'var(--ink-3)' }}>Liveness snapshot (blurred in prototype)</span>
            </div>
            <div className="card card-b">
              <dl className="kv" style={{ gap: 8 }}>
                <dt>Type</dt><dd>Clock-{rec.type}</dd>
                <dt>Date</dt><dd>{fmtDate(rec.date)}</dd>
                <dt>Time</dt><dd className="mono">{rec.time}</dd>
                <dt>Distance</dt><dd className="mono">{rec.distance} m / {p.radius} m</dd>
                <dt>Liveness</dt><dd className="mono">{rec.liveness.score} {rec.liveness.passed ? '✓' : '✗'}</dd>
                <dt>Face match</dt><dd className="mono">{rec.liveness.passed ? '0.94 ✓' : '—'}</dd>
                <dt>Device</dt><dd><Smartphone size={12} /> {s.device}</dd>
                <dt>Mock GPS</dt><dd>Not detected</dd>
              </dl>
            </div>
          </div>
          {rec.reason && <div className="card card-b"><b style={{ fontSize: 13 }}>Staff reason</b><p style={{ fontSize: 13, color: 'var(--ink-2)', marginTop: 4 }}>“{rec.reason}”</p></div>}
        </div>
      </div>
    </div>
  )
}
