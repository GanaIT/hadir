import { useEffect, useState } from 'react'
import { X, Crosshair, CalendarRange, Clock, Users, ShieldCheck, Search } from 'lucide-react'
import { useStore } from '../data/store'
import SiteMap from '../components/SiteMap'
import { Toggle, Avatar } from '../components/ui'
import { DAYS, fmtDate, toISODate, toMin } from '../lib/geo'

export default function Projects({ params, clearParams }) {
  const { projects, staff } = useStore()
  const [editing, setEditing] = useState(null)

  useEffect(() => {
    if (params?.create) setEditing('new')
    if (params?.open) setEditing(params.open)
    if (params) clearParams()
  }, [params, clearParams])

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Projects</h1>
          <p>Each project defines a geofence, an active period, and clock-in / clock-out windows.</p>
        </div>
        <div className="actions"><button className="btn primary" onClick={() => setEditing('new')}>+ New project</button></div>
      </div>

      <div className="grid g3">
        {projects.map((p) => {
          const team = staff.filter((s) => s.projectId === p.id)
          return (
            <button key={p.id} className="card proj-card" onClick={() => setEditing(p.id)}>
              <div className="map-mini"><SiteMap center={p} radius={p.radius} height={130} seed={p.id.charCodeAt(6)} color={p.color} showLabels={false} /></div>
              <div className="pc-b">
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <b style={{ fontSize: 15 }}>{p.name}</b>
                  <span style={{ marginLeft: 'auto' }} className={`pill ${p.status === 'active' ? 'ok' : 'info'}`}>{p.status === 'active' ? 'Active' : 'Scheduled'}</span>
                </div>
                <span style={{ fontSize: 12, color: 'var(--ink-3)' }}>{p.client}</span>
                <dl className="kv">
                  <dt>Period</dt><dd>{fmtDate(p.start)} – {fmtDate(p.end)}</dd>
                  <dt>Clock in</dt><dd className="mono">{p.clockIn.from} – {p.clockIn.to}</dd>
                  <dt>Clock out</dt><dd className="mono">{p.clockOut.from} – {p.clockOut.to}</dd>
                  <dt>Radius</dt><dd>{p.radius} m · {p.workDays.map((d) => DAYS[d][0]).join(' ')}</dd>
                </dl>
                <div style={{ display: 'flex', alignItems: 'center', marginTop: 4 }}>
                  {team.slice(0, 5).map((s, i) => <div key={s.id} style={{ marginLeft: i ? -8 : 0, border: '2px solid #fff', borderRadius: 12 }}><Avatar name={s.name} size={26} /></div>)}
                  <span style={{ fontSize: 12, color: 'var(--ink-2)', marginLeft: 8 }}>{team.length} staff</span>
                </div>
              </div>
            </button>
          )
        })}
      </div>

      {editing && <ProjectEditor id={editing} onClose={() => setEditing(null)} />}
    </>
  )
}

const COLORS = ['#2f6f4f', '#b5652b', '#3d5a8a', '#7a4b8c', '#2c7d7a']

