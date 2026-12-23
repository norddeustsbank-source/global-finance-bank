import { useEffect } from 'react'
import { useAuth } from '../contexts/AuthContext'

interface DashboardPageProps {}

const DashboardPage: DashboardPageProps = () => {
  const { user, logout } = useAuth()

  useEffect(() => {
    if (!user) {
      // Redirect to login if not authenticated
      // This would typically use navigate, but useNavigate isn't imported here intentionally
      // The AuthContext handles redirects on login/logout
    }
  }, [user])

  return (
    <div className="min-h-screen p-8">
      <div className="max-w-2xl mx-auto bg-white rounded-lg shadow-xl p-8">
        <h1 className="text-3xl font-bold text-gray-800 mb-6">Dashboard</h1>

        {user ? (
          <div>
            <p className="text-gray-600 mb-4">Welcome back, {user.email}</p>
            <p className="text-gray-600">Role: {user.role}</p>
            <button
              onClick={logout}
              className="
                mt-6 w-full bg-red-600 text-white font-medium py-2 rounded
                hover:bg-red-700 transition-colors
              "
            >
              Logout
            </button>
          </div>
        ) : (
          <p>Loading...</p>
        )}
      </div>
    </div>
  )
}

export default DashboardPage