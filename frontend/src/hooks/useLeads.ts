import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import type { Activity, ApiResponse, Lead, Note } from '../types';

export interface LeadFilters {
  page?: number;
  limit?: number;
  search?: string;
  stageId?: string;
  tagId?: string;
  assignedTo?: string;
  sortBy?: 'createdAt' | 'updatedAt' | 'name';
  sortOrder?: 'asc' | 'desc';
}

export function useLeads(filters: LeadFilters = {}) {
  return useQuery({
    queryKey: ['leads', filters],
    queryFn: async () => {
      const res = await api.get<ApiResponse<Lead[]>>('/leads', { params: filters });
      return res.data;
    },
  });
}

export function useLead(id: string) {
  return useQuery({
    queryKey: ['lead', id],
    queryFn: async () => {
      const res = await api.get<ApiResponse<Lead>>(`/leads/${id}`);
      return res.data.data;
    },
    enabled: Boolean(id),
  });
}

export function useCreateLead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: {
      name: string;
      mobile: string;
      email?: string;
      company?: string;
      source?: string;
      stageId?: string;
      tags?: string[];
      assignedTo?: string;
    }) => {
      const res = await api.post<ApiResponse<Lead>>('/leads', payload);
      return res.data.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['leads'] });
      qc.invalidateQueries({ queryKey: ['recent-activities'] });
    },
  });
}

export function useUpdateLead(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: {
      name?: string;
      mobile?: string;
      email?: string;
      company?: string;
      source?: string;
      tags?: string[];
      assignedTo?: string | null;
    }) => {
      const res = await api.patch<ApiResponse<Lead>>(`/leads/${id}`, payload);
      return res.data.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['leads'] });
      qc.invalidateQueries({ queryKey: ['lead', id] });
      qc.invalidateQueries({ queryKey: ['lead-activities', id] });
      qc.invalidateQueries({ queryKey: ['recent-activities'] });
    },
  });
}

export function useUpdateLeadTags() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, tags }: { id: string; tags: string[] }) => {
      const res = await api.patch<ApiResponse<Lead>>(`/leads/${id}`, { tags });
      return res.data.data;
    },
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: ['leads'] });
      qc.invalidateQueries({ queryKey: ['lead', vars.id] });
      qc.invalidateQueries({ queryKey: ['lead-activities', vars.id] });
      qc.invalidateQueries({ queryKey: ['recent-activities'] });
    },
  });
}

export function useDeleteLead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/leads/${id}`);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['leads'] });
    },
  });
}

export function useUpdateStage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, stageId }: { id: string; stageId: string }) => {
      const res = await api.patch<ApiResponse<Lead>>(`/leads/${id}/stage`, { stageId });
      return res.data.data;
    },
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: ['leads'] });
      qc.invalidateQueries({ queryKey: ['lead', vars.id] });
      qc.invalidateQueries({ queryKey: ['lead-activities', vars.id] });
      qc.invalidateQueries({ queryKey: ['recent-activities'] });
    },
  });
}

export function useAssignLead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, assignedTo }: { id: string; assignedTo: string | null }) => {
      const res = await api.patch<ApiResponse<Lead>>(`/leads/${id}/assign`, { assignedTo });
      return res.data.data;
    },
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: ['leads'] });
      qc.invalidateQueries({ queryKey: ['lead', vars.id] });
      qc.invalidateQueries({ queryKey: ['lead-activities', vars.id] });
    },
  });
}

export function useLeadNotes(leadId: string) {
  return useQuery({
    queryKey: ['lead-notes', leadId],
    queryFn: async () => {
      const res = await api.get<ApiResponse<Note[]>>(`/leads/${leadId}/notes`);
      return res.data.data;
    },
    enabled: Boolean(leadId),
  });
}

export function useAddNote(leadId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (content: string) => {
      const res = await api.post<ApiResponse<Note>>(`/leads/${leadId}/notes`, { content });
      return res.data.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['lead-notes', leadId] });
      qc.invalidateQueries({ queryKey: ['lead-activities', leadId] });
      qc.invalidateQueries({ queryKey: ['recent-activities'] });
    },
  });
}

export function useLeadActivities(leadId: string) {
  return useQuery({
    queryKey: ['lead-activities', leadId],
    queryFn: async () => {
      const res = await api.get<ApiResponse<Activity[]>>(`/leads/${leadId}/activities`);
      return res.data.data;
    },
    enabled: Boolean(leadId),
  });
}

export function useRecentActivities(limit = 12) {
  return useQuery({
    queryKey: ['recent-activities', limit],
    queryFn: async () => {
      const res = await api.get<ApiResponse<Activity[]>>('/activities/recent', {
        params: { limit },
      });
      return res.data.data;
    },
  });
}
