import { useMemo, useState } from 'react'
import { ScanFace, Download, Camera } from 'lucide-react'
import { useStore } from '../data/store'
import { Who } from '../components/ui'

/* ---------------- Staff & face enrollment ---------------- */
export function Staff() {
  const { staff, projects, enrollFace, notify } = useStore()
  const [enrolling, setEnrolling] = useState(null)
  const doEnroll = (s) => {
    setEnrolling(s.id)
    setTimeout(() => { enrollFace(s.id); setEnrolling(null); notify(`${s.name}: face template enrolled`) }, 1600)
  }
  const FACE = { enrolled: ['ok', 'Enrolled'], pending: ['warn', 'Re-enroll needed'], not_enrolled: ['bad', 'Not enrolled'] }
  return (
    <>
      <div className="page-head">
        <div><h1>Staff & face enrollment</h1><p>Staff need an enrolled face template before they can clock in. Enrollment is done once, in person or from the app with supervisor approval.</p></div>
        <div className="actions"><button className="btn primary">+ Invite staff</button></div>
      </div>
      <div className="card">
        <table className="table">
          <thead><tr><th>Staff</th><th>Role</th><th>Project</th><th>Registered device</th><th>Face template</th><th /></tr></thead>
          <tbody>
            {staff.map((s) => {
              const p = projects.find((x) => x.id === s.projectId)
              const [cls, label] = FACE[s.face]
              return (
                <tr key={s.id}>
                  <td><Who name={s.name} sub={s.id} /></td>
                  <td>{s.role}</td>
                  <td>{p ? <><span style={{ display: 'inline-block', width: 8, height: 8, borderRadius: 2, background: p.color, marginRight: 6 }} />{p.name}</> : <span style={{ color: 'var(--ink-3)' }}>Unassigned</span>}</td>
                  <td>{s.device}</td>
                  <td><span className={`pill ${cls}`}><ScanFace size={12} />{label}</span></td>
                  <td style={{ textAlign: 'right' }}>
                    {s.face !== 'enrolled' && (
                      <button className="btn sm dark" onClick={() => doEnroll(s)} disabled={enrolling === s.id}>
                        <Camera size={13} />{enrolling === s.id ? 'Capturing 5 angles…' : 'Enroll face'}
                      </button>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </>
  )
}

/* ---------------- Reports ---------------- */
export function Reports() {
  const { staff, records, projects } = useStore()
  const [proj, setProj] = useState(projects[0].id)
  const p = projects.find((x) => x.id === proj)

  const rows = useMemo(() => {
    const dates = [...new Set(records.filter((r) => r.projectId === proj).map((r) => r.date))]
    return staff.filter((s) => s.projectId === proj).map((s) => {
      const mine = records.filter((r) => r.staffId === s.id && r.projectId === proj)
      const ins = mine.filter((r) => r.type === 'in')
      const outs = mine.filter((r) => r.type === 'out')
      const ok = (r) => r.status === 'valid' || r.status === 'approved'
      return {
        s,
        workDays: dates.length,
        present: ins.filter(ok).length,
        late: ins.filter((r) => !r.timeOk).length,
        outside: mine.filter((r) => !r.gpsOk).length,
        liveFail: mine.filter((r) => !r.liveness.passed).length,
        early: outs.filter((r) => !r.timeOk).length,
        rejected: mine.filter((r) => r.status === 'rejected').length,
      }
    })
  }, [staff, records, proj])

  return (
    <>
      <div className="page-head">
        <div><h1>Reports</h1><p>Per-staff summary for the project period — ready for payroll or client billing.</p></div>
        <div className="actions">
          <select className="input" value={proj} onChange={(e) => setProj(e.target.value)}>{projects.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select>
          <button className="btn"><Download size={15} />Excel</button>
          <button className="btn"><Download size={15} />PDF</button>
        </div>
      </div>
      <div className="card">
        <div className="card-h"><span style={{ width: 10, height: 10, borderRadius: 3, background: p.color }} /><h3>{p.name}</h3><span className="sub">{p.client}</span></div>
        <table className="table">
          <thead><tr><th>Staff</th><th>Attendance</th><th>Present / days</th><th>Late in</th><th>Early out</th><th>Outside geofence</th><th>Liveness fail</th><th>Rejected</th></tr></thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan="8" className="empty">No data yet for this project.</td></tr>}
            {rows.map((r) => {
              const pct = r.workDays ? r.present / r.workDays : 0
              return (
                <tr key={r.s.id}>
                  <td><Who name={r.s.name} sub={r.s.role} /></td>
                  <td style={{ width: 160 }}><div className="row" style={{ gap: 8 }}><div className="bar" style={{ flex: 1, marginTop: 0 }}><i style={{ width: `${pct * 100}%`, background: pct > 0.9 ? 'var(--ok)' : pct > 0.75 ? '#e0a54a' : 'var(--bad)' }} /></div><b className="mono" style={{ fontSize: 12 }}>{Math.round(pct * 100)}%</b></div></td>
                  <td className="mono">{r.present} / {r.workDays}</td>
                  <td className="mono">{r.late || '—'}</td>
                  <td className="mono">{r.early || '—'}</td>
                  <td className="mono">{r.outside || '—'}</td>
                  <td className="mono">{r.liveFail || '—'}</td>
                  <td className="mono" style={{ color: r.rejected ? 'var(--bad)' : undefined }}>{r.rejected || '—'}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </>
  )
}
