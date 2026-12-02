'use client';

import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { PageHeader, PanelSpinner, StatCard, StatusBadge, formatDateStr } from '@/components/shared/UiPrimitives';
import { operationsService, type ProjectTaskRecord } from '@/services/operationsService';
import { hrService } from '@/services/hrService';
import { CheckCircle2, FolderKanban, ListTodo, Plus, Trash2 } from 'lucide-react';

export default function AdminProjectsPage() {
  const queryClient = useQueryClient();
  const [selectedProjectId, setSelectedProjectId] = useState<number | null>(null);
  const [showProjectForm, setShowProjectForm] = useState(false);
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [priority, setPriority] = useState('MEDIUM');
  const [dueDate, setDueDate] = useState('');

  const [taskTitle, setTaskTitle] = useState('');
  const [assigneeId, setAssigneeId] = useState('');
  const [taskHours, setTaskHours] = useState('8');

  const { data: projects = [], isLoading } = useQuery({
    queryKey: ['admin-projects'],
    queryFn: () => operationsService.listProjects(),
  });

  const { data: employeesPage } = useQuery({
    queryKey: ['admin-employees-brief'],
    queryFn: () => hrService.getEmployees({ page: 1, size: 1000 }),
  });

  const activeProjectId = selectedProjectId ?? projects[0]?.id ?? null;

  const { data: tasks = [], isLoading: loadingTasks } = useQuery({
    queryKey: ['project-tasks', activeProjectId],
    queryFn: () => operationsService.listProjectTasks(activeProjectId as number),
    enabled: Boolean(activeProjectId),
  });

  const createProject = useMutation({
    mutationFn: () =>
      operationsService.createProject({
        name,
        code,
        priority,
        due_date: dueDate || undefined,
      }),
    onSuccess: (created) => {
      toast.success('Project created');
      setName('');
      setCode('');
      setDueDate('');
      setShowProjectForm(false);
      setSelectedProjectId(created.id);
      void queryClient.invalidateQueries({ queryKey: ['admin-projects'] });
    },
  });

  const deleteProject = useMutation({
    mutationFn: (id: number) => operationsService.deleteProject(id),
    onSuccess: () => {
      toast.success('Project deleted');
      setSelectedProjectId(null);
      void queryClient.invalidateQueries({ queryKey: ['admin-projects'] });
    },
  });

  const createTask = useMutation({
    mutationFn: () =>
      operationsService.createTask(activeProjectId as number, {
        title: taskTitle,
        assignee_employee_id: assigneeId ? Number(assigneeId) : null,
        estimated_hours: taskHours ? Number(taskHours) : undefined,
      }),
    onSuccess: () => {
      toast.success('Task added');
      setTaskTitle('');
      void queryClient.invalidateQueries({ queryKey: ['project-tasks', activeProjectId] });
      void queryClient.invalidateQueries({ queryKey: ['admin-projects'] });
    },
  });

  const updateTask = useMutation({
    mutationFn: ({ id, status }: { id: number; status: ProjectTaskRecord['status'] }) =>
      operationsService.updateTaskStatus(id, status),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['project-tasks', activeProjectId] });
      void queryClient.invalidateQueries({ queryKey: ['admin-projects'] });
    },
  });

  const totalTasks = projects.reduce((acc, p) => acc + p.task_count, 0);
  const doneTasks = projects.reduce((acc, p) => acc + p.completed_task_count, 0);

  return (
    <DashboardShell requireAdmin>
      <PageHeader
        title="Project & Task Management"
        subtitle="Organize company initiatives, assign tasks, and track delivery milestones"
        actions={
          <button
            type="button"
            onClick={() => setShowProjectForm((s) => !s)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#2563EB] text-white text-xs font-bold"
          >
            <Plus className="w-4 h-4" /> New Project
          </button>
        }
      />

      {showProjectForm && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createProject.mutate();
          }}
          className="mb-6 p-5 rounded-2xl bg-[var(--surface)] border border-[var(--border)] grid sm:grid-cols-5 gap-3 items-end"
        >
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold mb-1">Project Name</label>
            <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Nexora Mobile 3.0" className="w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] text-sm" />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">Code</label>
            <input required value={code} onChange={(e) => setCode(e.target.value)} placeholder="NEX-30" className="w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] text-sm" />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">Priority</label>
            <select value={priority} onChange={(e) => setPriority(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] text-sm">
              <option value="LOW">Low</option>
              <option value="MEDIUM">Medium</option>
              <option value="HIGH">High</option>
            </select>
          </div>
          <div className="flex gap-2">
            <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] text-xs" />
            <button type="submit" disabled={createProject.isPending} className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold shrink-0">
              Create
            </button>
          </div>
        </form>
      )}

      {isLoading ? (
        <PanelSpinner />
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <StatCard title="Active Projects" value={projects.length} icon={FolderKanban} accent="blue" />
            <StatCard title="Total Tasks" value={totalTasks} icon={ListTodo} accent="violet" />
            <StatCard title="Completed Tasks" value={doneTasks} icon={CheckCircle2} accent="emerald" />
          </div>

          <div className="grid lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 space-y-3">
              {projects.length === 0 ? (
                <div className="p-8 rounded-2xl border border-[var(--border)] bg-[var(--surface)] text-center text-xs text-[var(--text-secondary)]">
                  No projects yet. Click &ldquo;New Project&rdquo; to create one.
                </div>
              ) : (
                projects.map((p) => (
                  <div
                    key={p.id}
                    onClick={() => setSelectedProjectId(p.id)}
                    className={`p-4 rounded-2xl border cursor-pointer transition-colors ${
                      p.id === activeProjectId
                        ? 'border-blue-500 bg-blue-500/5'
                        : 'border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-elevated)]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="font-mono text-[11px] font-bold text-blue-500">{p.code}</span>
                        <h3 className="text-sm font-bold text-[var(--text-primary)]">{p.name}</h3>
                        <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                          {p.completed_task_count}/{p.task_count} tasks done {p.due_date ? `• Due ${formatDateStr(p.due_date)}` : ''}
                        </p>
                      </div>
                      <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                        <StatusBadge status={p.status} />
                        <button
                          type="button"
                          onClick={() => deleteProject.mutate(p.id)}
                          className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-500/10"
                          title="Delete project"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="lg:col-span-7 p-5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] space-y-4">
              <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
                <h2 className="text-sm font-bold text-[var(--text-primary)]">
                  {projects.find((p) => p.id === activeProjectId)?.name || 'Project Tasks'}
                </h2>
              </div>

              {activeProjectId && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    createTask.mutate();
                  }}
                  className="grid sm:grid-cols-4 gap-2"
                >
                  <input required value={taskTitle} onChange={(e) => setTaskTitle(e.target.value)} placeholder="New task title..." className="sm:col-span-2 px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] text-xs" />
                  <select value={assigneeId} onChange={(e) => setAssigneeId(e.target.value)} className="px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] text-xs">
                    <option value="">Unassigned</option>
                    {(employeesPage?.items || []).map((emp) => (
                      <option key={emp.id} value={emp.id}>
                        {emp.full_name} ({emp.employee_code})
                      </option>
                    ))}
                  </select>
                  <div className="flex gap-1.5">
                    <input type="number" min="1" step="0.5" value={taskHours} onChange={(e) => setTaskHours(e.target.value)} className="w-16 px-2 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] text-xs" title="Est. hours" />
                    <button type="submit" disabled={createTask.isPending} className="flex-1 px-3 py-2 rounded-xl bg-[#2563EB] text-white text-xs font-bold">
                      Add
                    </button>
                  </div>
                </form>
              )}

              {loadingTasks ? (
                <PanelSpinner />
              ) : tasks.length === 0 ? (
                <p className="text-xs text-[var(--text-secondary)] py-8 text-center">No tasks in this project yet.</p>
              ) : (
                <div className="divide-y divide-[var(--border)]">
                  {tasks.map((t) => (
                    <div key={t.id} className="py-3 flex items-center justify-between gap-3 text-xs">
                      <div>
                        <p className="font-semibold text-[var(--text-primary)]">{t.title}</p>
                        <p className="text-[var(--text-secondary)]">
                          {t.assignee_name || 'Unassigned'} {t.estimated_hours ? `• ${t.estimated_hours}h est.` : ''}
                        </p>
                      </div>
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
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
