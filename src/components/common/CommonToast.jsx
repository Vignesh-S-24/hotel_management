import { ToastContainer } from 'react-toastify'
import 'react-toastify/dist/ReactToastify.css'
import { AlertCircle, CheckCircle2, Info, TriangleAlert, X } from 'lucide-react'

export default function CommonToast() {
  return (
    <ToastContainer
      position="bottom-left"
      autoClose={4000}
      hideProgressBar
      newestOnTop
      closeOnClick
      pauseOnHover
      icon={({ type }) => {
        if (type === 'success') return <CheckCircle2 className="h-5 w-5 text-success shrink-0" />
        if (type === 'error') return <AlertCircle className="h-5 w-5 text-error shrink-0" />
        if (type === 'warning') return <TriangleAlert className="h-5 w-5 text-warning shrink-0" />
        return <Info className="h-5 w-5 text-primary shrink-0" />
      }}
      closeButton={({ closeToast }) => (
        <button
          type="button"
          onClick={closeToast}
          className="ml-auto shrink-0 self-center rounded p-0.5 text-text-secondary hover:text-text-primary"
          aria-label="Dismiss notification"
        >
          <X className="h-4 w-4" />
        </button>
      )}
      toastClassName="!flex !items-center !justify-between !gap-3 !rounded-xl !border !border-border !bg-surface !p-3.5 !shadow-overlay !text-text-primary !text-sm !font-medium !min-h-0"
      bodyClassName="!p-0 !m-0 flex-1 flex items-center gap-2.5"
    />
  )
}
