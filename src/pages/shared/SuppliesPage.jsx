import { useState } from 'react'
import {
  Plus,
  Minus,
} from 'lucide-react'
import { useData } from '../../context/DataContext'
import { toast } from 'react-toastify'
import CommonButton from '../../components/common/CommonButton'
import CommonBadge from '../../components/common/CommonBadge'
import SupplyQuantityModal from './supplies/SupplyQuantityModal'

export default function SuppliesPage() {
  const { supplies, recordSupplyUsage, addSupplyStock } = useData()
  const [selectedSupplyForUse, setSelectedSupplyForUse] = useState(null)
  const [selectedSupplyForAdd, setSelectedSupplyForAdd] = useState(null)

  const handleUse = (supply, quantity) => {
    recordSupplyUsage(supply.id, quantity)
    toast.info('Supply Usage Recorded')
  }

  const handleAdd = (supply, quantity) => {
    addSupplyStock(supply.id, quantity)
    toast.success('Stock Received')
  }



  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-text tracking-tight flex items-center gap-2.5">
            Daily Hotel Supplies
          </h1>
        </div>
      </div>

      {/* Supplies Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {supplies.map((item) => {
          const isLow = item.availableStock <= item.minimumStock
          return (
            <div
              key={item.id}
              className="bg-surface rounded-2xl border border-border p-5 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-2">
                  <h3 className="font-bold text-sm text-text-primary">{item.name}</h3>
                  {isLow ? (
                    <CommonBadge tone="error">Shortage / Low Stock</CommonBadge>
                  ) : (
                    <CommonBadge tone="success">Sufficient</CommonBadge>
                  )}
                </div>

                <div className="text-xs text-text-secondary mb-4">
                  Category: <strong className="text-text-primary">{item.category}</strong>
                </div>

                {/* Stock Stats Formula Card */}
                <div className="bg-surface-muted p-3.5 rounded-xl border border-border space-y-2 text-xs">
                  <div className="flex items-center justify-between text-text-secondary">
                    <span>Opening Stock:</span>
                    <span className="font-medium text-text-primary">{item.openingStock} {item.unit}</span>
                  </div>
                  <div className="flex items-center justify-between text-success">
                    <span>+ Received Quantity:</span>
                    <span className="font-semibold">+{item.receivedQty} {item.unit}</span>
                  </div>
                  <div className="flex items-center justify-between text-error">
                    <span>- Used Today:</span>
                    <span className="font-semibold">-{item.usedQty} {item.unit}</span>
                  </div>

                  <div className="pt-2 border-t border-border flex items-center justify-between">
                    <span className="font-bold text-text-primary">Available Stock:</span>
                    <span className="text-base font-black text-primary">
                      {item.availableStock} {item.unit}
                    </span>
                  </div>

                  <div className="text-[10px] text-text-secondary pt-1">
                    Minimum Threshold Alert: {item.minimumStock} {item.unit}
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="pt-4 border-t border-border flex items-center gap-2 mt-4">
                <CommonButton
                  variant="secondary"
                  size="sm"
                  fullWidth
                  icon={Minus}
                  className="text-error border-error/20 hover:bg-error-soft/30"
                  onClick={() => setSelectedSupplyForUse(item)}
                >
                  Log Usage
                </CommonButton>

                <CommonButton
                  variant="primary"
                  size="sm"
                  fullWidth
                  icon={Plus}
                  onClick={() => setSelectedSupplyForAdd(item)}
                >
                  Receive Stock
                </CommonButton>
              </div>
            </div>
          )
        })}
      </div>

      <SupplyQuantityModal
        supply={selectedSupplyForUse}
        mode="use"
        onClose={() => setSelectedSupplyForUse(null)}
        onConfirm={handleUse}
      />

      <SupplyQuantityModal
        supply={selectedSupplyForAdd}
        mode="add"
        onClose={() => setSelectedSupplyForAdd(null)}
        onConfirm={handleAdd}
      />
    </div>
  )
}
