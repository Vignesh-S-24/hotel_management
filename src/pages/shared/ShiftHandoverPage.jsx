import { useState } from 'react'
import { ArrowRightLeft, Plus, SearchX } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useLatestShiftHandover, useShiftHandoverHistory } from '../../hooks/shiftHandovers/useShiftHandoversHooks'
import { useDebounce } from '../../hooks/useDebounce'
import CommonButton from '../../components/common/CommonButton'
import CommonEmptyState from '../../components/common/CommonEmptyState'
import CommonInput from '../../components/common/CommonInput'
import CommonPagination from '../../components/common/CommonPagination'
import CommonSearch from '../../components/common/CommonSearch'
import CommonSelect from '../../components/common/CommonSelect'
import { extractItem, extractList, extractTotal, getId } from '../../utils/apiData'
import ShiftHandoverModal from '../fo/modals/ShiftHandoverModal'
import AcknowledgeHandoverModal from './handover/AcknowledgeHandoverModal'
import HandoverCard, { HandoverCardSkeleton } from './handover/HandoverCard'
import HandoverDetailsDrawer from './handover/HandoverDetailsDrawer'
import LatestHandover, { LatestHandoverSkeleton } from './handover/LatestHandover'
import { SHIFT_OPTIONS } from './handover/handoverForm'

const NO_FILTERS = { search: '', shiftName: '', status: '', hasPendingPayments: '', from: '', to: '', sort: 'createdAt:desc' }

// Label above the date on phones, beside it on wider screens.
const DATE_FIELD = 'min-w-0 md:flex md:items-center md:gap-2 md:[&>div]:min-w-0 md:[&>div]:flex-1 md:[&>label]:mb-0'

const STATUS_OPTIONS = [
  { value: 'submitted', label: 'Not acknowledged' },
  { value: 'acknowledged', label: 'Acknowledged' },
]

const PAYMENT_OPTIONS = [
  { value: 'true', label: 'Payments due' },
  { value: 'false', label: 'No payments due' },
]

const SORT_OPTIONS = [
  { value: 'createdAt:desc', label: 'Newest first' },
  { value: 'createdAt:asc', label: 'Oldest first' },
  { value: 'cashAvailable:desc', label: 'Most cash in hand' },
  { value: 'totalPendingAmount:desc', label: 'Most payments due' },
]

