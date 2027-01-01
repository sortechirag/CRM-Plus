import {
  DndContext,
  type DragEndEvent,
  DragOverlay,
  type DragStartEvent,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import { Plus, Search, SlidersHorizontal, Tag as TagIcon } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppLayout } from '../components/layout/AppLayout';
import { BulkActionBar } from '../components/leads/BulkActionBar';
import { LeadTagsModal } from '../components/leads/LeadTagsModal';
import { StageManager } from '../components/pipeline/StageManager';
import { Button } from '../components/ui/Button';
import { Checkbox } from '../components/ui/Checkbox';
import { Input } from '../components/ui/Input';
import { Modal } from '../components/ui/Modal';
import { Select } from '../components/ui/Select';
import { Spinner } from '../components/ui/Spinner';
import { TagPill } from '../components/ui/TagSelector';
import { useToast } from '../components/ui/Toast';
import { useEmployees } from '../hooks/useEmployees';
import {
  type LeadFilters,
  UNTOUCHED_DURATION_OPTIONS,
  useBulkUpdateStage,
  usePipelineColumnLeads,
  useUpdateStage,
} from '../hooks/useLeads';
import { useSelection } from '../hooks/useSelection';
import { useStages } from '../hooks/useStages';
import { useTags } from '../hooks/useTags';
import { useAuth } from '../lib/auth';
import { cn, formatDate, getErrorMessage, getInitials } from '../lib/utils';
import type { Lead, LeadStage } from '../types';

interface CardActions {
  selected: ReadonlySet<string>;
  onSelect: (ids: string[], on: boolean) => void;
  onEditTags: (lead: Lead) => void;
}

function LeadCardContent({
  lead,
  checkbox,
  tagButton,
}: {
  lead: Lead;
  checkbox?: React.ReactNode;
  tagButton?: React.ReactNode;
}) {
  const assignee =
    typeof lead.assignedTo === 'object' && lead.assignedTo
      ? lead.assignedTo.name
      : null;

  return (
    <>
      <div className="flex items-center justify-between gap-2">
        <div className="font-medium text-[13px] text-[#111827] truncate">
          {lead.name}
        </div>
        {checkbox}
      </div>
      <div className="text-xs text-[#6b7280] mt-0.5 tabular">{lead.mobile}</div>
      {lead.company && (
        <div className="text-[11.5px] text-[#6b7280] mt-0.5 truncate">
          {lead.company}
        </div>
      )}
      {((lead.tags && lead.tags.length > 0) || tagButton) && (
        <div className="flex items-center gap-1 flex-wrap mt-2">
          {lead.tags?.slice(0, 3).map((tag) => (
            <TagPill key={tag._id} tag={tag} />
          ))}
          {lead.tags && lead.tags.length > 3 && (
            <span className="text-[10.5px] text-[#6b7280] font-medium">
              +{lead.tags.length - 3}
            </span>
          )}
          {tagButton}
        </div>
      )}
      <div className="flex items-center justify-between gap-2 mt-2.5 pt-2 border-t border-[#f3f4f6]">
        <div className="flex items-center gap-1.5 min-w-0">
          {assignee ? (
            <>
              <span className="w-5 h-5 rounded-full bg-[#e8e4f4] text-[#2c1f5e] text-[9px] font-semibold inline-flex items-center justify-center shrink-0">
                {getInitials(assignee)}
              </span>
              <span className="text-[11.5px] text-[#4b5563] truncate">
                {assignee}
              </span>
            </>
          ) : (
            <span className="text-[11.5px] text-[#9ca3af]">Unassigned</span>
          )}
        </div>
        <span className="text-[11px] text-[#9ca3af] tabular shrink-0">
          {formatDate(lead.updatedAt)}
        </span>
      </div>
    </>
  );
}

function DraggableLeadCard({
  lead,
  onClick,
  selected,
  onSelect,
  onEditTags,
}: {
  lead: Lead;
  onClick: () => void;
} & CardActions) {
  const isSelected = selected.has(lead._id);
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: lead._id,
    data: { lead },
  });

  return (
    <div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      onClick={onClick}
      className={cn(
        'bg-white border border-[#e5e7eb] rounded-[8px] p-3 shadow-[0_1px_2px_rgba(16,24,40,0.05)] cursor-grab active:cursor-grabbing hover:border-[#cfc7e8] transition-colors',
        isSelected && 'border-[#2c1f5e] bg-[#faf9fd]',
        isDragging && 'opacity-40'
      )}
    >
      <LeadCardContent
        lead={lead}
        checkbox={
          <Checkbox
            label={`Select ${lead.name}`}
            checked={isSelected}
            onChange={(on) => onSelect([lead._id], on)}
          />
        }
        tagButton={
          <button
            type="button"
            aria-label={`Add tag to ${lead.name}`}
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              onEditTags(lead);
            }}
            className="inline-flex items-center gap-1 h-[22px] px-2 rounded-full text-[11.5px] font-medium text-[#4b5563] bg-[#f3f4f6] hover:bg-[#e5e7eb] hover:text-[#111827] transition-colors cursor-pointer"
          >
            <TagIcon className="w-3 h-3" />
            Add tag
          </button>
        }
      />
    </div>
  );
}

