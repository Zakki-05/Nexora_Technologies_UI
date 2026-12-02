'use client';

import React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { PageHeader, PanelSpinner, StatusBadge } from '@/components/shared/UiPrimitives';
import { operationsService, type LifecycleChecklistRecord } from '@/services/operationsService';
import { ClipboardCheck } from 'lucide-react';

export default function EmployeeOnboardingPage() {
  const queryClient = useQueryClient();

  const { data: items = [], isLoading } = useQuery({
    queryKey: ['emp-my-onboarding'],
    queryFn: () => operationsService.listMyOnboarding(),
  });

  const updateItem = useMutation({
    mutationFn: ({ id, status }: { id: number; status: LifecycleChecklistRecord['status'] }) =>
      operationsService.updateChecklistStatus(id, status),
    onSuccess: () => {
      toast.success('Checklist updated');
      void queryClient.invalidateQueries({ queryKey: ['emp-my-onboarding'] });
    },
  });

  return (
    <DashboardShell>
      <PageHeader
        title="Onboarding & Offboarding"
        subtitle="Complete your assigned HR, IT, and compliance checklist items"
      />

      {isLoading ? (
        <PanelSpinner />
      ) : items.length === 0 ? (
        <div className="p-10 rounded-2xl border border-[var(--border)] bg-[var(--surface)] text-center text-xs text-[var(--text-secondary)]">
          <ClipboardCheck className="w-6 h-6 mx-auto mb-2 opacity-50" />
          No active onboarding or offboarding checklist items assigned to you.
        </div>
      ) : (
        <div className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl divide-y divide-[var(--border)]">
          {items.map((item) => (
            <div key={item.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <StatusBadge status={item.workflow_type} />
                  <span className="text-[11px] font-semibold text-[var(--text-secondary)]">{item.category}</span>
                </div>
                <p className="font-bold text-[var(--text-primary)]">{item.task_title}</p>
              </div>
              <select
                value={item.status}
                onChange={(e) =>
                  updateItem.mutate({
                    id: item.id,
                    status: e.target.value as LifecycleChecklistRecord['status'],
                  })
                }
                className="px-3 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] text-xs font-semibold"
              >
                <option value="PENDING">PENDING</option>
                <option value="IN_PROGRESS">IN PROGRESS</option>
                <option value="COMPLETED">COMPLETED</option>
              </select>
            </div>
          ))}
        </div>
      )}
    </DashboardShell>
  );
}