export default function ShiftHandoverPage() {
  const { user } = useAuth()
  const [modalOpen, setModalOpen] = useState(false)
  const canAcknowledge = (h) => getId(h?.handedOverBy) !== getId(user)

  const [filters, setFilters] = useState(NO_FILTERS)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [viewingId, setViewingId] = useState(null)
  const [acknowledging, setAcknowledging] = useState(null)

  const search = useDebounce(filters.search.trim())
  const [sortBy, sortOrder] = filters.sort.split(':')

  const historyQuery = useShiftHandoverHistory(
    {
      page,
      limit: pageSize,
      sortBy,
      sortOrder,
      search: search || undefined,
      shiftName: filters.shiftName || undefined,
      status: filters.status || undefined,
      hasPendingPayments: filters.hasPendingPayments || undefined,
      fromDate: filters.from ? new Date(`${filters.from}T00:00:00`).toISOString() : undefined,
      toDate: filters.to ? new Date(`${filters.to}T23:59:59.999`).toISOString() : undefined,
    },
    { placeholderData: (prev) => prev },
  )
  const handovers = extractList(historyQuery.data, 'handovers', 'shiftHandovers')
  const total = extractTotal(historyQuery.data, handovers.length)

  // The API answers 404 when there is no handover yet, so ask only once the history has one.
  const latestQuery = useLatestShiftHandover(undefined, { enabled: total > 0 })
  const latestHandover = extractItem(latestQuery.data)

  const setFilter = (key) => (value) => {
    setFilters((prev) => ({ ...prev, [key]: value }))
    setPage(1)
  }
  const selectFilter = (key) => ({ value: filters[key], onChange: (e) => setFilter(key)(e.target.value) })
  const clearFilters = () => {
    setFilters((prev) => ({ ...NO_FILTERS, sort: prev.sort }))
    setPage(1)
  }
  const isFiltered = Object.keys(NO_FILTERS).some((key) => key !== 'sort' && filters[key] !== '')
  const showTools = historyQuery.isLoading || isFiltered || total > 0

  return (
    // Fills the screen below the header (4rem) and the layout padding, so the pagination sits at the bottom.
    <div className="flex min-h-[calc(100dvh-5.75rem)] flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-text-primary sm:text-2xl">Shift handover</h1>
          <p className="text-sm text-text-secondary">
            Cash, payments due, purchases and pending tasks passed on to the next shift.
          </p>
        </div>
        <CommonButton icon={Plus} onClick={() => setModalOpen(true)}>
          New handover
        </CommonButton>
      </div>

      {historyQuery.isLoading || latestQuery.isLoading ? (
        <LatestHandoverSkeleton />
      ) : (
        latestHandover && <LatestHandover handover={latestHandover} onView={() => setViewingId(getId(latestHandover))} />
      )}

      {showTools && (
        <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
          <CommonSearch
            value={filters.search}
            onChange={setFilter('search')}
            placeholder="Search number, guest, item, task or notes"
            label="Search handovers"
            className="col-span-2 sm:col-span-1"
          />
          <CommonSelect aria-label="Filter by shift" placeholder="All shifts" options={SHIFT_OPTIONS} {...selectFilter('shiftName')} />
          <CommonSelect aria-label="Filter by status" placeholder="All statuses" options={STATUS_OPTIONS} {...selectFilter('status')} />
          <CommonSelect
            aria-label="Filter by payments due"
            placeholder="Any payments"
            options={PAYMENT_OPTIONS}
            {...selectFilter('hasPendingPayments')}
          />
          <CommonSelect aria-label="Sort by" options={SORT_OPTIONS} {...selectFilter('sort')} />
          <CommonInput label="From" type="date" max={filters.to || undefined} {...selectFilter('from')} className={DATE_FIELD} />
          <CommonInput label="To" type="date" min={filters.from || undefined} {...selectFilter('to')} className={DATE_FIELD} />
        </div>
      )}

      {historyQuery.isLoading ? (
        <div role="status" aria-label="Loading shift handovers" className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          {Array.from({ length: 4 }, (_, i) => (
            <HandoverCardSkeleton key={i} />
          ))}
        </div>
      ) : historyQuery.isError ? (
        <div className="rounded-xl border border-border bg-surface">
          <CommonEmptyState
            variant="error"
            title="Could not load shift handovers"
            description="Check your connection and try again."
            action={
              <CommonButton variant="secondary" loading={historyQuery.isFetching} onClick={() => historyQuery.refetch()}>
                Retry
              </CommonButton>
            }
          />
        </div>
      ) : handovers.length === 0 ? (
        <div className="rounded-xl border border-border bg-surface">
          {isFiltered ? (
            <CommonEmptyState
              icon={SearchX}
              title="No handovers match"
              description="Try a different search or filter."
              action={
                <CommonButton variant="secondary" onClick={clearFilters}>
                  Clear filters
                </CommonButton>
              }
            />
          ) : (
            <CommonEmptyState
              icon={ArrowRightLeft}
              title="No handovers yet"
              description="Use New handover to pass on the cash, payments due and pending tasks of your shift."
            />
          )}
        </div>
      ) : (
        <>
          <div
            aria-busy={historyQuery.isPlaceholderData}
            className={`grid grid-cols-1 gap-4 transition-opacity xl:grid-cols-2 ${historyQuery.isPlaceholderData ? 'opacity-60' : ''}`}
          >
            {handovers.map((h) => (
              <HandoverCard
                key={getId(h)}
                handover={h}
                onView={() => setViewingId(getId(h))}
                onAcknowledge={canAcknowledge(h) ? () => setAcknowledging(h) : undefined}
              />
            ))}
          </div>
          <div className="sticky bottom-0 z-10 mt-auto overflow-hidden rounded-xl border border-border">
            <CommonPagination
              page={page}
              pageSize={pageSize}
              total={total}
              onPageChange={setPage}
              onPageSizeChange={(size) => {
                setPageSize(size)
                setPage(1)
              }}
            />
          </div>
        </>
      )}

      {viewingId && (
        <HandoverDetailsDrawer handoverId={viewingId} onClose={() => setViewingId(null)} onAcknowledge={setAcknowledging} />
      )}
      {acknowledging && <AcknowledgeHandoverModal handover={acknowledging} onClose={() => setAcknowledging(null)} />}
      <ShiftHandoverModal open={modalOpen} onClose={() => setModalOpen(false)} latestHandover={latestHandover} />
    </div>
  )
}
