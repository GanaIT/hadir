import { useMemo, useRef } from 'react'
import { distanceMeters, offsetLatLng, rng } from '../lib/geo'

/**
 * Stylised offline map (prototype only).
 * In production swap for Google Maps / Leaflet + OSM — same props: center, radius, user, onPick.
 */
export default function SiteMap({ center, radius, user, onPick, height = 260, seed = 7, color = '#1d5a3f', showLabels = true }) {
  const ref = useRef(null)
  const span = Math.max(radius * 3.4, user ? distanceMeters(center.lat, center.lng, user.lat, user.lng) * 2.4 : 0, 320)
  const W = 600
  const H = 400
  const mPerPx = span / W

  const { roads, blocks } = useMemo(() => {
    const r = rng(seed * 997)
    const roads = []
    for (let i = 0; i < 5; i++) roads.push({ x1: -50, y1: r() * H, x2: W + 50, y2: r() * H, w: i === 0 ? 14 : 6 + r() * 4 })
    for (let i = 0; i < 4; i++) roads.push({ x1: r() * W, y1: -50, x2: r() * W, y2: H + 50, w: i === 0 ? 12 : 6 + r() * 4 })
    const blocks = []
    for (let i = 0; i < 46; i++) blocks.push({ x: r() * W, y: r() * H, w: 18 + r() * 46, h: 14 + r() * 36, g: r() < 0.18 })
    return { roads, blocks }
  }, [seed])

  const toXY = (p) => {
    const north = (p.lat - center.lat) * 111320
    const east = (p.lng - center.lng) * 111320 * Math.cos((center.lat * Math.PI) / 180)
    return { x: W / 2 + east / mPerPx, y: H / 2 - north / mPerPx }
  }
  const rPx = radius / mPerPx
  const u = user ? toXY(user) : null
  const dist = user ? distanceMeters(center.lat, center.lng, user.lat, user.lng) : 0
  const inside = user && dist <= radius

  const click = (e) => {
    if (!onPick) return
    const rect = ref.current.getBoundingClientRect()
    const x = ((e.clientX - rect.left) / rect.width) * W
    const y = ((e.clientY - rect.top) / rect.height) * H
    const east = (x - W / 2) * mPerPx
    const north = -(y - H / 2) * mPerPx
    const p = offsetLatLng(center.lat, center.lng, north, east)
    onPick(+p.lat.toFixed(6), +p.lng.toFixed(6))
  }

  const scaleM = span > 1500 ? 500 : span > 700 ? 200 : 100

  return (
    <svg ref={ref} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" style={{ width: '100%', height, display: 'block', cursor: onPick ? 'crosshair' : 'default', background: '#ebe7dc' }} onClick={click}>
      {blocks.map((b, i) => <rect key={i} x={b.x} y={b.y} width={b.w} height={b.h} rx="3" fill={b.g ? '#cfe0c4' : '#ddd8cb'} />)}
      {roads.map((r, i) => <line key={i} {...r} stroke="#fffdf7" strokeWidth={r.w} strokeLinecap="round" />)}
      {roads.slice(0, 1).map((r, i) => <line key={'c' + i} {...r} stroke="#f2d88f" strokeWidth={3} strokeDasharray="10 8" />)}

      <circle cx={W / 2} cy={H / 2} r={rPx} fill={color} fillOpacity=".14" stroke={color} strokeWidth="2.5" strokeDasharray="7 5" />
      {showLabels && (
        <g>
          <line x1={W / 2} y1={H / 2} x2={W / 2 + rPx} y2={H / 2} stroke={color} strokeWidth="1.5" />
          <rect x={W / 2 + rPx / 2 - 26} y={H / 2 - 22} width="52" height="18" rx="9" fill={color} />
          <text x={W / 2 + rPx / 2} y={H / 2 - 9} textAnchor="middle" fontSize="11" fontWeight="700" fill="#fff">{radius} m</text>
        </g>
      )}
      {/* site pin */}
      <g transform={`translate(${W / 2} ${H / 2})`}>
        <path d="M0 0 C -12 -16 -14 -22 -14 -28 A 14 14 0 1 1 14 -28 C 14 -22 12 -16 0 0 Z" fill={color} stroke="#fff" strokeWidth="2" />
        <circle cy="-28" r="5" fill="#fff" />
      </g>

      {u && (
        <g>
          <line x1={W / 2} y1={H / 2} x2={u.x} y2={u.y} stroke={inside ? '#2f7a57' : '#b9402c'} strokeWidth="2" strokeDasharray="4 4" />
          <circle cx={u.x} cy={u.y} r="22" fill={inside ? '#2f7a57' : '#b9402c'} fillOpacity=".18" className="pulse" />
          <circle cx={u.x} cy={u.y} r="9" fill="#3d7bf0" stroke="#fff" strokeWidth="3" />
        </g>
      )}

      {/* scale bar */}
      <g transform={`translate(16 ${H - 22})`}>
        <rect x="-6" y="-14" width={scaleM / mPerPx + 52} height="26" rx="7" fill="#fff" fillOpacity=".85" />
        <line x1="0" y1="0" x2={scaleM / mPerPx} y2="0" stroke="#15201a" strokeWidth="3" />
        <text x={scaleM / mPerPx + 6} y="4" fontSize="11" fontWeight="700" fill="#15201a">{scaleM} m</text>
      </g>
    </svg>
  )
}
