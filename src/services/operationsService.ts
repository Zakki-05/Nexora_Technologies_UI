import apiClient from '@/services/apiClient';

export interface ProjectRecord {
  id: number;
  name: string;
  code: string;
  description?: string | null;
  department_id?: number | null;
  manager_employee_id?: number | null;
  status: 'PLANNING' | 'ACTIVE' | 'ON_HOLD' | 'COMPLETED';
  priority: 'LOW' | 'MEDIUM' | 'HIGH';
  start_date?: string | null;
  due_date?: string | null;
  task_count: number;
  completed_task_count: number;
  created_at: string;
}

export interface ProjectTaskRecord {
  id: number;
  project_id: number;
  project_name?: string | null;
  assignee_employee_id?: number | null;
  assignee_name?: string | null;
  title: string;
  description?: string | null;
  status: 'TODO' | 'IN_PROGRESS' | 'IN_REVIEW' | 'DONE';
  priority: 'LOW' | 'MEDIUM' | 'HIGH';
  due_date?: string | null;
  estimated_hours?: number | string | null;
  created_at: string;
}

export interface AssetRecord {
  id: number;
  asset_tag: string;
  name: string;
  category: 'LAPTOP' | 'MONITOR' | 'MOBILE' | 'ACCESS_CARD' | 'OTHER';
  serial_number?: string | null;
  status: 'AVAILABLE' | 'ASSIGNED' | 'MAINTENANCE' | 'RETIRED';
  assigned_to_employee_id?: number | null;
  assigned_employee_name?: string | null;
  assigned_employee_code?: string | null;
  assigned_date?: string | null;
  purchase_date?: string | null;
  purchase_cost?: number | string | null;
  notes?: string | null;
  created_at: string;
}

export interface LifecycleChecklistRecord {
  id: number;
  employee_id: number;
  employee_name?: string | null;
  employee_code?: string | null;
  workflow_type: 'ONBOARDING' | 'OFFBOARDING';
  task_title: string;
  category: 'IT_SETUP' | 'HR_DOCS' | 'PAYROLL' | 'ASSET_RETURN' | 'EXIT_INTERVIEW';
  status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED';
  due_date?: string | null;
  assigned_owner?: string | null;
  notes?: string | null;
  completed_at?: string | null;
  created_at: string;
}

export interface TimesheetRecord {
  id: number;
  employee_id: number;
  employee_name?: string | null;
  employee_code?: string | null;
  project_id?: number | null;
  project_name?: string | null;
  work_date: string;
  hours: number | string;
  task_summary: string;
  billable: boolean;
  status: 'DRAFT' | 'SUBMITTED' | 'APPROVED' | 'REJECTED';
  reviewer_remarks?: string | null;
  reviewed_at?: string | null;
  created_at: string;
}

