import { useState } from 'react';
import { useUpdateLeadTags } from '../../hooks/useLeads';
import { getErrorMessage } from '../../lib/utils';
import type { Lead } from '../../types';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { TagSelector } from '../ui/TagSelector';
import { useToast } from '../ui/Toast';

/** Edits the tags of one lead. Mount it only while open so it starts from the lead's tags. */
export function LeadTagsModal({ lead, onClose }: { lead: Lead; onClose: () => void }) {
  const { toast } = useToast();
  const updateLeadTags = useUpdateLeadTags();
  const [tagIds, setTagIds] = useState<string[]>((lead.tags || []).map((t) => t._id));

  const handleSave = async () => {
    try {
      await updateLeadTags.mutateAsync({ id: lead._id, tags: tagIds });
      toast('Tags updated');
      onClose();
    } catch (err: unknown) {
      toast(getErrorMessage(err, 'Failed to update tags'), 'error');
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={`Attach Tags — ${lead.name}`}
      subtitle="Select existing tags or create a new colored tag"
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={handleSave} loading={updateLeadTags.isPending}>
            Save Tags
          </Button>
        </>
      }
    >
      <div className="min-h-[280px]">
        <TagSelector label="Tags" selectedIds={tagIds} onChange={setTagIds} />
      </div>
    </Modal>
  );
}
