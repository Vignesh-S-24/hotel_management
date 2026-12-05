import { Outlet } from 'react-router-dom'
import thaiLogo from '../assets/logo/ThaiLogo.svg'

export default function AuthLayout() {
  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-primary lg:bg-surface">
      {/* Brand Header (Mobile) / Left Brand Panel (Desktop) */}
      <div className="lg:w-[46%] bg-primary text-white px-6 pt-10 pb-14 lg:p-16 flex flex-col items-center text-center lg:items-start lg:text-left lg:justify-between">
        <div>
          <div className="inline-flex items-center justify-center rounded-2xl bg-white p-3.5 shadow-sm">
            <img
              src={thaiLogo}
              alt="Thai Residency Logo"
              className="h-16 w-16 object-contain"
            />
          </div>
        </div>

        <div className="mt-5 lg:mt-0">
          <div className="hidden lg:block h-0.5 w-10 bg-gold mb-4" aria-hidden />
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight text-white">
            THAI RESIDENCY
          </h1>
          <p className="mt-2 lg:mt-3 text-xs sm:text-sm lg:text-base text-white/80 max-w-xs leading-relaxed">
            Central Task Management &amp; Hotel Operations
          </p>
        </div>

        <div className="hidden lg:block" />
      </div>

      {/* Form Sheet (Mobile rounded-t-3xl) / Right Panel (Desktop) */}
      <div className="flex-1 bg-surface rounded-t-3xl lg:rounded-none -mt-6 lg:mt-0 px-6 pt-8 pb-10 sm:p-12 flex items-start lg:items-center justify-center">
        <div className="w-full max-w-sm">
          <Outlet />
        </div>
      </div>
    </div>
  )
}
