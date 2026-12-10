import { useEffect, useRef, useState } from 'react'
import { Home, History, User, MapPin, Clock, ScanFace, ChevronLeft, LogIn, LogOut, CheckCircle2, XCircle, Loader2, Wifi, BatteryFull, Signal, ShieldCheck, Cpu, FlaskConical, Eye, MoveLeft, Smile, AlertTriangle, CalendarCheck } from 'lucide-react'
import { useStore, DEMO_STAFF_ID } from '../data/store'
import SiteMap from '../components/SiteMap'
import { Avatar, Checks, StatusPill } from '../components/ui'
import { fmtDate, fromMin, inWindow, offsetLatLng, toMin } from '../lib/geo'

const LOCS = {
  onsite: { label: 'On site (35 m)', north: 20, east: 28 },
  edge: { label: 'Just outside (140 m)', north: 90, east: 107 },
  far: { label: 'Home (2.3 km)', north: 1400, east: -1800 },
}

export default function StaffApp({ fullscreen = false }) {
  const { staff, projects } = useStore()
  const me = staff.find((s) => s.id === DEMO_STAFF_ID)
  const project = projects.find((p) => p.id === me.projectId)

  // demo controls
  const [simTime, setSimTime] = useState(toMin('08:20'))
  const [loc, setLoc] = useState('onsite')
  const [spoof, setSpoof] = useState(false)
  const [useCam, setUseCam] = useState(true)

  const [tab, setTab] = useState('home')
  const [flow, setFlow] = useState(null) // 'in' | 'out' | null

  const pos = offsetLatLng(project.lat, project.lng, LOCS[loc].north, LOCS[loc].east)
  const ctx = { me, project, time: fromMin(simTime), pos, spoof, useCam }

  const phone = (
    <div className={fullscreen ? 'phone-full' : 'phone'}>
      {!fullscreen && <div className="notch" />}
      <div className="screen">
        <div className="status-bar"><span className="mono">{fromMin(simTime)}</span><span style={{ display: 'flex', gap: 5 }}><Signal size={14} /><Wifi size={14} /><BatteryFull size={16} /></span></div>
        {flow ? (
          <ClockFlow type={flow} ctx={ctx} onExit={() => { setFlow(null); setTab('home') }} />
        ) : (
          <>
            <div className="app-body">
              {tab === 'home' && <HomeTab ctx={ctx} onStart={setFlow} />}
              {tab === 'history' && <HistoryTab ctx={ctx} />}
              {tab === 'profile' && <ProfileTab ctx={ctx} />}
            </div>
            <nav className="tabbar">
              {[['home', 'Today', Home], ['history', 'History', History], ['profile', 'Profile', User]].map(([k, l, I]) => (
                <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}><I size={21} />{l}</button>
              ))}
            </nav>
          </>
        )}
      </div>
    </div>
  )

  const demo = (
    <div className="demo">
      <h4><FlaskConical size={13} />Prototype controls — simulate conditions</h4>
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700 }}><span>Phone time</span><span className="mono">{fromMin(simTime)}</span></div>
        <input type="range" min={6 * 60} max={20 * 60} step={5} value={simTime} onChange={(e) => setSimTime(+e.target.value)} />
        <div className="chips">{['07:45', '08:20', '09:25', '17:15', '18:40'].map((t) => <button key={t} className={`chip ${fromMin(simTime) === t ? 'on' : ''}`} onClick={() => setSimTime(toMin(t))}>{t}</button>)}</div>
      </div>
      <div>
        <div style={{ fontWeight: 700, marginBottom: 4 }}>GPS position</div>
        <div className="chips">{Object.entries(LOCS).map(([k, v]) => <button key={k} className={`chip ${loc === k ? 'on' : ''}`} onClick={() => setLoc(k)}>{v.label}</button>)}</div>
      </div>
      <div>
        <div style={{ fontWeight: 700, marginBottom: 4 }}>Face scan</div>
        <div className="chips">
          <button className={`chip ${!spoof ? 'on' : ''}`} onClick={() => setSpoof(false)}>Real face</button>
          <button className={`chip ${spoof ? 'on' : ''}`} onClick={() => setSpoof(true)}>Photo / screen spoof</button>
          <button className={`chip ${useCam ? 'on' : ''}`} onClick={() => setUseCam(!useCam)}>Camera {useCam ? 'on' : 'off'}</button>
        </div>
      </div>
    </div>
  )

  if (fullscreen) return <div>{phone}{demo}</div>
  return <>{phone}{demo}</>
}

