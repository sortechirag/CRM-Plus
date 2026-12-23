import mongoose, { Schema } from 'mongoose';
import { ITag } from '../../types/index.js';

const tagSchema = new Schema<ITag>(
  {
    name: { type: String, required: true, trim: true },
    normalizedName: { type: String, required: true, unique: true },
    color: { type: String, required: true, default: '#6366f1' },
    createdBy: { type: Schema.Types.ObjectId, ref: 'Employee', required: true },
  },
  { timestamps: true }
);

tagSchema.index({ name: 1 });

export const Tag = mongoose.model<ITag>('Tag', tagSchema);
