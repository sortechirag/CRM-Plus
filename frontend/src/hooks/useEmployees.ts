import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import type { ApiResponse, Employee, EmployeeRole, LeadAccess } from '../types';

export function useEmployees() {
  return useQuery({
    queryKey: ['employees'],
    queryFn: async () => {
      const res = await api.get<ApiResponse<Employee[]>>('/employees');
      return res.data.data;
    },
  });
}

export function useCreateEmployee() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: {
      name: string;
      email: string;
      password: string;
      role: EmployeeRole;
      leadAccess: LeadAccess;
    }) => {
      const res = await api.post<ApiResponse<Employee>>('/employees', payload);
      return res.data.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['employees'] });
    },
  });
}

export function useUpdateEmployee() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      ...payload
    }: {
      id: string;
      name?: string;
      email?: string;
      isActive?: boolean;
    }) => {
      const res = await api.patch<ApiResponse<Employee>>(`/employees/${id}`, payload);
      return res.data.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['employees'] });
    },
  });
}

export function useUpdateEmployeeAccess() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, leadAccess }: { id: string; leadAccess: LeadAccess }) => {
      const res = await api.patch<ApiResponse<Employee>>(`/employees/${id}/access`, {
        leadAccess,
      });
      return res.data.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['employees'] });
    },
  });
}

export function useResetEmployeePassword() {
  return useMutation({
    mutationFn: async ({ id, password }: { id: string; password: string }) => {
      await api.post(`/employees/${id}/reset-password`, { password });
    },
  });
}
