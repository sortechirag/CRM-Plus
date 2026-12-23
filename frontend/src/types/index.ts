export type EmployeeRole = 'ADMIN' | 'EMPLOYEE';
export type LeadAccess = 'SELF' | 'ALL';

export interface Employee {
  _id: string;
  id?: string;
  name: string;
  email: string;
  role: EmployeeRole;
  leadAccess: LeadAccess;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: EmployeeRole;
  leadAccess: LeadAccess;
}

export interface LeadStage {
  _id: string;
  name: string;
  position: number;
  color: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Tag {
  _id: string;
  name: string;
  color: string;
  createdAt: string;
  updatedAt: string;
}

export interface Lead {
  _id: string;
  name: string;
  mobile: string;
  normalizedMobile: string;
  email?: string;
  company?: string;
  source?: string;
  stageId: LeadStage | string;
  tags?: Tag[];
  assignedTo?: Pick<Employee, '_id' | 'name' | 'email'> | string | null;
  createdBy: Pick<Employee, '_id' | 'name' | 'email'> | string;
  createdAt: string;
  updatedAt: string;
}

export interface Note {
  _id: string;
  leadId: string;
  employeeId: Pick<Employee, '_id' | 'name' | 'email'>;
  content: string;
  createdAt: string;
  updatedAt: string;
}

export interface Activity {
  _id: string;
  leadId: string | { _id: string; name: string; mobile: string };
  actorId: Pick<Employee, '_id' | 'name' | 'email'>;
  action: string;
  oldValue?: Record<string, unknown>;
  newValue?: Record<string, unknown>;
  metadata?: Record<string, unknown>;
  createdAt: string;
}

export interface ImportRow {
  rowNumber: number;
  name: string;
  mobile: string;
  email?: string;
  company?: string;
  source?: string;
  status: 'valid' | 'duplicate' | 'invalid' | 'conflict';
  reason?: string;
}

export interface ImportPreview {
  filename: string;
  columns: string[];
  totalRows: number;
  valid: ImportRow[];
  duplicates: ImportRow[];
  invalid: ImportRow[];
  conflicts: ImportRow[];
}

export interface ImportJob {
  _id: string;
  filename: string;
  totalRows: number;
  successfulRows: number;
  duplicateRows: number;
  invalidRows: number;
  status: 'PROCESSING' | 'COMPLETED' | 'FAILED';
  createdAt: string;
  completedAt?: string;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
  pagination?: Pagination;
}
