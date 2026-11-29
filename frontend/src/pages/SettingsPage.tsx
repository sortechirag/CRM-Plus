import { Plus } from 'lucide-react';
import { useState } from 'react';
import { AppLayout } from '../components/layout/AppLayout';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card, CardBody, CardHeader } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { useToast } from '../components/ui/Toast';
import { useCreateStage, useStages, useUpdateStageConfig } from '../hooks/useStages';
import { api } from '../lib/api';
import { useAuth } from '../lib/auth';

export function SettingsPage() {
  const { user, logout } = useAuth();
  const { toast } = useToast();
  const { data: stages = [] } = useStages();
  const createStage = useCreateStage();
  const updateStage = useUpdateStageConfig();

  const [newStageName, setNewStageName] = useState('');
  const [newStageColor, setNewStageColor] = useState('#2c1f5e');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [pwLoading, setPwLoading] = useState(false);

  const handleAddStage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStageName.trim()) return;
    try {
      await createStage.mutateAsync({
        name: newStageName.trim(),
        color: newStageColor,
      });
      setNewStageName('');
      toast('Pipeline stage added');
    } catch {
      toast('Failed to add stage', 'error');
    }
  };

  const handleToggleStage = async (id: string, isActive: boolean) => {
    try {
      await updateStage.mutateAsync({ id, isActive: !isActive });
      toast('Stage updated');
    } catch {
      toast('Failed to update stage', 'error');
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwLoading(true);
    try {
      await api.post('/auth/change-password', { currentPassword, newPassword });
      toast('Password updated. Signing out...');
      await logout();
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || 'Failed to update password';
      toast(msg, 'error');
    } finally {
      setPwLoading(false);
    }
  };

  return (
    <AppLayout crumbs={['Settings']}>
      <div className="mb-5">
        <h1 className="text-xl font-semibold text-[#111827] tracking-tight">
          Settings
        </h1>
        <p className="text-[13px] text-[#6b7280] mt-0.5">
          Manage your account security and pipeline configuration
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
        {/* Account Password */}
        <Card>
          <CardHeader
            title="Change Password"
            subtitle={`Signed in as ${user?.email}`}
          />
          <CardBody>
            <form onSubmit={handleChangePassword} className="space-y-3.5">
              <Input
                label="Current Password"
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
              />
              <Input
                label="New Password"
                type="password"
                required
                placeholder="Minimum 8 characters"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
              <Button
                type="submit"
                loading={pwLoading}
                disabled={!currentPassword || newPassword.length < 8}
              >
                Update Password
              </Button>
            </form>
          </CardBody>
        </Card>

        {/* Pipeline Stages (Admin only) */}
        {user?.role === 'ADMIN' && (
          <Card>
            <CardHeader
              title="Pipeline Stages"
              subtitle="Add or toggle Kanban stages"
            />
            <CardBody>
              <form onSubmit={handleAddStage} className="flex gap-2 mb-4">
                <Input
                  placeholder="New stage name"
                  value={newStageName}
                  onChange={(e) => setNewStageName(e.target.value)}
                />
                <input
                  type="color"
                  value={newStageColor}
                  onChange={(e) => setNewStageColor(e.target.value)}
                  className="h-[34px] w-11 rounded-[6px] border border-[#d1d5db] cursor-pointer p-0.5 bg-white shrink-0"
                />
                <Button
                  type="submit"
                  icon={<Plus className="w-4 h-4" />}
                  loading={createStage.isPending}
                >
                  Add
                </Button>
              </form>

              <div className="divide-y divide-[#f3f4f6]">
                {stages.map((s) => (
                  <div
                    key={s._id}
                    className="py-2.5 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: s.color }}
                      />
                      <span className="text-[13.5px] font-medium text-[#111827]">
                        {s.name}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={s.isActive ? 'success' : 'default'}>
                        {s.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleToggleStage(s._id, s.isActive)}
                      >
                        {s.isActive ? 'Disable' : 'Enable'}
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardBody>
          </Card>
        )}
      </div>
    </AppLayout>
  );
}
