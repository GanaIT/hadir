import { useEffect, useState } from 'react'
import { MapPinCheck, Monitor, Smartphone, Columns2, CheckCircle2 } from 'lucide-react'
import { StoreProvider, useStore } from './data/store'
import AdminApp from './admin/AdminApp'
import StaffApp from './staff/StaffApp'

function useWide(px) {
  const [w, setW] = useState(() => window.innerWidth >= px)
  useEffect(() => {
    const f = () => setW(window.innerWidth >= px)
    window.addEventListener('resize', f)
    return () => window.removeEventListener('resize', f)
  }, [px])
  return w
}

function Shell() {
  const wide = useWide(1280)
  const mobile = !useWide(760)
  const [mode, setMode] = useState(wide ? 'split' : 'admin')
  const { toast } = useStore()
  const m = mode === 'split' && !wide ? 'admin' : mode

  return (
    <>
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark"><MapPinCheck size={17} strokeWidth={2.6} /></div>
          Hadir <small>Geo + face verified attendance</small>
        </div>
        <span className="proto-tag">Prototype</span>
        <div className="seg">
          <button className={m === 'admin' ? 'on' : ''} onClick={() => setMode('admin')}><Monitor size={15} /><span>Admin</span></button>
          <button className={m === 'staff' ? 'on' : ''} onClick={() => setMode('staff')}><Smartphone size={15} /><span>Staff app</span></button>
          {wide && <button className={m === 'split' ? 'on' : ''} onClick={() => setMode('split')}><Columns2 size={15} /><span>Side by side</span></button>}
        </div>
      </header>

      {m === 'staff' && mobile ? (
        <StaffApp fullscreen />
      ) : (
        <div className={`workspace ${m === 'split' ? 'split' : ''}`}>
          {m !== 'staff' && <AdminApp />}
          {m === 'staff' && (
            <div style={{ display: 'flex', justifyContent: 'center', gap: 28, padding: 28, flexWrap: 'wrap', alignItems: 'flex-start' }}>
              <StaffApp />
            </div>
          )}
          {m === 'split' && (
            <div className="phone-rail">
              <div className="hint">Clock in on the phone — the record shows up live in the admin dashboard.</div>
              <StaffApp />
            </div>
          )}
        </div>
      )}

      {toast && <div className="toast" key={toast.id}><CheckCircle2 size={17} color="#c9f065" />{toast.msg}</div>}
    </>
  )
}

export default function App() {
  return <StoreProvider><Shell /></StoreProvider>
}
