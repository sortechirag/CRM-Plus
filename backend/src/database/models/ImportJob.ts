import mongoose, { Schema } from 'mongoose';
import { IImportJob } from '../../types/index.js';

const importJobSchema = new Schema<IImportJob>(
  {
    employeeId: { type: Schema.Types.ObjectId, ref: 'Employee', required: true },
    filename: { type: String, required: true },
    totalRows: { type: Number, default: 0 },
    successfulRows: { type: Number, default: 0 },
    duplicateRows: { type: Number, default: 0 },
    invalidRows: { type: Number, default: 0 },
    status: {
      type: String,
      enum: ['PROCESSING', 'COMPLETED', 'FAILED'],
      default: 'PROCESSING',
    },
      rowErrors: [
        {
          row: { type: Number, required: true },
          field: { type: String, required: true },
          message: { type: String, required: true },
          _id: false,
        },
      ],
      completedAt: { type: Date },
  },
  { timestamps: { createdAt: true, updatedAt: false }, collection: 'import_jobs' }
);

importJobSchema.index({ employeeId: 1, createdAt: -1 });

export const ImportJob = mongoose.model<IImportJob>('ImportJob', importJobSchema);
