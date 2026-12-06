import { useState, useEffect } from 'react'
import { BrowserRouter } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { DataProvider } from './context/DataContext'
import { ThemeProvider } from './context/ThemeContext'
import CommonLoader from './components/common/CommonLoader'
import CommonToast from './components/common/CommonToast'
import AppRoutes from './routes/AppRoutes'

const AUTH_PATHS = ['/login', '/signup', '/forgot-password']

export default function App() {
  const isAuthPage = AUTH_PATHS.includes(window.location.pathname)
  const [initialLoading, setInitialLoading] = useState(isAuthPage)

  useEffect(() => {
    if (!isAuthPage) return
    const timer = setTimeout(() => {
      setInitialLoading(false)
    }, 1100)
    return () => clearTimeout(timer)
  }, [isAuthPage])

  if (initialLoading) {
    return <CommonLoader fullPage label="Loading Thai Residency Environment…" />
  }

  return (
    // startTransition keeps the current page on screen while the next lazy page loads.
    <BrowserRouter future={{ v7_startTransition: true }}>
      <ThemeProvider>
        <AuthProvider>
          <DataProvider>
            <AppRoutes />
            <CommonToast />
          </DataProvider>
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  )
}
