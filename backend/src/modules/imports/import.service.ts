import ExcelJS from 'exceljs';
import mongoose from 'mongoose';
import Papa from 'papaparse';
import { Activity, Employee, ImportJob, Lead, LeadStage } from '../../database/models/index.js';
import { AppError } from '../../middleware/errorHandler.js';
import { AuthUser } from '../../types/index.js';
import { normalizeEmail, normalizeMobile } from '../../utils/normalize.js';

export interface ParsedImportRow {
  rowNumber: number;
  name: string;
  mobile: string;
  normalizedMobile: string;
  email?: string;
  normalizedEmail?: string;
  company?: string;
  source?: string;
  status: 'valid' | 'duplicate' | 'invalid' | 'conflict';
  reason?: string;
}

const MAX_IMPORT_ROWS = 5000;

async function parseFileBuffer(
  buffer: Buffer,
  filename: string
): Promise<{ columns: string[]; rawRows: Record<string, string>[] }> {
  const lower = filename.toLowerCase();

  if (lower.endsWith('.csv')) {
    const text = buffer.toString('utf-8');
    const parsed = Papa.parse<Record<string, string>>(text, {
      header: true,
      skipEmptyLines: true,
      transformHeader: (h) => h.trim(),
    });
    const columns = parsed.meta.fields || [];
    return { columns, rawRows: parsed.data };
  }

  if (lower.endsWith('.xlsx') || lower.endsWith('.xls')) {
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(buffer as unknown as ArrayBuffer);
    const sheet = workbook.worksheets[0];
    if (!sheet) {
      throw new AppError('Workbook contains no worksheets', 400);
    }

    const columns: string[] = [];
    const rawRows: Record<string, string>[] = [];

    sheet.eachRow((row, rowNumber) => {
      const values = row.values as unknown[];
      if (rowNumber === 1) {
        for (let i = 1; i < values.length; i++) {
          columns.push(String(values[i] ?? `Column_${i}`).trim());
        }
      } else {
        const obj: Record<string, string> = {};
        let hasValue = false;
        for (let i = 0; i < columns.length; i++) {
          const val = values[i + 1];
          const str = val !== undefined && val !== null ? String(val).trim() : '';
          if (str) hasValue = true;
          obj[columns[i]] = str;
        }
        if (hasValue) rawRows.push(obj);
      }
    });

    return { columns, rawRows };
  }

  throw new AppError('Unsupported file format. Please upload a CSV or XLSX file.', 400);
}

function resolveField(
  row: Record<string, string>,
  mapping: Record<string, string> | undefined,
  targetField: string,
  fallbacks: string[]
): string {
  if (mapping && mapping[targetField]) {
    return (row[mapping[targetField]] ?? '').trim();
  }
  const keys = Object.keys(row);
  for (const fb of fallbacks) {
    const match = keys.find((k) => k.toLowerCase() === fb.toLowerCase());
    if (match && row[match] !== undefined) {
      return String(row[match]).trim();
    }
  }
  return '';
}

export async function previewImport(
  buffer: Buffer,
  filename: string,
  mapping?: Record<string, string>
) {
  const { columns, rawRows } = await parseFileBuffer(buffer, filename);

  if (rawRows.length === 0) {
    throw new AppError('Uploaded file contains no data rows', 400);
  }
  if (rawRows.length > MAX_IMPORT_ROWS) {
    throw new AppError(`Maximum ${MAX_IMPORT_ROWS} rows allowed per import`, 400);
  }

  const normalizedRows = rawRows.map((row, idx) => {
    const name = resolveField(row, mapping, 'name', ['name', 'full name', 'lead name', 'customer']);
    const mobile = resolveField(row, mapping, 'mobile', ['mobile', 'phone', 'phone number', 'contact', 'mobile number']);
    const email = resolveField(row, mapping, 'email', ['email', 'email address', 'e-mail']);
    const company = resolveField(row, mapping, 'company', ['company', 'organization', 'business']);
    const source = resolveField(row, mapping, 'source', ['source', 'lead source']);

    return {
      rowNumber: idx + 2,
      name,
      mobile,
      normalizedMobile: normalizeMobile(mobile),
      email: email || undefined,
      normalizedEmail: email ? normalizeEmail(email) : undefined,
      company: company || undefined,
      source: source || undefined,
    };
  });

  // Collect all mobiles and emails to query DB in batch
  const allMobiles = normalizedRows.map((r) => r.normalizedMobile).filter((m) => m.length >= 10);
  const allEmails = normalizedRows.map((r) => r.normalizedEmail).filter((e): e is string => Boolean(e));

  const existingByMobile = new Map<string, string>();
  const existingByEmail = new Map<string, string>();

  if (allMobiles.length > 0 || allEmails.length > 0) {
    const existingLeads = await Lead.find({
      $or: [
        ...(allMobiles.length > 0 ? [{ normalizedMobile: { $in: allMobiles } }] : []),
        ...(allEmails.length > 0 ? [{ normalizedEmail: { $in: allEmails } }] : []),
      ],
    }).select('_id normalizedMobile normalizedEmail');

    for (const l of existingLeads) {
      existingByMobile.set(l.normalizedMobile, l._id.toString());
      if (l.normalizedEmail) {
        existingByEmail.set(l.normalizedEmail, l._id.toString());
      }
    }
  }

  const seenMobiles = new Set<string>();
  const seenEmails = new Set<string>();

  const valid: ParsedImportRow[] = [];
  const duplicates: ParsedImportRow[] = [];
  const invalid: ParsedImportRow[] = [];
  const conflicts: ParsedImportRow[] = [];

  for (const r of normalizedRows) {
    if (!r.name || !r.mobile || r.normalizedMobile.length < 10) {
      invalid.push({
        ...r,
        status: 'invalid',
        reason: !r.name ? 'Missing name' : 'Invalid or missing mobile number',
      });
      continue;
    }

    if (r.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(r.email)) {
      invalid.push({
        ...r,
        status: 'invalid',
        reason: 'Invalid email format',
      });
      continue;
    }

    const dbMobileLeadId = existingByMobile.get(r.normalizedMobile);
    const dbEmailLeadId = r.normalizedEmail ? existingByEmail.get(r.normalizedEmail) : undefined;

    if (dbMobileLeadId && dbEmailLeadId && dbMobileLeadId !== dbEmailLeadId) {
      conflicts.push({
        ...r,
        status: 'conflict',
        reason: 'Mobile matches one existing lead and email matches another',
      });
      continue;
    }

    if (dbMobileLeadId || seenMobiles.has(r.normalizedMobile)) {
      duplicates.push({
        ...r,
        status: 'duplicate',
        reason: dbMobileLeadId ? 'Mobile already exists in CRM' : 'Duplicate mobile in file',
      });
      continue;
    }

    if (r.normalizedEmail && (dbEmailLeadId || seenEmails.has(r.normalizedEmail))) {
      duplicates.push({
        ...r,
        status: 'duplicate',
        reason: dbEmailLeadId ? 'Email already exists in CRM' : 'Duplicate email in file',
      });
      continue;
    }

    seenMobiles.add(r.normalizedMobile);
    if (r.normalizedEmail) seenEmails.add(r.normalizedEmail);

    valid.push({
      ...r,
      status: 'valid',
    });
  }

  return {
    filename,
    columns,
    totalRows: normalizedRows.length,
    valid,
    duplicates,
    invalid,
    conflicts,
  };
}

