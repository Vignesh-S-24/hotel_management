import { useEffect } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import CommonButton from '../../../components/common/CommonButton'
import CommonInput from '../../../components/common/CommonInput'
import CommonModal from '../../../components/common/CommonModal'
import CommonSelect from '../../../components/common/CommonSelect'
import { STOCK_CATEGORIES } from '../../../utils/constants'

const createSchema = yup.object({
  name: yup.string().trim().required('Item name is required').min(2, 'Enter at least 2 characters'),
  category: yup.string().required('Category is required'),
  unit: yup.string().trim().required('Unit is required'),
  openingStock: yup.number().typeError('Must be a number').required('Opening stock is required').min(0, 'Cannot be negative'),
  minimumStock: yup.number().typeError('Must be a number').required('Min threshold is required').min(1, 'Minimum is 1'),
  location: yup.string().trim(),
})

const DEFAULT_VALUES = {
  name: '',
  category: 'Laundry',
  openingStock: 50,
  minimumStock: 20,
  unit: 'pcs',
  location: 'Main Store',
}

export default function AddStockItemModal({ open, onClose, onCreate }) {
  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(createSchema),
    defaultValues: DEFAULT_VALUES,
  })

  useEffect(() => {
    if (open) {
      reset(DEFAULT_VALUES)
    }
  }, [open, reset])

  const handleFormSubmit = (data) => {
    onCreate(data)
    onClose()
  }

  return (
    <CommonModal
      open={open}
      onClose={onClose}
      title="Add Central Stock Item"
      description="Create centralized inventory record across hotel operations."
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
                options={STOCK_CATEGORIES.map((c) => ({ value: c, label: c }))}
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
          <Controller
            name="openingStock"
            control={control}
            render={({ field }) => (
              <CommonInput
                label="Opening Stock"
                type="number"
                min="0"
                required
                {...field}
                error={errors.openingStock?.message}
              />
            )}
          />

          <Controller
            name="minimumStock"
            control={control}
            render={({ field }) => (
              <CommonInput
                label="Min Stock Threshold"
                type="number"
                min="1"
                required
                {...field}
                error={errors.minimumStock?.message}
              />
            )}
          />
        </div>

        <Controller
          name="location"
          control={control}
          render={({ field }) => (
            <CommonInput
              label="Storage Location"
              {...field}
              error={errors.location?.message}
              placeholder="e.g. Electrical Storage Room #2"
            />
          )}
        />

        <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
          <CommonButton variant="secondary" onClick={onClose}>
            Cancel
          </CommonButton>
          <CommonButton type="submit" variant="primary">
            Create Item
          </CommonButton>
        </div>
      </form>
    </CommonModal>
  )
}