/* ---------------- tabs ---------------- */

function useMyToday(me) {
  const { records, today } = useStore()
  const mine = records.filter((r) => r.staffId === me.id && r.date === today)
  return { rin: mine.find((r) => r.type === 'in'), rout: mine.find((r) => r.type === 'out') }
}

function HomeTab({ ctx, onStart }) {
  const { me, project, time } = ctx
  const { today } = useStore()
  const { rin, rout } = useMyToday(me)
  const next = !rin ? 'in' : !rout ? 'out' : null
  const win = next === 'in' ? project.clockIn : project.clockOut
  const t = toMin(time)
  let hint = ''
  if (next) {
    if (inWindow(time, win)) hint = `Window open · closes at ${win.to}`
    else if (t < toMin(win.from)) hint = `Window opens at ${win.from}`
    else hint = `Window closed at ${win.to} — you can still submit with a reason`
  }
  const open = next && inWindow(time, win)

  return (
    <>
      <div className="row" style={{ marginTop: 4 }}>
        <Avatar name={me.name} size={40} />
        <div><div style={{ fontSize: 12, color: 'var(--ink-3)' }}>{toMin(time) < 11 * 60 ? 'Selamat pagi,' : toMin(time) < 15 * 60 ? 'Selamat siang,' : 'Selamat sore,'}</div><b style={{ fontSize: 16 }}>{me.name}</b></div>
      </div>

      <div className="hero">
        <div className="glow" />
        <div className="muted">{fmtDate(today, { weekday: 'long', day: 'numeric', month: 'long' })}</div>
        <div className="clock mono" style={{ margin: '6px 0 10px' }}>{time}</div>
        <div style={{ display: 'flex', gap: 18 }}>
          <div><div className="muted">Clock in</div><b className="mono" style={{ fontSize: 17 }}>{rin ? rin.time : '--:--'}</b></div>
          <div><div className="muted">Clock out</div><b className="mono" style={{ fontSize: 17 }}>{rout ? rout.time : '--:--'}</b></div>
          {rin && <div style={{ marginLeft: 'auto', alignSelf: 'end' }}><StatusPill status={rin.status} /></div>}
        </div>
      </div>

      {next ? (
        <div>
          <button className={`big-cta ${next === 'out' ? 'out' : ''}`} onClick={() => onStart(next)}>
            {next === 'in' ? <LogIn size={20} /> : <LogOut size={20} />} Clock {next}
          </button>
          <div style={{ textAlign: 'center', fontSize: 12, marginTop: 8, color: open ? 'var(--ok)' : 'var(--warn)', fontWeight: 600 }}>{hint}</div>
        </div>
      ) : (
        <div className="m-card" style={{ textAlign: 'center', background: 'var(--ok-soft)', borderColor: 'transparent' }}>
          <CalendarCheck size={26} color="var(--ok)" />
          <b style={{ display: 'block', marginTop: 4 }}>Done for today</b>
          <span style={{ fontSize: 12, color: 'var(--ink-2)' }}>Terima kasih — see you tomorrow.</span>
        </div>
      )}

      <div className="m-card" style={{ padding: 0, overflow: 'hidden' }}>
        <SiteMap center={project} radius={project.radius} user={ctx.pos} height={130} seed={project.id.charCodeAt(6)} color={project.color} showLabels={false} />
        <div style={{ padding: 12 }}>
          <div className="m-label">Today's site</div>
          <b style={{ fontSize: 14 }}>{project.name}</b>
          <div style={{ fontSize: 12, color: 'var(--ink-3)' }}>{project.address}</div>
        </div>
      </div>

      <div className="grid" style={{ gap: 10, gridTemplateColumns: '1fr 1fr' }}>
        <div className="m-card"><div className="m-label">In window</div><div className="m-val mono">{project.clockIn.from}–{project.clockIn.to}</div></div>
        <div className="m-card"><div className="m-label">Out window</div><div className="m-val mono">{project.clockOut.from}–{project.clockOut.to}</div></div>
      </div>
    </>
  )
}

