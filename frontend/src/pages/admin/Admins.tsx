import { useState } from 'react';
import { Shield, Plus, MoreVertical, Loader2, X } from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import adminApi from '../../services/adminApi';
import { toast } from 'react-hot-toast';

interface AdminUser {
  id: string;
  username: string;
  full_name: string;
  email: string;
  role: string;
  status: string;
}

export function Admins() {
  const queryClient = useQueryClient();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedAdmin, setSelectedAdmin] = useState<AdminUser | null>(null);
  const [showRoleMenu, setShowRoleMenu] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'admins'],
    queryFn: () => adminApi.getAdmins(),
  });

  const createMutation = useMutation({
    mutationFn: (params: {
      username: string;
      email: string;
      password: string;
      role: 'admin' | 'moderator';
    }) => adminApi.createAdmin(params),
    onSuccess: () => {
      toast.success('Admin user created successfully!');
      queryClient.invalidateQueries({ queryKey: ['admin', 'admins'] });
      setIsModalOpen(false);
    },
    onError: () => {
      toast.error('Failed to create admin user');
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, role }: { id: string; role: string }) =>
      adminApi.updateAdmin(id, role),
    onSuccess: () => {
      toast.success('Admin role updated!');
      queryClient.invalidateQueries({ queryKey: ['admin', 'admins'] });
      setShowRoleMenu(null);
    },
    onError: () => {
      toast.error('Failed to update admin role');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => adminApi.deleteAdmin(id),
    onSuccess: () => {
      toast.success('Admin removed successfully!');
      queryClient.invalidateQueries({ queryKey: ['admin', 'admins'] });
    },
    onError: () => {
      toast.error('Failed to remove admin');
    },
  });

  const admins: AdminUser[] = data?.items || [];

  const handleCreateAdmin = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    createMutation.mutate({
      username: formData.get('username') as string,
      email: formData.get('email') as string,
      password: formData.get('password') as string,
      role: formData.get('role') as 'admin' | 'moderator',
    });
  };

  return (
    <div className="p-6 space-y-5 max-w-[1600px] mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-[22px] sm:text-2xl font-semibold text-[var(--admin-text)] tracking-tight leading-tight">
            Admin Users
          </h1>
          <p className="text-xs text-[var(--admin-muted)] mt-1">
            Manage internal team roles and administrative permissions.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setIsModalOpen(true)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#CB3CFF] hover:bg-[#B42CE8] text-[var(--admin-text)] rounded-md text-xs font-medium transition-colors shadow-[0_0_20px_rgba(203,60,255,0.28)]"
        >
          <Plus className="w-3.5 h-3.5" />
          Add Admin
        </button>
      </div>

      <div className="bg-[var(--admin-card)] border border-[var(--admin-border)] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr className="bg-[var(--admin-bg)] border-b border-[var(--admin-border)]">
                <th className="text-left px-5 py-3.5 text-[11px] font-semibold text-[var(--admin-muted)] uppercase tracking-wider">
                  Admin
                </th>
                <th className="text-left px-4 py-3.5 text-[11px] font-semibold text-[var(--admin-muted)] uppercase tracking-wider">
                  Email
                </th>
                <th className="text-left px-4 py-3.5 text-[11px] font-semibold text-[var(--admin-muted)] uppercase tracking-wider">
                  Role
                </th>
                <th className="text-left px-4 py-3.5 text-[11px] font-semibold text-[var(--admin-muted)] uppercase tracking-wider">
                  Status
                </th>
                <th className="text-right px-5 py-3.5 text-[11px] font-semibold text-[var(--admin-muted)] uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {isLoading ? (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center">
                    <Loader2 className="w-6 h-6 animate-spin mx-auto text-[#CB3CFF]" />
                  </td>
                </tr>
              ) : admins.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-xs text-[var(--admin-muted)]">
                    No admin users found
                  </td>
                </tr>
              ) : (
                admins.map((admin) => (
                  <tr key={admin.id} className="hover:bg-[var(--admin-elevated)]/70 transition-colors">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[#CB3CFF] to-[#00C2FF] flex items-center justify-center shrink-0">
                          <Shield className="w-4 h-4 text-[var(--admin-text)]" />
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-[var(--admin-text)]">
                            {admin.full_name || admin.username}
                          </p>
                          <p className="text-[11px] text-[var(--admin-muted)]">@{admin.username}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-[var(--admin-muted)]">{admin.email}</td>
                    <td className="px-4 py-3.5">
                      <div className="relative inline-block">
                        <button
                          type="button"
                          onClick={() =>
                            setShowRoleMenu(showRoleMenu === admin.id ? null : admin.id)
                          }
                          className={`px-2.5 py-0.5 rounded-md text-[11px] font-medium border ${
                            admin.role === 'admin' || admin.role === 'super_admin'
                              ? 'bg-[#CB3CFF]/15 text-[#CB3CFF] border-[#CB3CFF]/25'
                              : 'bg-[#00C2FF]/15 text-[#00C2FF] border-[#00C2FF]/25'
                          }`}
                        >
                          {admin.role.replace('_', ' ')}
                        </button>
                        {showRoleMenu === admin.id && (
                          <div className="absolute z-20 mt-1.5 w-36 bg-[var(--admin-card)] border border-[var(--admin-border)] rounded-lg shadow-xl p-1">
                            <button
                              type="button"
                              onClick={() =>
                                updateMutation.mutate({ id: admin.id, role: 'admin' })
                              }
                              className="block w-full px-3 py-1.5 text-left text-xs text-[var(--admin-muted)] hover:text-[var(--admin-text)] hover:bg-[var(--admin-elevated)] rounded-md"
                            >
                              Admin
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                updateMutation.mutate({ id: admin.id, role: 'moderator' })
                              }
                              className="block w-full px-3 py-1.5 text-left text-xs text-[var(--admin-muted)] hover:text-[var(--admin-text)] hover:bg-[var(--admin-elevated)] rounded-md"
                            >
                              Moderator
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                updateMutation.mutate({ id: admin.id, role: 'user' })
                              }
                              className="block w-full px-3 py-1.5 text-left text-xs text-[#FF5A65] hover:bg-[#FF5A65]/10 rounded-md"
                            >
                              Remove Admin
                            </button>
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="inline-flex items-center gap-1.5 text-xs text-[var(--admin-muted)]">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#14CA74]" />
                        {admin.status}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="relative inline-block">
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedAdmin(selectedAdmin?.id === admin.id ? null : admin)
                          }
                          className="p-1.5 bg-[var(--admin-bg)] border border-[var(--admin-border)] hover:border-[var(--admin-border-strong)] rounded-md text-[var(--admin-muted)] hover:text-[var(--admin-text)] transition-colors"
                        >
                          <MoreVertical className="w-4 h-4" />
                        </button>
                        {selectedAdmin?.id === admin.id && (
                          <div className="absolute right-0 z-20 mt-1.5 w-44 bg-[var(--admin-card)] border border-[var(--admin-border)] rounded-lg shadow-xl p-1">
                            <button
                              type="button"
                              onClick={() => {
                                deleteMutation.mutate(admin.id);
                                setSelectedAdmin(null);
                              }}
                              className="block w-full px-3 py-1.5 text-left text-xs text-[#FF5A65] hover:bg-[#FF5A65]/10 rounded-md"
                            >
                              Remove Admin Access
                            </button>
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Admin Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-[var(--admin-card)] border border-[var(--admin-border)] rounded-xl p-5 w-full max-w-md shadow-2xl">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-[var(--admin-border)]">
              <h2 className="text-base font-semibold text-[var(--admin-text)]">Add New Admin</h2>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 hover:bg-[var(--admin-elevated)] rounded-md text-[var(--admin-muted)] hover:text-[var(--admin-text)] transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateAdmin} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[var(--admin-muted)] mb-1.5">
                  Username
                </label>
                <input
                  type="text"
                  name="username"
                  required
                  minLength={3}
                  className="w-full px-3 py-2 bg-[var(--admin-bg)] border border-[var(--admin-border)] rounded-md text-xs text-[var(--admin-text)] placeholder-[var(--admin-muted)] focus:outline-none focus:border-[#CB3CFF]"
                  placeholder="admin_username"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--admin-muted)] mb-1.5">Email</label>
                <input
                  type="email"
                  name="email"
                  required
                  className="w-full px-3 py-2 bg-[var(--admin-bg)] border border-[var(--admin-border)] rounded-md text-xs text-[var(--admin-text)] placeholder-[var(--admin-muted)] focus:outline-none focus:border-[#CB3CFF]"
                  placeholder="admin@example.com"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--admin-muted)] mb-1.5">
                  Password
                </label>
                <input
                  type="password"
                  name="password"
                  required
                  minLength={6}
                  className="w-full px-3 py-2 bg-[var(--admin-bg)] border border-[var(--admin-border)] rounded-md text-xs text-[var(--admin-text)] placeholder-[var(--admin-muted)] focus:outline-none focus:border-[#CB3CFF]"
                  placeholder="••••••••"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--admin-muted)] mb-1.5">Role</label>
                <select
                  name="role"
                  required
                  className="w-full px-3 py-2 bg-[var(--admin-bg)] border border-[var(--admin-border)] rounded-md text-xs text-[var(--admin-text)] focus:outline-none focus:border-[#CB3CFF]"
                >
                  <option value="admin">Admin</option>
                  <option value="moderator">Moderator</option>
                </select>
              </div>

              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 px-4 py-2 bg-[var(--admin-elevated)] border border-[var(--admin-border)] text-[var(--admin-muted)] hover:text-[var(--admin-text)] rounded-md text-xs font-medium transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createMutation.isPending}
                  className="flex-1 px-4 py-2 bg-[#CB3CFF] hover:bg-[#B42CE8] text-[var(--admin-text)] rounded-md text-xs font-medium transition-colors disabled:opacity-50"
                >
                  {createMutation.isPending ? (
                    <Loader2 className="w-4 h-4 animate-spin mx-auto" />
                  ) : (
                    'Create Admin'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Admins;
