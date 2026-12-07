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
import { Users } from 'lucide-react'
import { ROLES } from '../utils/constants'

export const getNavItems = (role) => {
  switch (role) {
    case ROLES.OWNER:
      return [
        { label: 'Overview', to: '/app/dashboard', icon: DashboardIcon, section: 'Management' },
        { label: 'Owner controls', to: '/app/owner-control', icon: TasksIcon, section: 'Management' },
        { label: 'Users & staff', to: '/app/users', icon: Users, section: 'Management' },
        { label: 'Rooms & availability', to: '/app/rooms', icon: RoomIcon, section: 'Operations' },
        { label: 'Tasks & verification', to: '/app/tasks', icon: TasksIcon, section: 'Operations' },
        { label: 'Floor walk', to: '/app/floor-walk', icon: FloorWalkIcon, section: 'Operations' },
        { label: 'Laundry', to: '/app/laundry', icon: LaundryIcon, section: 'Operations' },
        { label: 'Repairs & maintenance', to: '/app/maintenance', icon: MaintenanceIcon, section: 'Operations' },
        { label: 'Meals & dining', to: '/app/breakfast-tea', icon: BreakfastIcon, section: 'Operations' },
        { label: 'Daily supplies', to: '/app/supplies', icon: SuppliesIcon, section: 'Resources' },
        { label: 'Central stock', to: '/app/stock', icon: StockIcon, section: 'Resources' },
        { label: 'Reports', to: '/app/reports', icon: ReportsIcon, section: 'Reports' },
        { label: 'Audit log', to: '/app/audit-log', icon: TasksIcon, section: 'Reports' },
      ]

    case ROLES.SUPERVISOR:
      return [
        { label: 'Overview', to: '/app/dashboard', icon: DashboardIcon, section: 'Overview' },
        { label: 'Rooms & cleaning', to: '/app/rooms', icon: RoomIcon, section: 'Operations' },
        { label: 'Tasks & assignment', to: '/app/tasks', icon: TasksIcon, section: 'Operations' },
        { label: 'Floor walk', to: '/app/floor-walk', icon: FloorWalkIcon, section: 'Operations' },
        { label: 'Laundry', to: '/app/laundry', icon: LaundryIcon, section: 'Operations' },
        { label: 'Repairs & maintenance', to: '/app/maintenance', icon: MaintenanceIcon, section: 'Operations' },
        { label: 'Meals & dining', to: '/app/breakfast-tea', icon: BreakfastIcon, section: 'Operations' },
        { label: 'Daily supplies', to: '/app/supplies', icon: SuppliesIcon, section: 'Resources' },
        { label: 'Stock & inventory', to: '/app/stock', icon: StockIcon, section: 'Resources' },
        { label: 'Reports', to: '/app/reports', icon: ReportsIcon, section: 'Reports' },
        { label: 'Audit log', to: '/app/audit-log', icon: TasksIcon, section: 'Reports' },
      ]

    case ROLES.FO:
      return [
        { label: 'Overview', to: '/app/dashboard', icon: DashboardIcon, section: 'Overview' },
        { label: 'Room verification', to: '/app/room-verification', icon: RoomIcon, section: 'Operations' },
        { label: 'Rooms & availability', to: '/app/rooms', icon: RoomIcon, section: 'Operations' },
        { label: 'My tasks', to: '/app/tasks', icon: TasksIcon, section: 'Operations' },
        { label: 'Floor walk', to: '/app/floor-walk', icon: FloorWalkIcon, section: 'Operations' },
        { label: 'Repairs & maintenance', to: '/app/maintenance', icon: MaintenanceIcon, section: 'Operations' },
        { label: 'Meals & dining', to: '/app/breakfast-tea', icon: BreakfastIcon, section: 'Operations' },
        { label: 'Daily supplies', to: '/app/supplies', icon: SuppliesIcon, section: 'Resources' },
        { label: 'Stock & issue', to: '/app/stock', icon: StockIcon, section: 'Resources' },
        { label: 'Reports', to: '/app/reports', icon: ReportsIcon, section: 'Reports' },
        { label: 'Audit log', to: '/app/audit-log', icon: TasksIcon, section: 'Reports' },
      ]

    case ROLES.HK:
      return [
        { label: 'Overview', to: '/app/dashboard', icon: DashboardIcon, section: 'Overview' },
        { label: 'Cleaning timer', to: '/app/cleaning-timer', icon: TasksIcon, section: 'Operations' },
        { label: 'Room cleaning', to: '/app/rooms', icon: RoomIcon, section: 'Operations' },
        { label: 'My tasks', to: '/app/tasks', icon: TasksIcon, section: 'Operations' },
        { label: 'Laundry', to: '/app/laundry', icon: LaundryIcon, section: 'Operations' },
        { label: 'Report maintenance', to: '/app/maintenance', icon: MaintenanceIcon, section: 'Operations' },
        { label: 'Daily supplies', to: '/app/supplies', icon: SuppliesIcon, section: 'Resources' },
        { label: 'My stock & requests', to: '/app/my-stock', icon: StockIcon, section: 'Resources' },
      ]

    default:
      return []
  }
}
