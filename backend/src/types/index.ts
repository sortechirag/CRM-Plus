import { Types } from 'mongoose';

export type EmployeeRole = 'ADMIN' | 'EMPLOYEE';
export type LeadAccess = 'SELF' | 'ALL';
export type ImportStatus = 'PROCESSING' | 'COMPLETED' | 'FAILED';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: EmployeeRole;
  leadAccess: LeadAccess;
}

export interface IEmployee {
  _id: Types.ObjectId;
  name: string;
  email: string;
  passwordHash: string;
  role: EmployeeRole;
  leadAccess: LeadAccess;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface ILeadStage {
  _id: Types.ObjectId;
  name: string;
  position: number;
  color: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface ITag {
  _id: Types.ObjectId;
  name: string;
  normalizedName: string;
  color: string;
  createdBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export interface ILead {
  _id: Types.ObjectId;
  name: string;
  mobile: string;
  normalizedMobile: string;
  email?: string;
  normalizedEmail?: string;
  company?: string;
  source?: string;
  stageId: Types.ObjectId;
  tags: Types.ObjectId[];
  assignedTo?: Types.ObjectId;
  createdBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export interface INote {
  _id: Types.ObjectId;
  leadId: Types.ObjectId;
  employeeId: Types.ObjectId;
  content: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface IActivity {
  _id: Types.ObjectId;
  leadId: Types.ObjectId;
  actorId: Types.ObjectId;
  action: string;
  oldValue?: Record<string, unknown>;
  newValue?: Record<string, unknown>;
  metadata?: Record<string, unknown>;
  createdAt: Date;
}

export interface IAuthSession {
  _id: Types.ObjectId;
  employeeId: Types.ObjectId;
  refreshTokenHash: string;
  expiresAt: Date;
  revokedAt?: Date;
  lastUsedAt: Date;
  createdAt: Date;
}

export interface IImportError {
  row: number;
  field: string;
  message: string;
}

export interface IImportJob {
  _id: Types.ObjectId;
  employeeId: Types.ObjectId;
  filename: string;
  totalRows: number;
  successfulRows: number;
  duplicateRows: number;
  invalidRows: number;
  status: ImportStatus;
  rowErrors: IImportError[];
  createdAt: Date;
  completedAt?: Date;
}

export interface PaginationQuery {
  page?: number;
  limit?: number;
}

export interface PaginatedResponse<T> {
  success: true;
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  message?: string;
}
