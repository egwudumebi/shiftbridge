import { useState, useEffect } from 'react';
import { 
  Users, 
  Search, 
  Filter, 
  MoreVertical, 
  CheckCircle, 
  XCircle, 
  Shield,
  Mail,
  Phone,
  Calendar,
  Briefcase,
  UserCog,
  Loader2
} from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { apiClient, getApiErrorMessage, unwrapData } from '@/api/client';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { useAuth } from '@/contexts/AuthContext';

interface User {
  id: string;
  user_id: string;
  email: string;
  first_name: string;
  last_name: string;
  phone: string | null;
  company_name: string | null;
  is_verified: boolean | null;
  created_at: string;
  role?: string;
}

type AppRole = 'worker' | 'employer' | 'admin' | 'super_admin';

const UserManagement = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [roleDialogOpen, setRoleDialogOpen] = useState(false);
  const [newRole, setNewRole] = useState<AppRole | ''>('');
  const [isUpdatingRole, setIsUpdatingRole] = useState(false);
  
  const { role: currentUserRole } = useAuth();
  const isSuperAdmin = currentUserRole === 'super_admin';

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      const data = unwrapData<User[]>(await apiClient.get('/admin/users')) || [];
      setUsers(
        data.map((profile) => ({
          ...profile,
          user_id: profile.user_id || profile.id,
          role: profile.role || (profile as User & { roles?: string[] }).roles?.[0] || 'unknown',
        }))
      );
    } catch (error) {
      console.error('Error fetching users:', error);
      toast.error(getApiErrorMessage(error) || 'Failed to fetch users');
    } finally {
      setLoading(false);
    }
  };

  const toggleVerification = async (user: User) => {
    try {
      const items = unwrapData<Array<{ id: string; worker_id: string }>>(
        await apiClient.get('/admin/verifications')
      ) || [];
      const record = items.find((v) => v.worker_id === user.user_id);
      if (!record) {
        toast.error('No verification record found. Review requests on Worker Verifications.');
        return;
      }

      unwrapData(
        await apiClient.put(`/admin/verifications/${record.id}`, {
          verification_status: user.is_verified ? 'rejected' : 'verified',
          id_status: user.is_verified ? 'rejected' : 'approved',
          background_check_status: user.is_verified ? undefined : 'passed',
        })
      );

      setUsers(users.map(u =>
        u.id === user.id ? { ...u, is_verified: !u.is_verified } : u
      ));
      toast.success(`User ${user.is_verified ? 'unverified' : 'verified'} successfully`);
    } catch (error) {
      console.error('Error updating verification:', error);
      toast.error(getApiErrorMessage(error) || 'Failed to update verification status');
    }
  };

  const openRoleDialog = (user: User) => {
    setSelectedUser(user);
    setNewRole((user.role as AppRole) || '');
    setRoleDialogOpen(true);
  };

  const handleRoleChange = async () => {
    if (!selectedUser || !newRole) return;
    
    setIsUpdatingRole(true);
    try {
      if (selectedUser.role && selectedUser.role !== 'unknown' && selectedUser.role !== newRole) {
        unwrapData(
          await apiClient.post('/admin/users/role', {
            user_id: selectedUser.user_id,
            role: selectedUser.role,
            action: 'remove',
          })
        );
      }

      unwrapData(
        await apiClient.post('/admin/users/role', {
          user_id: selectedUser.user_id,
          role: newRole,
          action: 'add',
        })
      );

      setUsers(users.map(u =>
        u.id === selectedUser.id ? { ...u, role: newRole } : u
      ));

      toast.success(`Role updated to ${newRole} successfully`);
      setRoleDialogOpen(false);
    } catch (error) {
      console.error('Error updating role:', error);
      toast.error(getApiErrorMessage(error) || 'Failed to update role');
    } finally {
      setIsUpdatingRole(false);
    }
  };

  const filteredUsers = users.filter(user => {
    const matchesSearch = 
      user.first_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      user.last_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      user.email.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesRole = roleFilter === 'all' || user.role === roleFilter;
    
    return matchesSearch && matchesRole;
  });

  const workerCount = users.filter(u => u.role === 'worker').length;
  const employerCount = users.filter(u => u.role === 'employer').length;
  const verifiedCount = users.filter(u => u.is_verified).length;

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl lg:text-3xl font-bold text-foreground">
              User Management
            </h1>
            <p className="text-muted-foreground mt-1">
              Manage workers, employers, and admin users
            </p>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="border-border">
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-accent/10 flex items-center justify-center">
                  <Users className="w-6 h-6 text-accent" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Total Users</p>
                  <p className="text-2xl font-display font-bold text-foreground">{users.length}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border">
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-cta/10 flex items-center justify-center">
                  <Briefcase className="w-6 h-6 text-cta" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Workers</p>
                  <p className="text-2xl font-display font-bold text-foreground">{workerCount}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border">
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
                  <Users className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Employers</p>
                  <p className="text-2xl font-display font-bold text-foreground">{employerCount}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border">
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-success/10 flex items-center justify-center">
                  <CheckCircle className="w-6 h-6 text-success" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Verified</p>
                  <p className="text-2xl font-display font-bold text-foreground">{verifiedCount}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <Card className="border-border">
          <CardContent className="pt-6">
            <div className="flex flex-col lg:flex-row gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Search users by name or email..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
              <Select value={roleFilter} onValueChange={setRoleFilter}>
                <SelectTrigger className="w-full lg:w-[180px]">
                  <Filter className="w-4 h-4 mr-2" />
                  <SelectValue placeholder="Filter by role" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Roles</SelectItem>
                  <SelectItem value="worker">Workers</SelectItem>
                  <SelectItem value="employer">Employers</SelectItem>
                  <SelectItem value="admin">Admins</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Users Table */}
        <Card className="border-border">
          <CardHeader>
            <CardTitle className="font-display">Users ({filteredUsers.length})</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-3">
                {[1, 2, 3, 4, 5].map((i) => (
                  <div key={i} className="h-16 bg-secondary/50 rounded-xl animate-pulse" />
                ))}
              </div>
            ) : filteredUsers.length > 0 ? (
              <div className="space-y-3">
                {filteredUsers.map((user) => (
                  <div
                    key={user.id}
                    className="flex items-center gap-4 p-4 rounded-xl bg-secondary/50 hover:bg-secondary transition-colors"
                  >
                    <div className="w-12 h-12 rounded-full bg-accent flex items-center justify-center text-accent-foreground font-semibold">
                      {user.first_name?.[0]}{user.last_name?.[0]}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="font-medium text-foreground">
                          {user.first_name} {user.last_name}
                        </p>
                        {user.is_verified && (
                          <CheckCircle className="w-4 h-4 text-success" />
                        )}
                      </div>
                      <p className="text-sm text-muted-foreground truncate">{user.email}</p>
                    </div>
                    <Badge variant="outline" className="capitalize">
                      {user.role}
                    </Badge>
                    <div className="text-sm text-muted-foreground hidden lg:block">
                      {format(new Date(user.created_at), 'MMM d, yyyy')}
                    </div>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon">
                          <MoreVertical className="w-4 h-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => {
                          setSelectedUser(user);
                          setDialogOpen(true);
                        }}>
                          <Users className="w-4 h-4 mr-2" />
                          View Details
                        </DropdownMenuItem>
                        {isSuperAdmin && (
                          <DropdownMenuItem onClick={() => openRoleDialog(user)}>
                            <UserCog className="w-4 h-4 mr-2" />
                            Change Role
                          </DropdownMenuItem>
                        )}
                        <DropdownMenuItem onClick={() => toggleVerification(user)}>
                          {user.is_verified ? (
                            <>
                              <XCircle className="w-4 h-4 mr-2" />
                              Remove Verification
                            </>
                          ) : (
                            <>
                              <CheckCircle className="w-4 h-4 mr-2" />
                              Verify User
                            </>
                          )}
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem className="text-destructive">
                          <Shield className="w-4 h-4 mr-2" />
                          Suspend Account
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12 text-muted-foreground">
                <Users className="w-12 h-12 mx-auto mb-3 opacity-50" />
                <p>No users found matching your criteria</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* User Details Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>User Details</DialogTitle>
            <DialogDescription>
              View and manage user information
            </DialogDescription>
          </DialogHeader>
          {selectedUser && (
            <div className="space-y-4">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-full bg-accent flex items-center justify-center text-accent-foreground font-bold text-xl">
                  {selectedUser.first_name?.[0]}{selectedUser.last_name?.[0]}
                </div>
                <div>
                  <h3 className="font-semibold text-lg">
                    {selectedUser.first_name} {selectedUser.last_name}
                  </h3>
                  <Badge variant="outline" className="capitalize">{selectedUser.role}</Badge>
                </div>
              </div>
              <div className="space-y-3 pt-4 border-t">
                <div className="flex items-center gap-3">
                  <Mail className="w-4 h-4 text-muted-foreground" />
                  <span>{selectedUser.email}</span>
                </div>
                {selectedUser.phone && (
                  <div className="flex items-center gap-3">
                    <Phone className="w-4 h-4 text-muted-foreground" />
                    <span>{selectedUser.phone}</span>
                  </div>
                )}
                <div className="flex items-center gap-3">
                  <Calendar className="w-4 h-4 text-muted-foreground" />
                  <span>Joined {format(new Date(selectedUser.created_at), 'MMMM d, yyyy')}</span>
                </div>
                <div className="flex items-center gap-3">
                  <CheckCircle className={`w-4 h-4 ${selectedUser.is_verified ? 'text-success' : 'text-muted-foreground'}`} />
                  <span>{selectedUser.is_verified ? 'Verified' : 'Not Verified'}</span>
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Close
            </Button>
            {selectedUser && (
              <Button 
                variant={selectedUser.is_verified ? 'destructive' : 'default'}
                onClick={() => {
                  toggleVerification(selectedUser);
                  setDialogOpen(false);
                }}
              >
                {selectedUser.is_verified ? 'Remove Verification' : 'Verify User'}
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Role Change Dialog */}
      <Dialog open={roleDialogOpen} onOpenChange={setRoleDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Change User Role</DialogTitle>
            <DialogDescription>
              Reassign role for {selectedUser?.first_name} {selectedUser?.last_name}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Current Role</Label>
              <Badge variant="outline" className="capitalize">
                {selectedUser?.role}
              </Badge>
            </div>
            <div className="space-y-2">
              <Label htmlFor="newRole">New Role</Label>
              <Select value={newRole} onValueChange={(value) => setNewRole(value as AppRole)}>
                <SelectTrigger id="newRole">
                  <SelectValue placeholder="Select a role" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="worker">Worker</SelectItem>
                  <SelectItem value="employer">Employer</SelectItem>
                  <SelectItem value="admin">Admin</SelectItem>
                  <SelectItem value="super_admin">Super Admin</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRoleDialogOpen(false)} disabled={isUpdatingRole}>
              Cancel
            </Button>
            <Button 
              onClick={handleRoleChange} 
              disabled={isUpdatingRole || !newRole || newRole === selectedUser?.role}
            >
              {isUpdatingRole ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Updating...
                </>
              ) : (
                'Update Role'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
};

export default UserManagement;