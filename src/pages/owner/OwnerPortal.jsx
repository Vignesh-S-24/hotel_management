import { useState } from 'react'
import {
  ShieldAlert,
  Sliders,
  TrendingDown,
} from 'lucide-react'
import { useData } from '../../context/DataContext'
import CommonButton from '../../components/common/CommonButton'
import CommonBadge from '../../components/common/CommonBadge'
import CommonTable from '../../components/common/CommonTable'
import { toast } from 'react-toastify'
import RecentAuditLogs from '../shared/audit/RecentAuditLogs'
export default function OwnerPortal() {
  const {
    standardConsumptions,
    updateStandardConsumption,
    wastageRecords,
  } = useData()
const [activeTab, setActiveTab] = useState('standard_consumption')
  const [editingId, setEditingId] = useState(null)
  const [val, setVal] = useState('')

  const handleSaveStandard = (id) => {
    if (!val || isNaN(val)) {
      toast.error('Validation Error')
      return
    }
    updateStandardConsumption(id, Number(val))
    toast.success('Standard Updated')
    setEditingId(null)
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-text-primary tracking-tight flex items-center gap-2">
            Owner controls
          </h1>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-border pb-2 overflow-x-auto">
        <CommonButton
          variant={activeTab === 'standard_consumption' ? 'primary' : 'secondary'}
          size="md"
          className="text-xs"
          icon={Sliders}
          onClick={() => setActiveTab('standard_consumption')}
        >
          Standard consumption
        </CommonButton>

        <CommonButton
          variant={activeTab === 'wastage_audits' ? 'primary' : 'secondary'}
          size="md"
          className="text-xs"
          icon={TrendingDown}
          onClick={() => setActiveTab('wastage_audits')}
        >
          Wastage ({(wastageRecords || []).length})
        </CommonButton>

        <CommonButton
          variant={activeTab === 'audit_logs' ? 'primary' : 'secondary'}
          size="md"
          className="text-xs"
          icon={ShieldAlert}
          onClick={() => setActiveTab('audit_logs')}
        >
          Audit log
        </CommonButton>
      </div>

      {/* Tab 1: Standard vs Actual Consumption Benchmarks (Section 18) */}
      {activeTab === 'standard_consumption' && (
        <div className="space-y-4">
          <div className="space-y-3">
            <CommonTable
              columns={[
                {
                  key: 'itemName',
                  header: 'Consumable Item',
                  render: (sc) => <span className="font-bold text-text-primary">{sc.itemName}</span>,
                },
                {
                  key: 'standardPerRoom',
                  header: 'Standard Allowance / Room',
                  render: (sc) =>
                    editingId === sc.id ? (
                      <input
                        type="number"
                        defaultValue={sc.standardPerRoom}
                        onChange={(e) => setVal(e.target.value)}
                        className="w-24 px-2 py-1 rounded border border-primary text-xs bg-surface text-text-primary focus:outline-none"
                        autoFocus
                      />
                    ) : (
                      <span className="font-semibold text-text-primary bg-surface-muted px-2 py-1 rounded">
                        {sc.standardPerRoom} {sc.unit}
                      </span>
                    ),
                },
                {
                  key: 'unit',
                  header: 'Unit',
                  render: (sc) => <span className="text-text-secondary">{sc.unit}</span>,
                },
                {
                  key: 'actions',
                  header: 'Configure',
                  className: 'text-right',
                  render: (sc) => (
                    <div className="text-right">
                      {editingId === sc.id ? (
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => handleSaveStandard(sc.id)}
                            className="px-2.5 py-1 rounded bg-primary text-white text-xs font-semibold hover:bg-primary-hover"
                          >
                            Save
                          </button>
                          <button
                            onClick={() => setEditingId(null)}
                            className="px-2 py-1 rounded bg-surface border border-border text-xs text-text-secondary"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => {
                            setEditingId(sc.id)
                            setVal(sc.standardPerRoom)
                          }}
                          className="text-xs font-semibold text-primary hover:underline"
                        >
                          Edit Standard
                        </button>
                      )}
                    </div>
                  ),
                },
              ]}
              rows={standardConsumptions || []}
              rowKey="id"
            />
          </div>
        </div>
      )}

      {/* Tab 2: Material Wastage Audits (Section 17 & 22) */}
      {activeTab === 'wastage_audits' && (
        <div className="space-y-3">
          <CommonTable
            columns={[
              {
                key: 'recordedAt',
                header: 'Date & Time',
                primary: true,
                render: (w) => new Date(w.recordedAt).toLocaleString(),
              },
              {
                key: 'itemName',
                header: 'Item',
                render: (w) => <span className="font-bold text-text-primary">{w.itemName}</span>,
              },
              {
                key: 'quantity',
                header: 'Wasted Quantity',
                render: (w) => <span className="text-rose-600 font-semibold">{w.quantity} {w.unit}</span>,
              },
              {
                key: 'reason',
                header: 'Reason',
                render: (w) => <CommonBadge tone="error">{w.reason}</CommonBadge>,
              },
              { key: 'housekeeperName', header: 'Housekeeper' },
              { key: 'roomNumber', header: 'Location / Room', render: (w) => `Room ${w.roomNumber}` },
              { key: 'notes', header: 'Audit Remarks', render: (w) => <span className="italic">{w.notes || '—'}</span> },
            ]}
            rows={wastageRecords || []}
          />
        </div>
      )}

      {/* Tab 3: Complete Security Audit Trail (Section 23 & 28) */}
      {activeTab === 'audit_logs' && <RecentAuditLogs />}
    </div>
  )
}
