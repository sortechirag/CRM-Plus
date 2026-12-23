import {
  DndContext,
  type DragEndEvent,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  SortableContext,
  arrayMove,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  ArrowDown,
  ArrowUp,
  Check,
  GripVertical,
  Pencil,
  Plus,
  X,
} from 'lucide-react';
import { useState } from 'react';
import {
  useCreateStage,
  useReorderStages,
  useStages,
  useUpdateStageConfig,
} from '../../hooks/useStages';
import { cn } from '../../lib/utils';
import type { LeadStage } from '../../types';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { useToast } from '../ui/Toast';

interface SortableStageRowProps {
  stage: LeadStage;
  index: number;
  total: number;
  onMove: (index: number, direction: -1 | 1) => void;
  onUpdate: (id: string, data: { name?: string; color?: string; isActive?: boolean }) => Promise<void>;
}

function SortableStageRow({
  stage,
  index,
  total,
  onMove,
  onUpdate,
}: SortableStageRowProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: stage._id });

  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState(stage.name);
  const [editColor, setEditColor] = useState(stage.color);
  const [saving, setSaving] = useState(false);

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const startEdit = () => {
    setEditName(stage.name);
    setEditColor(stage.color);
    setEditing(true);
  };

  const handleSave = async () => {
    if (!editName.trim()) return;
    setSaving(true);
    try {
      await onUpdate(stage._id, {
        name: editName.trim(),
        color: editColor,
      });
      setEditing(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        'py-2.5 px-2 flex items-center justify-between gap-2 bg-white rounded-[6px]',
        isDragging && 'opacity-60 shadow-md ring-1 ring-[#2c1f5e] z-10 relative'
      )}
    >
      <div className="flex items-center gap-2 min-w-0 flex-1">
        <button
          type="button"
          {...attributes}
          {...listeners}
          aria-label={`Drag ${stage.name}`}
          className="text-[#9ca3af] hover:text-[#4b5563] cursor-grab active:cursor-grabbing p-1 rounded"
        >
          <GripVertical className="w-4 h-4" />
        </button>

        {editing ? (
          <div className="flex items-center gap-2 flex-1 min-w-0">
            <input
              type="color"
              value={editColor}
              onChange={(e) => setEditColor(e.target.value)}
              className="h-7 w-9 rounded border border-[#d1d5db] cursor-pointer p-0.5 bg-white shrink-0"
            />
            <input
              type="text"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleSave();
                } else if (e.key === 'Escape') {
                  setEditing(false);
                }
              }}
              className="h-8 px-2.5 rounded-[6px] border border-[#2c1f5e] text-[13px] text-[#111827] outline-none flex-1 min-w-0"
              autoFocus
            />
          </div>
        ) : (
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className="w-3 h-3 rounded-full shrink-0"
              style={{ backgroundColor: stage.color }}
            />
            <span className="text-[13.5px] font-medium text-[#111827] truncate">
              {stage.name}
            </span>
          </div>
        )}
      </div>

      <div className="flex items-center gap-1 shrink-0">
        {editing ? (
          <>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleSave}
              loading={saving}
              aria-label="Save stage"
              icon={<Check className="w-3.5 h-3.5 text-[#15803d]" />}
            />
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setEditing(false)}
              aria-label="Cancel edit"
              icon={<X className="w-3.5 h-3.5 text-[#6b7280]" />}
            />
          </>
        ) : (
          <>
            <button
              type="button"
              disabled={index === 0}
              onClick={() => onMove(index, -1)}
              aria-label={`Move ${stage.name} up`}
              className="p-1 rounded text-[#6b7280] hover:bg-[#f3f4f6] hover:text-[#111827] disabled:opacity-30 disabled:pointer-events-none cursor-pointer"
            >
              <ArrowUp className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              disabled={index === total - 1}
              onClick={() => onMove(index, 1)}
              aria-label={`Move ${stage.name} down`}
              className="p-1 rounded text-[#6b7280] hover:bg-[#f3f4f6] hover:text-[#111827] disabled:opacity-30 disabled:pointer-events-none cursor-pointer"
            >
              <ArrowDown className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={startEdit}
              aria-label={`Edit ${stage.name}`}
              className="p-1 rounded text-[#6b7280] hover:bg-[#f3f4f6] hover:text-[#111827] cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5" />
            </button>
            <Badge variant={stage.isActive ? 'success' : 'default'}>
              {stage.isActive ? 'Active' : 'Inactive'}
            </Badge>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onUpdate(stage._id, { isActive: !stage.isActive })}
            >
              {stage.isActive ? 'Disable' : 'Enable'}
            </Button>
          </>
        )}
      </div>
    </div>
  );
}

export function StageManager() {
  const { toast } = useToast();
  const { data: stages = [] } = useStages();
  const createStage = useCreateStage();
  const updateStage = useUpdateStageConfig();
  const reorderStages = useReorderStages();

  const [newStageName, setNewStageName] = useState('');
  const [newStageColor, setNewStageColor] = useState('#2c1f5e');

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } })
  );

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

  const handleUpdateStage = async (
    id: string,
    data: { name?: string; color?: string; isActive?: boolean }
  ) => {
    try {
      await updateStage.mutateAsync({ id, ...data });
      toast('Stage updated');
    } catch {
      toast('Failed to update stage', 'error');
    }
  };

  const persistOrder = async (nextStages: LeadStage[]) => {
    try {
      await reorderStages.mutateAsync(nextStages.map((s) => s._id));
      toast('Pipeline stages reordered');
    } catch {
      toast('Failed to reorder stages', 'error');
    }
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = stages.findIndex((s) => s._id === active.id);
    const newIndex = stages.findIndex((s) => s._id === over.id);
    if (oldIndex === -1 || newIndex === -1) return;
    const nextStages = arrayMove(stages, oldIndex, newIndex);
    persistOrder(nextStages);
  };

  const handleMove = (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= stages.length) return;
    const nextStages = arrayMove(stages, index, targetIndex);
    persistOrder(nextStages);
  };

  return (
    <div>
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

      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={handleDragEnd}
      >
        <SortableContext
          items={stages.map((s) => s._id)}
          strategy={verticalListSortingStrategy}
        >
          <div className="divide-y divide-[#f3f4f6]">
            {stages.map((s, idx) => (
              <SortableStageRow
                key={s._id}
                stage={s}
                index={idx}
                total={stages.length}
                onMove={handleMove}
                onUpdate={handleUpdateStage}
              />
            ))}
          </div>
        </SortableContext>
      </DndContext>
    </div>
  );
}
