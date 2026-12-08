import { useEffect } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import CommonButton from '../../../components/common/CommonButton'
import CommonInput from '../../../components/common/CommonInput'
import CommonSelect from '../../../components/common/CommonSelect'
import CommonModal from '../../../components/common/CommonModal'
import { STOCK_CATEGORIES } from '../../../utils/constants'

const UNIT_OPTIONS = ['pcs', 'pack', 'box', 'bottle', 'litre', 'kg', 'roll', 'set'].map((u) => ({
  value: u,
  label: u,
}))

const schema = yup.object({
  name: yup.string().trim().required('Name is required'),
  sku: yup.string().trim(),
  category: yup.string().required('Category is required'),
  unit: yup.string().required('Unit is required'),
  currentStock: yup.number().typeError('Must be a number').min(0, 'Cannot be negative').required('Required'),
  minimumLevel: yup.number().typeError('Must be a number').min(0, 'Cannot be negative').required('Required'),
  isActive: yup.boolean(),
})

const emptyValues = {
  name: '',
  sku: '',
  category: STOCK_CATEGORIES[0],
  unit: 'pcs',
  currentStock: 0,
  minimumLevel: 0,
  isActive: true,
}

/** Create (item = null) or edit (item given) a daily supply item. */
export default function SupplyItemFormModal({ open, item, onClose, onSubmit, loading = false }) {
  const isEdit = Boolean(item)
  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({ resolver: yupResolver(schema), defaultValues: emptyValues })

  useEffect(() => {
    if (!open) return
    reset(
      item
        ? {
            name: item.name || '',
            sku: item.sku || '',
            category: item.category || STOCK_CATEGORIES[0],
            unit: item.unit || 'pcs',
            currentStock: item.currentStock ?? 0,
            minimumLevel: item.minimumLevel ?? 0,
            isActive: item.isActive ?? true,
          }
        : emptyValues,
    )
  }, [open, item, reset])

  const categoryOptions = Array.from(new Set([...STOCK_CATEGORIES, item?.category].filter(Boolean))).map((c) => ({
    value: c,
    label: c,
  }))

  const submit = async (values) => {
    const ok = await onSubmit(values)
    if (ok !== false) onClose()
  }

  return (
    <CommonModal
      open={open}
      onClose={onClose}
      title={isEdit ? 'Edit Supply Item' : 'Add Supply Item'}
      description={isEdit ? item?.name : 'Create a new daily supply item'}
    >
      <form onSubmit={handleSubmit(submit)} noValidate className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Controller
            name="name"
            control={control}
            render={({ field }) => (
              <CommonInput label="Item Name" required {...field} error={errors.name?.message} placeholder="e.g. Toilet Roll" />
            )}
          />
          <Controller
            name="sku"
            control={control}
            render={({ field }) => (
              <CommonInput
                label="SKU"
                {...field}
                disabled={isEdit}
                hint={isEdit ? 'SKU cannot be changed' : undefined}
                error={errors.sku?.message}
                placeholder="e.g. SUP-TR-01"
              />
            )}
          />
          <Controller
            name="category"
            control={control}
            render={({ field }) => (
              <CommonSelect label="Category" required options={categoryOptions} {...field} error={errors.category?.message} />
            )}
          />
          <Controller
            name="unit"
            control={control}
            render={({ field }) => (
              <CommonSelect label="Unit" required options={UNIT_OPTIONS} {...field} error={errors.unit?.message} />
            )}
          />
          <Controller
            name="currentStock"
            control={control}
            render={({ field }) => (
              <CommonInput label="Current Stock" type="number" min="0" required {...field} error={errors.currentStock?.message} />
            )}
          />
          <Controller
            name="minimumLevel"
            control={control}
            render={({ field }) => (
              <CommonInput label="Minimum Level" type="number" min="0" required {...field} error={errors.minimumLevel?.message} />
            )}
          />
        </div>

        {isEdit && (
          <Controller
            name="isActive"
            control={control}
            render={({ field }) => (
              <label className="flex items-center gap-2 text-sm text-text-primary">
                <input
                  type="checkbox"
                  checked={Boolean(field.value)}
                  onChange={(e) => field.onChange(e.target.checked)}
                  className="h-4 w-4 rounded border-border"
                />
                Active
              </label>
            )}
          />
        )}

        <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
          <CommonButton variant="secondary" onClick={onClose}>
            Cancel
          </CommonButton>
          <CommonButton type="submit" loading={loading}>
            {isEdit ? 'Save Changes' : 'Add Item'}
          </CommonButton>
        </div>
      </form>
    </CommonModal>
  )
}
