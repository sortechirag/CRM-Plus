import { zodResolver } from '@hookform/resolvers/zod';
import { ChevronLeft, ChevronRight, Plus, Search, Tag as TagIcon, Users } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { z } from 'zod';
import { AppLayout } from '../components/layout/AppLayout';
import { BulkActionBar } from '../components/leads/BulkActionBar';
import { LeadTagsModal } from '../components/leads/LeadTagsModal';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card, CardBody } from '../components/ui/Card';
import { Checkbox } from '../components/ui/Checkbox';
import { EmptyState } from '../components/ui/EmptyState';
import { Input } from '../components/ui/Input';
import { Modal } from '../components/ui/Modal';
import { Select } from '../components/ui/Select';
import { Spinner } from '../components/ui/Spinner';
import { TagPill, TagSelector } from '../components/ui/TagSelector';
import { useToast } from '../components/ui/Toast';
import { useEmployees } from '../hooks/useEmployees';
import {
  UNTOUCHED_DURATION_OPTIONS,
  useCreateLead,
  useLeads,
} from '../hooks/useLeads';
import { useSelection } from '../hooks/useSelection';
import { useStages } from '../hooks/useStages';
import { useTags } from '../hooks/useTags';
import { useAuth } from '../lib/auth';
import { cn, formatDate } from '../lib/utils';
import type { Lead, LeadStage } from '../types';

const createLeadSchema = z.object({
  name: z.string().trim().min(1, 'Name is required'),
  mobile: z.string().trim().min(10, 'Mobile number must be at least 10 digits'),
  email: z.string().email('Invalid email').optional().or(z.literal('')),
  company: z.string().trim().optional(),
  source: z.string().trim().optional(),
  stageId: z.string().optional(),
  assignedTo: z.string().optional(),
});

type CreateLeadForm = z.infer<typeof createLeadSchema>;

