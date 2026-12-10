import { createContext, useContext, useMemo, useState } from 'react'
import { distanceMeters, inWindow, isWorkDay, toISODate, rng } from '../lib/geo'

/* ------------------------------------------------------------------ */
/*  Mock data — replace with API calls (NestJS / Java backend) later  */
/* ------------------------------------------------------------------ */

const TODAY = new Date()
TODAY.setHours(0, 0, 0, 0)
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x }

export const seedProjects = [
  {
    id: 'PRJ-001',
    name: 'Office Tower Renovation',
    client: 'PT Bali Graha Mandiri',
    address: 'Jl. Raya Puputan No. 88, Renon, Denpasar',
    lat: -8.6705, lng: 115.2337, radius: 100,
    start: toISODate(addDays(TODAY, -40)), end: toISODate(addDays(TODAY, 50)),
    clockIn: { from: '08:00', to: '09:00' },
    clockOut: { from: '17:00', to: '18:00' },
    workDays: [1, 2, 3, 4, 5],
    liveness: true, allowException: true,
    status: 'active', color: '#2f6f4f',
  },
  {
    id: 'PRJ-002',
    name: 'Villa Cluster Build — Canggu',
    client: 'Seminyak Living Group',
    address: 'Jl. Pantai Batu Bolong, Canggu, Badung',
    lat: -8.6555, lng: 115.1300, radius: 150,
    start: toISODate(addDays(TODAY, -15)), end: toISODate(addDays(TODAY, 75)),
    clockIn: { from: '07:30', to: '08:30' },
    clockOut: { from: '16:30', to: '17:30' },
    workDays: [1, 2, 3, 4, 5, 6],
    liveness: true, allowException: true,
    status: 'active', color: '#b5652b',
  },
  {
    id: 'PRJ-003',
    name: 'Hotel Facility Maintenance',
    client: 'Nusa Dua Resort Management',
    address: 'Kawasan ITDC, Nusa Dua, Badung',
    lat: -8.8008, lng: 115.2310, radius: 250,
    start: toISODate(addDays(TODAY, 20)), end: toISODate(addDays(TODAY, 110)),
    clockIn: { from: '08:00', to: '09:00' },
    clockOut: { from: '17:00', to: '18:00' },
    workDays: [1, 2, 3, 4, 5],
    liveness: true, allowException: false,
    status: 'scheduled', color: '#3d5a8a',
  },
]

export const seedStaff = [
  { id: 'EMP-101', name: 'Made Wirawan', role: 'Site Supervisor', projectId: 'PRJ-001', face: 'enrolled', device: 'Samsung A54' },
  { id: 'EMP-102', name: 'Ni Luh Sari', role: 'Civil Engineer', projectId: 'PRJ-001', face: 'enrolled', device: 'iPhone 13' },
  { id: 'EMP-103', name: 'Komang Adi', role: 'Electrician', projectId: 'PRJ-001', face: 'enrolled', device: 'Redmi Note 12' },
  { id: 'EMP-104', name: 'Ketut Arya', role: 'Mason', projectId: 'PRJ-001', face: 'enrolled', device: 'Oppo A78' },
  { id: 'EMP-105', name: 'Putu Ayu', role: 'Safety Officer', projectId: 'PRJ-001', face: 'pending', device: 'Vivo Y36' },
  { id: 'EMP-201', name: 'Gede Pratama', role: 'Foreman', projectId: 'PRJ-002', face: 'enrolled', device: 'Samsung A34' },
  { id: 'EMP-202', name: 'Wayan Surya', role: 'Carpenter', projectId: 'PRJ-002', face: 'enrolled', device: 'Redmi 13C' },
  { id: 'EMP-203', name: 'Kadek Dewi', role: 'Admin Site', projectId: 'PRJ-002', face: 'enrolled', device: 'iPhone 12' },
  { id: 'EMP-204', name: 'Nyoman Bagus', role: 'Plumber', projectId: 'PRJ-002', face: 'not_enrolled', device: '—' },
  { id: 'EMP-301', name: 'Agus Saputra', role: 'Technician', projectId: 'PRJ-003', face: 'enrolled', device: 'Samsung A15' },
]

/** The staff member "logged in" on the demo phone */
export const DEMO_STAFF_ID = 'EMP-101'

