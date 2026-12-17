import { useFieldArray, useWatch } from 'react-hook-form'
import { Plus, Trash2 } from 'lucide-react'
import CommonButton from '../../../components/common/CommonButton'
import CommonInput from '../../../components/common/CommonInput'
import CommonSelect from '../../../components/common/CommonSelect'
import {
  EMPTY_PAYMENT,
  EMPTY_PURCHASE,
  EMPTY_TASK,
  getOutstanding,
  PAYMENT_METHOD_OPTIONS,
  PRIORITY_OPTIONS,
  roundMoney,
  toNumber,
} from './handoverForm'
import { formatMoney } from './handoverUtils'

const GRID = 'grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3'

export function FormSection({ title, description, action, children }) {
  return (
    <section className="space-y-3 border-t border-border pt-5 first:border-t-0 first:pt-0">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-text-primary">{title}</h3>
          {description && <p className="mt-0.5 text-xs text-text-secondary">{description}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  )
}

/** A repeatable list of items; `children` renders the fields of one item. */
function ItemSection({ form, name, title, description, addLabel, itemLabel, emptyItem, children }) {
  const { fields, append, remove } = useFieldArray({ control: form.control, name })
  return (
    <FormSection
      title={title}
      description={description}
      action={
        <CommonButton size="sm" variant="secondary" icon={Plus} onClick={() => append(emptyItem)}>
          {addLabel}
        </CommonButton>
      }
    >
      {fields.map((field, index) => (
        <div
          key={field.id}
          role="group"
          aria-label={`${itemLabel} ${index + 1}`}
          className="space-y-3 rounded-lg border border-border p-3 sm:p-4"
        >
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-text-primary">
              {itemLabel} {index + 1}
            </p>
            <CommonButton
              size="icon"
              variant="ghost"
              icon={Trash2}
              aria-label={`Remove ${itemLabel.toLowerCase()} ${index + 1}`}
              onClick={() => remove(index)}
            />
          </div>
          {children({
            field: (key, options) => ({
              ...form.register(`${name}.${index}.${key}`, options),
              error: form.formState.errors[name]?.[index]?.[key]?.message,
            }),
            path: `${name}.${index}`,
          })}
        </div>
      ))}
    </FormSection>
  )
}

function Outstanding({ control, path }) {
  const payment = useWatch({ control, name: path })
  const currency = useWatch({ control, name: 'currency' })
  return (
    <p className="text-sm text-text-secondary">
      Still to pay:{' '}
      <span className="font-semibold tabular-nums text-text-primary">
        {formatMoney(getOutstanding(payment ?? {}), currency || undefined)}
      </span>
    </p>
  )
}

export function PaymentFields({ form, roomOptions }) {
  return (
    <ItemSection
      form={form}
      name="pendingPayments"
      title="Payments due"
      description="Guests who still have to pay."
      addLabel="Add payment"
      itemLabel="Payment"
      emptyItem={EMPTY_PAYMENT}
    >
      {({ field, path }) => (
        <>
          <div className={GRID}>
            <CommonInput label="Guest name" required {...field('payerName')} />
            <CommonSelect label="Room" placeholder="No room" options={roomOptions} {...field('roomId')} />
            <CommonInput label="Contact" placeholder="Phone or email" {...field('contactInfo')} />
            <CommonInput label="Amount due" type="number" min={0} step="any" required {...field('amountDue')} />
            <CommonInput label="Already paid" type="number" min={0} step="any" {...field('paidAmount')} />
            <CommonInput label="Due date" type="date" {...field('dueDate')} />
          </div>
          <CommonInput label="Description" {...field('description')} />
          <Outstanding control={form.control} path={path} />
        </>
      )}
    </ItemSection>
  )
}

export function PurchaseFields({ form }) {
  // Fills the total from quantity × unit price; it can still be typed over.
  const updateTotal = (path) => {
    const { quantity, unitPrice } = form.getValues(path)
    if (unitPrice === '' || quantity === '') return
    form.setValue(`${path}.totalAmount`, roundMoney(toNumber(quantity) * toNumber(unitPrice)), {
      shouldDirty: true,
      shouldValidate: form.formState.isSubmitted,
    })
  }

  return (
    <ItemSection
      form={form}
      name="purchases"
      title="Purchases"
      description="Items bought during this shift."
      addLabel="Add purchase"
      itemLabel="Purchase"
      emptyItem={EMPTY_PURCHASE}
    >
      {({ field, path }) => (
        <>
          <div className={GRID}>
            <CommonInput label="Item name" required {...field('itemName')} />
            <CommonInput label="Vendor" {...field('vendor')} />
            <CommonInput label="Category" {...field('category')} />
            <CommonInput
              label="Quantity"
              type="number"
              min={0}
              step="any"
              required
              {...field('quantity', { onChange: () => updateTotal(path) })}
            />
            <CommonInput
              label="Unit price"
              type="number"
              min={0}
              step="any"
              {...field('unitPrice', { onChange: () => updateTotal(path) })}
            />
            <CommonInput label="Total" type="number" min={0} step="any" required {...field('totalAmount')} />
            <CommonSelect label="Paid by" options={PAYMENT_METHOD_OPTIONS} {...field('paymentMethod')} />
            <CommonInput label="Receipt number" {...field('receiptNumber')} />
            <CommonInput label="Notes" {...field('notes')} />
          </div>
        </>
      )}
    </ItemSection>
  )
}

export function TaskFields({ form, roomOptions, staffOptions }) {
  return (
    <ItemSection
      form={form}
      name="pendingTasks"
      title="Pending tasks"
      description="Work the next shift has to finish."
      addLabel="Add task"
      itemLabel="Task"
      emptyItem={EMPTY_TASK}
    >
      {({ field }) => (
        <>
          <CommonInput label="Task" required {...field('title')} />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <CommonSelect label="Priority" options={PRIORITY_OPTIONS} {...field('priority')} />
            <CommonSelect label="Room" placeholder="No room" options={roomOptions} {...field('roomId')} />
            <CommonSelect label="Assign to" placeholder="Not assigned" options={staffOptions} {...field('assignedTo')} />
            <CommonInput label="Due" type="datetime-local" {...field('dueAt')} />
          </div>
          <CommonInput label="Description" multiline rows={2} {...field('description')} />
        </>
      )}
    </ItemSection>
  )
}
