import { ReactNode, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Calendar, 
  Briefcase, 
  MessageSquare, 
  DollarSign, 
  Settings, 
  Users, 
  BarChart3,
  Menu,
  X,
  LogOut,
  ChevronRight,
  Gift,
  MapPin,
  Clock,
  User,
  CreditCard,
  Bell,
  AlertTriangle,
  ClipboardCheck,
  FileText
} from 'lucide-react';
import { Logo } from './Logo';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import { cn } from '@/lib/utils';
import { NotificationDropdown } from '@/components/notifications/NotificationDropdown';
import { useUnreadMessages } from '@/hooks/useUnreadMessages';

interface DashboardLayoutProps {
  children: ReactNode;
}

interface NavItem {
  label: string;
  path: string;
  icon: ReactNode;
}

import { ShieldCheck, FlaskConical } from 'lucide-react';

const workerNav: NavItem[] = [
  { label: 'Dashboard', path: '/worker', icon: <LayoutDashboard className="w-5 h-5" /> },
  { label: 'My Profile', path: '/worker/profile', icon: <User className="w-5 h-5" /> },
  { label: 'Verification', path: '/worker/verification', icon: <ShieldCheck className="w-5 h-5" /> },
  { label: 'Find Shifts', path: '/worker/shifts', icon: <Briefcase className="w-5 h-5" /> },
  { label: 'My Schedule', path: '/worker/schedule', icon: <Calendar className="w-5 h-5" /> },
  { label: 'Messages', path: '/worker/messages', icon: <MessageSquare className="w-5 h-5" /> },
  { label: 'Earnings', path: '/worker/earnings', icon: <DollarSign className="w-5 h-5" /> },
  { label: 'Payments', path: '/worker/payments', icon: <CreditCard className="w-5 h-5" /> },
  { label: 'Referrals', path: '/worker/referrals', icon: <Gift className="w-5 h-5" /> },
  { label: 'Settings', path: '/worker/settings', icon: <Settings className="w-5 h-5" /> },
];

const employerNav: NavItem[] = [
  { label: 'Dashboard', path: '/employer', icon: <LayoutDashboard className="w-5 h-5" /> },
  { label: 'My Shifts', path: '/employer/shifts', icon: <Briefcase className="w-5 h-5" /> },
  { label: 'Post Shift', path: '/employer/post-shift', icon: <Clock className="w-5 h-5" /> },
  { label: 'Applications', path: '/employer/applications', icon: <Users className="w-5 h-5" /> },
  { label: 'Attendance', path: '/employer/attendance', icon: <ClipboardCheck className="w-5 h-5" /> },
  { label: 'Workers', path: '/employer/workers', icon: <User className="w-5 h-5" /> },
  { label: 'Messages', path: '/employer/messages', icon: <MessageSquare className="w-5 h-5" /> },
  { label: 'Payments', path: '/employer/payments', icon: <DollarSign className="w-5 h-5" /> },
  { label: 'Analytics', path: '/employer/analytics', icon: <BarChart3 className="w-5 h-5" /> },
  { label: 'Settings', path: '/employer/settings', icon: <Settings className="w-5 h-5" /> },
];

const adminNav: NavItem[] = [
  { label: 'Overview', path: '/admin', icon: <LayoutDashboard className="w-5 h-5" /> },
  { label: 'Notifications', path: '/admin/notifications', icon: <Bell className="w-5 h-5" /> },
  { label: 'Users', path: '/admin/users', icon: <Users className="w-5 h-5" /> },
  { label: 'Verifications', path: '/admin/verifications', icon: <ShieldCheck className="w-5 h-5" /> },
  { label: 'Shifts', path: '/admin/shifts', icon: <Briefcase className="w-5 h-5" /> },
  { label: 'Disputes', path: '/admin/disputes', icon: <AlertTriangle className="w-5 h-5" /> },
  { label: 'Payments', path: '/admin/payments', icon: <DollarSign className="w-5 h-5" /> },
  { label: 'Referrals', path: '/admin/referrals', icon: <Gift className="w-5 h-5" /> },
  { label: 'Blog', path: '/admin/blog', icon: <FileText className="w-5 h-5" /> },
  { label: 'Analytics', path: '/admin/analytics', icon: <BarChart3 className="w-5 h-5" /> },
  { label: 'Locations', path: '/admin/locations', icon: <MapPin className="w-5 h-5" /> },
  { label: 'Tests', path: '/admin/tests', icon: <FlaskConical className="w-5 h-5" /> },
  { label: 'Settings', path: '/admin/settings', icon: <Settings className="w-5 h-5" /> },
];

