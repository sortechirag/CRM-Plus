import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import type { ApiResponse, LeadStage } from '../types';

export function useStages() {
  return useQuery({
    queryKey: ['stages'],
    queryFn: async () => {
      const res = await api.get<ApiResponse<LeadStage[]>>('/stages');
      return res.data.data;
    },
  });
}

export function useCreateStage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: { name: string; color?: string; position?: number }) => {
      const res = await api.post<ApiResponse<LeadStage>>('/stages', payload);
      return res.data.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['stages'] });
      qc.invalidateQueries({ queryKey: ['leads'] });
    },
  });
}

export function useUpdateStageConfig() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      ...payload
    }: {
      id: string;
      name?: string;
      color?: string;
      position?: number;
      isActive?: boolean;
    }) => {
      const res = await api.patch<ApiResponse<LeadStage>>(`/stages/${id}`, payload);
      return res.data.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['stages'] });
      qc.invalidateQueries({ queryKey: ['leads'] });
    },
  });
}

export function useReorderStages() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (stageIds: string[]) => {
      const res = await api.put<ApiResponse<LeadStage[]>>('/stages/reorder', {
        stageIds,
      });
      return res.data.data;
    },
    onSuccess: (data) => {
      qc.setQueryData(['stages'], data);
      qc.invalidateQueries({ queryKey: ['stages'] });
    },
  });
}
