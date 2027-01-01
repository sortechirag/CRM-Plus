import mongoose from 'mongoose';
import { Lead, Tag } from '../../database/models/index.js';
import { AppError } from '../../middleware/errorHandler.js';
import { AuthUser } from '../../types/index.js';

export async function listTags() {
  return Tag.find().sort({ name: 1 });
}

export async function createTag(
  user: AuthUser,
  input: { name: string; color?: string }
) {
  const normalizedName = input.name.trim().toLowerCase();
  const existing = await Tag.findOne({ normalizedName });
  if (existing) {
    throw new AppError('A tag with this name already exists', 409);
  }

  return Tag.create({
    name: input.name.trim(),
    normalizedName,
    color: input.color || '#6366f1',
    createdBy: user.id,
  });
}

export async function updateTag(
  id: string,
  input: { name?: string; color?: string }
) {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError('Invalid tag ID', 400);
  }

  const tag = await Tag.findById(id);
  if (!tag) {
    throw new AppError('Tag not found', 404);
  }

  if (input.name !== undefined) {
    const normalizedName = input.name.trim().toLowerCase();
    const dup = await Tag.findOne({ normalizedName, _id: { $ne: tag._id } });
    if (dup) {
      throw new AppError('Another tag with this name already exists', 409);
    }
    tag.name = input.name.trim();
    tag.normalizedName = normalizedName;
  }

  if (input.color !== undefined) {
    tag.color = input.color;
  }

  await tag.save();
  return tag;
}

export async function deleteTag(id: string): Promise<void> {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError('Invalid tag ID', 400);
  }

  const tag = await Tag.findByIdAndDelete(id);
  if (!tag) {
    throw new AppError('Tag not found', 404);
  }

  // Keep updatedAt as is: deleting a tag must not make its leads look recently touched
  await Lead.updateMany(
    { tags: tag._id },
    { $pull: { tags: tag._id } },
    { timestamps: false }
  );
}
