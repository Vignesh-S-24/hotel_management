import { getId, refName } from '../../../utils/apiData'

// Normalizers for /stock responses. Field names follow api-docs.json payloads;
// fallbacks cover populated refs (e.g. `stockItem: { _id, name }`) vs plain ids.

export const STOCK_REQUEST_STATUS_TONE = {
  pending: 'warning',
  approved: 'info',
  issued: 'success',
  rejected: 'error',
}

export const STOCK_TX_LABELS = {
  receipt: 'Receipt',
  issue: 'Issued',
  adjustment_in: 'Adjustment (+)',
  adjustment_out: 'Adjustment (−)',
}

export const ADJUSTMENT_TYPE_OPTIONS = [
  { value: 'adjustment_in', label: 'Adjustment In (+)' },
  { value: 'adjustment_out', label: 'Adjustment Out (−)' },
]

export const normalizeStockItem = (s) => {
  if (!s) return null
  const available = Number(s.availableQuantity ?? s.availableStock ?? s.currentStock ?? 0)
  const minimum = Number(s.minimumStockLevel ?? s.minimumStock ?? 0)
  return {
    ...s,
    id: getId(s),
    availableQuantity: available,
    minimumStockLevel: minimum,
    isLow: s.isLowStock ?? available <= minimum,
    isActive: s.isActive ?? true,
  }
}

export const normalizeStockTx = (t) => {
  const item = t.stockItem && typeof t.stockItem === 'object' ? t.stockItem : null
  return {
    ...t,
    id: getId(t),
    type: t.transactionType || t.type || '—',
    itemName: item?.name || t.itemName || t.stockItemName || '—',
    unit: item?.unit || t.unit || '',
    performedBy: refName(t.performedBy || t.createdBy || t.user),
    date: t.createdAt || t.date,
  }
}

const normalizeRequestLine = (line) => {
  const item = line.stockItem && typeof line.stockItem === 'object' ? line.stockItem : null
  return {
    ...line,
    stockItemId: getId(item) || line.stockItemId || (typeof line.stockItem === 'string' ? line.stockItem : undefined),
    itemName: item?.name || line.itemName || line.name || '—',
    unit: item?.unit || line.unit || '',
    requestedQuantity: Number(line.requestedQuantity ?? 0),
    approvedQuantity: line.approvedQuantity ?? null,
    issuedQuantity: line.issuedQuantity ?? null,
  }
}

export const normalizeStockRequest = (r) => {
  if (!r) return null
  const items = (Array.isArray(r.items) ? r.items : []).map(normalizeRequestLine)
  return {
    ...r,
    id: getId(r),
    items,
    status: (r.status || 'pending').toLowerCase(),
    requestedByName: refName(r.requestedBy || r.employee),
    reviewedByName: refName(r.reviewedBy || r.approvedBy, null),
    requestDate: r.createdAt || r.requestDate,
  }
}

/** One row per personal stock balance, from GET /stock/my-stock. */
export const normalizeMyStock = (s) => {
  const item = s.stockItem && typeof s.stockItem === 'object' ? s.stockItem : null
  return {
    ...s,
    id: getId(s) || getId(item) || s.stockItemId,
    itemId: getId(item) || s.stockItemId || getId(s),
    itemName: item?.name || s.itemName || s.name || '—',
    category: item?.category || s.category || '—',
    unit: item?.unit || s.unit || '',
    currentStock: Number(s.quantity ?? s.balance ?? s.currentStock ?? s.availableQuantity ?? 0),
  }
}

export const summarizeLines = (items) =>
  items.length ? items.map((l) => `${l.itemName} × ${l.requestedQuantity}`).join(', ') : '—'