function HistoryTab({ ctx }) {
  const { records } = useStore()
  const mine = records.filter((r) => r.staffId === ctx.me.id).sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time))
  const byDate = {}
  mine.forEach((r) => { (byDate[r.date] ||= []).push(r) })
  const days = Object.keys(byDate)
  const ok = mine.filter((r) => r.type === 'in' && (r.status === 'valid' || r.status === 'approved')).length
  return (
    <>
      <h2 style={{ fontSize: 22, marginTop: 4 }}>History</h2>
      <div className="m-card row">
        <div className="m-icon" style={{ background: 'var(--ok-soft)', color: 'var(--ok)' }}><ShieldCheck size={18} /></div>
        <div><div className="m-label">Verified days</div><div className="m-val">{ok} of {days.length}</div></div>
      </div>
      {days.map((d) => (
        <div key={d} className="m-card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <b style={{ fontSize: 13 }}>{fmtDate(d, { weekday: 'short', day: 'numeric', month: 'short' })}</b>
          {byDate[d].sort((a, b) => a.time.localeCompare(b.time)).map((r) => (
            <div key={r.id} className="row" style={{ fontSize: 13 }}>
              <span className={`pill ${r.type === 'in' ? 'ok' : 'info'}`} style={{ width: 40, justifyContent: 'center' }}>{r.type.toUpperCase()}</span>
              <b className="mono">{r.time}</b>
              <div style={{ marginLeft: 'auto' }}><Checks rec={r} /></div>
            </div>
          ))}
        </div>
      ))}
    </>
  )
}

function ProfileTab({ ctx }) {
  const { me, project } = ctx
  return (
    <>
      <div style={{ textAlign: 'center', marginTop: 10 }}>
        <div style={{ display: 'inline-block' }}><Avatar name={me.name} size={72} /></div>
        <h2 style={{ fontSize: 19, marginTop: 8 }}>{me.name}</h2>
        <div style={{ fontSize: 13, color: 'var(--ink-3)' }}>{me.role} · {me.id}</div>
      </div>
      <div className="m-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <Line icon={ScanFace} label="Face template" val="Enrolled · 5 angles" ok />
        <Line icon={ShieldCheck} label="Registered device" val={`${me.device} · bound`} ok />
        <Line icon={MapPin} label="Assigned project" val={project.name} />
        <Line icon={Clock} label="Project period" val={`${fmtDate(project.start)} – ${fmtDate(project.end)}`} />
      </div>
      <div className="m-card" style={{ fontSize: 12, color: 'var(--ink-2)', lineHeight: 1.5 }}>
        <b style={{ display: 'block', marginBottom: 4 }}>Privacy</b>
        Your face is checked on this phone. Only a match score and one low-res snapshot per scan are sent to the company, kept for the project period.
      </div>
    </>
  )
}
const Line = ({ icon: I, label, val, ok }) => (
  <div className="row">
    <div className="m-icon" style={{ background: ok ? 'var(--ok-soft)' : 'var(--line-2)', color: ok ? 'var(--ok)' : 'var(--ink-2)' }}><I size={17} /></div>
    <div><div className="m-label">{label}</div><div className="m-val" style={{ fontSize: 13 }}>{val}</div></div>
  </div>
)

/* ---------------- clock in / out flow ---------------- */

