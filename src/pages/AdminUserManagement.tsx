import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { ArrowLeft, UserPlus, Shield, Trash2 } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';

const AdminUserManagement = () => {
  const { isAdmin, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [selectedUserEmail, setSelectedUserEmail] = useState('');
  const [isPromoting, setIsPromoting] = useState(false);

  // Search for users
  const { data: searchResults } = useQuery({
    queryKey: ['user-search', searchTerm],
    queryFn: async () => {
      if (!searchTerm || searchTerm.length < 2) return [];
      
      const { data, error } = await supabase
        .from('profiles')
        .select('id, name, nickname, phone')
        .or(`name.ilike.%${searchTerm}%,nickname.ilike.%${searchTerm}%`)
        .limit(10);
      
      if (error) throw error;
      return data;
    },
    enabled: searchTerm.length >= 2,
  });

  // Fetch admin users
  const { data: adminUsers, isLoading } = useQuery({
    queryKey: ['admin-users'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('admin_users')
        .select('id, user_id, email, created_at')
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      
      // Fetch profile names separately
      const userIds = data.map(u => u.user_id);
      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, name')
        .in('id', userIds);
      
      // Merge the data
      return data.map(admin => ({
        ...admin,
        profile_name: profiles?.find(p => p.id === admin.user_id)?.name || 'Unknown'
      }));
    },
    enabled: isAdmin,
  });

  // Promote user to admin
  const promoteToAdmin = async () => {
    if (!selectedUserId || !selectedUserEmail) {
      toast({
        title: 'Error',
        description: 'Please select a user first',
        variant: 'destructive',
      });
      return;
    }
    
    setIsPromoting(true);
    try {
      // Call the promote function
      const { error } = await supabase.rpc('promote_to_admin', {
        target_user_id: selectedUserId,
        target_email: selectedUserEmail,
      });

      if (error) throw error;

      toast({
        title: 'Success',
        description: `User has been promoted to admin`,
      });

      setSearchTerm('');
      setSelectedUserId(null);
      setSelectedUserEmail('');
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setIsPromoting(false);
    }
  };

  // Remove admin role
  const removeAdminMutation = useMutation({
    mutationFn: async (userId: string) => {
      const { error: roleError } = await supabase
        .from('user_roles')
        .delete()
        .eq('user_id', userId)
        .eq('role', 'admin');

      if (roleError) throw roleError;

      const { error: adminUserError } = await supabase
        .from('admin_users')
        .delete()
        .eq('user_id', userId);

      if (adminUserError) throw adminUserError;
    },
    onSuccess: () => {
      toast({
        title: 'Success',
        description: 'Admin role removed',
      });
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  if (authLoading || !isAdmin) {
    return (
      <div className="min-h-screen py-20 flex items-center justify-center">
        <Skeleton className="h-64 w-96" />
      </div>
    );
  }

  return (
    <div className="min-h-screen py-20">
      <div className="container mx-auto px-4 max-w-4xl">
        <Button variant="ghost" onClick={() => navigate('/admin/dashboard')} className="mb-6">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Dashboard
        </Button>

        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2 flex items-center gap-2">
            <Shield className="h-8 w-8 text-primary" />
            Admin User Management
          </h1>
          <p className="text-muted-foreground">Manage administrator access</p>
        </div>

        {/* Add New Admin */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UserPlus className="h-5 w-5" />
              Promote User to Admin
            </CardTitle>
            <CardDescription>
              Search for a user by name or nickname to grant them admin access
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="search">Search Users</Label>
              <Input
                id="search"
                type="text"
                placeholder="Search by name or nickname..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                disabled={isPromoting}
              />
            </div>
            
            {searchResults && searchResults.length > 0 && (
              <div className="border rounded-lg p-2 max-h-64 overflow-y-auto space-y-2">
                {searchResults.map((user) => (
                  <div
                    key={user.id}
                    onClick={() => {
                      setSelectedUserId(user.id);
                      setSelectedUserEmail(`${user.name}@temp.com`);
                      setSearchTerm(user.name);
                    }}
                    className={`p-3 rounded cursor-pointer transition-colors ${
                      selectedUserId === user.id
                        ? 'bg-primary text-primary-foreground'
                        : 'hover:bg-muted'
                    }`}
                  >
                    <p className="font-medium">{user.name}</p>
                    {user.nickname && (
                      <p className="text-sm opacity-80">Nickname: {user.nickname}</p>
                    )}
                  </div>
                ))}
              </div>
            )}

            {selectedUserId && (
              <div className="flex gap-2">
                <div className="flex-1">
                  <Label htmlFor="email">Email (for tracking)</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="admin@example.com"
                    value={selectedUserEmail}
                    onChange={(e) => setSelectedUserEmail(e.target.value)}
                    disabled={isPromoting}
                  />
                </div>
              </div>
            )}

            <Button
              onClick={promoteToAdmin}
              disabled={!selectedUserId || !selectedUserEmail || isPromoting}
              className="w-full gradient-primary"
            >
              {isPromoting ? 'Promoting...' : 'Promote to Admin'}
            </Button>
          </CardContent>
        </Card>

        {/* Current Admins */}
        <Card>
          <CardHeader>
            <CardTitle>Current Administrators</CardTitle>
            <CardDescription>Users with admin access to the system</CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-4">
                <Skeleton className="h-16" />
                <Skeleton className="h-16" />
              </div>
            ) : adminUsers && adminUsers.length > 0 ? (
              <div className="space-y-4">
                {adminUsers.map((admin) => (
                  <div
                    key={admin.id}
                    className="flex items-center justify-between p-4 bg-muted rounded-lg hover-lift"
                  >
                    <div>
                      <p className="font-medium">{admin.profile_name}</p>
                      <p className="text-sm text-muted-foreground">{admin.email}</p>
                      <p className="text-xs text-muted-foreground">
                        Added {new Date(admin.created_at).toLocaleDateString()}
                      </p>
                    </div>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="destructive" size="sm">
                          <Trash2 className="h-4 w-4 mr-2" />
                          Remove
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Remove Admin Access?</AlertDialogTitle>
                          <AlertDialogDescription>
                            This will remove admin privileges from {admin.email}. They will no longer be able to manage tournaments or access admin features.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() => removeAdminMutation.mutate(admin.user_id)}
                            className="bg-destructive text-destructive-foreground"
                          >
                            Remove Admin
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-muted-foreground text-center py-8">No admin users found</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default AdminUserManagement;
