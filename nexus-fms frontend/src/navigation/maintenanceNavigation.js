import {
  LayoutDashboard,
  Users,
  Link as LinkIcon,
  Camera,
  ShieldCheck,
  Calendar,
  CalendarDays,
  Settings,
  Wrench,
  CheckCircle2,
  User,
  Boxes,
  Package,
  Star,
  Sparkles,
  Bell,
  PoundSterling,
  Clock,
  FileText,
} from 'lucide-react';

export const maintenanceAdminNavItems = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/admin/pipeline', label: 'Workflow Pipeline', icon: Sparkles },
  { to: '/admin/work-order-trainer', label: 'Work Order AI Trainer', icon: FileText },
  { to: '/admin/tenants', label: 'Tenants / Residents', icon: Users },
  { to: '/admin/bookings', label: 'Bookings', icon: Clock },
  { to: '/admin/financials', label: 'Financials & P&L', icon: PoundSterling },
  { to: '/admin/booking-links', label: 'Booking Links', icon: LinkIcon },
  { to: '/admin/quote-requests', label: 'Quote Photo Requests', icon: Camera },
  { to: '/admin/staff', label: 'Staff', icon: ShieldCheck },
  { to: '/admin/leave', label: 'Annual Leave', icon: CalendarDays },
  { to: '/admin/kpi-dashboard', label: 'KPI Dashboard', icon: Star },
  { to: '/admin/inventory', label: 'Warehouse Inventory', icon: Boxes },
  { to: '/admin/parts-orders', label: 'Parts Ordering', icon: Package },
  { to: '/admin/calendar', label: 'Calendar', icon: Calendar },
  { to: '/admin/settings', label: 'Settings', icon: Settings },
];

export const maintenanceStaffNavItems = [
  { to: '/maintenance/my-tasks', label: 'My Work Orders', icon: Wrench },
  { to: '/maintenance/calendar', label: 'Shift Calendar', icon: Calendar },
  { to: '/maintenance/history', label: 'Completed History', icon: CheckCircle2 },
  { to: '/maintenance/leave', label: 'Annual Leave', icon: CalendarDays },
  { to: '/maintenance/profile', label: 'My Profile', icon: User },
];

export const officeTeamNavItems = [
  { to: '/office/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/office/pipeline', label: 'Workflow Pipeline', icon: Sparkles },
  { to: '/office/work-order-trainer', label: 'Work Order AI Trainer', icon: FileText },
  { to: '/office/tenants', label: 'Tenants / Residents', icon: Users },
  { to: '/office/bookings', label: 'Bookings', icon: Clock },
  { to: '/office/calendar', label: 'Dispatch Calendar', icon: Calendar },
  { to: '/office/booking-links', label: 'Booking Links', icon: LinkIcon },
  { to: '/office/quote-requests', label: 'Quote Photo Requests', icon: Camera },
  { to: '/office/staff', label: 'Staff', icon: ShieldCheck },
  { to: '/office/leave', label: 'Annual Leave', icon: CalendarDays },
  { to: '/office/kpi-dashboard', label: 'KPI Dashboard', icon: Star },
  { to: '/office/inventory', label: 'Warehouse Inventory', icon: Boxes },
  { to: '/office/parts-orders', label: 'Parts Ordering', icon: Package },
  { to: '/office/notifications', label: 'Notifications', icon: Bell },
  { to: '/office/profile', label: 'My Profile', icon: User },
];

export const maintenanceNavItems = maintenanceAdminNavItems;
