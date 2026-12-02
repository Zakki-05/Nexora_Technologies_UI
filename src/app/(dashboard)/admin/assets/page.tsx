'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { PageHeader, PanelSpinner, StatCard, StatusBadge, formatINR } from '@/components/shared/UiPrimitives';
import { operationsService } from '@/services/operationsService';
import { hrService } from '@/services/hrService';
import type { Employee } from '@/types/hr';
import { CheckCircle2, ChevronDown, Laptop, PackageCheck, Plus, RotateCcw, Search, Trash2, X } from 'lucide-react';

interface SearchableEmployeeSelectProps {
  employees: Employee[];
  value: number | null;
  fallbackLabel?: string | null;
  emptyLabel: string;
  compact?: boolean;
  onChange: (employeeId: number | null) => void;
}

function SearchableEmployeeSelect({
  employees,
  value,
  fallbackLabel,
  emptyLabel,
  compact = false,
  onChange,
}: SearchableEmployeeSelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [coords, setCoords] = useState<{ top: number; left: number; width: number }>({
    top: 0,
    left: 0,
    width: 260,
  });
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const selectedEmp = useMemo(
    () => (value ? employees.find((e) => e.id === value) : undefined),
    [employees, value]
  );

  const displayLabel = selectedEmp
    ? `${selectedEmp.full_name} (${selectedEmp.employee_code})`
    : value
      ? fallbackLabel || `Employee #${value}`
      : emptyLabel;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return employees.slice(0, 60);
    return employees
      .filter(
        (e) =>
          e.full_name.toLowerCase().includes(q) ||
          e.employee_code.toLowerCase().includes(q) ||
          (e.position || '').toLowerCase().includes(q)
      )
      .slice(0, 60);
  }, [employees, query]);

  const openMenu = () => {
    if (buttonRef.current) {
      const rect = buttonRef.current.getBoundingClientRect();
      const width = Math.max(rect.width, 250);
      const maxLeft = typeof window !== 'undefined' ? window.innerWidth - width - 12 : rect.left;
      setCoords({
        top: rect.bottom + 4,
        left: Math.max(8, Math.min(rect.left, maxLeft)),
        width,
      });
    }
    setQuery('');
    setOpen(true);
  };

  useEffect(() => {
    if (!open) return;
    setTimeout(() => inputRef.current?.focus(), 0);
    const onPointerDown = (e: MouseEvent) => {
      if (
        menuRef.current &&
        !menuRef.current.contains(e.target as Node) &&
        buttonRef.current &&
        !buttonRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const onScroll = () => setOpen(false);
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    window.addEventListener('scroll', onScroll, true);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('scroll', onScroll, true);
    };
  }, [open]);

  return (
    <div className="relative">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => (open ? setOpen(false) : openMenu())}
        className={`w-full flex items-center justify-between gap-2 text-left border border-[var(--border)] bg-[var(--surface-elevated)] text-[var(--text-primary)] ${
          compact ? 'px-2.5 py-1.5 rounded-lg text-xs min-w-[190px]' : 'px-3 py-2 rounded-xl text-sm'
        }`}
      >
        <span className="truncate">{displayLabel}</span>
        <ChevronDown className="w-3.5 h-3.5 shrink-0 text-[var(--text-secondary)]" />
      </button>

      {open && (
        <div
          ref={menuRef}
          style={{ top: coords.top, left: coords.left, width: coords.width }}
          className="fixed z-50 rounded-xl border border-[var(--border)] bg-[var(--surface)] shadow-xl overflow-hidden"
        >
          <div className="p-2 border-b border-[var(--border)] bg-[var(--surface-elevated)] flex items-center gap-1.5">
            <Search className="w-3.5 h-3.5 text-[var(--text-secondary)] shrink-0" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name or EMP code..."
              className="w-full bg-transparent text-xs text-[var(--text-primary)] focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>
          <div className="max-h-56 overflow-y-auto py-1 text-xs">
            <button
              type="button"
              onClick={() => {
                onChange(null);
                setOpen(false);
              }}
              className={`w-full text-left px-3 py-2 hover:bg-[var(--surface-elevated)] ${
                value === null ? 'font-bold text-blue-500' : 'text-[var(--text-secondary)]'
              }`}
            >
              {emptyLabel}
            </button>
            {filtered.length === 0 ? (
              <p className="px-3 py-2 text-[var(--text-secondary)]">No matching employees</p>
            ) : (
              filtered.map((emp) => (
                <button
                  key={emp.id}
                  type="button"
                  onClick={() => {
                    onChange(emp.id);
                    setOpen(false);
                  }}
                  className={`w-full text-left px-3 py-2 hover:bg-[var(--surface-elevated)] flex items-center justify-between gap-2 ${
                    value === emp.id ? 'bg-blue-500/10 text-blue-500 font-semibold' : 'text-[var(--text-primary)]'
                  }`}
                >
                  <span className="truncate">{emp.full_name}</span>
                  <span className="font-mono text-[10px] text-[var(--text-secondary)] shrink-0">
                    {emp.employee_code}
                  </span>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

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
            <SearchableEmployeeSelect
              employees={employeesPage?.items || []}
              value={assigneeId ? Number(assigneeId) : null}
              emptyLabel="Available Pool"
              onChange={(empId) => setAssigneeId(empId ? String(empId) : '')}
            />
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
                          <SearchableEmployeeSelect
                            compact
                            employees={employeesPage?.items || []}
                            value={a.assigned_to_employee_id ?? null}
                            fallbackLabel={
                              a.assigned_employee_name
                                ? `${a.assigned_employee_name}${a.assigned_employee_code ? ` (${a.assigned_employee_code})` : ''}`
                                : null
                            }
                            emptyLabel="Unassigned (Pool)"
                            onChange={(empId) =>
                              assignMutation.mutate({
                                id: a.id,
                                empId,
                              })
                            }
                          />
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