function ClockFlow({ type, ctx, onExit }) {
  const { validate, addRecord, today, notify } = useStore()
  const { project, time, pos, me } = ctx
  const [step, setStep] = useState(0) // 0 gps, 1 time, 2 face, 3 result
  const [face, setFace] = useState(null) // { score, match }
  const [reason, setReason] = useState('')
  const [done, setDone] = useState(null)

  const v = validate(project.id, { lat: pos.lat, lng: pos.lng, time, date: new Date(), livenessScore: face?.score ?? 0 })
  const timeOk = type === 'in' ? v.clockInOk : v.clockOutOk
  const win = type === 'in' ? project.clockIn : project.clockOut
  const allOk = v.gpsOk && timeOk && v.livenessOk && v.inPeriod && v.workDay

  const submit = (asException) => {
    const rec = {
      staffId: me.id, projectId: project.id, date: today, type, time, distance: v.distance,
      gpsOk: v.gpsOk, timeOk, liveness: { score: face.score, passed: v.livenessOk },
      status: asException ? 'pending' : 'valid', reason: asException ? reason : '',
    }
    addRecord(rec)
    setDone(asException ? 'pending' : 'valid')
    notify(asException ? 'Exception sent to admin for review' : `Clock-${type} recorded at ${time}`)
  }

  return (
    <div className="app-body">
      <div className="flow-head">
        <button onClick={onExit}><ChevronLeft size={18} /></button>
        <div><b style={{ fontSize: 16 }}>Clock {type}</b><div style={{ fontSize: 11.5, color: 'var(--ink-3)' }}>{project.name}</div></div>
      </div>
      <div className="steps">{[0, 1, 2, 3].map((i) => <i key={i} className={i < step ? 'done' : i === step ? 'cur' : ''} />)}</div>

      {step === 0 && <GpsStep project={project} pos={pos} v={v} onNext={() => setStep(1)} />}
      {step === 1 && <TimeStep time={time} win={win} type={type} ok={timeOk} v={v} onNext={() => setStep(2)} />}
      {step === 2 && <FaceStep ctx={ctx} onDone={(f) => { setFace(f); setStep(3) }} />}
      {step === 3 && !done && (
        <ResultStep v={v} timeOk={timeOk} face={face} allOk={allOk} project={project} reason={reason} setReason={setReason}
          onSubmit={submit} onRetryFace={() => setStep(2)} onExit={onExit} />
      )}
      {done && (
        <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 12, marginTop: 20 }}>
          <div className="result-badge" style={{ background: done === 'valid' ? 'var(--ok-soft)' : 'var(--warn-soft)' }}>
            {done === 'valid' ? <CheckCircle2 size={52} color="var(--ok)" /> : <AlertTriangle size={48} color="var(--warn)" />}
          </div>
          <h2 style={{ fontSize: 22 }}>{done === 'valid' ? `Clocked ${type} at ${time}` : 'Sent for review'}</h2>
          <p style={{ fontSize: 13, color: 'var(--ink-2)' }}>{done === 'valid' ? 'All three checks passed. Your record is synced to the admin dashboard.' : 'Your supervisor will approve or reject this record. You will get a notification.'}</p>
          <button className="big-cta" onClick={onExit}>Back to home</button>
        </div>
      )}
    </div>
  )
}

function Fixing({ label, ms = 1100, children }) {
  const [ready, setReady] = useState(false)
  useEffect(() => { const t = setTimeout(() => setReady(true), ms); return () => clearTimeout(t) }, [ms])
  if (!ready) return <div className="m-card" style={{ textAlign: 'center', padding: 40 }}><Loader2 className="spin" size={28} /><div style={{ marginTop: 10, fontSize: 13, fontWeight: 600 }}>{label}</div></div>
  return children
}

function CheckLine({ ok, label, value }) {
  return (
    <div className="check-line">
      {ok ? <CheckCircle2 size={18} color="var(--ok)" /> : <XCircle size={18} color="var(--bad)" />}
      {label}<span className="r mono" style={{ color: ok ? 'var(--ok)' : 'var(--bad)' }}>{value}</span>
    </div>
  )
}

function GpsStep({ project, pos, v, onNext }) {
  return (
    <Fixing label="Getting a precise GPS fix…" ms={1300}>
      <h3 style={{ fontSize: 18 }}><MapPin size={18} style={{ verticalAlign: -3 }} /> Location check</h3>
      <div className="m-card" style={{ padding: 0, overflow: 'hidden' }}>
        <SiteMap center={project} radius={project.radius} user={pos} height={200} seed={project.id.charCodeAt(6)} color={project.color} />
      </div>
      <div className="m-card" style={{ padding: '4px 14px' }}>
        <CheckLine ok={v.gpsOk} label="Inside site geofence" value={`${v.distance} m / ${project.radius} m`} />
        <CheckLine ok label="GPS accuracy" value="± 12 m" />
        <CheckLine ok label="Mock location / VPN" value="Not detected" />
      </div>
      <button className="big-cta" onClick={onNext}>Continue</button>
    </Fixing>
  )
}

