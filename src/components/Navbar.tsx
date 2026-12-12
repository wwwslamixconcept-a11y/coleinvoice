import BrandLogo from './BrandLogo'
import InstallApp from './InstallApp'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { FileText, LogOut, Menu, X, LayoutDashboard, FilePlus, FolderOpen, Settings, Crown, Shield, User, Plus, Users, BarChart3 } from 'lucide-react'
import { useState } from 'react'

export default function Navbar() {
  const { user, profile, signOut } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [mobileOpen, setMobileOpen] = useState(false)
  const isActive = (path: string) => location.pathname === path || location.pathname.startsWith(path + '/')
  const dashboardLink = profile?.is_admin ? '/admin' : '/dashboard'
  const userLinks = [
    { to: '/documents', label: 'Invoices', icon: FileText },
    { to: '/documents/new/invoice', label: 'Create', icon: Plus },
    { to: '/dashboard', label: 'Overview', icon: LayoutDashboard },
    { to: '/pricing', label: 'Upgrade', icon: Crown },
    { to: '/settings', label: 'More', icon: Menu },
    { to: '/clients', label: 'Clients', icon: Users },
    { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  ]

  const handleSignOut = async () => { await signOut(); navigate('/') }

  return (
    <>
      <nav className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/95 backdrop-blur">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between">
            <Link to={user ? dashboardLink : '/'} className="flex items-center gap-2.5">
              <BrandLogo className="w-[140px] sm:w-[164px]" />
            </Link>
            {user ? (
              <div className="hidden items-center gap-1 md:flex">
                {[...userLinks.slice(0, 4),userLinks[5]].map((link) => { const Icon = link.icon; return <Link key={link.to} to={link.to} className={`flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold transition-colors ${isActive(link.to) ? 'bg-brand-50 text-brand-700' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900'}`}><Icon className="h-4 w-4" />{link.label}</Link> })}
                {profile?.is_admin && <Link to="/admin" className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-slate-500 hover:bg-slate-50"><Shield className="h-4 w-4" />Admin</Link>}
                <InstallApp compact /><div className="ml-2 flex items-center gap-2 border-l border-slate-200 pl-3">
                  <Link to="/settings" className="flex items-center gap-2 rounded-xl p-1.5 hover:bg-slate-50"><div className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-100 text-brand-700">{profile?.business_logo_url ? <img src={profile.business_logo_url} alt="" className="h-8 w-8 rounded-full object-cover" /> : <User className="h-4 w-4" />}</div><span className="max-w-[120px] truncate text-sm font-semibold text-slate-700">{profile?.full_name || user.email}</span></Link>
                  <button onClick={handleSignOut} className="rounded-xl p-2 text-slate-400 hover:bg-slate-50 hover:text-slate-900" title="Sign out"><LogOut className="h-4 w-4" /></button>
                </div>
              </div>
            ) : <div className="hidden items-center gap-4 md:flex"><InstallApp compact /><Link to="/pricing" className="text-sm font-semibold text-slate-500 hover:text-slate-900">Pricing</Link><Link to="/login" className="text-sm font-semibold text-slate-500 hover:text-slate-900">Login</Link><Link to="/register" className="btn-primary">Get Started Free</Link></div>}
            <button className="rounded-xl p-2 text-slate-600 hover:bg-slate-100 md:hidden" onClick={() => setMobileOpen(!mobileOpen)}>{mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}</button>
          </div>
          {mobileOpen && <div className="border-t border-slate-100 py-3 md:hidden"><div className="flex flex-col gap-1">{user ? userLinks.map((link) => { const Icon = link.icon; return <Link key={link.to} to={link.to} onClick={() => setMobileOpen(false)} className={`flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold ${isActive(link.to) ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:bg-slate-50'}`}><Icon className="h-4 w-4" />{link.label}</Link> }) : <><Link to="/pricing" onClick={() => setMobileOpen(false)} className="rounded-xl px-3 py-3 text-sm font-semibold text-slate-600">Pricing</Link><Link to="/login" onClick={() => setMobileOpen(false)} className="rounded-xl px-3 py-3 text-sm font-semibold text-slate-600">Login</Link><Link to="/register" onClick={() => setMobileOpen(false)} className="btn-primary">Get Started Free</Link></>}<InstallApp compact /></div></div>}
        </div>
      </nav>
      {user && <div className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 px-2 pb-2 pt-2 shadow-[0_-6px_20px_rgba(11,23,64,0.06)] backdrop-blur md:hidden"><div className="mx-auto flex max-w-md items-center justify-around"><Link to="/documents" className={`flex flex-col items-center gap-1 px-3 py-1 text-[11px] font-bold ${isActive('/documents') && !location.pathname.includes('/new') ? 'text-brand-600' : 'text-slate-400'}`}><FileText className="h-5 w-5" />Invoices</Link><Link to="/documents/new/invoice" className="-mt-7 flex h-14 w-14 items-center justify-center rounded-full border-4 border-[#f3f6fc] bg-brand-600 text-white shadow-lg"><Plus className="h-7 w-7" /></Link><Link to="/settings" className={`flex flex-col items-center gap-1 px-3 py-1 text-[11px] font-bold ${isActive('/settings') ? 'text-brand-600' : 'text-slate-400'}`}><User className="h-5 w-5" />More</Link></div></div>}
    </>
  )
}
