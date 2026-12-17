import { useCallback, useMemo } from 'react'
import { STORAGE_KEYS } from '../../utils/constants'
import { useLocalStorage } from '../useLocalStorage'

const DEFAULT_FLOORS = [1, 2, 3, 4]


export function useFloorNames() {
  const [floorNames, setFloorNames] = useLocalStorage(STORAGE_KEYS.floorNames, {})
  const [addedFloors, setAddedFloors] = useLocalStorage(STORAGE_KEYS.addedFloors, [])

  const floorNumbers = useMemo(
    () => Array.from(new Set([...DEFAULT_FLOORS, ...addedFloors])).sort((a, b) => a - b),
    [addedFloors],
  )

  const getFloorLabel = useCallback((floor) => floorNames[String(floor)] || `Floor ${floor}`, [floorNames])

  const resetFloorName = useCallback(
    (floor) =>
      setFloorNames((prev) => {
        const next = { ...prev }
        delete next[String(floor)]
        return next
      }),
    [setFloorNames],
  )

  const renameFloor = useCallback(
    (floor, name) => {
      const nextName = name.trim()
      if (!nextName || nextName === `Floor ${floor}`) resetFloorName(floor)
      else setFloorNames((prev) => ({ ...prev, [String(floor)]: nextName }))
    },
    [resetFloorName, setFloorNames],
  )

  const addFloor = useCallback(
    (floor, name = '') => {
      setAddedFloors((prev) => (prev.includes(floor) ? prev : [...prev, floor]))
      renameFloor(floor, name)
    },
    [renameFloor, setAddedFloors],
  )

  const removeFloor = useCallback(
    (floor) => {
      setAddedFloors((prev) => prev.filter((f) => f !== floor))
      resetFloorName(floor)
    },
    [resetFloorName, setAddedFloors],
  )

  return { floorNames, floorNumbers, addedFloors, getFloorLabel, addFloor, removeFloor, renameFloor, resetFloorName }
}
