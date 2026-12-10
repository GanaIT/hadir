import { useCallback, useState } from 'react'
import { LayoutDashboard, FolderKanban, ListChecks, ShieldAlert, Users, BarChart3 } from 'lucide-react'
import { useStore } from '../data/store'
import Dashboard from './Dashboard'
import Projects from './Projects'
import { Attendance, Exceptions } from './Records'
import { Staff, Reports } from './People'

export default function AdminApp() {
  const { records } = useStore()
  const [page, setPage] = useState('dashboard')
  const [params, setParams] = useState(null)
  const go = (p, prm = null) => { setPage(p); setParams(prm) }
  const clearParams = useCallback(() => setParams(null), [])
  const pending = records.filter((r) => r.status === 'pending').length

  const NAV = [
    ['dashboard', 'Dashboard', LayoutDashboard],
    ['projects', 'Projects', FolderKanban],
    ['attendance', 'Attendance', ListChecks],
    ['exceptions', 'Exceptions', ShieldAlert, pending],
    ['staff', 'Staff & faces', Users],
    ['reports', 'Reports', BarChart3],
  ]

  return (
    <div className="admin">
      <aside className="side">
        <div className="org"><b>PT Karya Konstruksi Bali</b><span>Admin · HR Operations</span></div>
        {NAV.map(([k, label, Icon, count]) => (
          <button key={k} className={`nav ${page === k ? 'on' : ''}`} onClick={() => go(k)}>
            <Icon size={17} />{label}{count ? <span className="count">{count}</span> : null}
          </button>
        ))}
      </aside>
      <main className="main">
        {page === 'dashboard' && <Dashboard go={go} />}
        {page === 'projects' && <Projects params={params} clearParams={clearParams} />}
        {page === 'attendance' && <Attendance />}
        {page === 'exceptions' && <Exceptions />}
        {page === 'staff' && <Staff />}
        {page === 'reports' && <Reports />}
      </main>
    </div>
  )
}