function TimeStep({ time, win, type, ok, v, onNext }) {
  return (
    <Fixing label="Syncing time with server…" ms={800}>
      <h3 style={{ fontSize: 18 }}><Clock size={18} style={{ verticalAlign: -3 }} /> Time check</h3>
      <div className="m-card" style={{ textAlign: 'center', padding: 22 }}>
        <div className="m-label">Server time</div>
        <div className="mono" style={{ fontSize: 46, fontWeight: 800, letterSpacing: '-0.04em', color: ok ? 'var(--ok)' : 'var(--bad)' }}>{time}</div>
        <div style={{ fontSize: 13, color: 'var(--ink-2)' }}>Clock-{type} window {win.from} – {win.to}</div>
      </div>
      <div className="m-card" style={{ padding: '4px 14px' }}>
        <CheckLine ok={ok} label={`Within clock-${type} window`} value={ok ? 'Yes' : 'Outside'} />
        <CheckLine ok={v.workDay} label="Working day" value={v.workDay ? 'Yes' : 'No'} />
        <CheckLine ok={v.inPeriod} label="Within project period" value={v.inPeriod ? 'Yes' : 'No'} />
        <CheckLine ok label="Device clock tampering" value="None" />
      </div>
      <button className="big-cta" onClick={onNext}>Continue to face scan</button>
    </Fixing>
  )
}

const CHALLENGES = [
  ['Center your face in the oval', ScanFace],
  ['Blink twice', Eye],
  ['Turn your head slightly left', MoveLeft],
  ['Smile', Smile],
]

function FaceStep({ ctx, onDone }) {
  const videoRef = useRef(null)
  const [cam, setCam] = useState('init') // init | live | none
  const [idx, setIdx] = useState(-1)
  const [prog, setProg] = useState(0)
  const [phase, setPhase] = useState('ready') // ready | running | analyzing

  useEffect(() => {
    let stream
    if (!ctx.useCam || !navigator.mediaDevices?.getUserMedia) { setCam('none'); return }
    navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } })
      .then((s) => { stream = s; if (videoRef.current) videoRef.current.srcObject = s; setCam('live') })
      .catch(() => setCam('none'))
    return () => stream?.getTracks().forEach((t) => t.stop())
  }, [ctx.useCam])

  const run = () => {
    setPhase('running'); setIdx(0); setProg(0)
    let i = 0, p = 0
    const timer = setInterval(() => {
      p += 10
      setProg(p)
      if (p >= 100) {
        i += 1; p = 0
        if (i >= CHALLENGES.length) {
          clearInterval(timer)
          setPhase('analyzing')
          setTimeout(() => {
            const score = ctx.spoof ? +(0.22 + Math.random() * 0.2).toFixed(2) : +(0.91 + Math.random() * 0.08).toFixed(2)
            onDone({ score, match: ctx.spoof ? null : +(0.9 + Math.random() * 0.08).toFixed(2) })
          }, 1300)
        } else { setIdx(i); setProg(0) }
      }
    }, 110)
  }

  const ovalCls = phase === 'running' ? (ctx.spoof && idx >= 1 ? 'bad' : 'ok') : ''
  const [label, Icon] = idx >= 0 && idx < CHALLENGES.length ? CHALLENGES[idx] : CHALLENGES[0]

  return (
    <>
      <h3 style={{ fontSize: 18 }}><ScanFace size={18} style={{ verticalAlign: -3 }} /> Face liveness</h3>
      <div className="cam">
        {cam === 'live' && <video ref={videoRef} autoPlay playsInline muted />}
        {cam !== 'live' && (
          <svg className="face-ph" width="150" height="190" viewBox="0 0 150 190">
            <ellipse cx="75" cy="85" rx="52" ry="66" fill="#56655c" />
            <ellipse cx="55" cy="78" rx="6" ry={phase === 'running' && idx === 1 && prog % 40 < 20 ? 1 : 5} fill="#1b241f" />
            <ellipse cx="95" cy="78" rx="6" ry={phase === 'running' && idx === 1 && prog % 40 < 20 ? 1 : 5} fill="#1b241f" />
            <path d={phase === 'running' && idx === 3 ? 'M55 112 Q75 130 95 112' : 'M58 115 Q75 121 92 115'} stroke="#1b241f" strokeWidth="4" fill="none" strokeLinecap="round" />
            <rect x="35" y="150" width="80" height="40" rx="20" fill="#56655c" />
          </svg>
        )}
        <div className={`oval ${ovalCls}`} />
        {phase === 'running' && <div className="scanline" />}
        <div className="ai-tag"><Cpu size={11} />On-device AI · {cam === 'live' ? 'camera live' : 'simulated'}</div>
        <div className="prompt">
          {phase === 'ready' && <span>Good light, no hat or mask. Tap start, then follow the prompts.</span>}
          {phase === 'running' && (
            <div>
              <div className="row" style={{ gap: 8 }}><Icon size={18} color="#c9f065" /><b>{label}</b></div>
              <div className="bar" style={{ background: 'rgba(255,255,255,.15)', marginTop: 8 }}><i style={{ width: `${prog}%`, background: '#c9f065' }} /></div>
            </div>
          )}
          {phase === 'analyzing' && <div className="row"><Loader2 className="spin" size={16} />Analyzing texture, depth & motion…</div>}
        </div>
      </div>
      <div className="challenge-list">
        {CHALLENGES.map(([l, I], i) => (
          <div key={l} className={`challenge ${i === idx && phase === 'running' ? 'cur' : ''}`}>
            <I size={16} color={i < idx || phase === 'analyzing' ? 'var(--ok)' : 'var(--ink-3)'} />{l}
            {(i < idx || phase === 'analyzing') && <CheckCircle2 size={16} color="var(--ok)" style={{ marginLeft: 'auto' }} />}
          </div>
        ))}
      </div>
      {phase === 'ready' && <button className="big-cta" onClick={run}><ScanFace size={20} />Start face scan</button>}
    </>
  )
}

