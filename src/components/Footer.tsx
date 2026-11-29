import { Link } from 'react-router-dom'
import { FileText } from 'lucide-react'
import { useAuth } from '../lib/auth'

export default function Footer() {
  const { user } = useAuth()
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600">
              <FileText className="h-4 w-4 text-white" />
            </div>
            <span className="font-bold text-slate-900">Swift Invoice</span>
          </div>
          <p className="text-sm text-slate-500">
            Invoice, Receipt and Estimate Maker
          </p>
          <div className="flex gap-4 text-sm">
            <Link to="/pricing" className="text-slate-600 hover:text-brand-600">Pricing</Link>
            {!user && <><Link to="/login" className="text-slate-600 hover:text-brand-600">Login</Link><Link to="/register" className="text-slate-600 hover:text-brand-600">Sign Up</Link></>}
            {user && <Link to="/settings" className="text-slate-600 hover:text-brand-600">Account</Link>}
          </div>
        </div>
        <p className="mt-6 text-center text-xs text-slate-400">
          © {new Date().getFullYear()} Swift Invoice. All rights reserved.
        </p>
      </div>
    </footer>
  )
}
