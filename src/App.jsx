import { useState, useEffect } from 'react'
import { BrowserRouter } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { DataProvider } from './context/DataContext'
import { ThemeProvider } from './context/ThemeContext'
import CommonLoader from './components/common/CommonLoader'
import CommonToast from './components/common/CommonToast'
import AppRoutes from './routes/AppRoutes'

export default function App() {
  const [initialLoading, setInitialLoading] = useState(true)

  useEffect(() => {
    const timer = setTimeout(() => {
      setInitialLoading(false)
    }, 1100)
    return () => clearTimeout(timer)
  }, [])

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
