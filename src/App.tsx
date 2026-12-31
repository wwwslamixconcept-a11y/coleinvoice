import { Routes, Route, useLocation, Link } from 'react-router-dom'
import Navbar from './components/Navbar'
import Footer from './components/Footer'
import PlatformActivityTracker from './components/PlatformActivityTracker'
import { ProtectedRoute, AdminRoute } from './components/ProtectedRoute'

import Home from './pages/Home'
import EmailUnsubscribe from './pages/EmailUnsubscribe'
import Login from './pages/Login'
import Register from './pages/Register'
import ResetPassword from './pages/ResetPassword'
import UpdatePassword from './pages/UpdatePassword'
import Dashboard from './pages/Dashboard'
import BusinessAnalytics from './pages/BusinessAnalytics'
import Clients from './pages/Clients'
import DocumentEditor from './pages/DocumentEditor'
import DocumentView from './pages/DocumentView'
import MyDocuments from './pages/MyDocuments'
import Pricing from './pages/Pricing'
import AccountSettings from './pages/AccountSettings'
import UserFeedback from './pages/UserFeedback'
import BusinessSettings from './pages/BusinessSettings'
import AdminDashboard from './pages/AdminDashboard'

export default function App() {
  const { pathname } = useLocation()
  const focused = /^\/documents\/(new\/[^/]+|[^/]+(?:\/edit)?)$/.test(pathname)
  const publicPage = ['/','/login','/register','/reset-password','/pricing'].includes(pathname)
  return (
    <div className={`flex min-h-screen flex-col ${focused ? 'focus-screen' : ''}`}>
      <PlatformActivityTracker/>
      {!focused && <Navbar />}
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/email-unsubscribe" element={<EmailUnsubscribe />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/update-password" element={<UpdatePassword />} />
          <Route path="/pricing" element={<Pricing />} />
          <Route path="/analytics" element={<ProtectedRoute><BusinessAnalytics /></ProtectedRoute>} />
          <Route path="/clients" element={<ProtectedRoute><Clients /></ProtectedRoute>} />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/documents"
            element={
              <ProtectedRoute>
                <MyDocuments />
              </ProtectedRoute>
            }
          />
          <Route
            path="/documents/new/:type"
            element={
              <ProtectedRoute>
                <DocumentEditor />
              </ProtectedRoute>
            }
          />
          <Route
            path="/documents/:id"
            element={
              <ProtectedRoute>
                <DocumentView />
              </ProtectedRoute>
            }
          />
          <Route
            path="/documents/:id/edit"
            element={
              <ProtectedRoute>
                <DocumentEditor />
              </ProtectedRoute>
            }
          />
          <Route
            path="/settings"
            element={
              <ProtectedRoute>
                <AccountSettings />
              </ProtectedRoute>
            }
          />
          <Route path="/settings/feedback/:kind" element={<ProtectedRoute><UserFeedback /></ProtectedRoute>} />
          <Route
            path="/settings/business"
            element={
              <ProtectedRoute>
                <BusinessSettings />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin"
            element={
              <AdminRoute>
                <AdminDashboard />
              </AdminRoute>
            }
          />
          <Route path="*" element={<div className="mx-auto max-w-md p-12 text-center"><h1 className="text-2xl font-bold">Page not found</h1><Link to="/" className="btn-primary mt-5">Return home</Link></div>} />
        </Routes>
      </main>
      {publicPage && <Footer />}
    </div>
  )
}
