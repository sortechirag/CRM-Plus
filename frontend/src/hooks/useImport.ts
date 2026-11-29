import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import type { ApiResponse, ImportJob, ImportPreview } from '../types';

export function useImportPreview() {
  return useMutation({
    mutationFn: async ({
      file,
      mapping,
    }: {
      file: File;
      mapping?: Record<string, string>;
    }) => {
      const formData = new FormData();
      formData.append('file', file);
      if (mapping) {
        formData.append('mapping', JSON.stringify(mapping));
      }
      const res = await api.post<ApiResponse<ImportPreview>>('/imports/preview', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return res.data.data;
    },
  });
}

export function useConfirmImport() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: {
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
    }) => {
      const res = await api.post<ApiResponse<ImportJob>>('/imports/confirm', payload);
      return res.data.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['leads'] });
      qc.invalidateQueries({ queryKey: ['recent-activities'] });
    },
  });
}
