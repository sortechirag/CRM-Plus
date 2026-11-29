import mongoose, { Schema } from 'mongoose';
import { ILeadStage } from '../../types/index.js';

const leadStageSchema = new Schema<ILeadStage>(
  {
    name: { type: String, required: true, trim: true },
    position: { type: Number, required: true },
    color: { type: String, required: true, default: '#6b7280' },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true, collection: 'lead_stages' }
);

leadStageSchema.index({ position: 1 });
leadStageSchema.index({ isActive: 1 });

export const LeadStage = mongoose.model<ILeadStage>('LeadStage', leadStageSchema);
