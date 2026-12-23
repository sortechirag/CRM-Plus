import mongoose from 'mongoose';
import { LeadStage } from '../../database/models/index.js';
import { AppError } from '../../middleware/errorHandler.js';

export async function listStages() {
  return LeadStage.find().sort({ position: 1 });
}

export async function createStage(input: {
  name: string;
  color?: string;
  position?: number;
}) {
  let position = input.position;
  if (position === undefined) {
    const lastStage = await LeadStage.findOne().sort({ position: -1 });
    position = lastStage ? lastStage.position + 1 : 0;
  }

  return LeadStage.create({
    name: input.name,
    color: input.color || '#6b7280',
    position,
    isActive: true,
  });
}

export async function updateStage(
  id: string,
  input: { name?: string; color?: string; position?: number; isActive?: boolean }
) {
  const stage = await LeadStage.findByIdAndUpdate(id, input, {
    new: true,
    runValidators: true,
  });
  if (!stage) {
    throw new AppError('Stage not found', 404);
  }
  return stage;
}

export async function reorderStages(stageIds: string[]) {
  const invalidId = stageIds.find((id) => !mongoose.Types.ObjectId.isValid(id));
  if (invalidId) {
    throw new AppError('Invalid stage ID in reorder list', 400);
  }

  const bulkOps = stageIds.map((id, index) => ({
    updateOne: {
      filter: { _id: new mongoose.Types.ObjectId(id) },
      update: { $set: { position: index } },
    },
  }));

  await LeadStage.bulkWrite(bulkOps);
  return listStages();
}
