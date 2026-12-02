'use client';

import React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { PageHeader, PanelSpinner, StatCard, StatusBadge, formatDateStr } from '@/components/shared/UiPrimitives';
import { operationsService } from '@/services/operationsService';
import { Check, CheckCircle2, Clock, FileClock, X } from 'lucide-react';

export default function AdminTimesheetsPage() {
  const queryClient = useQueryClient();

  const { data: entries = [], isLoading } = useQuery({
    queryKey: ['admin-timesheets'],
    queryFn: () => operationsService.listTimesheets(),
  });

  const reviewMutation = useMutation({
    mutationFn: ({ id, status }: { id: number; status: 'APPROVED' | 'REJECTED' }) =>
      operationsService.reviewTimesheet(id, status),
    onSuccess: () => {
      toast.success('Timesheet reviewed');
      void queryClient.invalidateQueries({ queryKey: ['admin-timesheets'] });
    },
  });

  const totalHours = entries.reduce((sum, e) => sum + Number(e.hours || 0), 0);
  const approvedHours = entries
    .filter((e) => e.status === 'APPROVED')
    .reduce((sum, e) => sum + Number(e.hours || 0), 0);
  const pendingCount = entries.filter((e) => e.status === 'SUBMITTED').length;

  return (
    <DashboardShell requireAdmin>
      <PageHeader
        title="Timesheet Management"
        subtitle="Review submitted project hours, billable logs, and employee approvals"
      />

      {isLoading ? (
        <PanelSpinner />
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <StatCard title="Total Logged Hours" value={`${totalHours.toFixed(1)} hrs`} icon={Clock} accent="blue" />
            <StatCard title="Approved Hours" value={`${approvedHours.toFixed(1)} hrs`} icon={CheckCircle2} accent="emerald" />
            <StatCard title="Pending Approvals" value={pendingCount} icon={FileClock} accent="amber" />
          </div>

          <div className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[var(--surface-elevated)] text-[var(--text-secondary)] uppercase font-bold border-b border-[var(--border)]">
                  <tr>
                    <th className="px-4 py-3.5">Employee</th>
                    <th className="px-4 py-3.5">Date &amp; Project</th>
                    <th className="px-4 py-3.5">Summary</th>
                    <th className="px-4 py-3.5">Hours</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-4 py-3.5 text-right">Review</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {entries.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-[var(--text-secondary)]">
                        No timesheet entries submitted yet.
                      </td>
                    </tr>
                  ) : (
                    entries.map((entry) => (
                      <tr key={entry.id}>
                        <td className="px-4 py-3 font-bold">
                          {entry.employee_name} <span className="font-mono text-[var(--text-secondary)]">({entry.employee_code})</span>
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-semibold">{formatDateStr(entry.work_date)}</p>
                          <p className="text-[var(--text-secondary)]">{entry.project_name || 'General Operations'}</p>
                        </td>
                        <td className="px-4 py-3">
                          <p>{entry.task_summary}</p>
                          <span className="text-[10px] text-cyan-500 font-semibold">
                            {entry.billable ? 'Billable' : 'Non-Billable'}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-mono font-bold">{entry.hours}h</td>
                        <td className="px-4 py-3"><StatusBadge status={entry.status} /></td>
                        <td className="px-4 py-3 text-right space-x-1">
                          {entry.status === 'SUBMITTED' && (
                            <>
                              <button
                                type="button"
                                onClick={() => reviewMutation.mutate({ id: entry.id, status: 'APPROVED' })}
                                className="p-1.5 rounded-lg bg-emerald-500/15 text-emerald-500 hover:bg-emerald-500/25"
                                title="Approve"
                              >
                                <Check className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => reviewMutation.mutate({ id: entry.id, status: 'REJECTED' })}
                                className="p-1.5 rounded-lg bg-rose-500/15 text-rose-500 hover:bg-rose-500/25"
                                title="Reject"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
