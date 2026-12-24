import { BrowserRouter as Router, Route, Routes, Link } from 'react-router-dom'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import { LoginPage } from './pages/LoginPage'
import { RegisterPage } from './pages/RegisterPage'
import DashboardPage from './pages/DashboardPage'

function HomePage() {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-8">
      <div className="max-w-2xl w-full text-center bg-white rounded-lg shadow p-10">
        <img src="/global-finance-bank-logo.svg" alt="Global Finance Bank logo" className="h-16 w-auto mx-auto mb-6" />
        <h1 className="text-3xl font-bold text-gray-900 mb-3">Welcome to Global Finance Bank</h1>
        <p className="text-gray-600 mb-8">Secure banking for a global future.</p>
        <div className="flex items-center justify-center gap-4">
          <Link to="/login" className="px-5 py-2 rounded-md bg-primary-600 text-white font-medium hover:bg-primary-700">Sign in</Link>
          <Link to="/register" className="px-5 py-2 rounded-md border border-primary-600 text-primary-600 font-medium hover:bg-primary-50">Create account</Link>
        </div>
      </div>
    </div>
  )
}

function AppContent() {
  const { user, isLoading, logout } = useAuth()

  if (isLoading) {
    return <div>Loading...</div>
  }

  return (
    <>
      <nav className="bg-white border-b border-gray-200 px-6 py-3 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2">
          <img src="/global-finance-bank-logo.svg" alt="Global Finance Bank logo" className="h-10 w-auto" />
        </Link>
        <div className="flex items-center gap-4 text-sm">
          <Link to="/" className="text-gray-700 hover:text-primary-600">Home</Link>
          <Link to="/login" className="text-gray-700 hover:text-primary-600">Login</Link>
          <Link to="/register" className="text-gray-700 hover:text-primary-600">Register</Link>
          {user ? (
            <>
              <span className="text-gray-600">Welcome, {user.email}</span>
              <button onClick={logout} className="text-red-600 hover:text-red-700 font-medium">Logout</button>
            </>
          ) : (
            <></>
          )}
        </div>
      </nav>

      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/dashboard" element={<DashboardPage />} />
      </Routes>
    </>
  )
}

function App() {
  return (
    <Router>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </Router>
  )
}

export default App
