import { AlertCircle, BedDouble, CalendarDays, Clock, Coffee, FileText, Moon, Sun, UserRound, Users, Footprints } from 'lucide-react'
import CommonDrawer from '../../../components/common/CommonDrawer'
import CommonButton from '../../../components/common/CommonButton'
import CommonBadge from '../../../components/common/CommonBadge'
import { Skeleton } from '../../../components/common/CommonLoader'
import { useDiningRecord } from '../../../hooks/dining/useDiningHooks'
import { extractItem } from '../../../utils/apiData'
import { formatDate, formatDateTime } from '../../../utils/formatDate'

const titleCase = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1).toLowerCase() : '')

const MEAL_META = {
  breakfast: { icon: Coffee, tone: 'warning' },
  lunch: { icon: Sun, tone: 'info' },
  dinner: { icon: Moon, tone: 'violet' },
}

const ROLE_LABELS = {
  fo: 'Front Office',
  hk: 'Housekeeping',
  admin: 'Admin',
  manager: 'Manager',
}

const roleLabel = (role) => ROLE_LABELS[role?.toLowerCase()] || (role ? role.toUpperCase() : '—')

const initials = (name = '') =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('') || '?'

function SectionTitle({ children }) {
  return <h3 className="text-[11px] font-semibold uppercase tracking-wide text-text-secondary">{children}</h3>
}

function PersonRow({ person }) {
  if (!person || typeof person !== 'object') {
    return <p className="text-sm text-text-secondary">{person || '—'}</p>
  }
  return (
    <div className="flex items-center gap-3">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-soft text-sm font-semibold text-primary">
        {initials(person.name)}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-text-primary">{person.name || '—'}</p>
        <p className="text-xs text-text-secondary">ID: {person.employeeId || '—'}</p>
      </div>
      {person.role && <CommonBadge tone="primary">{roleLabel(person.role)}</CommonBadge>}
    </div>
  )
}

function DetailsSkeleton() {
  return (
    <div className="space-y-5" role="status" aria-label="Loading meal record">
      <div className="space-y-4 rounded-xl border border-border p-4">
        <div className="flex items-center justify-between">
          <Skeleton className="h-6 w-24 rounded-full" />
          <Skeleton className="h-4 w-28" />
        </div>
        <div className="space-y-2">
          <Skeleton className="h-3 w-20" />
          <Skeleton className="h-9 w-16" />
        </div>
        <Skeleton className="h-2 w-full rounded-full" />
        <div className="grid grid-cols-2 gap-3">
          <Skeleton className="h-16" />
          <Skeleton className="h-16" />
        </div>
      </div>
      <div className="space-y-2">
        <Skeleton className="h-3 w-24" />
        <div className="flex items-center gap-3 rounded-xl border border-border p-3">
          <Skeleton className="h-10 w-10 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-3 w-20" />
          </div>
          <Skeleton className="h-5 w-20 rounded-full" />
        </div>
      </div>
      <div className="space-y-2">
        <Skeleton className="h-3 w-16" />
        <Skeleton className="h-16" />
      </div>
      <div className="space-y-2">
        <Skeleton className="h-3 w-20" />
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-4 w-2/3" />
      </div>
      <span className="sr-only">Loading…</span>
    </div>
  )
}

