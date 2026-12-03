import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { MessageNotificationListener } from "@/components/notifications/MessageNotificationListener";
import { SeoManager } from "@/components/seo/SeoManager";

// Pages
import Index from "./pages/Index";
import Auth from "./pages/Auth";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import ResetMFA from "./pages/ResetMFA";
import NotFound from "./pages/NotFound";
import HowItWorks from "./pages/HowItWorks";
import Pricing from "./pages/Pricing";
import About from "./pages/About";
import Contact from "./pages/Contact";
import Careers from "./pages/Careers";
import Blog from "./pages/Blog";
import Enterprise from "./pages/Enterprise";
import FAQ from "./pages/FAQ";
import Privacy from "./pages/legal/Privacy";
import Terms from "./pages/legal/Terms";
import Cookies from "./pages/legal/Cookies";

// Worker Pages
import WorkerDashboard from "./pages/worker/WorkerDashboard";
import FindShifts from "./pages/worker/FindShifts";
import Referrals from "./pages/worker/Referrals";
import Earnings from "./pages/worker/Earnings";
import WorkerMessages from "./pages/worker/Messages";
import Schedule from "./pages/worker/Schedule";
import WorkerProfile from "./pages/worker/Profile";
import WorkerPayments from "./pages/worker/Payments";
import WorkerSettings from "./pages/worker/WorkerSettings";

// Employer Pages
import EmployerDashboard from "./pages/employer/EmployerDashboard";
import EmployerShifts from "./pages/employer/EmployerShifts";
import PostShift from "./pages/employer/PostShift";
import EmployerMessages from "./pages/employer/Messages";
import EmployerPayments from "./pages/employer/Payments";
import EmployerApplications from "./pages/employer/EmployerApplications";
import ShiftDetail from "./pages/employer/ShiftDetail";
import EditShift from "./pages/employer/EditShift";

// Admin Pages
import AdminLogin from "./pages/admin/AdminLogin";
import AdminDashboard from "./pages/admin/AdminDashboard";
import UserManagement from "./pages/admin/UserManagement";
import ShiftManagement from "./pages/admin/ShiftManagement";
import Analytics from "./pages/admin/Analytics";
import AdminPayments from "./pages/admin/AdminPayments";
import AdminReferrals from "./pages/admin/AdminReferrals";
import AdminLocations from "./pages/admin/AdminLocations";
import AdminSettings from "./pages/admin/AdminSettings";
import AdminManagement from "./pages/admin/AdminManagement";
import AdminDisputes from "./pages/admin/AdminDisputes";
import AdminNotifications from "./pages/admin/AdminNotifications";
import AdminVerifications from "./pages/admin/AdminVerifications";
import AdminTests from "./pages/admin/AdminTests";
import AdminForgotPassword from "./pages/admin/AdminForgotPassword";
import AdminBlog from "./pages/admin/AdminBlog";
import AdminBlogEditor from "./pages/admin/AdminBlogEditor";
import BlogPost from "./pages/BlogPost";

// Worker Additional Pages
import WorkerVerification from "./pages/worker/Verification";

