import mongoose, { Schema } from 'mongoose';
import { IAuthSession } from '../../types/index.js';

const authSessionSchema = new Schema<IAuthSession>(
  {
    employeeId: { type: Schema.Types.ObjectId, ref: 'Employee', required: true },
    refreshTokenHash: { type: String, required: true },
    expiresAt: { type: Date, required: true },
    revokedAt: { type: Date },
    lastUsedAt: { type: Date, required: true, default: Date.now },
  },
  { timestamps: { createdAt: true, updatedAt: false }, collection: 'auth_sessions' }
);

authSessionSchema.index({ employeeId: 1 });
authSessionSchema.index({ refreshTokenHash: 1 });
authSessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const AuthSession = mongoose.model<IAuthSession>('AuthSession', authSessionSchema);
