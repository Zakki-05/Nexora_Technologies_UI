'use client';

import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { PageHeader, PanelSpinner, StatCard, StatusBadge, formatINR } from '@/components/shared/UiPrimitives';
import { operationsService } from '@/services/operationsService';
import { hrService } from '@/services/hrService';
import { CheckCircle2, Laptop, PackageCheck, Plus, RotateCcw, Trash2 } from 'lucide-react';

export default function AdminAssetsPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [assetTag, setAssetTag] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState('LAPTOP');
  const [serialNumber, setSerialNumber] = useState('');
  const [purchaseCost, setPurchaseCost] = useState('');
  const [assigneeId, setAssigneeId] = useState('');

  const { data: assets = [], isLoading } = useQuery({
    queryKey: ['admin-assets'],
    queryFn: () => operationsService.listAssets(),
  });

  const { data: employeesPage } = useQuery({
    queryKey: ['admin-employees-brief'],
    queryFn: () => hrService.getEmployees({ page: 1, size: 1000 }),
  });

  const createAsset = useMutation({
    mutationFn: () =>
      operationsService.createAsset({
        asset_tag: assetTag,
        name,
        category,
        serial_number: serialNumber || undefined,
        purchase_cost: purchaseCost ? Number(purchaseCost) : undefined,
        assigned_to_employee_id: assigneeId ? Number(assigneeId) : null,
      }),
    onSuccess: () => {
      toast.success('Asset registered');
      setAssetTag('');
      setName('');
      setSerialNumber('');
      setPurchaseCost('');
      setAssigneeId('');
      setShowForm(false);
      void queryClient.invalidateQueries({ queryKey: ['admin-assets'] });
    },
  });

  const assignMutation = useMutation({
    mutationFn: ({ id, empId }: { id: number; empId: number | null }) =>
      operationsService.assignAsset(id, { employee_id: empId }),
    onSuccess: () => {
      toast.success('Asset assignment updated');
      void queryClient.invalidateQueries({ queryKey: ['admin-assets'] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => operationsService.deleteAsset(id),
    onSuccess: () => {
      toast.success('Asset deleted');
      void queryClient.invalidateQueries({ queryKey: ['admin-assets'] });
    },
  });

  const assignedCount = assets.filter((a) => a.status === 'ASSIGNED').length;
  const availableCount = assets.filter((a) => a.status === 'AVAILABLE').length;

  return (
    <DashboardShell requireAdmin>
      <PageHeader
        title="IT & Corporate Asset Management"
        subtitle="Track laptops, monitors, mobile devices, and employee allocations"
        actions={
          <button
            type="button"
            onClick={() => setShowForm((s) => !s)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#2563EB] text-white text-xs font-bold"
          >
            <Plus className="w-4 h-4" /> Register Asset
          </button>
        }
      />

      {showForm && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createAsset.mutate();
          }}
          className="mb-6 p-5 rounded-2xl bg-[var(--surface)] border border-[var(--border)] grid sm:grid-cols-6 gap-3 items-end"
        >
          <div>
            <label className="block text-xs font-bold mb-1">Asset Tag</label>
            <input required value={assetTag} onChange={(e) => setAssetTag(e.target.value)} placeholder="AST-1001" className="w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] text-sm" />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold mb-1">Device / Asset Name</label>
            <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="MacBook Pro 14 M3" className="w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] text-sm" />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">Category</label>
            <select value={category} onChange={(e) => setCategory(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] text-sm">
              <option value="LAPTOP">Laptop</option>
              <option value="MONITOR">Monitor</option>
              <option value="MOBILE">Mobile</option>
              <option value="ACCESS_CARD">Access Card</option>
              <option value="OTHER">Other</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">Assign To</label>
            <select value={assigneeId} onChange={(e) => setAssigneeId(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] text-sm">
              <option value="">Available Pool</option>
              {(employeesPage?.items || []).map((emp) => (
                <option key={emp.id} value={emp.id}>
                  {emp.full_name}
                </option>
              ))}
            </select>
          </div>
          <div className="flex gap-2">
            <input type="number" min="0" placeholder="Cost (INR)" value={purchaseCost} onChange={(e) => setPurchaseCost(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] text-xs" />
            <button type="submit" disabled={createAsset.isPending} className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold shrink-0">
              Save
            </button>
          </div>
        </form>
      )}

      {isLoading ? (
        <PanelSpinner />
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <StatCard title="Total Assets" value={assets.length} icon={Laptop} accent="blue" />
            <StatCard title="Assigned" value={assignedCount} icon={PackageCheck} accent="emerald" />
            <StatCard title="Available" value={availableCount} icon={CheckCircle2} accent="violet" />
          </div>

          <div className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[var(--surface-elevated)] text-[var(--text-secondary)] uppercase font-bold border-b border-[var(--border)]">
                  <tr>
                    <th className="px-4 py-3.5">Tag &amp; Asset</th>
                    <th className="px-4 py-3.5">Category</th>
                    <th className="px-4 py-3.5">Assigned Employee</th>
                    <th className="px-4 py-3.5">Value</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-4 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {assets.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-[var(--text-secondary)]">
                        No assets registered yet.
                      </td>
                    </tr>
                  ) : (
                    assets.map((a) => (
                      <tr key={a.id}>
                        <td className="px-4 py-3">
                          <span className="font-mono text-blue-500 font-bold">{a.asset_tag}</span>
                          <p className="font-semibold text-[var(--text-primary)]">{a.name}</p>
                        </td>
                        <td className="px-4 py-3">{a.category}</td>
                        <td className="px-4 py-3">
                          <select
                            value={a.assigned_to_employee_id ?? ''}
                            onChange={(e) =>
                              assignMutation.mutate({
                                id: a.id,
                                empId: e.target.value ? Number(e.target.value) : null,
                              })
                            }
                            className="px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] text-xs"
                          >
                            <option value="">Unassigned (Pool)</option>
                            {a.assigned_to_employee_id &&
                              !(employeesPage?.items || []).some((emp) => emp.id === a.assigned_to_employee_id) && (
                                <option value={a.assigned_to_employee_id}>
                                  {a.assigned_employee_name || `Employee #${a.assigned_to_employee_id}`}
                                  {a.assigned_employee_code ? ` (${a.assigned_employee_code})` : ''}
                                </option>
                              )}
                            {(employeesPage?.items || []).map((emp) => (
                              <option key={emp.id} value={emp.id}>
                                {emp.full_name} ({emp.employee_code})
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="px-4 py-3 font-mono">{a.purchase_cost ? formatINR(a.purchase_cost) : '—'}</td>
                        <td className="px-4 py-3"><StatusBadge status={a.status} /></td>
                        <td className="px-4 py-3 text-right space-x-1">
                          {a.assigned_to_employee_id && (
                            <button
                              type="button"
                              onClick={() => assignMutation.mutate({ id: a.id, empId: null })}
                              title="Return to pool"
                              className="p-1.5 rounded-lg text-amber-500 hover:bg-amber-500/10"
                            >
                              <RotateCcw className="w-4 h-4" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => deleteMutation.mutate(a.id)}
                            title="Delete asset"
                            className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-500/10"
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
