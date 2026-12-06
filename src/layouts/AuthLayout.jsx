import { Outlet } from 'react-router-dom'
import thaiLogo from '../assets/logo/ThaiLogo.svg'

export default function AuthLayout() {
  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-background lg:bg-surface">
      {/* Brand Header (Mobile rounded-b-3xl) / Left Brand Panel (Desktop) */}
      <div className="lg:w-[46%] bg-primary text-white px-6 pt-10 pb-9 rounded-b-3xl lg:rounded-none lg:p-16 flex flex-col items-start text-left lg:justify-between">
        <div>
          <div className="inline-flex items-center justify-center rounded-2xl bg-white p-2.5 lg:p-3.5 shadow-sm">
            <img
              src={thaiLogo}
              alt="Thai Residency Logo"
              className="h-14 w-14 lg:h-16 lg:w-16 object-contain"
            />
          </div>
        </div>

        <div className="mt-5 lg:mt-0">
          <div className="hidden lg:block h-0.5 w-10 bg-gold mb-4" aria-hidden />
          <h1 className="lg:hidden text-2xl font-black tracking-tight text-white">
            Welcome back
          </h1>
          <p className="lg:hidden mt-1.5 text-sm text-white/75 max-w-xs leading-relaxed">
            Central Task Management &amp; Hotel Operations
          </p>

          <h1 className="hidden lg:block text-4xl font-black tracking-tight text-white">
            THAI RESIDENCY
          </h1>
          <p className="hidden lg:block mt-3 text-base text-white/80 max-w-xs leading-relaxed">
            Central Task Management &amp; Hotel Operations
          </p>
        </div>

        <div className="hidden lg:block" />
      </div>

      {/* Form Container */}
      <div className="flex-1 bg-background lg:bg-surface px-6 pt-7 pb-10 sm:p-12 flex items-start lg:items-center justify-center">
        <div className="w-full max-w-sm">
          <Outlet />
        </div>
      </div>
    </div>
  )
}
