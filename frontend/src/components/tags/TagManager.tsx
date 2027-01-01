import { Check, Pencil, Plus, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { useCreateTag, useDeleteTag, useTags, useUpdateTag } from '../../hooks/useTags';
import { useAuth } from '../../lib/auth';
import { getErrorMessage } from '../../lib/utils';
import type { Tag } from '../../types';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Modal } from '../ui/Modal';
import { Spinner } from '../ui/Spinner';
import { TagPill } from '../ui/TagSelector';
import { useToast } from '../ui/Toast';

const colorInputClass =
  'rounded-[6px] border border-[#d1d5db] cursor-pointer p-0.5 bg-white shrink-0';

function TagRow({ tag, onDelete }: { tag: Tag; onDelete?: () => void }) {
  const { toast } = useToast();
  const updateTag = useUpdateTag();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(tag.name);
  const [color, setColor] = useState(tag.color);

  const startEdit = () => {
    setName(tag.name);
    setColor(tag.color);
    setEditing(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    try {
      await updateTag.mutateAsync({ id: tag._id, name: name.trim(), color });
      setEditing(false);
      toast('Tag updated');
    } catch (err: unknown) {
      toast(getErrorMessage(err, 'Failed to update tag'), 'error');
    }
  };

  if (editing) {
    return (
      <form onSubmit={handleSave} className="py-2 px-2 flex items-center gap-2">
        <input
          type="color"
          aria-label="Tag color"
          value={color}
          onChange={(e) => setColor(e.target.value)}
          className={`h-8 w-9 ${colorInputClass}`}
        />
        <Input
          aria-label="Tag name"
          value={name}
          maxLength={40}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') setEditing(false);
          }}
          autoFocus
        />
        <Button
          type="submit"
          variant="ghost"
          size="sm"
          aria-label="Save tag"
          disabled={!name.trim()}
          loading={updateTag.isPending}
          icon={<Check className="w-3.5 h-3.5 text-[#15803d]" />}
        />
        <Button
          type="button"
          variant="ghost"
          size="sm"
          aria-label="Cancel edit"
          onClick={() => setEditing(false)}
          icon={<X className="w-3.5 h-3.5" />}
        />
      </form>
    );
  }

  return (
    <div className="py-2 px-2 flex items-center justify-between gap-2">
      <TagPill tag={tag} />
      <div className="flex items-center shrink-0">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          aria-label={`Edit ${tag.name}`}
          onClick={startEdit}
          icon={<Pencil className="w-3.5 h-3.5" />}
        />
        {onDelete && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            aria-label={`Delete ${tag.name}`}
            onClick={onDelete}
            icon={<Trash2 className="w-3.5 h-3.5 text-[#b91c1c]" />}
          />
        )}
      </div>
    </div>
  );
}

export function TagManager() {
  const { user } = useAuth();
  const { toast } = useToast();
  const { data: tags = [], isLoading } = useTags();
  const createTag = useCreateTag();
  const deleteTag = useDeleteTag();

  const [newName, setNewName] = useState('');
  const [newColor, setNewColor] = useState('#6366f1');
  const [deleting, setDeleting] = useState<Tag | null>(null);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    try {
      await createTag.mutateAsync({ name: newName.trim(), color: newColor });
      setNewName('');
      toast('Tag added');
    } catch (err: unknown) {
      toast(getErrorMessage(err, 'Failed to add tag'), 'error');
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    try {
      await deleteTag.mutateAsync(deleting._id);
      toast(`Tag "${deleting.name}" deleted`);
      setDeleting(null);
    } catch (err: unknown) {
      toast(getErrorMessage(err, 'Failed to delete tag'), 'error');
    }
  };

  return (
    <div>
      <form onSubmit={handleAdd} className="flex gap-2 mb-4">
        <Input
          aria-label="New tag name"
          placeholder="New tag name"
          value={newName}
          maxLength={40}
          onChange={(e) => setNewName(e.target.value)}
        />
        <input
          type="color"
          aria-label="New tag color"
          value={newColor}
          onChange={(e) => setNewColor(e.target.value)}
          className={`h-[34px] w-11 ${colorInputClass}`}
        />
        <Button
          type="submit"
          icon={<Plus className="w-4 h-4" />}
          disabled={!newName.trim()}
          loading={createTag.isPending}
        >
          Add
        </Button>
      </form>

      {isLoading ? (
        <div className="py-6 flex justify-center">
          <Spinner />
        </div>
      ) : tags.length === 0 ? (
        <p className="py-6 text-center text-[13px] text-[#6b7280]">No tags yet</p>
      ) : (
        <div className="divide-y divide-[#f3f4f6] max-h-[420px] overflow-y-auto">
          {tags.map((tag) => (
            <TagRow
              key={tag._id}
              tag={tag}
              onDelete={user?.role === 'ADMIN' ? () => setDeleting(tag) : undefined}
            />
          ))}
        </div>
      )}

      <Modal
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        title="Delete Tag"
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setDeleting(null)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={handleDelete} loading={deleteTag.isPending}>
              Delete Tag
            </Button>
          </>
        }
      >
        <p className="text-[13.5px] text-[#374151]">
          Delete <strong>{deleting?.name}</strong>? It will be removed from every lead
          that has it. This cannot be undone.
        </p>
      </Modal>
    </div>
  );
}