function ProjectEditor({ id, onClose }) {
  const { projects, staff, saveProject, assignStaff, notify } = useStore()
  const existing = projects.find((p) => p.id === id)
  const today = new Date()
  const plus3 = new Date(today); plus3.setMonth(plus3.getMonth() + 3)
  const [p, setP] = useState(
    existing || {
      id: `PRJ-${String(projects.length + 1).padStart(3, '0')}`,
      name: '', client: '', address: '',
      lat: -8.6500, lng: 115.2167, radius: 100,
      start: toISODate(today), end: toISODate(plus3),
      clockIn: { from: '08:00', to: '09:00' }, clockOut: { from: '17:00', to: '18:00' },
      workDays: [1, 2, 3, 4, 5], liveness: true, allowException: true,
      status: 'active', color: COLORS[projects.length % COLORS.length],
    },
  )
  const [team, setTeam] = useState(() => staff.filter((s) => s.projectId === p.id).map((s) => s.id))
  const set = (k, v) => setP((x) => ({ ...x, [k]: v }))
  const setWin = (k, part, v) => setP((x) => ({ ...x, [k]: { ...x[k], [part]: v } }))

  const preset = (months) => {
    const s = new Date(p.start); const e = new Date(s); e.setMonth(e.getMonth() + months); set('end', toISODate(e))
  }
  const days = Math.round((new Date(p.end) - new Date(p.start)) / 864e5)
  const valid = p.name.trim() && p.end > p.start && toMin(p.clockIn.to) > toMin(p.clockIn.from) && toMin(p.clockOut.to) > toMin(p.clockOut.from) && toMin(p.clockOut.from) > toMin(p.clockIn.to)

  const save = () => {
    const status = p.start > toISODate(today) ? 'scheduled' : 'active'
    saveProject({ ...p, status })
    staff.forEach((s) => {
      if (team.includes(s.id) && s.projectId !== p.id) assignStaff(s.id, p.id)
      if (!team.includes(s.id) && s.projectId === p.id) assignStaff(s.id, null)
    })
    notify(existing ? 'Project updated — staff apps synced' : 'Project created — staff notified')
    onClose()
  }

  // timeline 05:00 → 21:00
  const T0 = 5 * 60, T1 = 21 * 60
  const pos = (t) => `${((toMin(t) - T0) / (T1 - T0)) * 100}%`
  const width = (w) => `${((toMin(w.to) - toMin(w.from)) / (T1 - T0)) * 100}%`

  return (
    <div className="drawer-bg" onClick={onClose}>
      <div className="drawer" onClick={(e) => e.stopPropagation()}>
        <div className="drawer-h">
          <div>
            <h2 style={{ fontSize: 19 }}>{existing ? 'Edit project' : 'New project'}</h2>
            <span style={{ fontSize: 12, color: 'var(--ink-3)' }}>{p.id}</span>
          </div>
          <div style={{ marginLeft: 'auto', display: 'flex', gap: 8 }}>
            <button className="btn" onClick={onClose}>Cancel</button>
            <button className="btn primary" disabled={!valid} onClick={save}>{existing ? 'Save changes' : 'Create project'}</button>
            <button className="btn" onClick={onClose} aria-label="Close"><X size={16} /></button>
          </div>
        </div>

        <div className="drawer-b">
          <div className="card card-b grid g2">
            <div className="field" style={{ gridColumn: '1 / -1' }}><label>Project name</label><input className="input" value={p.name} onChange={(e) => set('name', e.target.value)} placeholder="e.g. Warehouse Construction — Gianyar" /></div>
            <div className="field"><label>Client</label><input className="input" value={p.client} onChange={(e) => set('client', e.target.value)} placeholder="Company name" /></div>
            <div className="field"><label>Color</label>
              <div className="row">{COLORS.map((c) => <button key={c} onClick={() => set('color', c)} style={{ width: 28, height: 28, borderRadius: 8, background: c, border: p.color === c ? '3px solid var(--ink)' : '3px solid transparent' }} />)}</div>
            </div>
          </div>

          <div className="card">
            <div className="card-h"><Crosshair size={16} /><h3>Site location & geofence</h3><span className="sub">Click the map to move the pin</span></div>
            <div className="card-b grid" style={{ gap: 12 }}>
              <div className="row">
                <div style={{ position: 'relative', flex: 1 }}>
                  <Search size={15} style={{ position: 'absolute', left: 11, top: 12, color: 'var(--ink-3)' }} />
                  <input className="input" style={{ paddingLeft: 32 }} value={p.address} onChange={(e) => set('address', e.target.value)} placeholder="Search address (Google Places in production)" />
                </div>
              </div>
              <div style={{ borderRadius: 12, overflow: 'hidden', border: '1px solid var(--line)' }}>
                <SiteMap center={p} radius={p.radius} height={280} seed={p.id.charCodeAt(6)} color={p.color} onPick={(lat, lng) => setP((x) => ({ ...x, lat, lng }))} />
              </div>
              <div className="grid g3">
                <div className="field"><label>Latitude</label><input className="input mono" type="number" step="0.0001" value={p.lat} onChange={(e) => set('lat', +e.target.value)} /></div>
                <div className="field"><label>Longitude</label><input className="input mono" type="number" step="0.0001" value={p.lng} onChange={(e) => set('lng', +e.target.value)} /></div>
                <div className="field"><label>Radius — <span className="mono">{p.radius} m</span></label><input type="range" min="25" max="500" step="5" value={p.radius} onChange={(e) => set('radius', +e.target.value)} /><span className="help">GPS accuracy on budget phones is ±10–30 m; 75 m+ recommended.</span></div>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-h"><CalendarRange size={16} /><h3>Active period</h3><span className="sub">{days} days</span>
              <div className="right">{[1, 3, 6].map((m) => <button key={m} className="btn sm" onClick={() => preset(m)}>{m} mo</button>)}</div>
            </div>
            <div className="card-b grid g2">
              <div className="field"><label>Start date</label><input className="input" type="date" value={p.start} onChange={(e) => set('start', e.target.value)} /></div>
              <div className="field"><label>End date</label><input className="input" type="date" value={p.end} onChange={(e) => set('end', e.target.value)} /></div>
              <div className="field" style={{ gridColumn: '1 / -1' }}><label>Working days</label>
                <div className="days">{[1, 2, 3, 4, 5, 6, 0].map((d) => (
                  <button key={d} className={`day ${p.workDays.includes(d) ? 'on' : ''}`} onClick={() => set('workDays', p.workDays.includes(d) ? p.workDays.filter((x) => x !== d) : [...p.workDays, d])}>{DAYS[d]}</button>
                ))}</div>
                <span className="help">Public holidays (Nyepi, Galungan, Kuningan…) can be excluded from a holiday calendar in production.</span>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-h"><Clock size={16} /><h3>Time windows</h3></div>
            <div className="card-b grid" style={{ gap: 14 }}>
              <div className="grid g2">
                <div className="field"><label>Clock-in window</label><div className="row"><input className="input mono" type="time" value={p.clockIn.from} onChange={(e) => setWin('clockIn', 'from', e.target.value)} />–<input className="input mono" type="time" value={p.clockIn.to} onChange={(e) => setWin('clockIn', 'to', e.target.value)} /></div></div>
                <div className="field"><label>Clock-out window</label><div className="row"><input className="input mono" type="time" value={p.clockOut.from} onChange={(e) => setWin('clockOut', 'from', e.target.value)} />–<input className="input mono" type="time" value={p.clockOut.to} onChange={(e) => setWin('clockOut', 'to', e.target.value)} /></div></div>
              </div>
              <div className="timeline" style={{ marginBottom: 18 }}>
                <div className="win" style={{ left: pos(p.clockIn.from), width: width(p.clockIn), background: 'var(--ok-soft)', color: 'var(--ok)', border: '1px solid #b8dcc6' }}>IN</div>
                <div className="win" style={{ left: pos(p.clockOut.from), width: width(p.clockOut), background: 'var(--info-soft)', color: 'var(--info)', border: '1px solid #c3d0e8' }}>OUT</div>
                {[6, 8, 10, 12, 14, 16, 18, 20].map((h) => <span key={h} className="tick" style={{ left: `${((h * 60 - T0) / (T1 - T0)) * 100}%` }}>{String(h).padStart(2, '0')}:00</span>)}
              </div>
              {!valid && p.name && <span className="pill bad" style={{ alignSelf: 'start' }}>Check windows: each must end after it starts, and clock-out must come after clock-in.</span>}
            </div>
          </div>

          <div className="card">
            <div className="card-h"><ShieldCheck size={16} /><h3>Verification rules</h3></div>
            <div className="card-b grid" style={{ gap: 12 }}>
              <Toggle checked={p.liveness} onChange={(v) => set('liveness', v)} label="Require face liveness scan on every clock-in and clock-out" />
              <Toggle checked={p.allowException} onChange={(v) => set('allowException', v)} label="Allow staff to submit an exception (with reason) when a check fails" />
              <div style={{ fontSize: 12, color: 'var(--ink-3)', background: '#faf9f5', padding: 10, borderRadius: 10 }}>Always on: mock-location detection, rooted/jailbroken device block, one registered device per staff.</div>
            </div>
          </div>

          <div className="card">
            <div className="card-h"><Users size={16} /><h3>Assigned staff</h3><span className="sub">{team.length} selected</span></div>
            <div className="card-b" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))', gap: 8 }}>
              {staff.map((s) => {
                const on = team.includes(s.id)
                const other = s.projectId && s.projectId !== p.id ? projects.find((x) => x.id === s.projectId) : null
                return (
                  <label key={s.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: 8, borderRadius: 10, border: `1px solid ${on ? 'var(--brand-2)' : 'var(--line)'}`, background: on ? 'var(--brand-soft)' : '#fff', cursor: 'pointer' }}>
                    <input type="checkbox" checked={on} onChange={() => setTeam((t) => (on ? t.filter((x) => x !== s.id) : [...t, s.id]))} style={{ accentColor: 'var(--brand)' }} />
                    <Avatar name={s.name} size={28} />
                    <div style={{ fontSize: 12.5, lineHeight: 1.3 }}><b>{s.name}</b><div style={{ color: 'var(--ink-3)', fontSize: 11.5 }}>{other ? `Now on ${other.name.split(' ')[0]}…` : s.role}</div></div>
                  </label>
                )
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
