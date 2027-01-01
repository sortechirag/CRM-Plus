import { Check, Plus, Tag as TagIcon, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useCreateTag, useTags } from '../../hooks/useTags';
import { cn } from '../../lib/utils';
import type { Tag } from '../../types';
import { Button } from './Button';
import { useToast } from './Toast';

const PRESET_COLORS = [
  '#6366f1', // Indigo
  '#3b82f6', // Blue
  '#10b981', // Emerald
  '#f59e0b', // Amber
  '#f97316', // Orange
  '#ef4444', // Red
  '#ec4899', // Pink
  '#8b5cf6', // Violet
];

export function TagPill({
  tag,
  onRemove,
}: {
  tag: Pick<Tag, '_id' | 'name' | 'color'>;
  onRemove?: () => void;
}) {
  return (
    <span
      style={{
        backgroundColor: `${tag.color}15`,
        borderColor: `${tag.color}45`,
        color: tag.color,
      }}
      className="inline-flex items-center gap-1 h-[22px] px-2 rounded-full text-[11.5px] font-medium border whitespace-nowrap"
    >
      <span
        className="w-1.5 h-1.5 rounded-full shrink-0"
        style={{ backgroundColor: tag.color }}
      />
      <span>{tag.name}</span>
      {onRemove && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onRemove();
          }}
          aria-label={`Remove ${tag.name}`}
          className="ml-0.5 rounded-full hover:bg-black/10 p-0.5 cursor-pointer"
        >
          <X className="w-2.5 h-2.5" />
        </button>
      )}
    </span>
  );
}

interface TagSelectorProps {
  label?: string;
  selectedIds: string[];
  onChange: (nextIds: string[]) => void;
  disabled?: boolean;
  allowCreate?: boolean;
}

