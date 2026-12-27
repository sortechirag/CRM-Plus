import mongoose, { Schema } from 'mongoose';
import { ILead } from '../../types/index.js';

const leadSchema = new Schema<ILead>(
  {
    name: { type: String, required: true, trim: true },
    mobile: { type: String, required: true, trim: true },
    normalizedMobile: { type: String, required: true, unique: true },
    email: { type: String, lowercase: true, trim: true },
    normalizedEmail: { type: String },
    company: { type: String, trim: true },
    source: { type: String, trim: true },
    stageId: { type: Schema.Types.ObjectId, ref: 'LeadStage', required: true },
    tags: [{ type: Schema.Types.ObjectId, ref: 'Tag' }],
    assignedTo: { type: Schema.Types.ObjectId, ref: 'Employee' },
    createdBy: { type: Schema.Types.ObjectId, ref: 'Employee', required: true },
  },
  { timestamps: true }
);

leadSchema.index(
  { normalizedEmail: 1 },
  {
    unique: true,
    partialFilterExpression: { normalizedEmail: { $exists: true, $type: 'string', $gt: '' } },
  }
);
leadSchema.index({ assignedTo: 1, stageId: 1 });
leadSchema.index({ createdBy: 1 });
leadSchema.index({ tags: 1 });
leadSchema.index({ createdAt: -1 });
leadSchema.index({ updatedAt: -1 });
leadSchema.index({ stageId: 1, createdAt: -1 });
leadSchema.index({ stageId: 1, updatedAt: -1 });

export const Lead = mongoose.model<ILead>('Lead', leadSchema);
