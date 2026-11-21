import { useState, useEffect } from 'react';
import { 
  UserPlus, 
  Shield, 
  ShieldCheck,
  Loader2,
  Mail,
  User,
  Lock,
  Eye,
  EyeOff,
  MoreHorizontal,
  ArrowUpCircle,
  ArrowDownCircle,
  Trash2
} from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogDescription,
  DialogFooter 
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { apiClient, getApiErrorMessage, unwrapData } from '@/api/client';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';

interface AdminUser {
  id: string;
  user_id: string;
  email: string;
  first_name: string;
  last_name: string;
  role: 'admin' | 'super_admin';
  created_at: string;
}

const AdminManagement = () => {
  const [admins, setAdmins] = useState<AdminUser[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    firstName: '',
    lastName: '',
  });
  
  // Management state
  const [selectedAdmin, setSelectedAdmin] = useState<AdminUser | null>(null);
  const [showRemoveDialog, setShowRemoveDialog] = useState(false);
  const [showRoleChangeDialog, setShowRoleChangeDialog] = useState(false);
  const [pendingRole, setPendingRole] = useState<'admin' | 'super_admin' | null>(null);
  const [isUpdating, setIsUpdating] = useState(false);
  
  const { toast } = useToast();
  const { user, role: currentUserRole } = useAuth();

  const isSuperAdmin = currentUserRole === 'super_admin';

  useEffect(() => {
    fetchAdmins();
  }, []);

  const fetchAdmins = async () => {
    try {
      const data = unwrapData<Array<AdminUser & { roles?: string[] }>>(
        await apiClient.get('/admin/users')
      ) || [];

      const adminUsers: AdminUser[] = data
        .filter((u) => {
          const roles = u.roles || (u.role ? [u.role] : []);
          return roles.includes('admin') || roles.includes('super_admin');
        })
        .map((u) => ({
          id: u.user_id || u.id,
          user_id: u.user_id || u.id,
          email: u.email || 'Unknown',
          first_name: u.first_name || '',
          last_name: u.last_name || '',
          role: (u.role === 'super_admin' || (u.roles || []).includes('super_admin')
            ? 'super_admin'
            : 'admin') as 'admin' | 'super_admin',
          created_at: u.created_at,
        }));

      setAdmins(adminUsers);
    } catch (error) {
      console.error('Error fetching admins:', error);
      toast({
        title: 'Error',
        description: getApiErrorMessage(error) || 'Failed to load admin users',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateAdmin = async () => {
    if (!formData.email || !formData.password) {
      toast({
        title: 'Validation Error',
        description: 'Email and password are required',
        variant: 'destructive',
      });
      return;
    }

    if (formData.password.length < 6) {
      toast({
        title: 'Validation Error',
        description: 'Password must be at least 6 characters',
        variant: 'destructive',
      });
      return;
    }

    setIsCreating(true);
    try {
      unwrapData(
        await apiClient.post('/admin/users/admin', {
          email: formData.email,
          password: formData.password,
          first_name: formData.firstName,
          last_name: formData.lastName,
        })
      );

      toast({
        title: 'Success',
        description: `Admin user ${formData.email} created successfully`,
      });

      setShowCreateDialog(false);
      setFormData({ email: '', password: '', firstName: '', lastName: '' });
      fetchAdmins();
    } catch (error: any) {
      console.error('Error creating admin:', error);
      toast({
        title: 'Error',
        description: getApiErrorMessage(error) || 'Failed to create admin user',
        variant: 'destructive',
      });
    } finally {
      setIsCreating(false);
    }
  };

  const handleChangeRole = async () => {
    if (!selectedAdmin || !pendingRole) return;
    
    setIsUpdating(true);
    try {
      unwrapData(
        await apiClient.post('/admin/users/role', {
          user_id: selectedAdmin.user_id,
          role: selectedAdmin.role,
          action: 'remove',
        })
      );
      unwrapData(
        await apiClient.post('/admin/users/role', {
          user_id: selectedAdmin.user_id,
          role: pendingRole,
          action: 'add',
        })
      );

      toast({
        title: 'Role updated',
        description: `${selectedAdmin.email} is now a ${pendingRole === 'super_admin' ? 'Super Admin' : 'Admin'}`,
      });

      setShowRoleChangeDialog(false);
      setSelectedAdmin(null);
      setPendingRole(null);
      fetchAdmins();
    } catch (error: any) {
      console.error('Error updating role:', error);
      toast({
        title: 'Error',
        description: getApiErrorMessage(error) || 'Failed to update role',
        variant: 'destructive',
      });
    } finally {
      setIsUpdating(false);
    }
  };

  const handleRemoveAdmin = async () => {
    if (!selectedAdmin) return;
    
    setIsUpdating(true);
    try {
      unwrapData(
        await apiClient.post('/admin/users/role', {
          user_id: selectedAdmin.user_id,
          role: selectedAdmin.role,
          action: 'remove',
        })
      );
      unwrapData(
        await apiClient.post('/admin/users/role', {
          user_id: selectedAdmin.user_id,
          role: 'worker',
          action: 'add',
        })
      );

      toast({
        title: 'Admin removed',
        description: `${selectedAdmin.email} no longer has admin access`,
      });

      setShowRemoveDialog(false);
      setSelectedAdmin(null);
      fetchAdmins();
    } catch (error: any) {
      console.error('Error removing admin:', error);
      toast({
        title: 'Error',
        description: getApiErrorMessage(error) || 'Failed to remove admin',
        variant: 'destructive',
      });
    } finally {
      setIsUpdating(false);
    }
  };

  const openRoleChangeDialog = (admin: AdminUser, newRole: 'admin' | 'super_admin') => {
    setSelectedAdmin(admin);
    setPendingRole(newRole);
    setShowRoleChangeDialog(true);
  };

  const openRemoveDialog = (admin: AdminUser) => {
    setSelectedAdmin(admin);
    setShowRemoveDialog(true);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <Loader2 className="w-8 h-8 animate-spin text-accent" />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl lg:text-3xl font-bold text-foreground">
              Admin Management
            </h1>
            <p className="text-muted-foreground mt-1">
              Manage admin users and permissions
            </p>
          </div>
          {isSuperAdmin && (
            <Button 
              onClick={() => setShowCreateDialog(true)}
              className="bg-accent hover:bg-accent/90"
            >
              <UserPlus className="w-4 h-4 mr-2" />
              Create Admin
            </Button>
          )}
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
          <Card className="border-border">
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-accent/10 flex items-center justify-center">
                  <ShieldCheck className="w-6 h-6 text-accent" />
                </div>
                <div>
                  <p className="text-2xl font-display font-bold text-foreground">
                    {admins.filter(a => a.role === 'super_admin').length}
                  </p>
                  <p className="text-sm text-muted-foreground">Super Admins</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border">
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
                  <Shield className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <p className="text-2xl font-display font-bold text-foreground">
                    {admins.filter(a => a.role === 'admin').length}
                  </p>
                  <p className="text-sm text-muted-foreground">Admins</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border col-span-2 lg:col-span-1">
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-success/10 flex items-center justify-center">
                  <User className="w-6 h-6 text-success" />
                </div>
                <div>
                  <p className="text-2xl font-display font-bold text-foreground">
                    {admins.length}
                  </p>
                  <p className="text-sm text-muted-foreground">Total Admins</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Admin List */}
        <Card className="border-border">
          <CardHeader>
            <CardTitle className="font-display">Admin Users</CardTitle>
            <CardDescription>
              {isSuperAdmin 
                ? 'You can create new admin users as a super admin'
                : 'Only super admins can create new admin users'
              }
            </CardDescription>
          </CardHeader>
          <CardContent>
            {admins.length === 0 ? (
              <p className="text-muted-foreground text-center py-8">No admin users found</p>
            ) : (
              <div className="space-y-4">
                {admins.map((admin) => (
                  <div
                    key={admin.id}
                    className="flex items-center justify-between p-4 rounded-xl bg-secondary/50 hover:bg-secondary transition-colors"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-full bg-accent/10 flex items-center justify-center text-accent font-semibold">
                        {admin.first_name?.[0] || admin.email[0].toUpperCase()}
                      </div>
                      <div>
                        <p className="font-medium text-foreground">
                          {admin.first_name} {admin.last_name}
                        </p>
                        <p className="text-sm text-muted-foreground">{admin.email}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <Badge 
                        className={admin.role === 'super_admin' 
                          ? 'bg-accent text-accent-foreground' 
                          : 'bg-primary text-primary-foreground'
                        }
                      >
                        {admin.role === 'super_admin' ? 'Super Admin' : 'Admin'}
                      </Badge>
                      <span className="text-sm text-muted-foreground hidden lg:block">
                        Added {formatDate(admin.created_at)}
                      </span>
                      
                      {/* Management dropdown - only for super admins and not for self */}
                      {isSuperAdmin && admin.user_id !== user?.id && (
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            {admin.role === 'admin' ? (
                              <DropdownMenuItem 
                                onClick={() => openRoleChangeDialog(admin, 'super_admin')}
                              >
                                <ArrowUpCircle className="w-4 h-4 mr-2" />
                                Promote to Super Admin
                              </DropdownMenuItem>
                            ) : (
                              <DropdownMenuItem 
                                onClick={() => openRoleChangeDialog(admin, 'admin')}
                              >
                                <ArrowDownCircle className="w-4 h-4 mr-2" />
                                Demote to Admin
                              </DropdownMenuItem>
                            )}
                            <DropdownMenuSeparator />
                            <DropdownMenuItem 
                              onClick={() => openRemoveDialog(admin)}
                              className="text-destructive focus:text-destructive"
                            >
                              <Trash2 className="w-4 h-4 mr-2" />
                              Remove Admin Access
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Create Admin Dialog */}
        <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="font-display">Create Admin User</DialogTitle>
              <DialogDescription>
                Create a new admin user who can access the admin dashboard
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="firstName">First Name</Label>
                  <Input
                    id="firstName"
                    placeholder="John"
                    value={formData.firstName}
                    onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="lastName">Last Name</Label>
                  <Input
                    id="lastName"
                    placeholder="Doe"
                    value={formData.lastName}
                    onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">Email *</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    id="email"
                    type="email"
                    placeholder="admin@example.com"
                    className="pl-10"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="password">Password *</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Min. 6 characters"
                    className="pl-10 pr-10"
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  />
                  <button
                    type="button"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            </div>

            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setShowCreateDialog(false)}
                disabled={isCreating}
              >
                Cancel
              </Button>
              <Button
                onClick={handleCreateAdmin}
                disabled={isCreating}
                className="bg-accent hover:bg-accent/90"
              >
                {isCreating ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Creating...
                  </>
                ) : (
                  <>
                    <UserPlus className="w-4 h-4 mr-2" />
                    Create Admin
                  </>
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Role Change Confirmation */}
        <AlertDialog open={showRoleChangeDialog} onOpenChange={setShowRoleChangeDialog}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>
                {pendingRole === 'super_admin' ? 'Promote to Super Admin?' : 'Demote to Admin?'}
              </AlertDialogTitle>
              <AlertDialogDescription>
                {pendingRole === 'super_admin' 
                  ? `${selectedAdmin?.email} will gain full platform control including the ability to manage other admins.`
                  : `${selectedAdmin?.email} will lose the ability to manage other admins but will retain standard admin access.`
                }
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={isUpdating}>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={handleChangeRole}
                disabled={isUpdating}
                className={pendingRole === 'super_admin' ? 'bg-accent hover:bg-accent/90' : ''}
              >
                {isUpdating && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                {pendingRole === 'super_admin' ? 'Promote' : 'Demote'}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        {/* Remove Admin Confirmation */}
        <AlertDialog open={showRemoveDialog} onOpenChange={setShowRemoveDialog}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Remove Admin Access?</AlertDialogTitle>
              <AlertDialogDescription>
                {selectedAdmin?.email} will lose all admin privileges and be converted to a regular worker account. They will no longer be able to access the admin dashboard.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={isUpdating}>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={handleRemoveAdmin}
                disabled={isUpdating}
                className="bg-destructive hover:bg-destructive/90"
              >
                {isUpdating && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                Remove Access
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </DashboardLayout>
  );
};

export default AdminManagement;
