import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate, useLocation, useParams } from 'react-router-dom';
import { ProtectedRoute, PublicRoute, RoleRoute } from './ProtectedRoute';

function LegacyRedirect({ to }) {
  const location = useLocation();
  return <Navigate to={`${to}${location.search}`} replace />;
}

// Deep link redirect for technician task links (e.g. from SMS/Email: /jobs/:id or /tasks/:id)
// Always routes to the Technician Portal /maintenance/my-tasks?jobId=:id (Screenshot 2)
// If not authenticated, ProtectedRoute will prompt login and immediately take them to /maintenance/my-tasks?jobId=:id
function JobDeepLinkRedirect() {
  const { id } = useParams();
  const location = useLocation();
  const targetSearch = id ? `?jobId=${id}` : (location.search || '');
  return <Navigate to={`/maintenance/my-tasks${targetSearch}`} replace />;
}

// Public Completion & PDF Report
const JobCompletionReportPage = lazy(() => import('../pages/public/JobCompletionReportPage'));

// Public Website / Landing Page (Nexus FMS - Eagerly loaded for instant SEO & bot crawling)
import LandingPage from '../landing-page';

// Layouts (Static for immediate frame structure)
import AuthLayout from '../layouts/AuthLayout';
import MaintenanceLayout from '../layouts/MaintenanceLayout';

// Auth Pages (Loaded fast)
const LoginPage = lazy(() => import('../pages/auth/LoginPage'));

// Common / Error Pages
const NotFoundPage = lazy(() => import('../pages/common/NotFoundPage'));

// AP Maintenance Pages (Lazy-loaded route chunks)
const MaintenanceDashboardPage = lazy(() => import('../pages/maintenance/MaintenanceDashboardPage'));
const MaintenancePipelinePage = lazy(() => import('../pages/maintenance/MaintenancePipelinePage'));
const MaintenanceTenantsPage = lazy(() => import('../pages/maintenance/MaintenanceTenantsPage'));
const MaintenanceStaffPage = lazy(() => import('../pages/maintenance/MaintenanceStaffPage'));
const MaintenanceCalendarPage = lazy(() => import('../pages/maintenance/MaintenanceCalendarPage'));
const MaintenanceBookingLinkPage = lazy(() => import('../pages/maintenance/MaintenanceBookingLinkPage'));
const MaintenanceQuoteRequestPage = lazy(() => import('../pages/maintenance/MaintenanceQuoteRequestPage'));
const MaintenanceSettingsPage = lazy(() => import('../pages/maintenance/MaintenanceSettingsPage'));
const MaintenanceStaffPortalPage = lazy(() => import('../pages/maintenance/MaintenanceStaffPortalPage'));
const MaintenanceStaffHistoryPage = lazy(() => import('../pages/maintenance/MaintenanceStaffHistoryPage'));
const MaintenanceStaffProfilePage = lazy(() => import('../pages/maintenance/MaintenanceStaffProfilePage'));
const MaintenanceKPIDashboardPage = lazy(() => import('../pages/maintenance/MaintenanceKPIDashboardPage'));
const MaintenanceNotificationsPage = lazy(() => import('../pages/maintenance/MaintenanceNotificationsPage'));
const MaintenanceInventoryPage = lazy(() => import('../pages/maintenance/MaintenanceInventoryPage'));
const MaintenancePartsOrderingPage = lazy(() => import('../pages/maintenance/MaintenancePartsOrderingPage'));
const MaintenanceLeavePage = lazy(() => import('../pages/maintenance/MaintenanceLeavePage'));
const MaintenanceFinancialsPage = lazy(() => import('../pages/maintenance/MaintenanceFinancialsPage'));
const WorkOrderTrainerPage = lazy(() => import('../pages/maintenance/WorkOrderTrainerPage'));

// Office Team Pages
const OfficeBookingsPage = lazy(() => import('../pages/office/OfficeBookingsPage'));

// Public AP Maintenance Resident Portals
const ResidentBookingPage = lazy(() => import('../pages/public/ResidentBookingPage'));
const ResidentQuoteUploadPage = lazy(() => import('../pages/public/ResidentQuoteUploadPage'));

