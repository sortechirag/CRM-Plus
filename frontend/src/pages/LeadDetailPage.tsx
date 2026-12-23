import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, Check, Send, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { z } from 'zod';
import { AppLayout } from '../components/layout/AppLayout';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card, CardBody, CardHeader } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';
import { Input } from '../components/ui/Input';
import { Select } from '../components/ui/Select';
import { Spinner } from '../components/ui/Spinner';
import { TagSelector } from '../components/ui/TagSelector';
import { useToast } from '../components/ui/Toast';
import { useEmployees } from '../hooks/useEmployees';
import {
  useAddNote,
  useAssignLead,
  useDeleteLead,
  useLead,
  useLeadActivities,
  useLeadNotes,
  useUpdateLead,
  useUpdateStage,
} from '../hooks/useLeads';
import { useStages } from '../hooks/useStages';
import { useAuth } from '../lib/auth';
import { cn, formatDateTime, getInitials } from '../lib/utils';
import type { Activity, LeadStage } from '../types';

const editLeadSchema = z.object({
  name: z.string().trim().min(1, 'Name is required'),
  mobile: z.string().trim().min(10, 'Mobile number must be at least 10 digits'),
  email: z.string().email('Invalid email').optional().or(z.literal('')),
  company: z.string().trim().optional(),
  source: z.string().trim().optional(),
});

type EditLeadForm = z.infer<typeof editLeadSchema>;

function describeActivity(a: Activity): string {
  const actor = a.actorId?.name || 'System';
  switch (a.action) {
    case 'LEAD_CREATED':
      return `${actor} created this lead`;
    case 'LEAD_UPDATED':
      return `${actor} updated lead details`;
    case 'LEAD_ASSIGNED':
      return `${actor} assigned lead to ${(a.newValue?.name as string) || 'Unassigned'}`;
    case 'STAGE_CHANGED':
      return `${actor} changed stage: ${(a.oldValue?.stageName as string) || '?'} → ${(a.newValue?.stageName as string) || '?'}`;
    case 'NOTE_ADDED':
      return `${actor} added a note`;
    case 'LEAD_IMPORTED':
      return `${actor} imported this lead`;
    default:
      return `${actor}: ${a.action}`;
  }
}

