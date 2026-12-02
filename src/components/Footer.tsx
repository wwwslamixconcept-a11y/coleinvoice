import { brandName } from '../lib/brand'
import { Link } from 'react-router-dom'
import BrandLogo from './BrandLogo'
import { useAuth } from '../lib/auth'

export default function Footer() {
  const { user } = useAuth()
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
          <Link to="/" className="shrink-0"><BrandLogo className="w-[148px]"/></Link>
          <p className="text-sm text-slate-500">Invoice, Receipt and Estimate Maker</p>
          <div className="flex gap-4 text-sm">
            <Link to="/pricing" className="text-slate-600 hover:text-brand-600">Pricing</Link>
            {!user && <><Link to="/login" className="text-slate-600 hover:text-brand-600">Login</Link><Link to="/register" className="text-slate-600 hover:text-brand-600">Sign Up</Link></>}
            {user && <Link to="/settings" className="text-slate-600 hover:text-brand-600">Account</Link>}
          </div>
        </div>
        <p className="mt-6 text-center text-sm font-medium text-slate-500">
          A productive app made for all businesses by <span className="font-semibold text-brand-600">Slamix Cole.</span>
        </p>
        <p className="mt-3 text-center text-xs text-slate-400">
          © {new Date().getFullYear()} {brandName}. All rights reserved.
        </p>
      </div>
    </footer>
  )
}