export function LeadsPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  // Page and filters live in the URL so they survive refresh and back navigation
  const page = Math.max(1, Math.floor(Number(searchParams.get('page'))) || 1);
  const urlSearch = searchParams.get('search') || '';
  const stageId = searchParams.get('stageId') || '';
  const tagId = searchParams.get('tagId') || '';
  const assignedTo = searchParams.get('assignedTo') || '';
  const untouched = searchParams.get('untouched') || '';

  // The input updates instantly; the URL follows once typing pauses
  const [search, setSearch] = useState(urlSearch);
  const [lastUrlSearch, setLastUrlSearch] = useState(urlSearch);
  if (lastUrlSearch !== urlSearch) {
    setLastUrlSearch(urlSearch);
    setSearch(urlSearch);
  }

  const setPage = useCallback(
    (next: number, replace = false) =>
      setSearchParams(
        (prev) => {
          const params = new URLSearchParams(prev);
          if (next > 1) params.set('page', String(next));
          else params.delete('page');
          return params;
        },
        { replace }
      ),
    [setSearchParams]
  );

  const setFilter = useCallback(
    (key: 'search' | 'stageId' | 'tagId' | 'assignedTo' | 'untouched', value: string) =>
      setSearchParams(
        (prev) => {
          const params = new URLSearchParams(prev);
          if (value) params.set(key, value);
          else params.delete(key);
          params.delete('page');
          return params;
        },
        { replace: true }
      ),
    [setSearchParams]
  );

  const [createOpen, setCreateOpen] = useState(searchParams.get('new') === '1');
  const [selectedTagIds, setSelectedTagIds] = useState<string[]>([]);
  const [tagModalLead, setTagModalLead] = useState<Lead | null>(null);

  useEffect(() => {
    if (search === urlSearch) return;
    const t = setTimeout(() => setFilter('search', search), 300);
    return () => clearTimeout(t);
  }, [search, urlSearch, setFilter]);

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      setCreateOpen(true);
      searchParams.delete('new');
      setSearchParams(searchParams, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const { data: leadsRes, isLoading } = useLeads({
    page,
    limit: 20,
    search: urlSearch || undefined,
    stageId: stageId || undefined,
    tagId: tagId || undefined,
    assignedTo: assignedTo || undefined,
    untouched: untouched || undefined,
  });

  // Selection carries across pages but not across filter changes
  const { selected, setMany, clear } = useSelection(
    JSON.stringify([urlSearch, stageId, tagId, assignedTo, untouched])
  );

  const { data: stages = [] } = useStages();
  const { data: tags = [] } = useTags();
  const { data: employees = [] } = useEmployees();
  const createLead = useCreateLead();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreateLeadForm>({
    resolver: zodResolver(createLeadSchema),
  });

  const onCreateSubmit = async (values: CreateLeadForm) => {
    try {
      await createLead.mutateAsync({
        name: values.name,
        mobile: values.mobile,
        email: values.email || undefined,
        company: values.company || undefined,
        source: values.source || undefined,
        stageId: values.stageId || undefined,
        tags: selectedTagIds.length > 0 ? selectedTagIds : undefined,
        assignedTo: values.assignedTo || undefined,
      });
      toast('Lead created successfully');
      reset();
      setSelectedTagIds([]);
      setCreateOpen(false);
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || 'Failed to create lead';
      toast(msg, 'error');
    }
  };

  const leads = leadsRes?.data || [];
  const pagination = leadsRes?.pagination;
  const totalPages = pagination?.totalPages;

  // A saved URL can point past the last page once leads are moved or deleted
  useEffect(() => {
    if (totalPages && page > totalPages) setPage(totalPages, true);
  }, [page, totalPages, setPage]);

  const pageIds = leads.map((l) => l._id);
  const selectedOnPage = pageIds.filter((id) => selected.has(id)).length;
  const canFilterAssignee = user?.role === 'ADMIN' || user?.leadAccess === 'ALL';

  return (
    <AppLayout
      crumbs={['Leads']}
      actions={
        <Button icon={<Plus className="w-4 h-4" />} onClick={() => setCreateOpen(true)}>
          New Lead
        </Button>
      }
    >
      <div className="flex items-end justify-between gap-4 flex-wrap mb-5">
        <div>
          <h1 className="text-xl font-semibold text-[#111827] tracking-tight">Leads</h1>
          <p className="text-[13px] text-[#6b7280] mt-0.5">
            Search, filter, and manage your sales leads
          </p>
        </div>
      </div>

      <Card>
        {/* Filter Toolbar */}
        <div className="px-4 py-3 border-b border-[#e5e7eb] flex items-center gap-2.5 flex-wrap">
          <div className="w-full sm:w-64">
            <Input
              placeholder="Search name, mobile, email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              icon={<Search className="w-3.5 h-3.5" />}
            />
          </div>

          <div className="w-44">
            <Select
              value={stageId}
              onChange={(e) => setFilter('stageId', e.target.value)}
            >
              <option value="">All stages</option>
              {stages
                .filter((s) => s.isActive)
                .map((s) => (
                  <option key={s._id} value={s._id}>
                    {s.name}
                  </option>
                ))}
            </Select>
          </div>

          <div className="w-40">
            <Select
              value={tagId}
              onChange={(e) => setFilter('tagId', e.target.value)}
            >
              <option value="">All tags</option>
              {tags.map((t) => (
                <option key={t._id} value={t._id}>
                  {t.name}
                </option>
              ))}
            </Select>
          </div>

          {canFilterAssignee && (
            <div className="w-48">
              <Select
                value={assignedTo}
                onChange={(e) => setFilter('assignedTo', e.target.value)}
              >
                <option value="">All employees</option>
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

          <div className="w-40">
            <Select
              value={untouched}
              onChange={(e) => setFilter('untouched', e.target.value)}
            >
              {UNTOUCHED_DURATION_OPTIONS.map((opt) => (
                <option key={opt.value || 'all'} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </Select>
          </div>

          {(search || stageId || tagId || assignedTo || untouched) && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setSearch('');
                setSearchParams({}, { replace: true });
              }}
            >
              Clear filters
            </Button>
          )}
        </div>

        <CardBody flush>
          {isLoading ? (
            <div className="py-12 flex justify-center">
              <Spinner />
            </div>
          ) : leads.length === 0 ? (
            <EmptyState
              icon={<Users className="w-5 h-5" />}
              title="No leads found"
              description="Try adjusting your search or filters, or create a new lead."
              action={
                <Button size="sm" onClick={() => setCreateOpen(true)}>
                  New Lead
                </Button>
              }
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#e5e7eb] text-[12px] font-medium text-[#6b7280] bg-[#fcfcfd]">
                    <th className="py-2.5 pl-4 w-8">
                      <Checkbox
                        label="Select all leads on this page"
                        checked={selectedOnPage === pageIds.length}
                        indeterminate={selectedOnPage > 0}
                        onChange={(on) => setMany(pageIds, on)}
                        className="block"
                      />
                    </th>
                    <th className="py-2.5 px-4">Name</th>
                    <th className="py-2.5 px-4">Mobile</th>
                    <th className="py-2.5 px-4">Email</th>
                    <th className="py-2.5 px-4">Stage</th>
                    <th className="py-2.5 px-4">Tags</th>
                    <th className="py-2.5 px-4">Assigned To</th>
                    <th className="py-2.5 px-4">Source</th>
                    <th className="py-2.5 px-4 text-right">Created</th>
                    <th className="py-2.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#f3f4f6] text-[13px]">
                  {leads.map((lead) => {
                    const stage =
                      typeof lead.stageId === 'object'
                        ? (lead.stageId as LeadStage)
                        : null;
                    const assignee =
                      typeof lead.assignedTo === 'object' && lead.assignedTo
                        ? lead.assignedTo.name
                        : 'Unassigned';

                    return (
                      <tr
                        key={lead._id}
                        onClick={() => navigate(`/leads/${lead._id}`)}
                        className={cn(
                          'cursor-pointer transition-colors',
                          selected.has(lead._id) ? 'bg-[#f4f2fa]' : 'hover:bg-[#f9fafb]'
                        )}
                      >
                        <td className="py-3 pl-4" onClick={(e) => e.stopPropagation()}>
                          <Checkbox
                            label={`Select ${lead.name}`}
                            checked={selected.has(lead._id)}
                            onChange={(on) => setMany([lead._id], on)}
                            className="block"
                          />
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-medium text-[#111827]">{lead.name}</div>
                          {lead.company && (
                            <div className="text-xs text-[#6b7280]">{lead.company}</div>
                          )}
                        </td>
                        <td className="py-3 px-4 tabular text-[#374151]">{lead.mobile}</td>
                        <td className="py-3 px-4 text-[#4b5563]">{lead.email || '—'}</td>
                        <td className="py-3 px-4">
                          {stage && (
                            <Badge dot style={{ borderColor: stage.color, color: stage.color }}>
                              {stage.name}
                            </Badge>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          {lead.tags && lead.tags.length > 0 ? (
                            <div className="flex items-center gap-1 flex-wrap max-w-[200px]">
                              {lead.tags.slice(0, 3).map((tag) => (
                                <TagPill key={tag._id} tag={tag} />
                              ))}
                              {lead.tags.length > 3 && (
                                <span className="text-[11px] text-[#6b7280] font-medium">
                                  +{lead.tags.length - 3}
                                </span>
                              )}
                            </div>
                          ) : (
                            <span className="text-[#9ca3af]">—</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-[#4b5563]">{assignee}</td>
                        <td className="py-3 px-4 text-[#6b7280]">{lead.source || '—'}</td>
                        <td className="py-3 px-4 text-right text-xs text-[#6b7280] tabular">
                          {formatDate(lead.createdAt)}
                        </td>
                        <td
                          className="py-3 px-4 text-right"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => setTagModalLead(lead)}
                            icon={<TagIcon className="w-3.5 h-3.5" />}
                            title="Attach tags"
                          >
                            Tag
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {pagination && pagination.totalPages > 1 && (
            <div className="px-4 py-3 border-t border-[#e5e7eb] flex items-center justify-between text-[12.5px] text-[#6b7280]">
              <span>
                Page <strong className="text-[#111827]">{pagination.page}</strong> of{' '}
                <strong className="text-[#111827]">{pagination.totalPages}</strong> (
                {pagination.total} leads)
              </span>
              <div className="flex items-center gap-1.5">
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage(page - 1)}
                  icon={<ChevronLeft className="w-3.5 h-3.5" />}
                >
                  Prev
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={page >= pagination.totalPages}
                  onClick={() => setPage(page + 1)}
                >
                  Next <ChevronRight className="w-3.5 h-3.5" />
                </Button>
              </div>
            </div>
          )}
        </CardBody>
      </Card>

      {/* Create Lead Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="New Lead"
        subtitle="Add a lead to the CRM pipeline"
        footer={
          <>
            <Button variant="secondary" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="create-lead-form" loading={isSubmitting}>
              Create Lead
            </Button>
          </>
        }
      >
        <form
          id="create-lead-form"
          onSubmit={handleSubmit(onCreateSubmit)}
          className="grid grid-cols-1 sm:grid-cols-2 gap-3.5"
        >
          <Input
            label="Full Name"
            requiredMark
            placeholder="Rahul Sharma"
            error={errors.name?.message}
            {...register('name')}
          />
          <Input
            label="Mobile Number"
            requiredMark
            placeholder="9876543210"
            error={errors.mobile?.message}
            {...register('mobile')}
          />
          <Input
            label="Email"
            type="email"
            placeholder="rahul@example.com"
            error={errors.email?.message}
            {...register('email')}
          />
          <Input
            label="Company"
            placeholder="Optional"
            {...register('company')}
          />
          <Input
            label="Lead Source"
            placeholder="e.g. Website, Referral, Walk-in"
            {...register('source')}
          />
          <Select label="Stage" {...register('stageId')}>
            <option value="">Default (First Stage)</option>
            {stages
              .filter((s) => s.isActive)
              .map((s) => (
                <option key={s._id} value={s._id}>
                  {s.name}
                </option>
              ))}
          </Select>

          {user?.role === 'ADMIN' && (
            <div className="sm:col-span-2">
              <Select label="Assign To" {...register('assignedTo')}>
                <option value="">Unassigned</option>
                {employees
                  .filter((e) => e.isActive)
                  .map((e) => (
                    <option key={e._id} value={e._id}>
                      {e.name} ({e.role})
                    </option>
                  ))}
              </Select>
            </div>
          )}

          <div className="sm:col-span-2">
            <TagSelector
              label="Tags"
              selectedIds={selectedTagIds}
              onChange={setSelectedTagIds}
            />
          </div>
        </form>
      </Modal>

      {tagModalLead && (
        <LeadTagsModal
          key={tagModalLead._id}
          lead={tagModalLead}
          onClose={() => setTagModalLead(null)}
        />
      )}

      <BulkActionBar leadIds={[...selected]} onClear={clear} />
    </AppLayout>
  );
}
