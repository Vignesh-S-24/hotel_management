import { useState } from 'react'
import {
  Coffee,
  Utensils,
  Trash2,
  Calendar,
  Plus,
  Sun,
  Sunset,
  Moon,
} from 'lucide-react'
import { useData } from '../../context/DataContext'
import { toast } from 'react-toastify'
import CommonButton from '../../components/common/CommonButton'
import CommonBadge from '../../components/common/CommonBadge'
import CommonTable from '../../components/common/CommonTable'
import RecordMealModal from './breakfast-tea/RecordMealModal'
import RecordTeaCoffeeModal from './breakfast-tea/RecordTeaCoffeeModal'
import RecordWastageModal from './breakfast-tea/RecordWastageModal'

export default function BreakfastTeaPage() {
  const {
    mealRecords = [],
    breakfastRecords = [],
    teaCoffeeRecords = [],
    breakfastWastage = [],
    recordMealCount,
    recordBreakfastCount,
    recordTeaCoffeeCount,
    recordBreakfastWastage,
  } = useData()
// Unified list of meals: uses mealRecords, plus falls back to breakfastRecords if not yet in mealRecords
  const allMeals = (() => {
    if (mealRecords && mealRecords.length > 0) return mealRecords
    return (breakfastRecords || []).map((b) => ({
      ...b,
      mealType: 'Breakfast',
    }))
  })()

  // Active view: 'all_meals' | 'breakfast' | 'lunch' | 'dinner' | 'tea_coffee' | 'wastage'
  const [activeTab, setActiveTab] = useState('all_meals')

  // Modals
  const [showMealModal, setShowMealModal] = useState(false)
  const [defaultMealType, setDefaultMealType] = useState('Breakfast')
  const [showTeaCoffeeModal, setShowTeaCoffeeModal] = useState(false)
  const [showWastageModal, setShowWastageModal] = useState(false)

  // Metrics for Today
  const todayStr = new Date().toISOString().split('T')[0]
  const todayBreakfast =
    allMeals.find((r) => r.date === todayStr && r.mealType === 'Breakfast')?.customersServed ||
    breakfastRecords.find((r) => r.date === todayStr)?.customersServed ||
    0
  const todayLunch =
    allMeals.find((r) => r.date === todayStr && r.mealType === 'Lunch')?.customersServed || 0
  const todayDinner =
    allMeals.find((r) => r.date === todayStr && r.mealType === 'Dinner')?.customersServed || 0

  const todayTeaCoffee = teaCoffeeRecords.find((r) => r.date === todayStr)?.total || 0
  const todayWastage = breakfastWastage
    .filter((r) => r.date === todayStr)
    .reduce((sum, r) => sum + Number(r.quantity || 0), 0)

  const handleOpenAddMeal = (defaultType = 'Breakfast') => {
    setDefaultMealType(defaultType)
    setShowMealModal(true)
  }

  const handleSaveMeal = (data) => {
    if (recordMealCount) {
      recordMealCount({
        date: data.mealDate,
        mealType: data.mealType,
        customersServed: Number(data.customersServed),
        remarks: data.mealRemarks,
      })
    } else {
      recordBreakfastCount({
        date: data.mealDate,
        customersServed: Number(data.customersServed),
        remarks: `[${data.mealType}] ${data.mealRemarks}`,
      })
    }

    toast.success(`${data.mealType} Count Saved`)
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

  // Filtered meals list according to active tab
  const displayedMeals =
    activeTab === 'all_meals'
      ? allMeals
      : activeTab === 'breakfast'
      ? allMeals.filter((m) => m.mealType === 'Breakfast')
      : activeTab === 'lunch'
      ? allMeals.filter((m) => m.mealType === 'Lunch')
      : activeTab === 'dinner'
      ? allMeals.filter((m) => m.mealType === 'Dinner')
      : []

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
      </div>

      {/* KPI Cards: Breakfast, Lunch, Dinner, Beverages, Wastage */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {/* Breakfast */}
        <div className="bg-surface rounded-xl border border-border p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs text-text-secondary font-medium">
            <span>Breakfast</span>
            <Sun className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-xl sm:text-2xl font-black text-amber-600 mt-1">{todayBreakfast}</div>
          <span className="text-[11px] text-text-secondary">Morning guests served</span>
        </div>

        {/* Lunch */}
        <div className="bg-surface rounded-xl border border-border p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs text-text-secondary font-medium">
            <span>Lunch</span>
            <Sunset className="w-4 h-4 text-blue-500" />
          </div>
          <div className="text-xl sm:text-2xl font-black text-blue-600 mt-1">{todayLunch}</div>
          <span className="text-[11px] text-text-secondary">Afternoon guests served</span>
        </div>

        {/* Dinner */}
        <div className="bg-surface rounded-xl border border-border p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs text-text-secondary font-medium">
            <span>Dinner</span>
            <Moon className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="text-xl sm:text-2xl font-black text-indigo-600 mt-1">{todayDinner}</div>
          <span className="text-[11px] text-text-secondary">Evening guests served</span>
        </div>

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

      {/* Tab Navigation */}
      <div className="flex items-center gap-2 border-b border-border pb-2 overflow-x-auto">
        <CommonButton
          variant={activeTab === 'all_meals' ? 'primary' : 'secondary'}
          size="md"
          className="text-xs"
          icon={Utensils}
          onClick={() => setActiveTab('all_meals')}
        >
          All Meals ({allMeals.length})
        </CommonButton>

        <CommonButton
          variant={activeTab === 'breakfast' ? 'primary' : 'secondary'}
          size="md"
          className="text-xs"
          icon={Sun}
          onClick={() => setActiveTab('breakfast')}
        >
          Breakfast ({allMeals.filter((m) => m.mealType === 'Breakfast').length})
        </CommonButton>

        <CommonButton
          variant={activeTab === 'lunch' ? 'primary' : 'secondary'}
          size="md"
          className="text-xs"
          icon={Sunset}
          onClick={() => setActiveTab('lunch')}
        >
          Lunch ({allMeals.filter((m) => m.mealType === 'Lunch').length})
        </CommonButton>

        <CommonButton
          variant={activeTab === 'dinner' ? 'primary' : 'secondary'}
          size="md"
          className="text-xs"
          icon={Moon}
          onClick={() => setActiveTab('dinner')}
        >
          Dinner ({allMeals.filter((m) => m.mealType === 'Dinner').length})
        </CommonButton>

        <CommonButton
          variant={activeTab === 'tea_coffee' ? 'primary' : 'secondary'}
          size="md"
          className="text-xs"
          icon={Coffee}
          onClick={() => setActiveTab('tea_coffee')}
        >
          Tea / Coffee ({teaCoffeeRecords.length})
        </CommonButton>

        <CommonButton
          variant={activeTab === 'wastage' ? 'primary' : 'secondary'}
          size="md"
          className="text-xs"
          icon={Trash2}
          onClick={() => setActiveTab('wastage')}
        >
          Wastage Audit ({breakfastWastage.length})
        </CommonButton>
      </div>

      {/* Meal Tables (All, Breakfast, Lunch, Dinner) */}
      {['all_meals', 'breakfast', 'lunch', 'dinner'].includes(activeTab) && (
        <div className="space-y-3">
          <div className="p-4 border-b border-border flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="h-4 w-1 rounded-full bg-gold" aria-hidden />
              <h2 className="text-sm font-bold text-text-primary capitalize">
                {activeTab === 'all_meals' ? 'All meal counts' : `${activeTab} counts`}
              </h2>
            </div>
            <span className="text-xs text-text-secondary">Official meal service counts</span>
          </div>

          <CommonTable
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
            ]}
            rows={displayedMeals}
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
        onClose={() => setShowMealModal(false)}
        defaultMealType={defaultMealType}
        onSave={handleSaveMeal}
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
