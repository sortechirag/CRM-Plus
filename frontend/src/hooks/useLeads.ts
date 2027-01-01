import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import type { Activity, ApiResponse, Lead, Note } from '../types';

export const UNTOUCHED_DURATION_OPTIONS = [
  { value: '', label: 'Any activity' },
  { value: '1d', label: 'Untouched 1d' },
  { value: '3d', label: 'Untouched 3d' },
  { value: '7d', label: 'Untouched 7d' },
  { value: '14d', label: 'Untouched 14d' },
  { value: '30d', label: 'Untouched 30d' },
] as const;

export interface LeadFilters {
  page?: number;
  limit?: number;
  search?: string;
  stageId?: string;
  tagId?: string;
  assignedTo?: string;
  untouched?: string;
  source?: string;
  sortBy?: 'createdAt' | 'updatedAt' | 'name';
  sortOrder?: 'asc' | 'desc';
}

async function fetchLeadsByEndpoint(filters: LeadFilters = {}): Promise<ApiResponse<Lead[]>> {
  const { search, ...rest } = filters;
  const trimmedSearch = search?.trim();

  if (trimmedSearch) {
    const res = await api.get<ApiResponse<Lead[]>>('/leads/search', {
      params: { q: trimmedSearch, ...rest },
    });
    return res.data;
  }

  const hasFilter = Boolean(
    rest.stageId || rest.tagId || rest.assignedTo || rest.untouched || rest.source
  );
  const endpoint = hasFilter ? '/leads/filter' : '/leads';
  const res = await api.get<ApiResponse<Lead[]>>(endpoint, { params: rest });
  return res.data;
}

export function useLeads(filters: LeadFilters = {}) {
  return useQuery({
    queryKey: ['leads', filters],
    queryFn: () => fetchLeadsByEndpoint(filters),
  });
}

export function useSearchLeads(query: string, filters: Omit<LeadFilters, 'search'> = {}) {
  return useQuery({
    queryKey: ['leads-search', query, filters],
    queryFn: async () => {
      const res = await api.get<ApiResponse<Lead[]>>('/leads/search', {
        params: { q: query, ...filters },
      });
      return res.data;
    },
    enabled: Boolean(query.trim()),
  });
}

export function useFilterLeads(filters: Omit<LeadFilters, 'search'> = {}) {
  return useQuery({
    queryKey: ['leads-filter', filters],
    queryFn: async () => {
      const res = await api.get<ApiResponse<Lead[]>>('/leads/filter', {
        params: filters,
      });
      return res.data;
    },
  });
}

export function usePipelineColumnLeads(
  stageId: string,
  filters: Omit<LeadFilters, 'page' | 'limit' | 'stageId'> = {}
) {
  return useInfiniteQuery({
    queryKey: ['pipeline-leads', stageId, filters],
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
      fetchLeadsByEndpoint({
        ...filters,
        stageId,
        page: pageParam,
        limit: 20,
      }),
    getNextPageParam: (lastPage) => {
      const p = lastPage.pagination;
      return p && p.page < p.totalPages ? p.page + 1 : undefined;
    },
    enabled: Boolean(stageId),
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
      qc.invalidateQueries({ queryKey: ['pipeline-leads'] });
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
      qc.invalidateQueries({ queryKey: ['pipeline-leads'] });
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
      qc.invalidateQueries({ queryKey: ['pipeline-leads'] });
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
      qc.invalidateQueries({ queryKey: ['pipeline-leads'] });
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
      qc.invalidateQueries({ queryKey: ['pipeline-leads'] });
      qc.invalidateQueries({ queryKey: ['lead', vars.id] });
      qc.invalidateQueries({ queryKey: ['lead-activities', vars.id] });
      qc.invalidateQueries({ queryKey: ['recent-activities'] });
    },
  });
}

interface BulkResult {
  matched: number;
  updated: number;
}

function useInvalidateLeads() {
  const qc = useQueryClient();
  return () => {
    for (const key of [
      'leads',
      'pipeline-leads',
      'lead',
      'lead-activities',
      'recent-activities',
    ]) {
      qc.invalidateQueries({ queryKey: [key] });
    }
  };
}

export function useBulkUpdateLeads() {
  const invalidate = useInvalidateLeads();
  return useMutation({
    mutationFn: async (payload: {
      leadIds: string[];
      assignedTo?: string | null;
      addTags?: string[];
      removeTags?: string[];
    }) => {
      const res = await api.patch<ApiResponse<BulkResult>>('/leads/bulk', payload);
      return res.data.data;
    },
    onSuccess: invalidate,
  });
}

export function useBulkUpdateStage() {
  const invalidate = useInvalidateLeads();
  return useMutation({
    mutationFn: async (payload: { leadIds: string[]; stageId: string }) => {
      const res = await api.patch<ApiResponse<BulkResult>>('/leads/bulk/stage', payload);
      return res.data.data;
    },
    onSuccess: invalidate,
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
      qc.invalidateQueries({ queryKey: ['pipeline-leads'] });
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
