import { useState } from 'react';
import { AppLayout } from '../components/layout/AppLayout';
import { StageManager } from '../components/pipeline/StageManager';
import { TagManager } from '../components/tags/TagManager';
import { Button } from '../components/ui/Button';
import { Card, CardBody, CardHeader } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { useToast } from '../components/ui/Toast';
import { api } from '../lib/api';
import { useAuth } from '../lib/auth';

export function SettingsPage() {
  const { user, logout } = useAuth();
  const { toast } = useToast();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [pwLoading, setPwLoading] = useState(false);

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
          Manage your account security, tags, and pipeline configuration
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
              subtitle="Drag to rearrange, edit names/colors, or toggle stages"
            />
            <CardBody>
              <StageManager />
            </CardBody>
          </Card>
        )}

        {/* Tags */}
        <Card>
          <CardHeader
            title="Tags"
            subtitle={
              user?.role === 'ADMIN'
                ? 'Add, edit, or delete the tags used on leads'
                : 'Add or edit the tags used on leads'
            }
          />
          <CardBody>
            <TagManager />
          </CardBody>
        </Card>
      </div>
    </AppLayout>
  );
}
