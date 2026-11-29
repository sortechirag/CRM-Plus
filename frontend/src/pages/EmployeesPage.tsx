import { zodResolver } from '@hookform/resolvers/zod';
import { KeyRound, UserPlus } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { AppLayout } from '../components/layout/AppLayout';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card, CardBody } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { Modal } from '../components/ui/Modal';
import { Select } from '../components/ui/Select';
import { Spinner } from '../components/ui/Spinner';
import { useToast } from '../components/ui/Toast';
import {
  useCreateEmployee,
  useEmployees,
  useResetEmployeePassword,
  useUpdateEmployee,
  useUpdateEmployeeAccess,
} from '../hooks/useEmployees';
import { formatDate, getInitials } from '../lib/utils';
import type { Employee } from '../types';

const createEmployeeSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Valid email required'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  role: z.enum(['ADMIN', 'EMPLOYEE']),
  leadAccess: z.enum(['SELF', 'ALL']),
});

type CreateEmployeeForm = z.infer<typeof createEmployeeSchema>;

export function EmployeesPage() {
  const { toast } = useToast();
  const { data: employees = [], isLoading } = useEmployees();
  const createEmployee = useCreateEmployee();
  const updateEmployee = useUpdateEmployee();
  const updateAccess = useUpdateEmployeeAccess();
  const resetPassword = useResetEmployeePassword();

  const [createOpen, setCreateOpen] = useState(false);
  const [resetTarget, setResetTarget] = useState<Employee | null>(null);
  const [newPassword, setNewPassword] = useState('');

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreateEmployeeForm>({
    resolver: zodResolver(createEmployeeSchema),
    defaultValues: { role: 'EMPLOYEE', leadAccess: 'SELF' },
  });

  const onCreateSubmit = async (values: CreateEmployeeForm) => {
    try {
      await createEmployee.mutateAsync(values);
      toast('Employee created');
      reset();
      setCreateOpen(false);
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || 'Failed to create employee';
      toast(msg, 'error');
    }
  };

  const toggleActive = async (emp: Employee) => {
    try {
      await updateEmployee.mutateAsync({ id: emp._id, isActive: !emp.isActive });
      toast(emp.isActive ? `${emp.name} deactivated` : `${emp.name} activated`);
    } catch {
      toast('Failed to update status', 'error');
    }
  };

  const toggleAccess = async (emp: Employee) => {
    const next = emp.leadAccess === 'SELF' ? 'ALL' : 'SELF';
    try {
      await updateAccess.mutateAsync({ id: emp._id, leadAccess: next });
      toast(`Updated ${emp.name} visibility to ${next}`);
    } catch {
      toast('Failed to update access', 'error');
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTarget || newPassword.length < 8) return;
    try {
      await resetPassword.mutateAsync({
        id: resetTarget._id,
        password: newPassword,
      });
      toast(`Password reset for ${resetTarget.name}`);
      setResetTarget(null);
      setNewPassword('');
    } catch {
      toast('Failed to reset password', 'error');
    }
  };

  return (
    <AppLayout
      crumbs={['Employees']}
      actions={
        <Button
          icon={<UserPlus className="w-4 h-4" />}
          onClick={() => setCreateOpen(true)}
        >
          Add Employee
        </Button>
      }
    >
      <div className="mb-5">
        <h1 className="text-xl font-semibold text-[#111827] tracking-tight">
          Employees & Access
        </h1>
        <p className="text-[13px] text-[#6b7280] mt-0.5">
          Manage employee accounts, SELF / ALL lead visibility, and account status
        </p>
      </div>

      <Card>
        <CardBody flush>
          {isLoading ? (
            <div className="py-12 flex justify-center">
              <Spinner />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#e5e7eb] text-[12px] font-medium text-[#6b7280] bg-[#fcfcfd]">
                    <th className="py-2.5 px-4">Employee</th>
                    <th className="py-2.5 px-4">Role</th>
                    <th className="py-2.5 px-4">Lead Visibility</th>
                    <th className="py-2.5 px-4">Status</th>
                    <th className="py-2.5 px-4">Joined</th>
                    <th className="py-2.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#f3f4f6] text-[13px]">
                  {employees.map((emp) => (
                    <tr key={emp._id} className="hover:bg-[#f9fafb]">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2.5">
                          <span className="w-8 h-8 rounded-full bg-[#e8e4f4] text-[#2c1f5e] text-xs font-semibold inline-flex items-center justify-center shrink-0">
                            {getInitials(emp.name)}
                          </span>
                          <div>
                            <div className="font-medium text-[#111827]">{emp.name}</div>
                            <div className="text-xs text-[#6b7280]">{emp.email}</div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <Badge variant={emp.role === 'ADMIN' ? 'brand' : 'default'}>
                          {emp.role}
                        </Badge>
                      </td>
                      <td className="py-3 px-4">
                        {emp.role === 'ADMIN' ? (
                          <Badge variant="brand">ALL (Admin)</Badge>
                        ) : (
                          <button
                            type="button"
                            onClick={() => toggleAccess(emp)}
                            title="Click to toggle SELF / ALL"
                            className="cursor-pointer"
                          >
                            <Badge variant={emp.leadAccess === 'ALL' ? 'accent' : 'default'}>
                              {emp.leadAccess}
                            </Badge>
                          </button>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <Badge variant={emp.isActive ? 'success' : 'danger'} dot>
                          {emp.isActive ? 'Active' : 'Inactive'}
                        </Badge>
                      </td>
                      <td className="py-3 px-4 text-xs text-[#6b7280] tabular">
                        {formatDate(emp.createdAt)}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Button
                            variant="secondary"
                            size="sm"
                            icon={<KeyRound className="w-3.5 h-3.5" />}
                            onClick={() => setResetTarget(emp)}
                          >
                            Reset Password
                          </Button>
                          <Button
                            variant={emp.isActive ? 'ghost' : 'secondary'}
                            size="sm"
                            onClick={() => toggleActive(emp)}
                          >
                            {emp.isActive ? 'Deactivate' : 'Activate'}
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardBody>
      </Card>

      {/* Create Employee Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Add Employee"
        subtitle="Create a new CRM user account"
        footer={
          <>
            <Button variant="secondary" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="create-emp-form" loading={isSubmitting}>
              Create Account
            </Button>
          </>
        }
      >
        <form
          id="create-emp-form"
          onSubmit={handleSubmit(onCreateSubmit)}
          className="grid grid-cols-1 sm:grid-cols-2 gap-3.5"
        >
          <Input
            label="Full Name"
            requiredMark
            error={errors.name?.message}
            {...register('name')}
          />
          <Input
            label="Email"
            type="email"
            requiredMark
            error={errors.email?.message}
            {...register('email')}
          />
          <div className="sm:col-span-2">
            <Input
              label="Initial Password"
              type="password"
              requiredMark
              placeholder="Minimum 8 characters"
              error={errors.password?.message}
              {...register('password')}
            />
          </div>
          <Select label="Role" {...register('role')}>
            <option value="EMPLOYEE">Employee</option>
            <option value="ADMIN">Admin</option>
          </Select>
          <Select label="Lead Visibility" {...register('leadAccess')}>
            <option value="SELF">SELF (Assigned leads only)</option>
            <option value="ALL">ALL (View all CRM leads)</option>
          </Select>
        </form>
      </Modal>

      {/* Reset Password Modal */}
      <Modal
        open={Boolean(resetTarget)}
        onClose={() => {
          setResetTarget(null);
          setNewPassword('');
        }}
        title="Reset Password"
        subtitle={resetTarget ? `Set a new password for ${resetTarget.name}` : ''}
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setResetTarget(null)}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="reset-pw-form"
              loading={resetPassword.isPending}
              disabled={newPassword.length < 8}
            >
              Reset Password
            </Button>
          </>
        }
      >
        <form id="reset-pw-form" onSubmit={handleResetPassword}>
          <Input
            label="New Password"
            type="password"
            requiredMark
            placeholder="Minimum 8 characters"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
          />
        </form>
      </Modal>
    </AppLayout>
  );
}