function KanbanColumn({
  stage,
  filters,
  onCardClick,
  ...cardActions
}: {
  stage: LeadStage;
  filters: Omit<LeadFilters, 'page' | 'limit' | 'stageId'>;
  onCardClick: (id: string) => void;
} & CardActions) {
  const { setNodeRef, isOver } = useDroppable({
    id: stage._id,
  });

  const {
    data,
    isLoading,
    hasNextPage,
    isFetchingNextPage,
    fetchNextPage,
  } = usePipelineColumnLeads(stage._id, filters);

  const leads = data?.pages.flatMap((p) => p.data) || [];
  const leadIds = leads.map((l) => l._id);
  const selectedCount = leadIds.filter((id) => cardActions.selected.has(id)).length;
  const totalCount = data?.pages[0]?.pagination?.total ?? leads.length;

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    if (!hasNextPage || isFetchingNextPage) return;
    const el = e.currentTarget;
    if (el.scrollHeight - el.scrollTop - el.clientHeight < 80) {
      fetchNextPage();
    }
  };

  return (
    <div
      ref={setNodeRef}
      className={cn(
        'w-[272px] shrink-0 bg-[#f3f4f6] rounded-[8px] p-2.5 flex flex-col border transition-colors',
        isOver ? 'border-[#2c1f5e] bg-[#f4f2fa]' : 'border-transparent'
      )}
    >
      <div className="flex items-center justify-between px-1.5 pb-2.5">
        <div className="flex items-center gap-2">
          {leads.length > 0 && (
            <Checkbox
              label={`Select all loaded leads in ${stage.name}`}
              checked={selectedCount === leads.length}
              indeterminate={selectedCount > 0}
              onChange={(on) => cardActions.onSelect(leadIds, on)}
            />
          )}
          <span
            className="w-2.5 h-2.5 rounded-full shrink-0"
            style={{ backgroundColor: stage.color }}
          />
          <h4 className="text-[13px] font-semibold text-[#374151]">
            {stage.name}
          </h4>
        </div>
        <span className="text-xs font-semibold text-[#6b7280] bg-white border border-[#e5e7eb] rounded-full px-2 py-0.5 tabular">
          {isLoading ? '–' : totalCount}
        </span>
      </div>

      <div
        onScroll={handleScroll}
        className="flex flex-col gap-2 flex-1 max-h-[calc(100vh-290px)] min-h-[340px] overflow-y-auto pr-0.5"
      >
        {isLoading ? (
          <div className="py-10 flex justify-center">
            <Spinner size="sm" />
          </div>
        ) : leads.length === 0 ? (
          <div className="py-10 text-center text-xs text-[#9ca3af]">
            No leads
          </div>
        ) : (
          <>
            {leads.map((lead) => (
              <DraggableLeadCard
                key={lead._id}
                lead={lead}
                onClick={() => onCardClick(lead._id)}
                {...cardActions}
              />
            ))}
            {isFetchingNextPage && (
              <div className="py-2 flex justify-center">
                <Spinner size="sm" />
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export function PipelinePage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const { data: stages = [], isLoading: stagesLoading } = useStages();
  const { data: tags = [] } = useTags();
  const { data: employees = [] } = useEmployees();
  const updateStage = useUpdateStage();
  const bulkUpdateStage = useBulkUpdateStage();

  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [tagId, setTagId] = useState('');
  const [assignedTo, setAssignedTo] = useState('');
  const [untouched, setUntouched] = useState('');
  const [activeLead, setActiveLead] = useState<Lead | null>(null);
  const [tagModalLead, setTagModalLead] = useState<Lead | null>(null);
  const [manageStagesOpen, setManageStagesOpen] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(search);
    }, 300);
    return () => clearTimeout(t);
  }, [search]);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 6 },
    })
  );

  const activeStages = stages.filter((s) => s.isActive);
  const canFilterAssignee = user?.role === 'ADMIN' || user?.leadAccess === 'ALL';

  const columnFilters: Omit<LeadFilters, 'page' | 'limit' | 'stageId'> = {
    search: debouncedSearch || undefined,
    tagId: tagId || undefined,
    assignedTo: assignedTo || undefined,
    untouched: untouched || undefined,
  };

  const { selected, setMany, clear } = useSelection(JSON.stringify(columnFilters));

  const moveSelected = async (stageId: string) => {
    try {
      const { updated } = await bulkUpdateStage.mutateAsync({
        leadIds: [...selected],
        stageId,
      });
      const stageName = activeStages.find((s) => s._id === stageId)?.name || 'new stage';
      toast(`Moved ${updated} lead${updated === 1 ? '' : 's'} to ${stageName}`);
      clear();
    } catch (err: unknown) {
      toast(getErrorMessage(err, 'Failed to move leads'), 'error');
    }
  };

  const handleDragStart = (event: DragStartEvent) => {
    const lead = event.active.data.current?.lead as Lead | undefined;
    if (lead) setActiveLead(lead);
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    setActiveLead(null);
    const { active, over } = event;
    if (!over) return;

    const leadId = String(active.id);
    const targetStageId = String(over.id);
    const lead = active.data.current?.lead as Lead | undefined;
    if (!lead) return;

    const currentStageId =
      typeof lead.stageId === 'object' ? lead.stageId._id : lead.stageId;
    if (currentStageId === targetStageId) return;

    // Dragging a selected card moves the whole selection
    if (selected.size > 1 && selected.has(leadId)) {
      await moveSelected(targetStageId);
      return;
    }

    try {
      await updateStage.mutateAsync({ id: leadId, stageId: targetStageId });
      const targetStage = activeStages.find((s) => s._id === targetStageId);
      toast(`Moved ${lead.name} to ${targetStage?.name || 'new stage'}`);
    } catch {
      toast('Failed to update stage', 'error');
    }
  };

  return (
    <AppLayout
      crumbs={['Pipeline']}
      actions={
        <div className="flex items-center gap-2">
          {user?.role === 'ADMIN' && (
            <Button
              variant="secondary"
              icon={<SlidersHorizontal className="w-4 h-4" />}
              onClick={() => setManageStagesOpen(true)}
            >
              Manage Stages
            </Button>
          )}
          <Button
            icon={<Plus className="w-4 h-4" />}
            onClick={() => navigate('/leads?new=1')}
          >
            New Lead
          </Button>
        </div>
      }
    >
      <div className="mb-4">
        <h1 className="text-xl font-semibold text-[#111827] tracking-tight">
          Sales Pipeline
        </h1>
        <p className="text-[13px] text-[#6b7280] mt-0.5">
          Drag lead cards between stages, or select several to move or update them together
        </p>
      </div>

      {/* Search & Filter Toolbar */}
      <div className="mb-4 bg-white border border-[#e5e7eb] rounded-[8px] px-4 py-3 flex items-center gap-2.5 flex-wrap">
        <div className="w-full sm:w-64">
          <Input
            placeholder="Search name, mobile, email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            icon={<Search className="w-3.5 h-3.5" />}
          />
        </div>

        <div className="w-40">
          <Select value={tagId} onChange={(e) => setTagId(e.target.value)}>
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
              onChange={(e) => setAssignedTo(e.target.value)}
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
            onChange={(e) => setUntouched(e.target.value)}
          >
            {UNTOUCHED_DURATION_OPTIONS.map((opt) => (
              <option key={opt.value || 'all'} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </Select>
        </div>

        {(search || tagId || assignedTo || untouched) && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setSearch('');
              setTagId('');
              setAssignedTo('');
              setUntouched('');
            }}
          >
            Clear filters
          </Button>
        )}
      </div>

      {stagesLoading ? (
        <div className="py-16 flex justify-center">
          <Spinner size="lg" />
        </div>
      ) : (
        <DndContext
          sensors={sensors}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
        >
          <div className="flex gap-3 overflow-x-auto pb-4">
            {activeStages.map((stage) => (
              <KanbanColumn
                key={stage._id}
                stage={stage}
                filters={columnFilters}
                onCardClick={(id) => navigate(`/leads/${id}`)}
                selected={selected}
                onSelect={setMany}
                onEditTags={setTagModalLead}
              />
            ))}
          </div>

          <DragOverlay>
            {activeLead ? (
              <div className="relative w-[252px] bg-white border border-[#2c1f5e] rounded-[8px] p-3 shadow-[0_16px_40px_rgba(16,24,40,0.16)] rotate-1">
                <LeadCardContent lead={activeLead} />
                {selected.size > 1 && selected.has(activeLead._id) && (
                  <span className="absolute -top-2.5 -right-2.5 min-w-6 h-6 px-1.5 rounded-full bg-[#2c1f5e] text-white text-xs font-semibold inline-flex items-center justify-center tabular">
                    {selected.size}
                  </span>
                )}
              </div>
            ) : null}
          </DragOverlay>
        </DndContext>
      )}

      <Modal
        open={manageStagesOpen}
        onClose={() => setManageStagesOpen(false)}
        title="Manage Pipeline Stages"
        subtitle="Drag to rearrange, edit names/colors, or toggle stages"
        footer={
          <Button variant="secondary" onClick={() => setManageStagesOpen(false)}>
            Done
          </Button>
        }
      >
        <StageManager />
      </Modal>

      {tagModalLead && (
        <LeadTagsModal
          key={tagModalLead._id}
          lead={tagModalLead}
          onClose={() => setTagModalLead(null)}
        />
      )}

      <BulkActionBar
        leadIds={[...selected]}
        onClear={clear}
        stages={activeStages}
        onMove={moveSelected}
        moving={bulkUpdateStage.isPending}
      />
    </AppLayout>
  );
}
