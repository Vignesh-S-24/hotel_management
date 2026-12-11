import { useMemo, useState } from 'react'
import { BadgeCheck, CalendarClock, Check, Copy, IdCard, LogIn, Mail, Phone, ShieldCheck, UserRound } from 'lucide-react'
import CommonBadge from '../../../components/common/CommonBadge'
import CommonButton from '../../../components/common/CommonButton'
import CommonDrawer from '../../../components/common/CommonDrawer'
import CommonEmptyState from '../../../components/common/CommonEmptyState'
import { Skeleton } from '../../../components/common/CommonLoader'
import { useUser } from '../../../hooks/users/useUsersHooks'
import { extractItem, getId } from '../../../utils/apiData'
import { ROLE_LABELS } from '../../../utils/constants'
import { formatStatusLabel } from '../../../utils/formatStatus'

const ROLE_TONES = { owner: 'violet', supervisor: 'primary', fo: 'info', hk: 'success' }
const AVAILABILITY_TONES = { available: 'success', busy: 'warning', on_duty: 'primary', on_leave: 'neutral', off_duty: 'neutral', not_available: 'error' }

const fmtDateTime = (v) =>
  v
    ? new Date(v).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
    : null

const timeAgo = (v) => {
  if (!v) return null
  const mins = Math.round((Date.now() - Date.parse(v)) / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins} min ago`
  const hrs = Math.round(mins / 60)
  if (hrs < 24) return `${hrs} h ago`
  const days = Math.round(hrs / 24)
  return days < 30 ? `${days} d ago` : null
}

const initials = (name = '') =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('') || '?'

/* ---------- pieces ---------- */

function CopyButton({ value, label }) {
  const [copied, setCopied] = useState(false)
  if (!value) return null
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(String(value))
          setCopied(true)
          setTimeout(() => setCopied(false), 1500)
        } catch {
          /* clipboard unavailable */
        }
      }}
      className="shrink-0 rounded-md p-1 text-text-secondary hover:bg-surface-muted hover:text-text-primary"
      aria-label={copied ? 'Copied' : label}
      title={copied ? 'Copied' : label}
    >
      {copied ? <Check className="h-3.5 w-3.5 text-success" aria-hidden /> : <Copy className="h-3.5 w-3.5" aria-hidden />}
    </button>
  )
}

function Section({ icon: Icon, title, children }) {
  return (
    <section className="space-y-2">
      <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-text-primary">
        <Icon className="h-3.5 w-3.5 text-primary" aria-hidden />
        {title}
      </h3>
      {children}
    </section>
  )
}

function Row({ icon: Icon, label, value, href, copy, muted }) {
  return (
    <div className="flex items-center gap-3 px-3 py-2.5">
      <Icon className="h-4 w-4 shrink-0 text-text-secondary" aria-hidden />
      <div className="min-w-0 flex-1">
        <p className="text-[10px] uppercase tracking-wider text-text-secondary">{label}</p>
        {href && value ? (
          <a href={href} className="block truncate text-sm font-medium text-primary hover:underline">
            {value}
          </a>
        ) : (
          <p className={`truncate text-sm ${muted || !value ? 'text-text-secondary' : 'font-medium text-text-primary'}`}>{value || 'Not provided'}</p>
        )}
      </div>
      {copy && value && <CopyButton value={value} label={`Copy ${label.toLowerCase()}`} />}
    </div>
  )
}

/* ---------- body ---------- */

function ProfileBody({ staff }) {
  const roleLabel = ROLE_LABELS[staff.role] || formatStatusLabel(staff.role)
  const availability = staff.availabilityStatus || 'available'
  const lastLoginAgo = timeAgo(staff.lastLoginAt)

  return (
    <div className="space-y-5">
      {/* Profile header */}
      <div className="rounded-xl border border-border bg-surface p-4 shadow-card">
        <div className="flex items-center gap-4">
          <div className="relative">
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-primary-soft text-xl font-bold text-primary">
              {initials(staff.name)}
            </span>
            <span
              className={`absolute bottom-0.5 right-0.5 h-3.5 w-3.5 rounded-full ring-2 ring-surface ${
                staff.isActive === false ? 'bg-text-secondary' : availability === 'available' ? 'bg-success' : 'bg-warning'
              }`}
              aria-hidden
            />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-lg font-semibold text-text-primary">{staff.name}</p>
            <p className="mt-0.5 font-mono text-xs text-text-secondary">{staff.employeeId}</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <CommonBadge tone={ROLE_TONES[staff.role] || 'neutral'}>{roleLabel}</CommonBadge>
              <CommonBadge tone={staff.isActive === false ? 'error' : 'success'} dot>
                {staff.isActive === false ? 'Inactive' : 'Active'}
              </CommonBadge>
              <CommonBadge tone={AVAILABILITY_TONES[availability] || 'neutral'}>{formatStatusLabel(availability)}</CommonBadge>
            </div>
          </div>
        </div>
      </div>

      {/* Contact */}
      <Section icon={UserRound} title="Contact">
        <div className="divide-y divide-border rounded-xl border border-border bg-surface">
          <Row icon={Mail} label="Email" value={staff.email} href={staff.email ? `mailto:${staff.email}` : null} copy />
          <Row icon={Phone} label="Phone" value={staff.phone} href={staff.phone ? `tel:${staff.phone}` : null} copy />
        </div>
      </Section>

      {/* Account */}
      <Section icon={ShieldCheck} title="Account">
        <div className="divide-y divide-border rounded-xl border border-border bg-surface">
          <Row icon={IdCard} label="Employee ID" value={staff.employeeId} copy />
          <Row icon={BadgeCheck} label="Role & access" value={roleLabel} />
          <Row
            icon={LogIn}
            label="Last login"
            value={staff.lastLoginAt ? `${fmtDateTime(staff.lastLoginAt)}${lastLoginAgo ? ` · ${lastLoginAgo}` : ''}` : 'Never signed in'}
            muted={!staff.lastLoginAt}
          />
        </div>
      </Section>

      {/* Record */}
      <Section icon={CalendarClock} title="Record">
        <dl className="divide-y divide-border rounded-xl border border-border bg-surface text-xs">
          {[
            ['Joined', staff.createdAt],
            ['Last updated', staff.updatedAt],
          ].map(([label, v]) => (
            <div key={label} className="flex items-center justify-between gap-3 px-3 py-2.5">
              <dt className="text-text-secondary">{label}</dt>
              <dd className={`tabular-nums ${v ? 'font-medium text-text-primary' : 'text-text-secondary'}`}>{fmtDateTime(v) || '—'}</dd>
            </div>
          ))}
        </dl>
      </Section>
    </div>
  )
}

function ProfileSkeleton() {
  const rows = (n) => (
    <div className="divide-y divide-border rounded-xl border border-border bg-surface">
      {Array.from({ length: n }, (_, i) => (
        <div key={i} className="flex items-center gap-3 px-3 py-2.5">
          <Skeleton className="h-4 w-4 shrink-0 rounded" />
          <div className="flex-1 space-y-1.5">
            <Skeleton className="h-2.5 w-16" />
            <Skeleton className={`h-4 ${['w-48', 'w-32', 'w-40'][i % 3]}`} />
          </div>
        </div>
      ))}
    </div>
  )
  return (
    <div className="space-y-5" role="status" aria-label="Loading staff profile">
      <div className="flex items-center gap-4 rounded-xl border border-border bg-surface p-4 shadow-card">
        <Skeleton className="h-16 w-16 shrink-0 rounded-full" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-5 w-36" />
          <Skeleton className="h-3 w-16" />
          <div className="flex gap-1.5">
            <Skeleton className="h-5 w-24 rounded-full" />
            <Skeleton className="h-5 w-14 rounded-full" />
            <Skeleton className="h-5 w-16 rounded-full" />
          </div>
        </div>
      </div>
      <div className="space-y-2">
        <Skeleton className="h-4 w-20" />
        {rows(2)}
      </div>
      <div className="space-y-2">
        <Skeleton className="h-4 w-20" />
        {rows(3)}
      </div>
      <div className="space-y-2">
        <Skeleton className="h-4 w-16" />
        <div className="divide-y divide-border rounded-xl border border-border bg-surface">
          {[0, 1].map((i) => (
            <div key={i} className="flex justify-between px-3 py-3">
              <Skeleton className="h-3 w-20" />
              <Skeleton className="h-3 w-32" />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

/* ---------- drawer ---------- */

/** Staff profile for GET /users/:id. The `user` prop is only used for its id. */
export default function UserDetails({ user, onClose }) {
  const userId = getId(user)
  const query = useUser(userId)
  const staff = useMemo(() => {
    const raw = extractItem(query.data, 'user', 'employee')
    return raw && getId(raw) ? raw : null
  }, [query.data])

  if (!userId) return null

  return (
    <CommonDrawer
      open
      onClose={onClose}
      title={staff ? staff.name : 'Staff profile'}
      description={staff ? `Staff profile · ${staff.employeeId}` : 'Loading profile…'}
      width="sm:max-w-lg"
      footer={
        <CommonButton variant="secondary" onClick={onClose}>
          Close
        </CommonButton>
      }
    >
      {query.isError ? (
        <CommonEmptyState
          variant="error"
          compact
          title="Couldn't load this profile"
          description="Check your connection and try again."
          action={
            <CommonButton variant="secondary" onClick={() => query.refetch()}>
              Retry
            </CommonButton>
          }
        />
      ) : query.isLoading || !staff ? (
        <ProfileSkeleton />
      ) : (
        <ProfileBody staff={staff} />
      )}
    </CommonDrawer>
  )
}
