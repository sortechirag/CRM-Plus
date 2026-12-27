import { Activity, Lead, Note } from '../../database/models/index.js';
import { AuthUser } from '../../types/index.js';
import { ensureLeadAccess } from '../leads/lead.service.js';

export async function listNotes(user: AuthUser, leadId: string) {
  await ensureLeadAccess(user, leadId);
  return Note.find({ leadId })
    .populate('employeeId', 'name email')
    .sort({ createdAt: -1 });
}

export async function createNote(user: AuthUser, leadId: string, content: string) {
  await ensureLeadAccess(user, leadId);

  const note = await Note.create({
    leadId,
    employeeId: user.id,
    content,
  });

  await Promise.all([
    Lead.updateOne({ _id: leadId }, { $set: { updatedAt: new Date() } }),
    Activity.create({
      leadId,
      actorId: user.id,
      action: 'NOTE_ADDED',
      newValue: { content },
    }),
  ]);

  return Note.findById(note._id).populate('employeeId', 'name email');
}
