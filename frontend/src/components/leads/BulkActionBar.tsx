import { ArrowRightLeft, Tag as TagIcon, UserRound, X } from 'lucide-react';
import { useState } from 'react';
import { useEmployees } from '../../hooks/useEmployees';
import { useBulkUpdateLeads } from '../../hooks/useLeads';
import { useAuth } from '../../lib/auth';
import { cn, getErrorMessage } from '../../lib/utils';
import type { LeadStage } from '../../types';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { Select } from '../ui/Select';
import { TagSelector } from '../ui/TagSelector';
import { useToast } from '../ui/Toast';

const UNASSIGNED = 'unassigned';

const plural = (n: number) => `${n} lead${n === 1 ? '' : 's'}`;

interface BulkModalProps {
  leadIds: string[];
  onClose: () => void;
  onDone: () => void;
}

function BulkAssignModal({ leadIds, onClose, onDone }: BulkModalProps) {
  const { toast } = useToast();
  const { data: employees = [] } = useEmployees();
  const bulkUpdate = useBulkUpdateLeads();
  const [assignee, setAssignee] = useState('');

  const handleSave = async () => {
    try {
      const { updated } = await bulkUpdate.mutateAsync({
        leadIds,
        assignedTo: assignee === UNASSIGNED ? null : assignee,
      });
      toast(`Assignee updated on ${plural(updated)}`);
      onDone();
    } catch (err: unknown) {
      toast(getErrorMessage(err, 'Failed to update assignee'), 'error');
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title="Change Assignee"
      subtitle={`Applies to ${plural(leadIds.length)}`}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={!assignee} loading={bulkUpdate.isPending}>
            Update Assignee
          </Button>
        </>
      }
    >
      <Select
        id="bulk-assignee"
        label="Assign To"
        value={assignee}
        onChange={(e) => setAssignee(e.target.value)}
      >
        <option value="" disabled>
          Select an employee
        </option>
        <option value={UNASSIGNED}>Unassigned</option>
        {employees
          .filter((e) => e.isActive)
          .map((e) => (
            <option key={e._id} value={e._id}>
              {e.name} ({e.role})
            </option>
          ))}
      </Select>
    </Modal>
  );
}

function BulkTagsModal({ leadIds, onClose, onDone }: BulkModalProps) {
  const { toast } = useToast();
  const bulkUpdate = useBulkUpdateLeads();
  const [mode, setMode] = useState<'add' | 'remove'>('add');
  const [tagIds, setTagIds] = useState<string[]>([]);

  const handleSave = async () => {
    try {
      const { updated } = await bulkUpdate.mutateAsync({
        leadIds,
        ...(mode === 'add' ? { addTags: tagIds } : { removeTags: tagIds }),
      });
      toast(
        mode === 'add'
          ? `Tags added to ${plural(updated)}`
          : `Tags removed from ${plural(updated)}`
      );
      onDone();
    } catch (err: unknown) {
      toast(getErrorMessage(err, 'Failed to update tags'), 'error');
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title="Update Tags"
      subtitle={`Applies to ${plural(leadIds.length)}. Other tags stay as they are.`}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button
            onClick={handleSave}
            disabled={tagIds.length === 0}
            loading={bulkUpdate.isPending}
          >
            {mode === 'add' ? 'Add Tags' : 'Remove Tags'}
          </Button>
        </>
      }
    >
      <div className="min-h-[320px]">
        <div className="flex gap-1 p-1 mb-3.5 rounded-[8px] bg-[#f3f4f6]">
          {(['add', 'remove'] as const).map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={mode === m}
              onClick={() => {
                setMode(m);
                setTagIds([]);
              }}
              className={cn(
                'flex-1 h-7 rounded-[6px] text-[12.5px] font-medium cursor-pointer transition-colors',
                mode === m
                  ? 'bg-white text-[#111827] shadow-[0_1px_2px_rgba(16,24,40,0.05)]'
                  : 'text-[#6b7280] hover:text-[#111827]'
              )}
            >
              {m === 'add' ? 'Add tags' : 'Remove tags'}
            </button>
          ))}
        </div>
        <TagSelector
          key={mode}
          label={mode === 'add' ? 'Tags to add' : 'Tags to remove'}
          selectedIds={tagIds}
          onChange={setTagIds}
          allowCreate={mode === 'add'}
        />
      </div>
    </Modal>
  );
}

interface BulkActionBarProps {
  leadIds: string[];
  onClear: () => void;
  /** Pass both to also offer moving the selection to another stage. */
  stages?: LeadStage[];
  onMove?: (stageId: string) => void;
  moving?: boolean;
}

export function BulkActionBar({
  leadIds,
  onClear,
  stages,
  onMove,
  moving = false,
}: BulkActionBarProps) {
  const { user } = useAuth();
  const [modal, setModal] = useState<'assign' | 'tags' | null>(null);

  if (leadIds.length === 0) return null;

  const modalProps: BulkModalProps = {
    leadIds,
    onClose: () => setModal(null),
    onDone: () => {
      setModal(null);
      onClear();
    },
  };

  return (
    <>
      {/* Keeps the last rows reachable behind the floating bar */}
      <div className="h-16" aria-hidden />
      <div
        role="toolbar"
        aria-label="Bulk actions"
        className="fixed bottom-5 left-1/2 -translate-x-1/2 z-30 max-w-[calc(100vw-2rem)] flex items-center justify-center flex-wrap gap-2 bg-white border border-[#d1d5db] rounded-[10px] px-3 py-2 shadow-[0_12px_32px_rgba(16,24,40,0.18)]"
      >
        <span className="text-[13px] font-medium text-[#111827] px-1 tabular whitespace-nowrap">
          {leadIds.length} selected
        </span>
        {stages && onMove && (
          <div className="flex items-center gap-1.5">
            <ArrowRightLeft className="w-3.5 h-3.5 text-[#6b7280]" />
            <Select
              aria-label="Move selected leads to stage"
              className="h-7 w-40 text-[12.5px]"
              value=""
              disabled={moving}
              onChange={(e) => onMove(e.target.value)}
            >
              <option value="" disabled>
                {moving ? 'Moving...' : 'Move to stage'}
              </option>
              {stages.map((s) => (
                <option key={s._id} value={s._id}>
                  {s.name}
                </option>
              ))}
            </Select>
          </div>
        )}
        {user?.role === 'ADMIN' && (
          <Button
            variant="secondary"
            size="sm"
            icon={<UserRound className="w-3.5 h-3.5" />}
            onClick={() => setModal('assign')}
          >
            Assignee
          </Button>
        )}
        <Button
          variant="secondary"
          size="sm"
          icon={<TagIcon className="w-3.5 h-3.5" />}
          onClick={() => setModal('tags')}
        >
          Tags
        </Button>
        <Button
          variant="ghost"
          size="sm"
          icon={<X className="w-3.5 h-3.5" />}
          onClick={onClear}
        >
          Clear
        </Button>
      </div>

      {modal === 'assign' && <BulkAssignModal {...modalProps} />}
      {modal === 'tags' && <BulkTagsModal {...modalProps} />}
    </>
  );
}
