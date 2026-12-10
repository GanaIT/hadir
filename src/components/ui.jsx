import { Check, X, MapPin, Clock, ScanFace } from 'lucide-react'
import { initials } from '../lib/geo'

const AV_COLORS = ['#1d5a3f', '#b5652b', '#3d5a8a', '#7a4b8c', '#2c7d7a', '#8a6d1d', '#a2405a']
export function Avatar({ name, size = 32 }) {
  const c = AV_COLORS[name.charCodeAt(0) % AV_COLORS.length]
  return <div className="av" style={{ background: c, width: size, height: size, fontSize: size * 0.36 }}>{initials(name)}</div>
}

export function Who({ name, sub, size }) {
  return (
    <div className="who">
      <Avatar name={name} size={size} />
      <div><b>{name}</b>{sub && <span>{sub}</span>}</div>
    </div>
  )
}

const STATUS = {
  valid: ['ok', 'Valid'],
  approved: ['info', 'Approved'],
  pending: ['warn', 'Needs review'],
  rejected: ['bad', 'Rejected'],
}
export function StatusPill({ status }) {
  const [cls, label] = STATUS[status] || ['mute', status]
  return <span className={`pill ${cls}`}>{label}</span>
}

export function Checks({ rec }) {
  const items = [
    [rec.gpsOk, MapPin, `GPS: ${rec.distance} m from site`],
    [rec.timeOk, Clock, `Time window: ${rec.time}`],
    [rec.liveness.passed, ScanFace, `Liveness score ${rec.liveness.score}`],
  ]
  return (
    <div className="checks">
      {items.map(([ok, Icon, title], i) => (
        <span key={i} className={`chk ${ok ? 'ok' : 'bad'}`} title={title}><Icon size={13} strokeWidth={2.5} /></span>
      ))}
    </div>
  )
}

export const Yes = () => <Check size={14} strokeWidth={3} />
export const No = () => <X size={14} strokeWidth={3} />

export function Toggle({ checked, onChange, label }) {
  return (
    <label className="toggle">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="sw" />
      {label}
    </label>
  )
}
