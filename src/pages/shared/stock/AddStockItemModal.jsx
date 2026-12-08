import { useEffect } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import CommonButton from '../../../components/common/CommonButton'
import CommonInput from '../../../components/common/CommonInput'
import CommonModal from '../../../components/common/CommonModal'
import CommonSelect from '../../../components/common/CommonSelect'
import { STOCK_CATEGORIES } from '../../../utils/constants'

const baseFields = {
  name: yup.string().trim().required('Item name is required').min(2, 'Enter at least 2 characters'),
  category: yup.string().required('Category is required'),
  unit: yup.string().trim().required('Unit is required'),
  minimumStockLevel: yup.number().typeError('Must be a number').required('Min threshold is required').min(0, 'Cannot be negative'),
}

const createSchema = yup.object({
  ...baseFields,
  sku: yup.string().trim(),
  availableQuantity: yup.number().typeError('Must be a number').required('Opening stock is required').min(0, 'Cannot be negative'),
})

const editSchema = yup.object({
  ...baseFields,
  isActive: yup.boolean(),
})

const DEFAULT_VALUES = {
  name: '',
  sku: '',
  category: 'Laundry',
  unit: 'pcs',
  availableQuantity: 50,
  minimumStockLevel: 20,
  isActive: true,
}

/**
 * Create (POST /stock) or edit (PATCH /stock/:id) a central stock item.
 * Pass `item` to edit; the form then shows only the fields the PATCH payload accepts.
 */
export default function AddStockItemModal({ open, item, onClose, onCreate, onUpdate, submitting = false }) {
  const isEdit = Boolean(item)
  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(isEdit ? editSchema : createSchema),
    defaultValues: DEFAULT_VALUES,
  })

  useEffect(() => {
    if (!open) return
    reset(
      isEdit
        ? {
            ...DEFAULT_VALUES,
            name: item.name ?? '',
            category: item.category ?? 'Others',
            unit: item.unit ?? 'pcs',
            minimumStockLevel: item.minimumStockLevel ?? 0,
            isActive: item.isActive ?? true,
          }
        : DEFAULT_VALUES,
    )
  }, [open, isEdit, item, reset])

  const handleFormSubmit = async (data) => {
    const ok = isEdit
      ? await onUpdate(item, {
          name: data.name,
          category: data.category,
          unit: data.unit,
          minimumStockLevel: Number(data.minimumStockLevel),
          isActive: Boolean(data.isActive),
        })
      : await onCreate({
          name: data.name,
          ...(data.sku ? { sku: data.sku } : {}),
          category: data.category,
          unit: data.unit,
          availableQuantity: Number(data.availableQuantity),
          minimumStockLevel: Number(data.minimumStockLevel),
        })
    if (ok !== false) onClose()
  }

  const categoryOptions = STOCK_CATEGORIES.map((c) => ({ value: c, label: c }))
  if (isEdit && item?.category && !STOCK_CATEGORIES.includes(item.category)) {
    categoryOptions.push({ value: item.category, label: item.category })
  }

  return (
    <CommonModal
      open={open}
      onClose={onClose}
      title={isEdit ? `Edit Stock Item: ${item?.name}` : 'Add Central Stock Item'}
      description={isEdit ? 'Update item details. Use Receive / Adjust to change the balance.' : 'Create centralized inventory record across hotel operations.'}
    >
      <form onSubmit={handleSubmit(handleFormSubmit)} noValidate className="space-y-4">
        <Controller
          name="name"
          control={control}
          render={({ field }) => (
            <CommonInput
              label="Item Name"
              required
              {...field}
              error={errors.name?.message}
              placeholder="e.g. 15W LED Tubes / PVC Pipe Connectors"
            />
          )}
        />

        {!isEdit && (
          <Controller
            name="sku"
            control={control}
            render={({ field }) => (
              <CommonInput label="SKU" {...field} error={errors.sku?.message} placeholder="e.g. HK-TWL-001" />
            )}
          />
        )}

        <div className="grid grid-cols-2 gap-3">
          <Controller
            name="category"
            control={control}
            render={({ field }) => (
              <CommonSelect
                label="Category"
                required
                value={field.value}
                onChange={(e) => field.onChange(e.target.value)}
                error={errors.category?.message}
                options={categoryOptions}
              />
            )}
          />

          <Controller
            name="unit"
            control={control}
            render={({ field }) => (
              <CommonInput
                label="Unit"
                required
                {...field}
                error={errors.unit?.message}
                placeholder="pcs / units / cans"
              />
            )}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          {!isEdit && (
            <Controller
              name="availableQuantity"
              control={control}
              render={({ field }) => (
                <CommonInput
                  label="Opening Stock"
                  type="number"
                  min="0"
                  required
                  {...field}
                  error={errors.availableQuantity?.message}
                />
              )}
            />
          )}

          <Controller
            name="minimumStockLevel"
            control={control}
            render={({ field }) => (
              <CommonInput
                label="Min Stock Threshold"
                type="number"
                min="0"
                required
                {...field}
                error={errors.minimumStockLevel?.message}
              />
            )}
          />

          {isEdit && (
            <Controller
              name="isActive"
              control={control}
              render={({ field }) => (
                <CommonSelect
                  label="Status"
                  value={field.value ? 'true' : 'false'}
                  onChange={(e) => field.onChange(e.target.value === 'true')}
                  options={[
                    { value: 'true', label: 'Active' },
                    { value: 'false', label: 'Inactive' },
                  ]}
                />
              )}
            />
          )}
        </div>

        <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
          <CommonButton variant="secondary" onClick={onClose}>
            Cancel
          </CommonButton>
          <CommonButton type="submit" variant="primary" loading={submitting}>
            {isEdit ? 'Save Changes' : 'Create Item'}
          </CommonButton>
        </div>
      </form>
    </CommonModal>
  )
}
