'use client';

import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { PageHeader, PanelSpinner, StatCard, StatusBadge } from '@/components/shared/UiPrimitives';
import { operationsService, type LifecycleChecklistRecord } from '@/services/operationsService';
import { hrService } from '@/services/hrService';
import { CheckCircle2, ClipboardCheck, Plus, Sparkles, Trash2, UserMinus, UserPlus } from 'lucide-react';

export default function AdminOnboardingPage() {
  const queryClient = useQueryClient();
  const [filterType, setFilterType] = useState<'ALL' | 'ONBOARDING' | 'OFFBOARDING'>('ALL');
  const [employeeId, setEmployeeId] = useState('');
  const [workflowType, setWorkflowType] = useState<'ONBOARDING' | 'OFFBOARDING'>('ONBOARDING');
  const [taskTitle, setTaskTitle] = useState('');
  const [category, setCategory] = useState('HR_DOCS');

  const { data: items = [], isLoading } = useQuery({
    queryKey: ['admin-onboarding', filterType],
    queryFn: () => operationsService.listOnboarding(filterType === 'ALL' ? undefined : filterType),
  });

  const { data: employeesPage } = useQuery({
    queryKey: ['admin-employees-brief'],
    queryFn: () => hrService.getEmployees({ page: 1, size: 1000 }),
  });

  const createItem = useMutation({
    mutationFn: () =>
      operationsService.createChecklistItem({
        employee_id: Number(employeeId),
        workflow_type: workflowType,
        task_title: taskTitle,
        category,
      }),
    onSuccess: () => {
      toast.success('Checklist item added');
      setTaskTitle('');
      void queryClient.invalidateQueries({ queryKey: ['admin-onboarding'] });
    },
  });

  const seedTemplate = useMutation({
    mutationFn: () => operationsService.seedLifecycleTemplate(Number(employeeId), workflowType),
    onSuccess: () => {
      toast.success(`Standard ${workflowType.toLowerCase()} template created`);
      void queryClient.invalidateQueries({ queryKey: ['admin-onboarding'] });
    },
  });

  const updateStatus = useMutation({
    mutationFn: ({ id, status }: { id: number; status: LifecycleChecklistRecord['status'] }) =>
      operationsService.updateChecklistStatus(id, status),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin-onboarding'] });
    },
  });

  const deleteItem = useMutation({
    mutationFn: (id: number) => operationsService.deleteChecklistItem(id),
    onSuccess: () => {
      toast.success('Checklist item deleted');
      void queryClient.invalidateQueries({ queryKey: ['admin-onboarding'] });
    },
  });

  const onboardingCount = items.filter((i) => i.workflow_type === 'ONBOARDING').length;
  const offboardingCount = items.filter((i) => i.workflow_type === 'OFFBOARDING').length;
  const completedCount = items.filter((i) => i.status === 'COMPLETED').length;

  return (
    <DashboardShell requireAdmin>
      <PageHeader
        title="Employee Onboarding & Offboarding"
        subtitle="Manage new-hire provisioning, KYC checklists, and exit clearance workflows"
      />

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!employeeId) {
            toast.error('Please select an employee');
            return;
          }
          createItem.mutate();
        }}
        className="mb-6 p-5 rounded-2xl bg-[var(--surface)] border border-[var(--border)] grid sm:grid-cols-6 gap-3 items-end"
      >
        <div>
          <label className="block text-xs font-bold mb-1">Employee</label>
          <select required value={employeeId} onChange={(e) => setEmployeeId(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] text-sm">
            <option value="">Select Employee</option>
            {(employeesPage?.items || []).map((emp) => (
              <option key={emp.id} value={emp.id}>
                {emp.full_name} ({emp.employee_code})
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-bold mb-1">Workflow</label>
          <select value={workflowType} onChange={(e) => setWorkflowType(e.target.value as 'ONBOARDING' | 'OFFBOARDING')} className="w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] text-sm">
            <option value="ONBOARDING">Onboarding</option>
            <option value="OFFBOARDING">Offboarding</option>
          </select>
        </div>
        <div className="sm:col-span-2">
          <label className="block text-xs font-bold mb-1">Checklist Task</label>
          <input required value={taskTitle} onChange={(e) => setTaskTitle(e.target.value)} placeholder="e.g. Verify PAN & Bank Details" className="w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] text-sm" />
        </div>
        <div>
          <label className="block text-xs font-bold mb-1">Category</label>
          <select value={category} onChange={(e) => setCategory(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] text-sm">
            <option value="HR_DOCS">HR Docs</option>
            <option value="IT_SETUP">IT Setup</option>
            <option value="PAYROLL">Payroll</option>
            <option value="ASSET_RETURN">Asset Return</option>
            <option value="EXIT_INTERVIEW">Exit Interview</option>
          </select>
        </div>
        <div className="flex gap-2">
          <button type="submit" disabled={createItem.isPending} className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-[#2563EB] text-white text-xs font-bold">
            <Plus className="w-3.5 h-3.5" /> Add
          </button>
          <button
            type="button"
            disabled={!employeeId || seedTemplate.isPending}
            onClick={() => seedTemplate.mutate()}
            className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] text-xs font-bold disabled:opacity-40"
            title="Auto-create 3 standard tasks for selected employee"
          >
            <Sparkles className="w-3.5 h-3.5 text-cyan-500" /> Template
          </button>
        </div>
      </form>

      {isLoading ? (
        <PanelSpinner />
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <StatCard title="Onboarding Tasks" value={onboardingCount} icon={UserPlus} accent="blue" />
            <StatCard title="Offboarding Tasks" value={offboardingCount} icon={UserMinus} accent="amber" />
            <StatCard title="Completed" value={completedCount} icon={CheckCircle2} accent="emerald" />
          </div>

          <div className="flex gap-2">
            {(['ALL', 'ONBOARDING', 'OFFBOARDING'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilterType(tab)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border ${
                  filterType === tab
                    ? 'bg-[#2563EB] text-white border-[#2563EB]'
                    : 'bg-[var(--surface)] border-[var(--border)] text-[var(--text-secondary)]'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          <div className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[var(--surface-elevated)] text-[var(--text-secondary)] uppercase font-bold border-b border-[var(--border)]">
                  <tr>
                    <th className="px-4 py-3.5">Employee</th>
                    <th className="px-4 py-3.5">Workflow</th>
                    <th className="px-4 py-3.5">Task &amp; Category</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-4 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {items.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-8 text-center text-[var(--text-secondary)]">
                        <ClipboardCheck className="w-5 h-5 mx-auto mb-1 opacity-50" />
                        No onboarding or offboarding checklists yet.
                      </td>
                    </tr>
                  ) : (
                    items.map((item) => (
                      <tr key={item.id}>
                        <td className="px-4 py-3 font-bold">
                          {item.employee_name} <span className="font-mono text-[var(--text-secondary)]">({item.employee_code})</span>
                        </td>
                        <td className="px-4 py-3"><StatusBadge status={item.workflow_type} /></td>
                        <td className="px-4 py-3">
                          <p className="font-semibold text-[var(--text-primary)]">{item.task_title}</p>
                          <p className="text-[var(--text-secondary)]">{item.category}</p>
                        </td>
                        <td className="px-4 py-3">
                          <select
                            value={item.status}
                            onChange={(e) =>
                              updateStatus.mutate({
                                id: item.id,
                                status: e.target.value as LifecycleChecklistRecord['status'],
                              })
                            }
                            className="px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] text-xs font-semibold"
                          >
                            <option value="PENDING">PENDING</option>
                            <option value="IN_PROGRESS">IN PROGRESS</option>
                            <option value="COMPLETED">COMPLETED</option>
                          </select>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => deleteItem.mutate(item.id)}
                            className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-500/10"
                            title="Delete item"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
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
