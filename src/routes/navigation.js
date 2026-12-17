import {
  DashboardIcon,
  TasksIcon,
  FloorWalkIcon,
  RoomIcon,
  LaundryIcon,
  SuppliesIcon,
  StockIcon,
  ReportsIcon,
  MaintenanceIcon,
  BreakfastIcon,
} from '../components/icons/NavIcons'
import { ArrowRightLeft, History, Users } from 'lucide-react'
import { ROLES } from '../utils/constants'

export const getNavItems = (role) => {
  switch (role) {
    case ROLES.OWNER:
      return [
        { label: 'Overview', to: '/dashboard', icon: DashboardIcon, section: 'Management' },
        { label: 'Owner controls', to: '/owner-control', icon: TasksIcon, section: 'Management' },
        { label: 'Users & staff', to: '/users', icon: Users, section: 'Management' },
        { label: 'Rooms & availability', to: '/rooms', icon: RoomIcon, section: 'Operations' },
        { label: 'Tasks & verification', to: '/tasks', icon: TasksIcon, section: 'Operations' },
        { label: 'Shift handover', to: '/shift-handover', icon: ArrowRightLeft, section: 'Operations' },
        { label: 'Floor walk', to: '/floor-walk', icon: FloorWalkIcon, section: 'Operations' },
        { label: 'Laundry', to: '/laundry', icon: LaundryIcon, section: 'Operations' },
        { label: 'Repairs & maintenance', to: '/maintenance', icon: MaintenanceIcon, section: 'Operations' },
        { label: 'Meals & dining', to: '/breakfast-tea', icon: BreakfastIcon, section: 'Operations' },
        { label: 'Daily supplies', to: '/supplies', icon: SuppliesIcon, section: 'Resources' },
        { label: 'Central stock', to: '/stock', icon: StockIcon, section: 'Resources' },
        { label: 'Reports', to: '/reports', icon: ReportsIcon, section: 'Reports' },
        { label: 'Audit log', to: '/audit-log', icon: TasksIcon, section: 'Reports' },
      ]

    case ROLES.SUPERVISOR:
      return [
        { label: 'Overview', to: '/dashboard', icon: DashboardIcon, section: 'Overview' },
        { label: 'Rooms & cleaning', to: '/rooms', icon: RoomIcon, section: 'Operations' },
        { label: 'Tasks & assignment', to: '/tasks', icon: TasksIcon, section: 'Operations' },
        { label: 'Shift handover', to: '/shift-handover', icon: ArrowRightLeft, section: 'Operations' },
        { label: 'Floor walk', to: '/floor-walk', icon: FloorWalkIcon, section: 'Operations' },
        { label: 'Laundry', to: '/laundry', icon: LaundryIcon, section: 'Operations' },
        { label: 'Repairs & maintenance', to: '/maintenance', icon: MaintenanceIcon, section: 'Operations' },
        { label: 'Meals & dining', to: '/breakfast-tea', icon: BreakfastIcon, section: 'Operations' },
        { label: 'Daily supplies', to: '/supplies', icon: SuppliesIcon, section: 'Resources' },
        { label: 'Stock & inventory', to: '/stock', icon: StockIcon, section: 'Resources' },
        { label: 'Reports', to: '/reports', icon: ReportsIcon, section: 'Reports' },
        { label: 'Audit log', to: '/audit-log', icon: TasksIcon, section: 'Reports' },
      ]

    case ROLES.FO:
      return [
        { label: 'Overview', to: '/dashboard', icon: DashboardIcon, section: 'Overview' },
        { label: 'Room verification', to: '/room-verification', icon: RoomIcon, section: 'Operations' },
        { label: 'Shift handover', to: '/shift-handover', icon: ArrowRightLeft, section: 'Operations' },
        { label: 'Rooms & availability', to: '/rooms', icon: RoomIcon, section: 'Operations' },
        { label: 'My tasks', to: '/tasks', icon: TasksIcon, section: 'Operations' },
        { label: 'Floor walk', to: '/floor-walk', icon: FloorWalkIcon, section: 'Operations' },
        { label: 'Repairs & maintenance', to: '/maintenance', icon: MaintenanceIcon, section: 'Operations' },
        { label: 'Meals & dining', to: '/breakfast-tea', icon: BreakfastIcon, section: 'Operations' },
        { label: 'Daily supplies', to: '/supplies', icon: SuppliesIcon, section: 'Resources' },
        { label: 'Stock & issue', to: '/stock', icon: StockIcon, section: 'Resources' },
        { label: 'Reports', to: '/reports', icon: ReportsIcon, section: 'Reports' },
        { label: 'Audit log', to: '/audit-log', icon: TasksIcon, section: 'Reports' },
      ]

    case ROLES.HK:
      return [
        { label: 'Overview', to: '/dashboard', icon: DashboardIcon, section: 'Overview' },
        { label: 'Cleaning timer', to: '/cleaning-timer', icon: TasksIcon, section: 'Operations' },
        { label: 'Cleaning history', to: '/cleaning-history', icon: History, section: 'Operations' },
        { label: 'Room cleaning', to: '/rooms', icon: RoomIcon, section: 'Operations' },
        { label: 'My tasks', to: '/tasks', icon: TasksIcon, section: 'Operations' },
        { label: 'Laundry', to: '/laundry', icon: LaundryIcon, section: 'Operations' },
        { label: 'Report maintenance', to: '/maintenance', icon: MaintenanceIcon, section: 'Operations' },
        { label: 'Daily supplies', to: '/supplies', icon: SuppliesIcon, section: 'Resources' },
        { label: 'My stock & requests', to: '/my-stock', icon: StockIcon, section: 'Resources' },
      ]

    default:
      return []
  }
}
