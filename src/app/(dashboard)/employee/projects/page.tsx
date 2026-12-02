'use client';

import React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { PageHeader, PanelSpinner, StatCard, StatusBadge, formatDateStr } from '@/components/shared/UiPrimitives';
import { operationsService, type ProjectTaskRecord } from '@/services/operationsService';
import { CheckCircle2, FolderKanban, ListTodo } from 'lucide-react';

export default function EmployeeProjectsPage() {
  const queryClient = useQueryClient();

  const { data: projects = [], isLoading: loadingProjects } = useQuery({
    queryKey: ['emp-projects'],
    queryFn: () => operationsService.listProjects(),
  });

  const { data: tasks = [], isLoading: loadingTasks } = useQuery({
    queryKey: ['emp-my-tasks'],
    queryFn: () => operationsService.listMyTasks(),
  });

  const updateTask = useMutation({
    mutationFn: ({ id, status }: { id: number; status: ProjectTaskRecord['status'] }) =>
      operationsService.updateTaskStatus(id, status),
    onSuccess: () => {
      toast.success('Task status updated');
      void queryClient.invalidateQueries({ queryKey: ['emp-my-tasks'] });
      void queryClient.invalidateQueries({ queryKey: ['emp-projects'] });
    },
  });

  const doneCount = tasks.filter((t) => t.status === 'DONE').length;

  return (
    <DashboardShell>
      <PageHeader
        title="Projects & My Tasks"
        subtitle="Track assigned deliverables and organization project milestones"
      />

      {loadingProjects || loadingTasks ? (
        <PanelSpinner />
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <StatCard title="Active Projects" value={projects.length} icon={FolderKanban} accent="blue" />
            <StatCard title="My Assigned Tasks" value={tasks.length} icon={ListTodo} accent="violet" />
            <StatCard title="Completed" value={doneCount} icon={CheckCircle2} accent="emerald" />
          </div>

          <div className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl p-5 space-y-4">
            <h2 className="text-sm font-bold text-[var(--text-primary)]">My Assigned Tasks</h2>
            {tasks.length === 0 ? (
              <p className="text-xs text-[var(--text-secondary)] py-6 text-center">
                No tasks assigned to you yet.
              </p>
            ) : (
              <div className="divide-y divide-[var(--border)]">
                {tasks.map((t) => (
                  <div key={t.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                    <div>
                      <p className="font-bold text-[var(--text-primary)]">{t.title}</p>
                      <p className="text-[var(--text-secondary)]">
                        {t.project_name || 'Project'} {t.due_date ? `• Due ${formatDateStr(t.due_date)}` : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={t.priority} />
                      <select
                        value={t.status}
                        onChange={(e) =>
                          updateTask.mutate({
                            id: t.id,
                            status: e.target.value as ProjectTaskRecord['status'],
                          })
                        }
                        className="px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] text-xs font-semibold"
                      >
                        <option value="TODO">TODO</option>
                        <option value="IN_PROGRESS">IN PROGRESS</option>
                        <option value="IN_REVIEW">IN REVIEW</option>
                        <option value="DONE">DONE</option>
                      </select>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
