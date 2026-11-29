import { CheckCircle2, FileSpreadsheet, Upload } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppLayout } from '../components/layout/AppLayout';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card, CardBody, CardHeader } from '../components/ui/Card';
import { Select } from '../components/ui/Select';
import { Stat } from '../components/ui/Stat';
import { useToast } from '../components/ui/Toast';
import { useEmployees } from '../hooks/useEmployees';
import { useConfirmImport, useImportPreview } from '../hooks/useImport';
import { useAuth } from '../lib/auth';
import type { ImportJob, ImportPreview } from '../types';

export function ImportPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const { data: employees = [] } = useEmployees();

  const previewMutation = useImportPreview();
  const confirmMutation = useConfirmImport();

  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const [mapping, setMapping] = useState<Record<string, string>>({});
  const [assignTo, setAssignTo] = useState<string>('');
  const [resultJob, setResultJob] = useState<ImportJob | null>(null);
  const [activeTab, setActiveTab] = useState<'valid' | 'duplicates' | 'invalid' | 'conflicts'>('valid');

  const handleFileSelect = async (selected: File | null) => {
    if (!selected) return;
    setFile(selected);
    setResultJob(null);
    try {
      const data = await previewMutation.mutateAsync({ file: selected });
      setPreview(data);
      setActiveTab('valid');
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || 'Failed to parse file';
      toast(msg, 'error');
    }
  };

  const handleRemap = async () => {
    if (!file) return;
    try {
      const data = await previewMutation.mutateAsync({ file, mapping });
      setPreview(data);
      toast('Preview updated with column mapping');
    } catch {
      toast('Failed to re-parse file', 'error');
    }
  };

  const handleConfirm = async () => {
    if (!preview || preview.valid.length === 0) return;
    try {
      const job = await confirmMutation.mutateAsync({
        filename: preview.filename,
        totalRows: preview.totalRows,
        duplicateRows: preview.duplicates.length,
        invalidRows: preview.invalid.length + preview.conflicts.length,
        assignTo: user?.role === 'ADMIN' ? assignTo || null : undefined,
        rows: preview.valid.map((r) => ({
          name: r.name,
          mobile: r.mobile,
          email: r.email || '',
          company: r.company || '',
          source: r.source || '',
        })),
      });
      setResultJob(job);
      toast(`Imported ${job.successfulRows} leads successfully`);
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || 'Import failed';
      toast(msg, 'error');
    }
  };

  const resetAll = () => {
    setFile(null);
    setPreview(null);
    setMapping({});
    setResultJob(null);
  };

  return (
    <AppLayout crumbs={['Import Leads']}>
      <div className="mb-5">
        <h1 className="text-xl font-semibold text-[#111827] tracking-tight">
          Bulk Lead Import
        </h1>
        <p className="text-[13px] text-[#6b7280] mt-0.5">
          Upload a CSV or XLSX file, map columns, review duplicates, and confirm import
        </p>
      </div>

      {resultJob ? (
        <Card>
          <CardBody className="py-10 text-center">
            <div className="w-12 h-12 rounded-full bg-[#f0fdf4] text-[#15803d] inline-flex items-center justify-center mb-3">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <h2 className="text-lg font-semibold text-[#111827]">
              Import Completed
            </h2>
            <p className="text-[13px] text-[#6b7280] mt-1">
              {resultJob.filename} · {resultJob.successfulRows} of {resultJob.totalRows} leads imported
            </p>
            <div className="flex justify-center gap-2 mt-5">
              <Button variant="secondary" onClick={resetAll}>
                Import Another File
              </Button>
              <Button onClick={() => navigate('/leads')}>View Leads</Button>
            </div>
          </CardBody>
        </Card>
      ) : !preview ? (
        <Card>
          <CardBody>
            <label className="flex flex-col items-center justify-center border-2 border-dashed border-[#d1d5db] rounded-[10px] py-14 px-6 cursor-pointer hover:border-[#2c1f5e] hover:bg-[#f4f2fa]/30 transition-colors">
              <div className="w-11 h-11 rounded-full bg-[#f4f2fa] text-[#2c1f5e] flex items-center justify-center mb-3">
                <Upload className="w-5 h-5" />
              </div>
              <div className="text-sm font-semibold text-[#111827]">
                {previewMutation.isPending
                  ? 'Parsing file...'
                  : 'Click to upload CSV or XLSX'}
              </div>
              <div className="text-xs text-[#6b7280] mt-1">
                Required columns: Name, Mobile. Optional: Email, Company, Source (max 5,000 rows)
              </div>
              <input
                type="file"
                accept=".csv,.xlsx,.xls"
                className="hidden"
                onChange={(e) => handleFileSelect(e.target.files?.[0] || null)}
              />
            </label>
          </CardBody>
        </Card>
      ) : (
        <div className="space-y-4">
          {/* Summary Stats */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <Stat
              label="Total Rows"
              value={preview.totalRows}
              icon={<FileSpreadsheet className="w-3.5 h-3.5" />}
            />
            <Stat
              label="Valid & Ready"
              value={preview.valid.length}
              tone="success"
            />
            <Stat
              label="Duplicates"
              value={preview.duplicates.length}
              tone="accent"
            />
            <Stat
              label="Invalid / Conflicts"
              value={preview.invalid.length + preview.conflicts.length}
              tone="danger"
            />
          </div>

          {/* Column Mapping & Assignee */}
          <Card>
            <CardHeader
              title="Column Mapping & Assignment"
              subtitle={`File: ${preview.filename}`}
              action={
                <Button variant="ghost" size="sm" onClick={resetAll}>
                  Choose another file
                </Button>
              }
            />
            <CardBody>
              <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-6 gap-3 items-end">
                {(['name', 'mobile', 'email', 'company', 'source'] as const).map((field) => (
                  <Select
                    key={field}
                    label={field.charAt(0).toUpperCase() + field.slice(1)}
                    value={mapping[field] || ''}
                    onChange={(e) =>
                      setMapping((prev) => ({ ...prev, [field]: e.target.value }))
                    }
                  >
                    <option value="">Auto-detect</option>
                    {preview.columns.map((col) => (
                      <option key={col} value={col}>
                        {col}
                      </option>
                    ))}
                  </Select>
                ))}
                <Button
                  variant="secondary"
                  onClick={handleRemap}
                  loading={previewMutation.isPending}
                >
                  Apply Mapping
                </Button>
              </div>

              {user?.role === 'ADMIN' && (
                <div className="mt-4 pt-4 border-t border-[#e5e7eb] max-w-xs">
                  <Select
                    label="Assign Imported Leads To"
                    value={assignTo}
                    onChange={(e) => setAssignTo(e.target.value)}
                  >
                    <option value="">Unassigned</option>
                    {employees
                      .filter((e) => e.isActive)
                      .map((e) => (
                        <option key={e._id} value={e._id}>
                          {e.name}
                        </option>
                      ))}
                  </Select>
                </div>
              )}
            </CardBody>
          </Card>

          {/* Preview Table */}
          <Card>
            <div className="px-4 py-3 border-b border-[#e5e7eb] flex items-center justify-between gap-3 flex-wrap">
              <div className="inline-flex border border-[#d1d5db] rounded-[6px] overflow-hidden">
                {(
                  [
                    ['valid', 'Valid', preview.valid.length],
                    ['duplicates', 'Duplicates', preview.duplicates.length],
                    ['invalid', 'Invalid', preview.invalid.length],
                    ['conflicts', 'Conflicts', preview.conflicts.length],
                  ] as const
                ).map(([key, label, count]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setActiveTab(key)}
                    className={`px-3 h-8 text-xs font-medium cursor-pointer border-r last:border-r-0 border-[#e5e7eb] ${
                      activeTab === key
                        ? 'bg-[#f4f2fa] text-[#2c1f5e] font-semibold'
                        : 'bg-white text-[#4b5563] hover:bg-[#f9fafb]'
                    }`}
                  >
                    {label} ({count})
                  </button>
                ))}
              </div>

              <Button
                disabled={preview.valid.length === 0}
                loading={confirmMutation.isPending}
                onClick={handleConfirm}
              >
                Confirm Import ({preview.valid.length} leads)
              </Button>
            </div>

            <CardBody flush>
              <div className="overflow-x-auto max-h-[380px]">
                <table className="w-full text-left border-collapse">
                  <thead className="sticky top-0 bg-[#fcfcfd] border-b border-[#e5e7eb] text-[12px] font-medium text-[#6b7280]">
                    <tr>
                      <th className="py-2.5 px-4">Row</th>
                      <th className="py-2.5 px-4">Name</th>
                      <th className="py-2.5 px-4">Mobile</th>
                      <th className="py-2.5 px-4">Email</th>
                      <th className="py-2.5 px-4">Company</th>
                      <th className="py-2.5 px-4">Status / Reason</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#f3f4f6] text-[13px]">
                    {preview[activeTab].slice(0, 100).map((r) => (
                      <tr key={`${r.rowNumber}-${r.mobile}`}>
                        <td className="py-2.5 px-4 text-xs text-[#6b7280] tabular">
                          #{r.rowNumber}
                        </td>
                        <td className="py-2.5 px-4 font-medium text-[#111827]">
                          {r.name || '—'}
                        </td>
                        <td className="py-2.5 px-4 tabular">{r.mobile || '—'}</td>
                        <td className="py-2.5 px-4 text-[#4b5563]">{r.email || '—'}</td>
                        <td className="py-2.5 px-4 text-[#4b5563]">{r.company || '—'}</td>
                        <td className="py-2.5 px-4">
                          <Badge
                            variant={
                              r.status === 'valid'
                                ? 'success'
                                : r.status === 'duplicate'
                                ? 'warning'
                                : 'danger'
                            }
                          >
                            {r.reason || 'Ready'}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardBody>
          </Card>
        </div>
      )}
    </AppLayout>
  );
}