// Additional Employer Pages
import EmployerWorkers from "./pages/employer/EmployerWorkers";
import EmployerAnalytics from "./pages/employer/EmployerAnalytics";
import EmployerSettings from "./pages/employer/EmployerSettings";
import EmployerAttendance from "./pages/employer/Attendance";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <MessageNotificationListener />
        <BrowserRouter>
          <SeoManager />
          <Routes>
            {/* Public Routes */}
            <Route path="/" element={<Index />} />
            <Route path="/auth" element={<Auth />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/reset-mfa" element={<ResetMFA />} />
            <Route path="/how-it-works" element={<HowItWorks />} />
            <Route path="/pricing" element={<Pricing />} />
            <Route path="/about" element={<About />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/careers" element={<Careers />} />
            <Route path="/blog" element={<Blog />} />
            <Route path="/blog/:slug" element={<BlogPost />} />
            <Route path="/enterprise" element={<Enterprise />} />
            <Route path="/faq" element={<FAQ />} />
            <Route path="/privacy" element={<Privacy />} />
            <Route path="/terms" element={<Terms />} />
            <Route path="/cookies" element={<Cookies />} />
            
            {/* Worker Routes */}
            <Route path="/worker" element={
              <ProtectedRoute allowedRoles={['worker']}>
                <WorkerDashboard />
              </ProtectedRoute>
            } />
            <Route path="/worker/shifts" element={
              <ProtectedRoute allowedRoles={['worker']}>
                <FindShifts />
              </ProtectedRoute>
            } />
            <Route path="/worker/schedule" element={
              <ProtectedRoute allowedRoles={['worker']}>
                <Schedule />
              </ProtectedRoute>
            } />
            <Route path="/worker/messages" element={
              <ProtectedRoute allowedRoles={['worker']}>
                <WorkerMessages />
              </ProtectedRoute>
            } />
            <Route path="/worker/earnings" element={
              <ProtectedRoute allowedRoles={['worker']}>
                <Earnings />
              </ProtectedRoute>
            } />
            <Route path="/worker/referrals" element={
              <ProtectedRoute allowedRoles={['worker']}>
                <Referrals />
              </ProtectedRoute>
            } />
            <Route path="/worker/profile" element={
              <ProtectedRoute allowedRoles={['worker']}>
                <WorkerProfile />
              </ProtectedRoute>
            } />
            <Route path="/worker/settings" element={
              <ProtectedRoute allowedRoles={['worker']}>
                <WorkerSettings />
              </ProtectedRoute>
            } />
            <Route path="/worker/payments" element={
              <ProtectedRoute allowedRoles={['worker']}>
                <WorkerPayments />
              </ProtectedRoute>
            } />
            <Route path="/worker/verification" element={
              <ProtectedRoute allowedRoles={['worker']}>
                <WorkerVerification />
              </ProtectedRoute>
            } />
            
            {/* Employer Routes */}
            <Route path="/employer" element={
              <ProtectedRoute allowedRoles={['employer']}>
                <EmployerDashboard />
              </ProtectedRoute>
            } />
            <Route path="/employer/shifts" element={
              <ProtectedRoute allowedRoles={['employer']}>
                <EmployerShifts />
              </ProtectedRoute>
            } />
            <Route path="/employer/shifts/:shiftId" element={
              <ProtectedRoute allowedRoles={['employer']}>
                <ShiftDetail />
              </ProtectedRoute>
            } />
            <Route path="/employer/shifts/:shiftId/edit" element={
              <ProtectedRoute allowedRoles={['employer']}>
                <EditShift />
              </ProtectedRoute>
            } />
            <Route path="/employer/post-shift" element={
              <ProtectedRoute allowedRoles={['employer']}>
                <PostShift />
              </ProtectedRoute>
            } />
            <Route path="/employer/applications" element={
              <ProtectedRoute allowedRoles={['employer']}>
                <EmployerApplications />
              </ProtectedRoute>
            } />
            <Route path="/employer/workers" element={
              <ProtectedRoute allowedRoles={['employer']}>
                <EmployerWorkers />
              </ProtectedRoute>
            } />
            <Route path="/employer/messages" element={
              <ProtectedRoute allowedRoles={['employer']}>
                <EmployerMessages />
              </ProtectedRoute>
            } />
            <Route path="/employer/payments" element={
              <ProtectedRoute allowedRoles={['employer']}>
                <EmployerPayments />
              </ProtectedRoute>
            } />
            <Route path="/employer/analytics" element={
              <ProtectedRoute allowedRoles={['employer']}>
                <EmployerAnalytics />
              </ProtectedRoute>
            } />
            <Route path="/employer/settings" element={
              <ProtectedRoute allowedRoles={['employer']}>
                <EmployerSettings />
              </ProtectedRoute>
            } />
            <Route path="/employer/attendance" element={
              <ProtectedRoute allowedRoles={['employer']}>
                <EmployerAttendance />
              </ProtectedRoute>
            } />
            
            {/* Admin Routes */}
            <Route path="/admin/login" element={<AdminLogin />} />
            <Route path="/admin/forgot-password" element={<AdminForgotPassword />} />
            <Route path="/admin" element={
              <ProtectedRoute allowedRoles={['admin', 'super_admin']}>
                <AdminDashboard />
              </ProtectedRoute>
            } />
            <Route path="/admin/users" element={
              <ProtectedRoute allowedRoles={['admin', 'super_admin']}>
                <UserManagement />
              </ProtectedRoute>
            } />
            <Route path="/admin/admins" element={
              <ProtectedRoute allowedRoles={['admin', 'super_admin']}>
                <AdminManagement />
              </ProtectedRoute>
            } />
            <Route path="/admin/shifts" element={
              <ProtectedRoute allowedRoles={['admin', 'super_admin']}>
                <ShiftManagement />
              </ProtectedRoute>
            } />
            <Route path="/admin/payments" element={
              <ProtectedRoute allowedRoles={['admin', 'super_admin']}>
                <AdminPayments />
              </ProtectedRoute>
            } />
            <Route path="/admin/referrals" element={
              <ProtectedRoute allowedRoles={['admin', 'super_admin']}>
                <AdminReferrals />
              </ProtectedRoute>
            } />
            <Route path="/admin/analytics" element={
              <ProtectedRoute allowedRoles={['admin', 'super_admin']}>
                <Analytics />
              </ProtectedRoute>
            } />
            <Route path="/admin/locations" element={
              <ProtectedRoute allowedRoles={['admin', 'super_admin']}>
                <AdminLocations />
              </ProtectedRoute>
            } />
            <Route path="/admin/settings" element={
              <ProtectedRoute allowedRoles={['admin', 'super_admin']}>
                <AdminSettings />
              </ProtectedRoute>
            } />
            <Route path="/admin/disputes" element={
              <ProtectedRoute allowedRoles={['admin', 'super_admin']}>
                <AdminDisputes />
              </ProtectedRoute>
            } />
            <Route path="/admin/notifications" element={
              <ProtectedRoute allowedRoles={['admin', 'super_admin']}>
                <AdminNotifications />
              </ProtectedRoute>
            } />
            <Route path="/admin/verifications" element={
              <ProtectedRoute allowedRoles={['admin', 'super_admin']}>
                <AdminVerifications />
              </ProtectedRoute>
            } />
            <Route path="/admin/tests" element={
              <ProtectedRoute allowedRoles={['admin', 'super_admin']}>
                <AdminTests />
              </ProtectedRoute>
            } />
            <Route path="/admin/blog" element={
              <ProtectedRoute allowedRoles={['admin', 'super_admin']}>
                <AdminBlog />
              </ProtectedRoute>
            } />
            <Route path="/admin/blog/new" element={
              <ProtectedRoute allowedRoles={['admin', 'super_admin']}>
                <AdminBlogEditor />
              </ProtectedRoute>
            } />
            <Route path="/admin/blog/:id" element={
              <ProtectedRoute allowedRoles={['admin', 'super_admin']}>
                <AdminBlogEditor />
              </ProtectedRoute>
            } />
            
            {/* Catch-all */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