export const operationsService = {
  // Projects & Tasks
  listProjects: async (): Promise<ProjectRecord[]> => {
    const res = await apiClient.get<ProjectRecord[]>('/projects');
    return res.data;
  },
  createProject: async (payload: {
    name: string;
    code: string;
    description?: string;
    priority?: string;
    due_date?: string;
  }): Promise<ProjectRecord> => {
    const res = await apiClient.post<ProjectRecord>('/projects', payload);
    return res.data;
  },
  deleteProject: async (projectId: number): Promise<void> => {
    await apiClient.delete(`/projects/${projectId}`);
  },
  listProjectTasks: async (projectId: number): Promise<ProjectTaskRecord[]> => {
    const res = await apiClient.get<ProjectTaskRecord[]>(`/projects/${projectId}/tasks`);
    return res.data;
  },
  listMyTasks: async (): Promise<ProjectTaskRecord[]> => {
    const res = await apiClient.get<ProjectTaskRecord[]>('/projects/tasks/me');
    return res.data;
  },
  createTask: async (
    projectId: number,
    payload: {
      title: string;
      assignee_employee_id?: number | null;
      priority?: string;
      due_date?: string;
      estimated_hours?: number;
    }
  ): Promise<ProjectTaskRecord> => {
    const res = await apiClient.post<ProjectTaskRecord>(`/projects/${projectId}/tasks`, payload);
    return res.data;
  },
  updateTaskStatus: async (
    taskId: number,
    status: ProjectTaskRecord['status']
  ): Promise<ProjectTaskRecord> => {
    const res = await apiClient.patch<ProjectTaskRecord>(`/projects/tasks/${taskId}`, { status });
    return res.data;
  },

  // Assets
  listAssets: async (): Promise<AssetRecord[]> => {
    const res = await apiClient.get<AssetRecord[]>('/assets');
    return res.data;
  },
  listMyAssets: async (): Promise<AssetRecord[]> => {
    const res = await apiClient.get<AssetRecord[]>('/assets/me');
    return res.data;
  },
  createAsset: async (payload: {
    asset_tag: string;
    name: string;
    category: string;
    serial_number?: string;
    assigned_to_employee_id?: number | null;
    purchase_cost?: number;
  }): Promise<AssetRecord> => {
    const res = await apiClient.post<AssetRecord>('/assets', payload);
    return res.data;
  },
  assignAsset: async (
    assetId: number,
    payload: { employee_id?: number | null; status?: string; notes?: string }
  ): Promise<AssetRecord> => {
    const res = await apiClient.patch<AssetRecord>(`/assets/${assetId}/assign`, payload);
    return res.data;
  },
  deleteAsset: async (assetId: number): Promise<void> => {
    await apiClient.delete(`/assets/${assetId}`);
  },

  // Onboarding & Offboarding
  listOnboarding: async (workflowType?: string): Promise<LifecycleChecklistRecord[]> => {
    const res = await apiClient.get<LifecycleChecklistRecord[]>('/onboarding', {
      params: workflowType ? { workflow_type: workflowType } : undefined,
    });
    return res.data;
  },
  listMyOnboarding: async (): Promise<LifecycleChecklistRecord[]> => {
    const res = await apiClient.get<LifecycleChecklistRecord[]>('/onboarding/me');
    return res.data;
  },
  createChecklistItem: async (payload: {
    employee_id: number;
    workflow_type: 'ONBOARDING' | 'OFFBOARDING';
    task_title: string;
    category: string;
    assigned_owner?: string;
    due_date?: string;
  }): Promise<LifecycleChecklistRecord> => {
    const res = await apiClient.post<LifecycleChecklistRecord>('/onboarding', payload);
    return res.data;
  },
  seedLifecycleTemplate: async (
    employeeId: number,
    workflowType: 'ONBOARDING' | 'OFFBOARDING'
  ): Promise<LifecycleChecklistRecord[]> => {
    const res = await apiClient.post<LifecycleChecklistRecord[]>('/onboarding/seed-template', {
      employee_id: employeeId,
      workflow_type: workflowType,
    });
    return res.data;
  },
  updateChecklistStatus: async (
    itemId: number,
    status: LifecycleChecklistRecord['status']
  ): Promise<LifecycleChecklistRecord> => {
    const res = await apiClient.patch<LifecycleChecklistRecord>(`/onboarding/${itemId}`, { status });
    return res.data;
  },
  deleteChecklistItem: async (itemId: number): Promise<void> => {
    await apiClient.delete(`/onboarding/${itemId}`);
  },

  // Timesheets
  listTimesheets: async (): Promise<TimesheetRecord[]> => {
    const res = await apiClient.get<TimesheetRecord[]>('/timesheets');
    return res.data;
  },
  listMyTimesheets: async (): Promise<TimesheetRecord[]> => {
    const res = await apiClient.get<TimesheetRecord[]>('/timesheets/me');
    return res.data;
  },
  logTimesheet: async (payload: {
    project_id?: number | null;
    work_date: string;
    hours: number;
    task_summary: string;
    billable: boolean;
  }): Promise<TimesheetRecord> => {
    const res = await apiClient.post<TimesheetRecord>('/timesheets', payload);
    return res.data;
  },
  reviewTimesheet: async (
    entryId: number,
    status: 'APPROVED' | 'REJECTED',
    reviewerRemarks?: string
  ): Promise<TimesheetRecord> => {
    const res = await apiClient.patch<TimesheetRecord>(`/timesheets/${entryId}/review`, {
      status,
      reviewer_remarks: reviewerRemarks,
    });
    return res.data;
  },
  deleteTimesheet: async (entryId: number): Promise<void> => {
    await apiClient.delete(`/timesheets/${entryId}`);
  },
};