export function LeadDetailPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();

  const { data: lead, isLoading } = useLead(id);
  const { data: stages = [] } = useStages();
  const { data: employees = [] } = useEmployees();
  const { data: notes = [] } = useLeadNotes(id);
  const { data: activities = [] } = useLeadActivities(id);

  const updateLead = useUpdateLead(id);
  const updateStage = useUpdateStage();
  const assignLead = useAssignLead();
  const deleteLead = useDeleteLead();
  const addNote = useAddNote(id);

  const [noteContent, setNoteContent] = useState('');

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<EditLeadForm>({
    resolver: zodResolver(editLeadSchema),
  });

  useEffect(() => {
    if (lead) {
      reset({
        name: lead.name,
        mobile: lead.mobile,
        email: lead.email || '',
        company: lead.company || '',
        source: lead.source || '',
      });
    }
  }, [lead, reset]);

  if (isLoading) {
    return (
      <AppLayout crumbs={['Leads', 'Loading...']}>
        <div className="py-20 flex justify-center">
          <Spinner size="lg" />
        </div>
      </AppLayout>
    );
  }

  if (!lead) {
    return (
      <AppLayout crumbs={['Leads', 'Not found']}>
        <Card>
          <EmptyState
            title="Lead not found"
            description="This lead may have been deleted or you do not have access to it."
            action={
              <Button onClick={() => navigate('/leads')}>Back to Leads</Button>
            }
          />
        </Card>
      </AppLayout>
    );
  }

  const currentStage =
    typeof lead.stageId === 'object' ? (lead.stageId as LeadStage) : null;
  const activeStages = stages.filter((s) => s.isActive);
  const currentStageIdx = activeStages.findIndex((s) => s._id === currentStage?._id);
  const currentAssigneeId =
    typeof lead.assignedTo === 'object' && lead.assignedTo
      ? lead.assignedTo._id
      : (lead.assignedTo as string) || '';

  const onSaveDetails = async (values: EditLeadForm) => {
    try {
      await updateLead.mutateAsync(values);
      toast('Lead updated');
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || 'Failed to update lead';
      toast(msg, 'error');
    }
  };

  const handleStageClick = async (stageId: string) => {
    if (stageId === currentStage?._id) return;
    try {
      await updateStage.mutateAsync({ id: lead._id, stageId });
      toast('Stage updated');
    } catch {
      toast('Failed to update stage', 'error');
    }
  };

  const handleAssignChange = async (assignedTo: string) => {
    try {
      await assignLead.mutateAsync({
        id: lead._id,
        assignedTo: assignedTo || null,
      });
      toast('Assignment updated');
    } catch {
      toast('Failed to reassign lead', 'error');
    }
  };

  const handleTagsChange = async (nextTagIds: string[]) => {
    try {
      await updateLead.mutateAsync({ tags: nextTagIds });
      toast('Tags updated');
    } catch {
      toast('Failed to update tags', 'error');
    }
  };

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteContent.trim()) return;
    try {
      await addNote.mutateAsync(noteContent.trim());
      setNoteContent('');
      toast('Note added');
    } catch {
      toast('Failed to add note', 'error');
    }
  };

  const handleDelete = async () => {
    if (!window.confirm(`Delete lead "${lead.name}"? This cannot be undone.`)) return;
    try {
      await deleteLead.mutateAsync(lead._id);
      toast('Lead deleted');
      navigate('/leads');
    } catch {
      toast('Failed to delete lead', 'error');
    }
  };

  return (
    <AppLayout
      crumbs={['Leads', lead.name]}
      actions={
        user?.role === 'ADMIN' ? (
          <Button
            variant="danger"
            size="sm"
            icon={<Trash2 className="w-3.5 h-3.5" />}
            onClick={handleDelete}
            loading={deleteLead.isPending}
          >
            Delete
          </Button>
        ) : undefined
      }
    >
      <Link
        to="/leads"
        className="inline-flex items-center gap-1 text-[12.5px] text-[#6b7280] hover:text-[#2c1f5e] mb-3"
      >
        <ArrowLeft className="w-3.5 h-3.5" /> Back to Leads
      </Link>

      {/* Header & Stage Stepper */}
      <Card className="mb-4">
        <CardBody>
          <div className="flex items-start justify-between gap-4 flex-wrap mb-4">
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="text-xl font-semibold text-[#111827]">{lead.name}</h1>
                {currentStage && (
                  <Badge
                    dot
                    style={{
                      borderColor: currentStage.color,
                      color: currentStage.color,
                    }}
                  >
                    {currentStage.name}
                  </Badge>
                )}
              </div>
              <p className="text-[13px] text-[#6b7280] mt-0.5 tabular">
                {lead.mobile}
                {lead.email ? ` · ${lead.email}` : ''}
                {lead.company ? ` · ${lead.company}` : ''}
              </p>
              <div className="mt-3 max-w-md">
                <TagSelector
                  selectedIds={(lead.tags || []).map((t) => t._id)}
                  onChange={handleTagsChange}
                  disabled={updateLead.isPending}
                />
              </div>
            </div>

            {user?.role === 'ADMIN' && (
              <div className="w-56">
                <Select
                  label="Assigned Employee"
                  value={currentAssigneeId}
                  onChange={(e) => handleAssignChange(e.target.value)}
                >
                  <option value="">Unassigned</option>
                  {employees
                    .filter((e) => e.isActive)
                    .map((e) => (
                      <option key={e._id} value={e._id}>
                        {e.name}
                      </option>
                    ))}
                </Select>
              </div>
            )}
          </div>

          {/* Interactive Stage Stepper */}
          <div className="flex items-center pt-2 overflow-x-auto pb-1">
            {activeStages.map((stage, idx) => {
              const isDone = currentStageIdx > idx;
              const isCurrent = currentStageIdx === idx;
              return (
                <button
                  key={stage._id}
                  type="button"
                  onClick={() => handleStageClick(stage._id)}
                  className="flex-1 min-w-[90px] flex flex-col items-center gap-1.5 relative text-center group cursor-pointer"
                >
                  {idx > 0 && (
                    <span
                      className={cn(
                        'absolute top-[13px] left-[calc(-50%+16px)] right-[calc(50%+16px)] h-[2px]',
                        isDone || isCurrent ? 'bg-[#2c1f5e]' : 'bg-[#e5e7eb]'
                      )}
                    />
                  )}
                  <span
                    className={cn(
                      'w-7 h-7 rounded-full border-2 flex items-center justify-center z-10 text-xs transition-all',
                      isDone
                        ? 'bg-[#2c1f5e] border-[#2c1f5e] text-white'
                        : isCurrent
                        ? 'bg-white border-[#e8590c] text-[#e8590c] shadow-[0_0_0_4px_#fff4ec]'
                        : 'bg-white border-[#d1d5db] text-[#9ca3af] group-hover:border-[#2c1f5e]'
                    )}
                  >
                    {isDone ? <Check className="w-3.5 h-3.5" /> : idx + 1}
                  </span>
                  <span
                    className={cn(
                      'text-xs',
                      isCurrent
                        ? 'font-semibold text-[#111827]'
                        : 'text-[#6b7280] group-hover:text-[#111827]'
                    )}
                  >
                    {stage.name}
                  </span>
                </button>
              );
            })}
          </div>
        </CardBody>
      </Card>

      {/* Two-Column Content */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_1fr] gap-4 items-start">
        {/* Left: Edit Details & Notes */}
        <div className="flex flex-col gap-4">
          <Card>
            <CardHeader title="Lead details" />
            <CardBody>
              <form
                onSubmit={handleSubmit(onSaveDetails)}
                className="grid grid-cols-1 sm:grid-cols-2 gap-3.5"
              >
                <Input
                  label="Full Name"
                  requiredMark
                  error={errors.name?.message}
                  {...register('name')}
                />
                <Input
                  label="Mobile Number"
                  requiredMark
                  error={errors.mobile?.message}
                  {...register('mobile')}
                />
                <Input
                  label="Email"
                  type="email"
                  error={errors.email?.message}
                  {...register('email')}
                />
                <Input label="Company" {...register('company')} />
                <div className="sm:col-span-2">
                  <Input label="Source" {...register('source')} />
                </div>
                <div className="sm:col-span-2 flex justify-end pt-1">
                  <Button
                    type="submit"
                    disabled={!isDirty}
                    loading={isSubmitting}
                  >
                    Save changes
                  </Button>
                </div>
              </form>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title={`Notes (${notes.length})`} />
            <CardBody>
              <form onSubmit={handleAddNote} className="mb-4">
                <textarea
                  value={noteContent}
                  onChange={(e) => setNoteContent(e.target.value)}
                  placeholder="Write a note about this lead..."
                  rows={3}
                  className="w-full px-3 py-2 rounded-[6px] border border-[#d1d5db] text-[13.5px] text-[#111827] bg-white outline-none focus:border-[#2c1f5e] focus:ring-3 focus:ring-[#2c1f5e]/15 resize-y"
                />
                <div className="flex justify-end mt-2">
                  <Button
                    type="submit"
                    size="sm"
                    disabled={!noteContent.trim()}
                    loading={addNote.isPending}
                    icon={<Send className="w-3.5 h-3.5" />}
                  >
                    Add Note
                  </Button>
                </div>
              </form>

              {notes.length === 0 ? (
                <EmptyState
                  title="No notes yet"
                  description="Add the first note for this lead above."
                />
              ) : (
                <div className="divide-y divide-[#f3f4f6]">
                  {notes.map((n) => (
                    <div key={n._id} className="py-3 first:pt-0 last:pb-0">
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <div className="flex items-center gap-2">
                          <span className="w-6 h-6 rounded-full bg-[#e8e4f4] text-[#2c1f5e] text-[10px] font-semibold inline-flex items-center justify-center">
                            {getInitials(n.employeeId?.name)}
                          </span>
                          <span className="text-[13px] font-medium text-[#111827]">
                            {n.employeeId?.name || 'Employee'}
                          </span>
                        </div>
                        <span className="text-[11.5px] text-[#6b7280]">
                          {formatDateTime(n.createdAt)}
                        </span>
                      </div>
                      <p className="text-[13px] text-[#374151] whitespace-pre-wrap pl-8">
                        {n.content}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </CardBody>
          </Card>
        </div>

        {/* Right: Activity Timeline */}
        <Card>
          <CardHeader title="Activity timeline" />
          <CardBody>
            {activities.length === 0 ? (
              <EmptyState title="No activity recorded" />
            ) : (
              <ul className="space-y-4">
                {activities.map((a, idx) => (
                  <li key={a._id} className="relative pl-6 text-[13px]">
                    {idx !== activities.length - 1 && (
                      <span className="absolute left-[6px] top-3 bottom-[-16px] w-px bg-[#e5e7eb]" />
                    )}
                    <span className="absolute left-0 top-1.5 w-[13px] h-[13px] rounded-full bg-white border-2 border-[#cfc7e8]" />
                    <div className="text-[#111827]">{describeActivity(a)}</div>
                    <div className="text-[11.5px] text-[#6b7280] mt-0.5">
                      {formatDateTime(a.createdAt)}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardBody>
        </Card>
      </div>
    </AppLayout>
  );
}
