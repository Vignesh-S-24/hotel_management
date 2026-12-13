import { useMemo, useState } from 'react'
import {
  Coffee,
  Utensils,
  Trash2,
  Calendar,
  Plus,
  Sun,
  Sunset,
  Moon,
  Eye,
  Pencil,
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useData } from '../../context/DataContext'
import { can, MODULES, ACTIONS } from '../../utils/permissions'
import {
  useCreateDiningRecord,
  useDeleteDiningRecord,
  useDiningDailySummary,
  useDiningMonthlySummary,
  useDiningRecords,
  useUpdateDiningRecord,
} from '../../hooks/dining/useDiningHooks'
import { toInputDate } from '../../utils/formatDate'
import { Skeleton } from '../../components/common/CommonLoader'
import { mapDailySummary, mapDiningList, mapMonthlySummary } from './breakfast-tea/diningMappers'
import { toast } from 'react-toastify'
import CommonButton from '../../components/common/CommonButton'
import CommonActionMenu from '../../components/common/CommonActionMenu'
import CommonBadge from '../../components/common/CommonBadge'
import CommonTable from '../../components/common/CommonTable'
import CommonConfirmDialog from '../../components/common/CommonConfirmDialog'
import CommonDateRangeFilter, { getPresetRange } from '../../components/common/CommonDateRangeFilter'
import RecordMealModal from './breakfast-tea/RecordMealModal'
import RecordTeaCoffeeModal from './breakfast-tea/RecordTeaCoffeeModal'
import RecordWastageModal from './breakfast-tea/RecordWastageModal'
import DiningRecordDetails from './breakfast-tea/DiningRecordDetails'

const MEAL_TABS = { all_meals: '', breakfast: 'breakfast', lunch: 'lunch', dinner: 'dinner' }

const MEAL_CARDS = [
  { key: 'breakfast', label: 'Breakfast', icon: Sun, iconClass: 'text-amber-500', valueClass: 'text-amber-600', bar: 'bg-amber-500' },
  { key: 'lunch', label: 'Lunch', icon: Sunset, iconClass: 'text-blue-500', valueClass: 'text-blue-600', bar: 'bg-blue-500' },
  { key: 'dinner', label: 'Dinner', icon: Moon, iconClass: 'text-indigo-500', valueClass: 'text-indigo-600', bar: 'bg-indigo-500' },
]

const currentMonthValue = () => toInputDate().slice(0, 7)

