import * as yup from 'yup'
import { toInputDate } from '../../../utils/formatDate'
import { numberField } from '../../../utils/validation'

/* Field names, limits and enums follow POST /shift-handovers. */

export const SHIFT_OPTIONS = [
  { value: 'morning', label: 'Morning' },
  { value: 'afternoon', label: 'Afternoon' },
  { value: 'evening', label: 'Evening' },
  { value: 'night', label: 'Night' },
  { value: 'custom', label: 'Custom' },
]

export const PAYMENT_METHOD_OPTIONS = [
  { value: 'cash', label: 'Cash' },
  { value: 'card', label: 'Card' },
  { value: 'transfer', label: 'Transfer' },
  { value: 'petty_cash', label: 'Petty cash' },
  { value: 'other', label: 'Other' },
]

export const PRIORITY_OPTIONS = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
  { value: 'urgent', label: 'Urgent' },
]

export const EMPTY_PAYMENT = {
  payerName: '',
  contactInfo: '',
  roomId: '',
  amountDue: '',
  paidAmount: '',
  dueDate: '',
  description: '',
}

export const EMPTY_PURCHASE = {
  itemName: '',
  vendor: '',
  category: '',
  quantity: 1,
  unitPrice: '',
  totalAmount: '',
  paymentMethod: 'cash',
  receiptNumber: '',
  notes: '',
}

export const EMPTY_TASK = { title: '', description: '', priority: 'medium', roomId: '', assignedTo: '', dueAt: '' }

export const getDefaultValues = (latest) => ({
  shiftName: '',
  shiftDate: toInputDate(),
  startTime: '',
  endTime: '',
  handedOverTo: '',
  currency: latest?.currency || 'THB',
  openingCash: latest?.cashAvailable ?? '',
  cashCollected: '',
  cashSpent: '',
  cashAvailable: '',
  pendingPayments: [],
  purchases: [],
  pendingTasks: [],
  notes: '',
})

const text = (label, max) => yup.string().trim().max(max, `${label} can be at most ${max} characters`)
const amount = (label) => numberField(label).min(0, `${label} cannot be negative`)

export const handoverSchema = yup.object({
  shiftName: yup.string().required('Select a shift'),
  shiftDate: yup.string().required('Shift date is required'),
  currency: text('Currency', 10).required('Currency is required'),
  openingCash: amount('Opening cash'),
  cashCollected: amount('Cash collected').required('Cash collected is required'),
  cashSpent: amount('Cash spent'),
  cashAvailable: amount('Cash in hand').required('Cash in hand is required'),
  pendingPayments: yup.array().of(
    yup.object({
      payerName: text('Guest name', 150).required('Guest name is required'),
      contactInfo: text('Contact', 120),
      amountDue: amount('Amount due').required('Amount due is required'),
      paidAmount: amount('Amount paid').when('amountDue', ([due], schema) =>
        Number.isFinite(due) ? schema.max(due, 'Cannot be more than the amount due') : schema,
      ),
      description: text('Description', 500),
    }),
  ),
  purchases: yup.array().of(
    yup.object({
      itemName: text('Item name', 200).required('Item name is required'),
      vendor: text('Vendor', 150),
      category: text('Category', 80),
      quantity: numberField('Quantity').moreThan(0, 'Quantity must be more than 0').required('Quantity is required'),
      unitPrice: amount('Unit price'),
      totalAmount: amount('Total').required('Total is required'),
      receiptNumber: text('Receipt number', 80),
      notes: text('Notes', 500),
    }),
  ),
  pendingTasks: yup.array().of(
    yup.object({
      title: text('Task', 200).required('Task is required'),
      description: text('Description', 1000),
    }),
  ),
  notes: text('Notes', 2000),
})

/** Amounts arrive as strings while typing and as numbers after validation. */
export const toNumber = (value) => (Number.isFinite(Number(value)) ? Number(value) : 0)
export const roundMoney = (value) => Math.round(value * 100) / 100

export const getExpectedCash = ({ openingCash, cashCollected, cashSpent }) =>
  roundMoney(toNumber(openingCash) + toNumber(cashCollected) - toNumber(cashSpent))

export const getOutstanding = ({ amountDue, paidAmount }) =>
  Math.max(0, roundMoney(toNumber(amountDue) - toNumber(paidAmount)))

const toIso = (localDateTime) => (localDateTime ? new Date(localDateTime).toISOString() : undefined)

const getPaymentStatus = ({ dueDate, paidAmount }) => {
  if (dueDate && new Date(dueDate) < new Date()) return 'overdue'
  return toNumber(paidAmount) > 0 ? 'partial' : 'pending'
}

const getShiftTimes = ({ shiftDate, startTime, endTime }) => {
  const start = startTime ? new Date(`${shiftDate}T${startTime}`) : null
  const end = endTime ? new Date(`${shiftDate}T${endTime}`) : null
  // A night shift ends on the following day.
  if (start && end && end <= start) end.setDate(end.getDate() + 1)
  return {
    // Midday keeps the same calendar day in every time zone near the hotel.
    shiftDate: (start ?? new Date(`${shiftDate}T12:00`)).toISOString(),
    shiftStartTime: start?.toISOString(),
    shiftEndTime: end?.toISOString(),
  }
}

/** Form values → POST /shift-handovers body. Blank optional fields are left out. */
export const toHandoverPayload = (values, roomNumbers) => {
  const room = (roomId) => (roomId ? { roomId, roomNumber: roomNumbers.get(roomId) } : {})
  return {
    shiftName: values.shiftName,
    ...getShiftTimes(values),
    handedOverTo: values.handedOverTo || undefined,
    currency: values.currency,
    openingCash: values.openingCash ?? 0,
    cashCollected: values.cashCollected,
    cashSpent: values.cashSpent ?? 0,
    cashAvailable: values.cashAvailable,
    pendingPayments: values.pendingPayments.map((p) => {
      const dueDate = p.dueDate ? toIso(`${p.dueDate}T23:59`) : undefined
      return {
        payerName: p.payerName,
        contactInfo: p.contactInfo || undefined,
        ...room(p.roomId),
        description: p.description || undefined,
        amountDue: p.amountDue,
        paidAmount: p.paidAmount ?? 0,
        outstandingAmount: getOutstanding(p),
        dueDate,
        status: getPaymentStatus({ dueDate, paidAmount: p.paidAmount }),
      }
    }),
    purchases: values.purchases.map((p) => ({
      itemName: p.itemName,
      vendor: p.vendor || undefined,
      category: p.category || undefined,
      quantity: p.quantity,
      unitPrice: p.unitPrice,
      totalAmount: p.totalAmount,
      paymentMethod: p.paymentMethod,
      receiptNumber: p.receiptNumber || undefined,
      notes: p.notes || undefined,
    })),
    pendingTasks: values.pendingTasks.map((t) => ({
      title: t.title,
      description: t.description || undefined,
      priority: t.priority,
      ...room(t.roomId),
      assignedTo: t.assignedTo || undefined,
      dueAt: toIso(t.dueAt),
    })),
    notes: values.notes || undefined,
  }
}