// Lightweight page loading fallback
function PageFallback() {
  return (
    <div className="flex items-center justify-center min-h-[400px] w-full">
      <div className="flex flex-col items-center gap-3">
        <div className="w-8 h-8 rounded-full border-2 border-slate-200 border-t-[#00204a] animate-spin" />
        <span className="text-xs font-semibold text-slate-400">Loading module...</span>
      </div>
    </div>
  );
}

export default function AppRoutes() {
  return (
    <Suspense fallback={<PageFallback />}>
      <Routes>
        {/* Public Website / Nexus FMS Landing Page Routes */}
        <Route path="/" element={<LandingPage initialPage="home" />} />
        <Route path="/landing/*" element={<LandingPage initialPage="home" />} />
        <Route path="/about" element={<LandingPage initialPage="about" />} />
        <Route path="/services" element={<LandingPage initialPage="services" />} />
        <Route path="/handyman" element={<LandingPage initialPage="handyman" />} />
        <Route path="/estate-agents" element={<LandingPage initialPage="estate-agents" />} />
        <Route path="/landlords" element={<LandingPage initialPage="landlords" />} />
        <Route path="/commercial" element={<LandingPage initialPage="commercial" />} />
        <Route path="/solar-ev" element={<LandingPage initialPage="solar-ev" />} />
        <Route path="/emergency" element={<LandingPage initialPage="emergency" />} />
        <Route path="/blog" element={<LandingPage initialPage="blog" />} />
        <Route path="/faq" element={<LandingPage initialPage="faq" />} />
        <Route path="/contact" element={<LandingPage initialPage="contact" />} />
        <Route path="/privacy-policy" element={<LandingPage initialPage="privacy-policy" />} />
        <Route path="/terms-conditions" element={<LandingPage initialPage="terms-conditions" />} />
        <Route path="/csr-policy" element={<LandingPage initialPage="csr-policy" />} />
        <Route path="/environmental-policy" element={<LandingPage initialPage="environmental-policy" />} />
        <Route path="/slavery-statement" element={<LandingPage initialPage="slavery-statement" />} />

        {/* Public Auth & Resident Portal Routes */}
        <Route element={<PublicRoute />}>
          <Route element={<AuthLayout />}>
            <Route path="/login" element={<LoginPage />} />
          </Route>
        </Route>

        {/* Public Resident Portals (Standalone Routes without Admin Layout) */}
        <Route path="/public/book-appointment/:secureToken" element={<ResidentBookingPage />} />
        <Route path="/booking/:secureToken" element={<ResidentBookingPage />} />
        <Route path="/quote-upload/:secureToken" element={<ResidentQuoteUploadPage />} />
        <Route path="/quote-request/:secureToken" element={<ResidentQuoteUploadPage />} />
        <Route path="/public/quote-request/:secureToken" element={<ResidentQuoteUploadPage />} />

        {/* Direct Deep Links for Assigned Jobs (e.g. SMS links: /jobs/:id) */}
        <Route path="/jobs/:id/report" element={<JobCompletionReportPage />} />
        <Route path="/public/jobs/:id/report" element={<JobCompletionReportPage />} />
        <Route path="/jobs/:id" element={<JobDeepLinkRedirect />} />
        <Route path="/jobs" element={<Navigate to="/maintenance/my-tasks" replace />} />
        <Route path="/tasks/:id" element={<JobDeepLinkRedirect />} />
        <Route path="/tasks" element={<Navigate to="/maintenance/my-tasks" replace />} />

        {/* Protected Role-Based Routes */}
        <Route element={<ProtectedRoute />}>
          {/* Dedicated Admin Portal Routes */}
          <Route element={<RoleRoute allowedRoles={['office-admin']} />}>
            <Route path="/admin" element={<MaintenanceLayout />}>
              <Route index element={<Navigate to="dashboard" replace />} />
              <Route path="dashboard" element={<MaintenanceDashboardPage />} />
              <Route path="pipeline" element={<MaintenancePipelinePage />} />
              <Route path="work-order-trainer" element={<WorkOrderTrainerPage />} />
              <Route path="tenants" element={<MaintenanceTenantsPage />} />
              <Route path="bookings" element={<OfficeBookingsPage />} />
              <Route path="financials" element={<MaintenanceFinancialsPage />} />
              <Route path="booking-links" element={<MaintenanceBookingLinkPage />} />
              <Route path="quote-requests" element={<MaintenanceQuoteRequestPage />} />
              <Route path="staff" element={<MaintenanceStaffPage />} />
              <Route path="kpi-dashboard" element={<MaintenanceKPIDashboardPage />} />
              <Route path="inventory" element={<MaintenanceInventoryPage />} />
              <Route path="parts-orders" element={<MaintenancePartsOrderingPage />} />
              <Route path="leave" element={<MaintenanceLeavePage />} />
              <Route path="calendar" element={<MaintenanceCalendarPage />} />
              <Route path="settings" element={<MaintenanceSettingsPage />} />
              <Route path="notifications" element={<MaintenanceNotificationsPage />} />
            </Route>
          </Route>

          {/* Dedicated Technician / Staff Portal Routes */}
          <Route element={<RoleRoute allowedRoles={['maintenance-staff', 'office-admin']} />}>
            <Route path="/maintenance" element={<MaintenanceLayout />}>
              <Route index element={<Navigate to="my-tasks" replace />} />
              <Route path="my-tasks" element={<MaintenanceStaffPortalPage />} />
              <Route path="my-tasks/:id" element={<JobDeepLinkRedirect />} />
              <Route path="history" element={<MaintenanceStaffHistoryPage />} />
              <Route path="profile" element={<MaintenanceStaffProfilePage />} />
              <Route path="calendar" element={<MaintenanceCalendarPage />} />
              <Route path="leave" element={<MaintenanceLeavePage />} />
              <Route path="notifications" element={<MaintenanceNotificationsPage />} />

              {/* Legacy maintenance admin route redirects to /admin/* */}
              <Route path="dashboard" element={<LegacyRedirect to="/admin/dashboard" />} />
              <Route path="pipeline" element={<LegacyRedirect to="/admin/pipeline" />} />
              <Route path="tenants" element={<LegacyRedirect to="/admin/tenants" />} />
              <Route path="booking-links" element={<LegacyRedirect to="/admin/booking-links" />} />
              <Route path="quote-requests" element={<LegacyRedirect to="/admin/quote-requests" />} />
              <Route path="staff" element={<LegacyRedirect to="/admin/staff" />} />
              <Route path="settings" element={<LegacyRedirect to="/admin/settings" />} />
            </Route>
          </Route>

          {/* Dedicated Office Team Portal Routes */}
          <Route element={<RoleRoute allowedRoles={['office-team', 'office-admin']} />}>
            <Route path="/office" element={<MaintenanceLayout />}>
              <Route index element={<Navigate to="dashboard" replace />} />
              <Route path="dashboard" element={<MaintenanceDashboardPage />} />
              <Route path="pipeline" element={<MaintenancePipelinePage />} />
              <Route path="work-order-trainer" element={<WorkOrderTrainerPage />} />
              <Route path="tenants" element={<MaintenanceTenantsPage />} />
              <Route path="bookings" element={<OfficeBookingsPage />} />
              <Route path="calendar" element={<MaintenanceCalendarPage />} />
              <Route path="booking-links" element={<MaintenanceBookingLinkPage />} />
              <Route path="quote-requests" element={<MaintenanceQuoteRequestPage />} />
              <Route path="staff" element={<MaintenanceStaffPage />} />
              <Route path="kpi-dashboard" element={<MaintenanceKPIDashboardPage />} />
              <Route path="inventory" element={<MaintenanceInventoryPage />} />
              <Route path="parts-orders" element={<MaintenancePartsOrderingPage />} />
              <Route path="leave" element={<MaintenanceLeavePage />} />
              <Route path="notifications" element={<MaintenanceNotificationsPage />} />
              <Route path="profile" element={<MaintenanceStaffProfilePage />} />
              {/* Catch any other /office/* paths that should not be accessible */}
              <Route path="*" element={<Navigate to="dashboard" replace />} />
            </Route>
          </Route>

          {/* Redirect any legacy PMS routes to Admin Dashboard */}
          <Route path="/superadmin/*" element={<Navigate to="/admin/dashboard" replace />} />
          <Route path="/finance-manager/*" element={<Navigate to="/admin/dashboard" replace />} />
          <Route path="/operation-staff/*" element={<Navigate to="/admin/dashboard" replace />} />
          <Route path="/property-owner/*" element={<Navigate to="/admin/dashboard" replace />} />
        </Route>

        {/* Catch-all 404 Route */}
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  );
}
