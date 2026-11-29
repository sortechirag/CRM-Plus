import mongoose, { Schema } from 'mongoose';
import { INote } from '../../types/index.js';

const noteSchema = new Schema<INote>(
  {
    leadId: { type: Schema.Types.ObjectId, ref: 'Lead', required: true },
    employeeId: { type: Schema.Types.ObjectId, ref: 'Employee', required: true },
    content: { type: String, required: true, trim: true },
  },
  { timestamps: true }
);

noteSchema.index({ leadId: 1, createdAt: -1 });

export const Note = mongoose.model<INote>('Note', noteSchema);