export function TagSelector({
  label,
  selectedIds,
  onChange,
  disabled = false,
  allowCreate = true,
}: TagSelectorProps) {
  const { toast } = useToast();
  const { data: tags = [] } = useTags();
  const createTag = useCreateTag();

  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState('');
  const [newColor, setNewColor] = useState(PRESET_COLORS[0]);

  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  const selectedTags = tags.filter((t) => selectedIds.includes(t._id));
  const filteredTags = tags.filter((t) =>
    t.name.toLowerCase().includes(search.trim().toLowerCase())
  );

  const toggleTag = (id: string) => {
    if (selectedIds.includes(id)) {
      onChange(selectedIds.filter((tid) => tid !== id));
    } else {
      onChange([...selectedIds, id]);
    }
  };

  const handleCreateTag = async () => {
    const trimmed = newName.trim();
    if (!trimmed) return;
    try {
      const created = await createTag.mutateAsync({
        name: trimmed,
        color: newColor,
      });
      onChange([...selectedIds, created._id]);
      setNewName('');
      setCreating(false);
      toast(`Tag "${created.name}" created`);
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || 'Failed to create tag';
      toast(msg, 'error');
    }
  };

  return (
    <div ref={containerRef} className="relative flex flex-col gap-1">
      {label && (
        <label className="text-xs font-medium text-[#374151]">{label}</label>
      )}

      <div
        className={cn(
          'min-h-[36px] px-2.5 py-1.5 rounded-[6px] border border-[#d1d5db] bg-white flex items-center flex-wrap gap-1.5',
          disabled && 'opacity-60 pointer-events-none'
        )}
      >
        {selectedTags.map((tag) => (
          <TagPill
            key={tag._id}
            tag={tag}
            onRemove={() => toggleTag(tag._id)}
          />
        ))}

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="inline-flex items-center gap-1 h-[22px] px-2 rounded-full text-xs font-medium text-[#4b5563] bg-[#f3f4f6] hover:bg-[#e5e7eb] hover:text-[#111827] transition-colors cursor-pointer"
        >
          <Plus className="w-3 h-3" />
          {selectedTags.length === 0 ? 'Add tags' : 'Tag'}
        </button>
      </div>

      {open && (
        <div className="absolute left-0 top-full mt-1.5 z-40 w-72 bg-white rounded-[8px] border border-[#e5e7eb] shadow-[0_12px_32px_rgba(16,24,40,0.14)] p-2.5">
          {!creating ? (
            <>
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search tags..."
                className="w-full h-8 px-2.5 rounded-[6px] border border-[#d1d5db] text-[12.5px] outline-none focus:border-[#2c1f5e] mb-2"
                autoFocus
              />

              <div className="max-h-44 overflow-y-auto space-y-0.5">
                {filteredTags.length === 0 ? (
                  <p className="text-xs text-[#6b7280] py-3 text-center">
                    No tags found
                  </p>
                ) : (
                  filteredTags.map((tag) => {
                    const isSelected = selectedIds.includes(tag._id);
                    return (
                      <button
                        key={tag._id}
                        type="button"
                        onClick={() => toggleTag(tag._id)}
                        className={cn(
                          'w-full flex items-center justify-between px-2 py-1.5 rounded-[6px] text-[12.5px] text-left transition-colors cursor-pointer',
                          isSelected
                            ? 'bg-[#f4f2fa] text-[#111827] font-medium'
                            : 'hover:bg-[#f9fafb] text-[#374151]'
                        )}
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: tag.color }}
                          />
                          <span className="truncate">{tag.name}</span>
                        </span>
                        {isSelected && (
                          <Check className="w-3.5 h-3.5 text-[#2c1f5e] shrink-0" />
                        )}
                      </button>
                    );
                  })
                )}
              </div>

              {allowCreate && (
                <div className="pt-2 mt-2 border-t border-[#f3f4f6]">
                  <button
                    type="button"
                    onClick={() => {
                      setNewName(search.trim());
                      setCreating(true);
                    }}
                    className="w-full flex items-center gap-1.5 px-2 py-1.5 rounded-[6px] text-[12.5px] font-medium text-[#2c1f5e] hover:bg-[#f4f2fa] transition-colors cursor-pointer"
                  >
                    <TagIcon className="w-3.5 h-3.5" />
                    Create new tag{search.trim() ? ` "${search.trim()}"` : ''}
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#111827]">
                  Create new tag
                </span>
                <button
                  type="button"
                  onClick={() => setCreating(false)}
                  className="text-xs text-[#6b7280] hover:text-[#111827] cursor-pointer"
                >
                  Back
                </button>
              </div>

              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleCreateTag();
                  }
                }}
                placeholder="Tag name (e.g. Hot Lead)"
                maxLength={40}
                className="w-full h-8 px-2.5 rounded-[6px] border border-[#d1d5db] text-[12.5px] outline-none focus:border-[#2c1f5e]"
                autoFocus
              />

              <div>
                <div className="text-[11px] font-medium text-[#6b7280] mb-1.5">
                  Select color
                </div>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {PRESET_COLORS.map((color) => (
                    <button
                      key={color}
                      type="button"
                      onClick={() => setNewColor(color)}
                      style={{ backgroundColor: color }}
                      className={cn(
                        'w-5 h-5 rounded-full cursor-pointer transition-transform',
                        newColor === color
                          ? 'ring-2 ring-offset-1 ring-[#111827] scale-110'
                          : 'hover:scale-105'
                      )}
                      aria-label={`Select color ${color}`}
                    />
                  ))}
                  <label
                    title="Custom color"
                    className="relative w-5 h-5 rounded-full border border-[#d1d5db] overflow-hidden cursor-pointer flex items-center justify-center bg-white"
                  >
                    <input
                      type="color"
                      value={newColor}
                      onChange={(e) => setNewColor(e.target.value)}
                      className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                    />
                    <span
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: newColor }}
                    />
                  </label>
                </div>
              </div>

              <div className="flex justify-end gap-1.5 pt-1">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => setCreating(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  size="sm"
                  disabled={!newName.trim()}
                  loading={createTag.isPending}
                  onClick={handleCreateTag}
                >
                  Create & Add
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