function ResultStep({ v, timeOk, face, allOk, project, reason, setReason, onSubmit, onRetryFace, onExit }) {
  return (
    <>
      <div style={{ textAlign: 'center' }}>
        <div className="result-badge" style={{ background: allOk ? 'var(--ok-soft)' : 'var(--bad-soft)' }}>
          {allOk ? <CheckCircle2 size={52} color="var(--ok)" /> : <XCircle size={52} color="var(--bad)" />}
        </div>
        <h2 style={{ fontSize: 21, marginTop: 10 }}>{allOk ? 'All checks passed' : 'Some checks failed'}</h2>
      </div>
      <div className="m-card" style={{ padding: '4px 14px' }}>
        <CheckLine ok={v.gpsOk} label="Location" value={`${v.distance} m`} />
        <CheckLine ok={timeOk && v.workDay && v.inPeriod} label="Time window" value={timeOk ? 'In window' : 'Outside'} />
        <CheckLine ok={v.livenessOk} label="Liveness" value={face.score.toFixed(2)} />
        <CheckLine ok={!!face.match} label="Face match" value={face.match ? face.match.toFixed(2) : 'Not verified'} />
      </div>
      {allOk ? (
        <button className="big-cta" onClick={() => onSubmit(false)}>Confirm</button>
      ) : (
        <>
          {!v.livenessOk && (
            <div className="m-card" style={{ background: 'var(--bad-soft)', borderColor: 'transparent', fontSize: 12.5 }}>
              <b>Possible photo or screen detected.</b> Make sure you are in good light and scanning your real face.
              <button className="btn sm" style={{ marginTop: 8 }} onClick={onRetryFace}>Retry face scan</button>
            </div>
          )}
          {project.allowException ? (
            <>
              <div className="field"><label>Reason for exception</label>
                <textarea className="textarea" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Picking up materials at the supplier first" />
              </div>
              <button className="big-cta" disabled={reason.trim().length < 5} onClick={() => onSubmit(true)}>Submit for approval</button>
            </>
          ) : (
            <button className="big-cta out" onClick={onExit}>Cancel — exceptions not allowed on this project</button>
          )}
        </>
      )}
    </>
  )
}
