'use client';

import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { PageHeader, PanelSpinner, StatCard, StatusBadge, formatDateStr } from '@/components/shared/UiPrimitives';
import { operationsService } from '@/services/operationsService';
import { CheckCircle2, Clock, Plus, Trash2 } from 'lucide-react';

export default function EmployeeTimesheetsPage() {
  const queryClient = useQueryClient();
  const [projectId, setProjectId] = useState('');
  const [workDate, setWorkDate] = useState(new Date().toISOString().slice(0, 10));
  const [hours, setHours] = useState('8');
  const [taskSummary, setTaskSummary] = useState('');
  const [billable, setBillable] = useState(true);

  const { data: entries = [], isLoading } = useQuery({
    queryKey: ['emp-my-timesheets'],
    queryFn: () => operationsService.listMyTimesheets(),
  });

  const { data: projects = [] } = useQuery({
    queryKey: ['emp-projects'],
    queryFn: () => operationsService.listProjects(),
  });

  const logMutation = useMutation({
    mutationFn: () =>
      operationsService.logTimesheet({
        project_id: projectId ? Number(projectId) : null,
        work_date: workDate,
        hours: Number(hours),
        task_summary: taskSummary,
        billable,
      }),
    onSuccess: () => {
      toast.success('Timesheet entry submitted');
      setTaskSummary('');
      void queryClient.invalidateQueries({ queryKey: ['emp-my-timesheets'] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => operationsService.deleteTimesheet(id),
    onSuccess: () => {
      toast.success('Timesheet entry deleted');
      void queryClient.invalidateQueries({ queryKey: ['emp-my-timesheets'] });
    },
  });

  const totalHours = entries.reduce((sum, e) => sum + Number(e.hours || 0), 0);
  const approvedHours = entries
    .filter((e) => e.status === 'APPROVED')
    .reduce((sum, e) => sum + Number(e.hours || 0), 0);

  return (
    <DashboardShell>
      <PageHeader
        title="My Timesheets"
        subtitle="Log daily project hours and track approval status"
      />

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (taskSummary.trim().length < 3) {
            toast.error('Please enter a brief task summary (min 3 characters).');
            return;
          }
          logMutation.mutate();
        }}
        className="mb-6 p-5 rounded-2xl bg-[var(--surface)] border border-[var(--border)] grid sm:grid-cols-6 gap-3 items-end"
      >
        <div>
          <label className="block text-xs font-bold mb-1">Project</label>
          <select value={projectId} onChange={(e) => setProjectId(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] text-sm">
            <option value="">General Operations</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({p.code})
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-bold mb-1">Date</label>
          <input type="date" required value={workDate} onChange={(e) => setWorkDate(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] text-sm" />
        </div>
        <div>
          <label className="block text-xs font-bold mb-1">Hours</label>
          <input type="number" required min="0.5" max="24" step="0.5" value={hours} onChange={(e) => setHours(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] text-sm" />
        </div>
        <div className="sm:col-span-2">
          <label className="block text-xs font-bold mb-1">Work Summary</label>
          <input required value={taskSummary} onChange={(e) => setTaskSummary(e.target.value)} placeholder="What did you work on?" className="w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] text-sm" />
        </div>
        <div className="flex items-center gap-2">
          <label className="flex items-center gap-1.5 text-xs font-semibold cursor-pointer">
            <input type="checkbox" checked={billable} onChange={(e) => setBillable(e.target.checked)} />
            <span>Billable</span>
          </label>
          <button type="submit" disabled={logMutation.isPending} className="flex-1 inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl bg-[#2563EB] text-white text-xs font-bold">
            <Plus className="w-3.5 h-3.5" /> Log
          </button>
        </div>
      </form>

      {isLoading ? (
        <PanelSpinner />
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <StatCard title="Total Logged" value={`${totalHours.toFixed(1)} hrs`} icon={Clock} accent="blue" />
            <StatCard title="Approved Hours" value={`${approvedHours.toFixed(1)} hrs`} icon={CheckCircle2} accent="emerald" />
          </div>

          <div className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[var(--surface-elevated)] text-[var(--text-secondary)] uppercase font-bold border-b border-[var(--border)]">
                  <tr>
                    <th className="px-4 py-3.5">Date</th>
                    <th className="px-4 py-3.5">Project</th>
                    <th className="px-4 py-3.5">Summary</th>
                    <th className="px-4 py-3.5">Hours</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-4 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {entries.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-[var(--text-secondary)]">
                        No timesheet entries logged yet.
                      </td>
                    </tr>
                  ) : (
                    entries.map((entry) => (
                      <tr key={entry.id}>
                        <td className="px-4 py-3 font-medium">{formatDateStr(entry.work_date)}</td>
                        <td className="px-4 py-3">{entry.project_name || 'General Operations'}</td>
                        <td className="px-4 py-3">{entry.task_summary}</td>
                        <td className="px-4 py-3 font-mono font-bold">{entry.hours}h</td>
                        <td className="px-4 py-3"><StatusBadge status={entry.status} /></td>
                        <td className="px-4 py-3 text-right">
                          {entry.status !== 'APPROVED' && (
                            <button
                              type="button"
                              onClick={() => deleteMutation.mutate(entry.id)}
                              className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-500/10"
                              title="Delete entry"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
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
