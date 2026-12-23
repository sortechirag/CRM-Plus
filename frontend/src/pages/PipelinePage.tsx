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
import { Plus, SlidersHorizontal } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppLayout } from '../components/layout/AppLayout';
import { StageManager } from '../components/pipeline/StageManager';
import { Button } from '../components/ui/Button';
import { Modal } from '../components/ui/Modal';
import { Spinner } from '../components/ui/Spinner';
import { TagPill } from '../components/ui/TagSelector';
import { useToast } from '../components/ui/Toast';
import { useLeads, useUpdateStage } from '../hooks/useLeads';
import { useStages } from '../hooks/useStages';
import { useAuth } from '../lib/auth';
import { cn, formatDate, getInitials } from '../lib/utils';
import type { Lead, LeadStage } from '../types';

function LeadCardContent({ lead }: { lead: Lead }) {
  const assignee =
    typeof lead.assignedTo === 'object' && lead.assignedTo
      ? lead.assignedTo.name
      : null;

  return (
    <>
      <div className="font-medium text-[13px] text-[#111827] truncate">
        {lead.name}
      </div>
      <div className="text-xs text-[#6b7280] mt-0.5 tabular">{lead.mobile}</div>
      {lead.company && (
        <div className="text-[11.5px] text-[#6b7280] mt-0.5 truncate">
          {lead.company}
        </div>
      )}
      {lead.tags && lead.tags.length > 0 && (
        <div className="flex items-center gap-1 flex-wrap mt-2">
          {lead.tags.slice(0, 3).map((tag) => (
            <TagPill key={tag._id} tag={tag} />
          ))}
          {lead.tags.length > 3 && (
            <span className="text-[10.5px] text-[#6b7280] font-medium">
              +{lead.tags.length - 3}
            </span>
          )}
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
}: {
  lead: Lead;
  onClick: () => void;
}) {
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
        isDragging && 'opacity-40'
      )}
    >
      <LeadCardContent lead={lead} />
    </div>
  );
}

function KanbanColumn({
  stage,
  leads,
  onCardClick,
}: {
  stage: LeadStage;
  leads: Lead[];
  onCardClick: (id: string) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({
    id: stage._id,
  });

  return (
    <div
      ref={setNodeRef}
      className={cn(
        'w-[272px] shrink-0 bg-[#f3f4f6] rounded-[8px] p-2.5 flex flex-col min-h-[420px] border transition-colors',
        isOver ? 'border-[#2c1f5e] bg-[#f4f2fa]' : 'border-transparent'
      )}
    >
      <div className="flex items-center justify-between px-1.5 pb-2.5">
        <div className="flex items-center gap-2">
          <span
            className="w-2.5 h-2.5 rounded-full shrink-0"
            style={{ backgroundColor: stage.color }}
          />
          <h4 className="text-[13px] font-semibold text-[#374151]">
            {stage.name}
          </h4>
        </div>
        <span className="text-xs font-semibold text-[#6b7280] bg-white border border-[#e5e7eb] rounded-full px-2 py-0.5 tabular">
          {leads.length}
        </span>
      </div>

      <div className="flex flex-col gap-2 flex-1">
        {leads.map((lead) => (
          <DraggableLeadCard
            key={lead._id}
            lead={lead}
            onClick={() => onCardClick(lead._id)}
          />
        ))}
      </div>
    </div>
  );
}

export function PipelinePage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const { data: stages = [], isLoading: stagesLoading } = useStages();
  const { data: leadsRes, isLoading: leadsLoading } = useLeads({ limit: 100 });
  const updateStage = useUpdateStage();

  const [activeLead, setActiveLead] = useState<Lead | null>(null);
  const [manageStagesOpen, setManageStagesOpen] = useState(false);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 6 },
    })
  );

  const activeStages = stages.filter((s) => s.isActive);
  const leads = leadsRes?.data || [];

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
    const lead = leads.find((l) => l._id === leadId);
    if (!lead) return;

    const currentStageId =
      typeof lead.stageId === 'object' ? lead.stageId._id : lead.stageId;
    if (currentStageId === targetStageId) return;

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
      <div className="mb-5">
        <h1 className="text-xl font-semibold text-[#111827] tracking-tight">
          Sales Pipeline
        </h1>
        <p className="text-[13px] text-[#6b7280] mt-0.5">
          Drag and drop lead cards between stages to update their progress
        </p>
      </div>

      {stagesLoading || leadsLoading ? (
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
            {activeStages.map((stage) => {
              const stageLeads = leads.filter((l) => {
                const sid =
                  typeof l.stageId === 'object' ? l.stageId._id : l.stageId;
                return sid === stage._id;
              });
              return (
                <KanbanColumn
                  key={stage._id}
                  stage={stage}
                  leads={stageLeads}
                  onCardClick={(id) => navigate(`/leads/${id}`)}
                />
              );
            })}
          </div>

          <DragOverlay>
            {activeLead ? (
              <div className="w-[252px] bg-white border border-[#2c1f5e] rounded-[8px] p-3 shadow-[0_16px_40px_rgba(16,24,40,0.16)] rotate-1">
                <LeadCardContent lead={activeLead} />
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
    </AppLayout>
  );
}