/* Generate believable history for past working days */
function seedRecords(projects, staff) {
  const r = rng(42)
  const out = []
  let n = 1
  const pad = (x) => String(x).padStart(2, '0')
  const t = (h, m) => `${pad(h)}:${pad(m)}`
  for (let d = 14; d >= 1; d--) {
    const day = addDays(TODAY, -d)
    for (const s of staff) {
      const p = projects.find((x) => x.id === s.projectId)
      if (!p || p.status !== 'active' || !isWorkDay(p, day) || toISODate(day) < p.start) continue
      if (s.face === 'not_enrolled') continue
      if (r() < 0.06) continue // absent
      const date = toISODate(day)
      // clock in
      const [ih] = p.clockIn.from.split(':').map(Number)
      const late = r() < 0.1
      const inTime = late ? t(ih + 1, Math.floor(r() * 30) + 2) : t(ih, Math.floor(r() * 50) + 3)
      const far = r() < 0.05
      const dist = far ? Math.round(p.radius + 40 + r() * 400) : Math.round(r() * p.radius * 0.8)
      const spoof = r() < 0.025
      const score = spoof ? +(0.2 + r() * 0.3).toFixed(2) : +(0.9 + r() * 0.09).toFixed(2)
      const flagged = late || far || spoof
      out.push({
        id: `ATT-${String(n++).padStart(5, '0')}`, staffId: s.id, projectId: p.id, date, type: 'in', time: inTime,
        distance: dist, gpsOk: !far, timeOk: !late, liveness: { score, passed: !spoof },
        status: flagged ? (r() < 0.5 ? 'approved' : 'rejected') : 'valid',
        reason: flagged ? (far ? 'Parked outside site, gate was closed' : late ? 'Traffic on Bypass Ngurah Rai' : '') : '',
      })
      // clock out
      const [oh] = p.clockOut.from.split(':').map(Number)
      const early = r() < 0.05
      out.push({
        id: `ATT-${String(n++).padStart(5, '0')}`, staffId: s.id, projectId: p.id, date, type: 'out',
        time: early ? t(oh - 1, Math.floor(r() * 50) + 5) : t(oh, Math.floor(r() * 55) + 1),
        distance: Math.round(r() * p.radius * 0.7), gpsOk: true, timeOk: !early,
        liveness: { score: +(0.9 + r() * 0.09).toFixed(2), passed: true },
        status: early ? 'approved' : 'valid', reason: early ? 'Permission from supervisor — family ceremony' : '',
      })
    }
  }
  // today: a few already clocked in (+ one pending exception)
  const today = toISODate(TODAY)
  const todayIns = [
    ['EMP-102', '08:12', 34, 0.97], ['EMP-103', '08:31', 61, 0.95], ['EMP-104', '08:47', 12, 0.93],
    ['EMP-201', '07:41', 88, 0.96], ['EMP-202', '08:05', 40, 0.94],
  ]
  for (const [sid, time, dist, score] of todayIns) {
    const s = staff.find((x) => x.id === sid)
    out.push({ id: `ATT-${String(n++).padStart(5, '0')}`, staffId: sid, projectId: s.projectId, date: today, type: 'in', time, distance: dist, gpsOk: true, timeOk: true, liveness: { score, passed: true }, status: 'valid', reason: '' })
  }
  out.push({ id: `ATT-${String(n++).padStart(5, '0')}`, staffId: 'EMP-203', projectId: 'PRJ-002', date: today, type: 'in', time: '08:44', distance: 312, gpsOk: false, timeOk: false, liveness: { score: 0.95, passed: true }, status: 'pending', reason: 'Picking up materials at the supplier in Kerobokan first' })
  out.push({ id: `ATT-${String(n++).padStart(5, '0')}`, staffId: 'EMP-105', projectId: 'PRJ-001', date: today, type: 'in', time: '08:22', distance: 45, gpsOk: true, timeOk: true, liveness: { score: 0.31, passed: false }, status: 'pending', reason: 'Face scan failed 3x — low light in site container' })
  return out
}

/* ------------------------------------------------------------------ */

const Ctx = createContext(null)

export function StoreProvider({ children }) {
  const [projects, setProjects] = useState(seedProjects)
  const [staff, setStaff] = useState(seedStaff)
  const [records, setRecords] = useState(() => seedRecords(seedProjects, seedStaff))
  const [toast, setToast] = useState(null)

  const api = useMemo(() => ({
    projects, staff, records, toast,
    today: toISODate(TODAY),
    notify(msg) { setToast({ msg, id: Date.now() }); setTimeout(() => setToast(null), 2600) },
    saveProject(p) {
      setProjects((ps) => (ps.some((x) => x.id === p.id) ? ps.map((x) => (x.id === p.id ? p : x)) : [...ps, p]))
    },
    assignStaff(staffId, projectId) {
      setStaff((ss) => ss.map((s) => (s.id === staffId ? { ...s, projectId } : s)))
    },
    enrollFace(staffId) {
      setStaff((ss) => ss.map((s) => (s.id === staffId ? { ...s, face: 'enrolled' } : s)))
    },
    addRecord(rec) {
      setRecords((rs) => [...rs, { ...rec, id: `ATT-${String(rs.length + 1).padStart(5, '0')}` }])
    },
    review(id, status) {
      setRecords((rs) => rs.map((r) => (r.id === id ? { ...r, status } : r)))
    },
    /** Server-side validation. The phone does the same check, but the server is the source of truth. */
    validate(projectId, { lat, lng, time, date, livenessScore }) {
      const p = projects.find((x) => x.id === projectId)
      const distance = Math.round(distanceMeters(p.lat, p.lng, lat, lng))
      const d = new Date(date)
      const inPeriod = toISODate(d) >= p.start && toISODate(d) <= p.end
      return {
        distance,
        gpsOk: distance <= p.radius,
        inPeriod,
        workDay: isWorkDay(p, d),
        clockInOk: inWindow(time, p.clockIn),
        clockOutOk: inWindow(time, p.clockOut),
        livenessOk: livenessScore >= 0.8,
      }
    },
  }), [projects, staff, records, toast])

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>
}

export const useStore = () => useContext(Ctx)