// Super admin gets extra admin management option
const superAdminNav: NavItem[] = [
  ...adminNav.slice(0, 2),
  { label: 'Admins', path: '/admin/admins', icon: <User className="w-5 h-5" /> },
  ...adminNav.slice(2),
];

export const DashboardLayout = ({ children }: DashboardLayoutProps) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { profile, role, logout } = useAuth();
  const { unreadCount: unreadMessages } = useUnreadMessages();

  const getNavItems = (): NavItem[] => {
    switch (role) {
      case 'worker':
        return workerNav;
      case 'employer':
        return employerNav;
      case 'super_admin':
        return superAdminNav;
      case 'admin':
        return adminNav;
      default:
        return [];
    }
  };

  const navItems = getNavItems();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  // Check if a nav item is the messages page
  const isMessagesItem = (path: string) => {
    return path === '/worker/messages' || path === '/employer/messages';
  };

  return (
    <div className="min-h-screen bg-background flex">
      {/* Sidebar */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 w-64 bg-sidebar transform transition-transform duration-300 ease-in-out lg:translate-x-0 lg:static",
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="flex flex-col h-full">
          {/* Sidebar Header */}
          <div className="h-16 flex items-center justify-between px-4 border-b border-sidebar-border">
            <Logo variant="light" size="sm" />
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden text-sidebar-foreground hover:bg-sidebar-accent"
              onClick={() => setSidebarOpen(false)}
            >
              <X className="w-5 h-5" />
            </Button>
          </div>

          {/* User Info */}
          <div className="p-4 border-b border-sidebar-border">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-sidebar-primary flex items-center justify-center text-sidebar-primary-foreground font-semibold">
                {profile?.first_name?.[0] || 'U'}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-sidebar-foreground truncate">
                  {profile?.first_name} {profile?.last_name}
                </p>
                <p className="text-sm text-sidebar-foreground/60 capitalize">
                  {role}
                </p>
              </div>
            </div>
          </div>

          {/* Navigation */}
          <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
            {navItems.map((item) => {
              const isActive = location.pathname === item.path;
              const showMessageBadge = isMessagesItem(item.path) && unreadMessages > 0;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setSidebarOpen(false)}
                  className={cn(
                    "flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200 group relative",
                    isActive
                      ? "bg-sidebar-primary text-sidebar-primary-foreground"
                      : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground"
                  )}
                >
                  <div className="relative">
                    {item.icon}
                    {showMessageBadge && (
                      <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-destructive text-destructive-foreground text-[10px] flex items-center justify-center font-medium">
                        {unreadMessages > 9 ? '9+' : unreadMessages}
                      </span>
                    )}
                  </div>
                  <span className="flex-1">{item.label}</span>
                  {showMessageBadge && !isActive && (
                    <span className="w-2 h-2 rounded-full bg-destructive animate-pulse" />
                  )}
                  {isActive && <ChevronRight className="w-4 h-4" />}
                </Link>
              );
            })}
          </nav>

          {/* Sidebar Footer */}
          <div className="p-4 border-t border-sidebar-border">
            <Button
              variant="ghost"
              className="w-full justify-start text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent"
              onClick={handleLogout}
            >
              <LogOut className="w-5 h-5 mr-3" />
              Log Out
            </Button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-h-screen">
        {/* Top Bar */}
        <header className="h-16 bg-card border-b border-border flex items-center justify-between px-4 lg:px-6 sticky top-0 z-40">
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            onClick={() => setSidebarOpen(true)}
          >
            <Menu className="w-5 h-5" />
          </Button>

          <div className="flex-1 lg:flex-none" />

          <div className="flex items-center gap-2">
            <NotificationDropdown />
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-4 lg:p-6 overflow-auto">
          {children}
        </main>
      </div>

      {/* Mobile Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-foreground/50 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}
    </div>
  );
};