export default function BreakfastTeaPage() {
  const {
    teaCoffeeRecords = [],
    breakfastWastage = [],
    recordTeaCoffeeCount,
    recordBreakfastWastage,
  } = useData()

  const [activeTab, setActiveTab] = useState('all_meals')
  const isMealTab = activeTab in MEAL_TABS

  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [range, setRange] = useState(() => ({ preset: 'thisMonth', ...getPresetRange('thisMonth') }))
  const mealTypeParam = MEAL_TABS[activeTab]
  const { data: diningRes, isLoading: isDiningLoading } = useDiningRecords(
    {
      page,
      limit: pageSize,
      ...(mealTypeParam ? { mealType: mealTypeParam } : {}),
      ...(range.start ? { fromDate: range.start } : {}),
      ...(range.end ? { toDate: range.end } : {}),
    },
    { enabled: isMealTab },
  )

  const todayStr = toInputDate()
  const { data: dailyRes, isLoading: isDailyLoading } = useDiningDailySummary({ date: todayStr })
  const [monthValue, setMonthValue] = useState(currentMonthValue)
  const [yearNum, monthNum] = monthValue.split('-').map(Number)
  const { data: monthlyRes, isLoading: isMonthlyLoading } = useDiningMonthlySummary(
    { year: yearNum, month: monthNum },
    { enabled: Boolean(yearNum && monthNum) },
  )

  const { user } = useAuth()
  const createDiningMutation = useCreateDiningRecord()
  const updateDiningMutation = useUpdateDiningRecord()
  const deleteDiningMutation = useDeleteDiningRecord()

  // Each endpoint has its own response shape — see breakfast-tea/diningMappers.js
  const { rows: meals, total: totalMeals } = useMemo(() => mapDiningList(diningRes), [diningRes])
  const today = useMemo(() => mapDailySummary(dailyRes), [dailyRes])
  const monthly = useMemo(() => mapMonthlySummary(monthlyRes), [monthlyRes])

  // Modals
  const [showMealModal, setShowMealModal] = useState(false)
  const [defaultMealType, setDefaultMealType] = useState('Breakfast')
  const [editingMeal, setEditingMeal] = useState(null)
  const [viewMealId, setViewMealId] = useState(null)
  const [deleteMeal, setDeleteMeal] = useState(null)
  const [showTeaCoffeeModal, setShowTeaCoffeeModal] = useState(false)
  const [showWastageModal, setShowWastageModal] = useState(false)

  const todayTeaCoffee = teaCoffeeRecords.find((r) => r.date === todayStr)?.total || 0
  const todayWastage = breakfastWastage
    .filter((r) => r.date === todayStr)
    .reduce((sum, r) => sum + Number(r.quantity || 0), 0)

  const changeTab = (tab) => {
    setActiveTab(tab)
    setPage(1)
  }

  const handleOpenAddMeal = (defaultType = 'Breakfast') => {
    setEditingMeal(null)
    setDefaultMealType(defaultType)
    setShowMealModal(true)
  }

  const handleOpenEditMeal = (record) => {
    setEditingMeal(record)
    setShowMealModal(true)
  }

  const optionalCount = (v) => (v === '' || v === undefined || v === null || Number.isNaN(v) ? undefined : Number(v))

  // POST /dining or PATCH /dining/:id
  const handleSaveMeal = async (data) => {
    const roomGuestsCount = optionalCount(data.roomGuestsCount)
    const walkInCount = optionalCount(data.walkInCount)
    const counts = {
      guestCount: Number(data.customersServed),
      ...(roomGuestsCount !== undefined ? { roomGuestsCount } : {}),
      ...(walkInCount !== undefined ? { walkInCount } : {}),
      ...(data.mealRemarks ? { notes: data.mealRemarks } : {}),
    }
    try {
      if (editingMeal) {
        await updateDiningMutation.mutateAsync({ id: editingMeal.id, data: counts })
      } else {
        await createDiningMutation.mutateAsync({
          serviceDate: data.mealDate,
          mealType: String(data.mealType).toLowerCase(),
          ...counts,
        })
      }
      return true
    } catch {
      /* error toast handled globally by axiosInstance */
      return false
    }
  }

  // DELETE /dining/:id
  const handleDeleteMeal = async () => {
    if (!deleteMeal) return
    try {
      await deleteDiningMutation.mutateAsync(deleteMeal.id)
      setDeleteMeal(null)
    } catch {
      /* error toast handled globally by axiosInstance */
    }
  }

  const handleSaveTeaCoffee = (data) => {
    recordTeaCoffeeCount({
      date: data.tcDate,
      teaCount: Number(data.teaCount || 0),
      coffeeCount: Number(data.coffeeCount || 0),
      serviceTime: data.serviceTime,
      remarks: data.tcRemarks,
    })

    toast.success('Beverage Count Saved')
  }

  const handleSaveWastage = (data) => {
    recordBreakfastWastage({
      date: data.wastageDate,
      item: data.wastageItem,
      quantity: Number(data.wastageQty),
      unit: ['Breakfast', 'Lunch', 'Dinner'].includes(data.wastageItem) ? 'portions' : 'cups',
      reason: data.wastageReason,
      remarks: data.wastageRemarks,
    })

    toast.warning('Wastage Recorded')
  }

  const getMealBadgeTone = (type) => {
    switch (type) {
      case 'Breakfast':
        return 'warning'
      case 'Lunch':
        return 'info'
      case 'Dinner':
        return 'primary'
      default:
        return 'neutral'
    }
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-black text-text tracking-tight flex items-center gap-2.5">
            <span>Meals & dining</span>
          </h1>
        </div>

        {can(user, MODULES.DINING, ACTIONS.CREATE) && (
          <div className="flex items-center gap-2 shrink-0 flex-nowrap overflow-x-auto pb-1 xl:pb-0">
            <CommonButton
              variant="primary"
              icon={Plus}
              onClick={() => handleOpenAddMeal('Breakfast')}
              className="whitespace-nowrap"
            >
              Record Meal (B/L/D)
            </CommonButton>

            <CommonButton
              variant="secondary"
              icon={Coffee}
              onClick={() => setShowTeaCoffeeModal(true)}
              className="whitespace-nowrap"
            >
              Record Tea / Coffee
            </CommonButton>

            <CommonButton
              variant="danger"
              icon={Trash2}
              onClick={() => setShowWastageModal(true)}
              className="whitespace-nowrap"
            >
              Record Wastage
            </CommonButton>
          </div>
        )}
      </div>

      {/* KPI Cards: Breakfast, Lunch, Dinner, Beverages, Wastage */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {/* Breakfast / Lunch / Dinner — GET /dining/summary/daily (today) */}
        {MEAL_CARDS.map(({ key, label, icon: Icon, iconClass, valueClass }) => {
          const m = today.meals[key]
          return (
            <div key={key} className="bg-surface rounded-xl border border-border p-4 shadow-sm">
              <div className="flex items-center justify-between text-xs text-text-secondary font-medium">
                <span>{label} · today</span>
                <Icon className={`w-4 h-4 ${iconClass}`} />
              </div>
              {isDailyLoading ? (
                <div className="mt-2 space-y-2">
                  <Skeleton className="h-7 w-12" />
                  <Skeleton className="h-3 w-24" />
                </div>
              ) : (
                <>
                  <div className={`text-xl sm:text-2xl font-black mt-1 tabular-nums ${valueClass}`}>{m.guests}</div>
                  <span className="text-[11px] text-text-secondary">
                    {m.entries ? `${m.roomGuests} in-house · ${m.walkIns} walk-in` : 'Not recorded yet'}
                  </span>
                </>
              )}
            </div>
          )
        })}

        {/* Tea & Coffee */}
        <div className="bg-surface rounded-xl border border-border p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs text-text-secondary font-medium">
            <span>Tea / Coffee</span>
            <Coffee className="w-4 h-4 text-teal-500" />
          </div>
          <div className="text-xl sm:text-2xl font-black text-teal-600 mt-1">{todayTeaCoffee} cups</div>
          <span className="text-[11px] text-text-secondary">Beverages served</span>
        </div>

        {/* Wastage */}
        <div className="bg-surface rounded-xl border border-border p-4 shadow-sm col-span-2 md:col-span-1">
          <div className="flex items-center justify-between text-xs text-text-secondary font-medium">
            <span>Wastage</span>
            <Trash2 className="w-4 h-4 text-rose-500" />
          </div>
          <div className="text-xl sm:text-2xl font-black text-rose-600 mt-1">{todayWastage}</div>
          <span className="text-[11px] text-text-secondary">Portions & cups</span>
        </div>
      </div>

      {/* Monthly Summary (GET /dining/summary/monthly) */}
      <div className="bg-surface rounded-xl border border-border p-4 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="h-4 w-1 rounded-full bg-gold" aria-hidden />
            <h2 className="text-sm font-bold text-text-primary">Monthly meal summary</h2>
          </div>
          <input
            type="month"
            value={monthValue}
            max={currentMonthValue()}
            onChange={(e) => e.target.value && setMonthValue(e.target.value)}
            className="field-control sm:w-44"
            aria-label="Summary month"
          />
        </div>
        {isMonthlyLoading ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-3">
            {Array.from({ length: 4 }, (_, i) => (
              <div key={i} className="p-3 rounded-xl border border-border bg-surface-muted space-y-2">
                <Skeleton className="h-3 w-16" />
                <Skeleton className="h-6 w-12" />
                <Skeleton className="h-1.5 w-full rounded-full" />
                <Skeleton className="h-3 w-full" />
                <Skeleton className="h-3 w-3/4" />
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-3 text-xs">
            {MEAL_CARDS.map(({ key, label, icon: Icon, iconClass, bar }) => {
              const m = monthly.meals[key]
              const share = monthly.totalGuests ? Math.round((m.guests / monthly.totalGuests) * 100) : 0
              return (
                <div key={key} className="p-3 rounded-xl border border-border bg-surface-muted">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] text-text-secondary">{label}</span>
                    <Icon className={`w-3.5 h-3.5 ${iconClass}`} />
                  </div>
                  <span className="font-black text-text-primary text-lg mt-0.5 block tabular-nums">{m.guests}</span>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-border" aria-hidden>
                    <div className={`h-full rounded-full ${bar}`} style={{ width: `${share}%` }} />
                  </div>
                  {m.daysRecorded ? (
                    <div className="mt-2 space-y-0.5 text-[11px] text-text-secondary">
                      <p>{m.roomGuests} in-house · {m.walkIns} walk-in</p>
                      <p>
                        {m.daysRecorded} day{m.daysRecorded === 1 ? '' : 's'} · avg {m.averageGuests}/day
                      </p>
                    </div>
                  ) : (
                    <p className="mt-2 text-[11px] text-text-secondary">No records this month</p>
                  )}
                </div>
              )
            })}
            <div className="p-3 rounded-xl border border-primary/20 bg-primary-soft">
              <span className="text-[11px] text-text-secondary block">Total guests</span>
              <span className="font-black text-primary text-lg mt-0.5 block tabular-nums">{monthly.totalGuests}</span>
              <div className="mt-2 space-y-0.5 text-[11px] text-text-secondary">
                <p>{monthly.totalRoomGuests} in-house</p>
                <p>{monthly.totalWalkIns} walk-in</p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Tab Navigation */}
      <div className="flex items-center gap-2 border-b border-border pb-2 overflow-x-auto">
        <CommonButton
          variant={activeTab === 'all_meals' ? 'primary' : 'secondary'}
          size="md"
          className="text-xs"
          icon={Utensils}
          onClick={() => changeTab('all_meals')}
        >
          All Meals{activeTab === 'all_meals' ? ` (${totalMeals})` : ''}
        </CommonButton>

        <CommonButton
          variant={activeTab === 'breakfast' ? 'primary' : 'secondary'}
          size="md"
          className="text-xs"
          icon={Sun}
          onClick={() => changeTab('breakfast')}
        >
          Breakfast{activeTab === 'breakfast' ? ` (${totalMeals})` : ''}
        </CommonButton>

        <CommonButton
          variant={activeTab === 'lunch' ? 'primary' : 'secondary'}
          size="md"
          className="text-xs"
          icon={Sunset}
          onClick={() => changeTab('lunch')}
        >
          Lunch{activeTab === 'lunch' ? ` (${totalMeals})` : ''}
        </CommonButton>

        <CommonButton
          variant={activeTab === 'dinner' ? 'primary' : 'secondary'}
          size="md"
          className="text-xs"
          icon={Moon}
          onClick={() => changeTab('dinner')}
        >
          Dinner{activeTab === 'dinner' ? ` (${totalMeals})` : ''}
        </CommonButton>

        <CommonButton
          variant={activeTab === 'tea_coffee' ? 'primary' : 'secondary'}
          size="md"
          className="text-xs"
          icon={Coffee}
          onClick={() => changeTab('tea_coffee')}
        >
          Tea / Coffee ({teaCoffeeRecords.length})
        </CommonButton>

        <CommonButton
          variant={activeTab === 'wastage' ? 'primary' : 'secondary'}
          size="md"
          className="text-xs"
          icon={Trash2}
          onClick={() => changeTab('wastage')}
        >
          Wastage Audit ({breakfastWastage.length})
        </CommonButton>
      </div>

      {/* Meal Tables (All, Breakfast, Lunch, Dinner) */}
      {isMealTab && (
        <div className="space-y-3">
          <div className="p-4 border-b border-border flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="h-4 w-1 rounded-full bg-gold" aria-hidden />
              <h2 className="text-sm font-bold text-text-primary capitalize">
                {activeTab === 'all_meals' ? 'All meal counts' : `${activeTab} counts`}
              </h2>
            </div>
            <CommonDateRangeFilter
              value={range}
              onChange={(v) => {
                setRange(v)
                setPage(1)
              }}
            />
          </div>

          <CommonTable
            loading={isDiningLoading}
            pagination={{
              page,
              pageSize,
              total: totalMeals,
              onPageChange: setPage,
              onPageSizeChange: (size) => {
                setPageSize(size)
                setPage(1)
              },
            }}
            columns={[
              {
                key: 'date',
                header: 'Service Date',
                primary: true,
                render: (r) => (
                  <span className="font-bold text-text-primary text-xs flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-primary" />
                    {r.date}
                  </span>
                ),
              },
              {
                key: 'mealType',
                header: 'Meal Session',
                render: (r) => (
                  <CommonBadge tone={getMealBadgeTone(r.mealType || 'Breakfast')}>
                    {r.mealType || 'Breakfast'}
                  </CommonBadge>
                ),
              },
              {
                key: 'count',
                header: 'Customers Served',
                render: (r) => (
                  <span className="font-mono font-bold text-emerald-600 bg-emerald-500/10 px-2.5 py-1 rounded text-xs">
                    {r.customersServed} guests
                  </span>
                ),
              },
              {
                key: 'recorder',
                header: 'Recorded By',
                render: (r) => <span className="text-xs text-text-secondary">{r.recordedBy}</span>,
              },
              {
                key: 'remarks',
                header: 'Operational Remarks',
                render: (r) => <span className="text-xs text-text-secondary italic">{r.remarks || '—'}</span>,
              },
              {
                key: 'actions',
                header: 'Actions',
                className: 'text-right',
                render: (r) => (
                  <div className="flex justify-end">
                    <CommonActionMenu
                      label="Meal record actions"
                      items={[
                        { label: 'View record', icon: Eye, onClick: () => setViewMealId(r.id) },
                        { label: 'Edit record', icon: Pencil, hidden: !can(user, MODULES.DINING, ACTIONS.UPDATE), onClick: () => handleOpenEditMeal(r) },
                        { label: 'Delete record', icon: Trash2, tone: 'danger', divider: true, hidden: !can(user, MODULES.DINING, ACTIONS.DELETE), onClick: () => setDeleteMeal(r) },
                      ]}
                    />
                  </div>
                ),
              },
            ]}
            rows={meals}
            rowKey="id"
          />
        </div>
      )}

      {/* Tab: Tea / Coffee Records */}
      {activeTab === 'tea_coffee' && (
        <div className="space-y-3">
          <div className="p-4 border-b border-border flex items-center justify-between">
            <h2 className="text-sm font-bold text-text-primary">Daily Customer Tea & Coffee Service Count</h2>
            <span className="text-xs text-text-secondary">Breakfast & lounge distribution</span>
          </div>

          <CommonTable
            columns={[
              {
                key: 'date',
                header: 'Date & Time',
                primary: true,
                render: (r) => (
                  <div>
                    <span className="font-bold text-text-primary text-xs">{r.date}</span>
                    <span className="block text-[11px] text-text-secondary">{r.serviceTime}</span>
                  </div>
                ),
              },
              {
                key: 'breakdown',
                header: 'Counts (Tea / Coffee)',
                render: (r) => (
                  <div className="flex items-center gap-2 text-xs">
                    <span className="bg-amber-500/10 text-amber-700 dark:text-amber-400 px-2 py-0.5 rounded font-bold">
                      Tea: {r.teaCount}
                    </span>
                    <span className="bg-stone-500/10 text-stone-700 dark:text-stone-300 px-2 py-0.5 rounded font-bold">
                      Coffee: {r.coffeeCount}
                    </span>
                  </div>
                ),
              },
              {
                key: 'total',
                header: 'Total Beverages',
                render: (r) => (
                  <span className="font-mono font-black text-blue-600 bg-blue-500/10 px-2.5 py-1 rounded text-xs">
                    {r.total} cups
                  </span>
                ),
              },
              {
                key: 'recordedBy',
                header: 'Logged By',
                render: (r) => <span className="text-xs text-text-secondary">{r.recordedBy}</span>,
              },
              {
                key: 'remarks',
                header: 'Remarks',
                render: (r) => <span className="text-xs text-text-secondary italic">{r.remarks || '—'}</span>,
              },
            ]}
            rows={teaCoffeeRecords}
            rowKey="id"
          />
        </div>
      )}

      {/* Tab: Wastage Records */}
      {activeTab === 'wastage' && (
        <div className="space-y-3">
          <div className="p-4 border-b border-border flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-text-primary">Food & Beverage Wastage Audit</h2>
              <p className="text-xs text-text-secondary">Wastage tracking is separate and does NOT deduct from guest served counts.</p>
            </div>
            <CommonBadge tone="error" dot>Audited Separation</CommonBadge>
          </div>

          <CommonTable
            columns={[
              {
                key: 'date',
                header: 'Date & Item',
                primary: true,
                render: (r) => (
                  <div>
                    <span className="font-bold text-text-primary text-xs">{r.date}</span>
                    <span className="block text-xs font-semibold text-primary">{r.item}</span>
                  </div>
                ),
              },
              {
                key: 'qty',
                header: 'Wasted Quantity',
                render: (r) => (
                  <span className="font-mono font-bold text-rose-600 bg-rose-500/10 px-2.5 py-1 rounded text-xs">
                    {r.quantity} {r.unit}
                  </span>
                ),
              },
              {
                key: 'reason',
                header: 'Wastage Reason',
                render: (r) => (
                  <CommonBadge tone="warning">
                    {r.reason}
                  </CommonBadge>
                ),
              },
              {
                key: 'recordedBy',
                header: 'Recorded By',
                render: (r) => <span className="text-xs text-text-secondary">{r.recordedBy}</span>,
              },
              {
                key: 'remarks',
                header: 'Incident Notes',
                render: (r) => <span className="text-xs text-text-secondary italic">{r.remarks || '—'}</span>,
              },
            ]}
            rows={breakfastWastage}
            rowKey="id"
          />
        </div>
      )}

      <RecordMealModal
        open={showMealModal}
        onClose={() => {
          setShowMealModal(false)
          setEditingMeal(null)
        }}
        defaultMealType={defaultMealType}
        record={editingMeal}
        loading={createDiningMutation.isPending || updateDiningMutation.isPending}
        onSave={handleSaveMeal}
      />

      <DiningRecordDetails recordId={viewMealId} onClose={() => setViewMealId(null)} />

      <CommonConfirmDialog
        open={Boolean(deleteMeal)}
        title="Delete meal record?"
        message={deleteMeal ? `${deleteMeal.mealType} on ${deleteMeal.date} (${deleteMeal.customersServed} guests) will be removed.` : ''}
        confirmLabel="Delete"
        loading={deleteDiningMutation.isPending}
        onConfirm={handleDeleteMeal}
        onCancel={() => setDeleteMeal(null)}
      />

      <RecordTeaCoffeeModal
        open={showTeaCoffeeModal}
        onClose={() => setShowTeaCoffeeModal(false)}
        onSave={handleSaveTeaCoffee}
      />

      <RecordWastageModal
        open={showWastageModal}
        onClose={() => setShowWastageModal(false)}
        onSave={handleSaveWastage}
      />
    </div>
  )
}