/** Drawer: GET /dining/:id — everything shown comes from the API response. */
export default function DiningRecordDetails({ recordId, onClose }) {
  const { data: res, isLoading, isError, error, refetch, isFetching } = useDiningRecord(recordId)
  const rec = isLoading ? null : extractItem(res, 'record', 'dining')

  const mealKey = rec?.mealType?.toLowerCase()
  const meal = MEAL_META[mealKey] || { icon: Coffee, tone: 'neutral' }
  const MealIcon = meal.icon

  const total = Number(rec?.guestCount ?? 0)
  const room = Number(rec?.roomGuestsCount ?? 0)
  const walkIn = Number(rec?.walkInCount ?? 0)
  const splitBase = room + walkIn || 1
  const roomPct = Math.round((room / splitBase) * 100)
  const unassigned = Math.max(total - room - walkIn, 0)
  const wasEdited = rec?.updatedAt && rec?.createdAt && rec.updatedAt !== rec.createdAt

  let body
  if (isLoading) {
    body = <DetailsSkeleton />
  } else if (isError || !rec) {
    body = (
      <div className="flex flex-col items-center gap-3 py-12 text-center">
        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-error-soft text-error">
          <AlertCircle className="h-5 w-5" />
        </div>
        <div>
          <p className="text-sm font-semibold text-text-primary">Couldn't load this record</p>
          <p className="mt-1 text-xs text-text-secondary">{error?.message || 'The record may have been deleted.'}</p>
        </div>
        <CommonButton variant="secondary" size="sm" onClick={() => refetch()} loading={isFetching}>
          Try again
        </CommonButton>
      </div>
    )
  } else {
    body = (
      <div className="space-y-5">
        {/* Summary */}
        <section className="space-y-4 rounded-xl border border-border bg-surface-muted/50 p-4">
          <div className="flex items-center justify-between gap-2">
            <CommonBadge tone={meal.tone}>
              <MealIcon className="h-3.5 w-3.5" />
              {titleCase(rec.mealType)}
            </CommonBadge>
            <span className="flex items-center gap-1.5 text-xs text-text-secondary">
              <CalendarDays className="h-3.5 w-3.5" />
              {formatDate(rec.serviceDate)}
            </span>
          </div>

          <div>
            <p className="flex items-center gap-1.5 text-xs text-text-secondary">
              <Users className="h-3.5 w-3.5" /> Total guests served
            </p>
            <p className="mt-1 text-3xl font-bold tabular-nums text-text-primary">{total}</p>
          </div>

          {room + walkIn > 0 && (
            <div className="flex h-2 w-full overflow-hidden rounded-full bg-border" aria-hidden>
              <div className="h-full bg-primary" style={{ width: `${roomPct}%` }} />
              <div className="h-full bg-warning" style={{ width: `${100 - roomPct}%` }} />
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-lg border border-border bg-surface p-3">
              <p className="flex items-center gap-1.5 text-[11px] text-text-secondary">
                <span className="h-2 w-2 rounded-full bg-primary" />
                <BedDouble className="h-3.5 w-3.5" /> In-house
              </p>
              <p className="mt-1 text-lg font-semibold tabular-nums text-text-primary">{rec.roomGuestsCount ?? '—'}</p>
            </div>
            <div className="rounded-lg border border-border bg-surface p-3">
              <p className="flex items-center gap-1.5 text-[11px] text-text-secondary">
                <span className="h-2 w-2 rounded-full bg-warning" />
                <Footprints className="h-3.5 w-3.5" /> Walk-ins
              </p>
              <p className="mt-1 text-lg font-semibold tabular-nums text-text-primary">{rec.walkInCount ?? '—'}</p>
            </div>
          </div>

          {unassigned > 0 && (
            <p className="text-[11px] text-text-secondary">{unassigned} guest(s) not split into in-house / walk-in.</p>
          )}
        </section>

        {/* Recorded by */}
        <section className="space-y-2">
          <SectionTitle>Recorded by</SectionTitle>
          <div className="rounded-xl border border-border p-3">
            <PersonRow person={rec.recordedBy} />
          </div>
        </section>

        {/* Notes */}
        <section className="space-y-2">
          <SectionTitle>Notes</SectionTitle>
          <div className="flex gap-2.5 rounded-xl border border-border p-3">
            <FileText className="mt-0.5 h-4 w-4 shrink-0 text-text-secondary" />
            <p className={`text-sm leading-relaxed ${rec.notes ? 'text-text-primary' : 'italic text-text-secondary'}`}>
              {rec.notes || 'No notes recorded.'}
            </p>
          </div>
        </section>

        {/* Activity */}
        <section className="space-y-2">
          <SectionTitle>Activity</SectionTitle>
          <ul className="space-y-3 rounded-xl border border-border p-3 text-sm">
            <li className="flex items-start gap-2.5">
              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-text-secondary" />
              <div>
                <p className="text-text-primary">
                  Created by <span className="font-medium">{rec.recordedBy?.name || '—'}</span>
                </p>
                <p className="text-xs text-text-secondary">{formatDateTime(rec.createdAt)}</p>
              </div>
            </li>
            <li className="flex items-start gap-2.5">
              <UserRound className="mt-0.5 h-4 w-4 shrink-0 text-text-secondary" />
              <div>
                {wasEdited || rec.updatedBy ? (
                  <>
                    <p className="text-text-primary">
                      Last updated by <span className="font-medium">{rec.updatedBy?.name || rec.updatedBy || '—'}</span>
                    </p>
                    <p className="text-xs text-text-secondary">{formatDateTime(rec.updatedAt)}</p>
                  </>
                ) : (
                  <p className="text-text-secondary">Not edited since it was recorded</p>
                )}
              </div>
            </li>
          </ul>
        </section>
      </div>
    )
  }

  return (
    <CommonDrawer
      open={Boolean(recordId)}
      onClose={onClose}
      title={rec ? `${titleCase(rec.mealType)} Record` : 'Meal Record'}
      description={rec?.serviceDate ? `Service date ${formatDate(rec.serviceDate)}` : undefined}
      footer={
        <CommonButton variant="secondary" onClick={onClose}>
          Close
        </CommonButton>
      }
    >
      {body}
    </CommonDrawer>
  )
}