export async function confirmImport(
  user: AuthUser,
  input: {
    filename: string;
    totalRows: number;
    duplicateRows: number;
    invalidRows: number;
    assignTo?: string | null;
    rows: Array<{
      name: string;
      mobile: string;
      email?: string;
      company?: string;
      source?: string;
    }>;
  }
) {
  const firstStage = await LeadStage.findOne({ isActive: true }).sort({ position: 1 });
  if (!firstStage) {
    throw new AppError('No active pipeline stages configured', 500);
  }

  let assigneeId: mongoose.Types.ObjectId | undefined;
  if (user.role === 'ADMIN') {
    if (input.assignTo) {
      if (!mongoose.Types.ObjectId.isValid(input.assignTo)) {
        throw new AppError('Invalid assignee ID', 400);
      }
      const emp = await Employee.findById(input.assignTo);
      if (!emp || !emp.isActive) {
        throw new AppError('Assigned employee not found or inactive', 404);
      }
      assigneeId = emp._id;
    }
  } else {
    assigneeId = new mongoose.Types.ObjectId(user.id);
  }

  const job = await ImportJob.create({
    employeeId: user.id,
    filename: input.filename,
    totalRows: input.totalRows,
    duplicateRows: input.duplicateRows,
    invalidRows: input.invalidRows,
    status: 'PROCESSING',
  });

  if (input.rows.length === 0) {
    job.status = 'COMPLETED';
    job.successfulRows = 0;
    job.completedAt = new Date();
    await job.save();
    return job;
  }

  const docs = input.rows.map((r) => ({
    name: r.name,
    mobile: r.mobile,
    normalizedMobile: normalizeMobile(r.mobile),
    email: r.email || undefined,
    normalizedEmail: r.email ? normalizeEmail(r.email) : undefined,
    company: r.company || undefined,
    source: r.source || 'Bulk Import',
    stageId: firstStage._id,
    assignedTo: assigneeId,
    createdBy: new mongoose.Types.ObjectId(user.id),
  }));

  try {
    const bulkOps = docs.map((doc) => ({ insertOne: { document: doc } }));
    const result = await Lead.bulkWrite(bulkOps, { ordered: false });
    const insertedCount = result.insertedCount;

    const insertedIds = Object.values(result.insertedIds);
    if (insertedIds.length > 0) {
      await Activity.insertMany(
        insertedIds.map((leadId) => ({
          leadId,
          actorId: new mongoose.Types.ObjectId(user.id),
          action: 'LEAD_IMPORTED',
          metadata: { importJobId: job._id, filename: input.filename },
        }))
      );
    }

    job.successfulRows = insertedCount;
    job.status = 'COMPLETED';
    job.completedAt = new Date();
    await job.save();
  } catch (err) {
    job.status = 'FAILED';
    job.completedAt = new Date();
    await job.save();
    throw err;
  }

  return job;
}

export async function getImportJob(user: AuthUser, id: string) {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError('Invalid import job ID', 400);
  }
  const job = await ImportJob.findById(id).populate('employeeId', 'name email');
  if (!job) {
    throw new AppError('Import job not found', 404);
  }
  if (user.role !== 'ADMIN' && job.employeeId._id.toString() !== user.id) {
    throw new AppError('Access denied', 403);
  }
  return job;
}
