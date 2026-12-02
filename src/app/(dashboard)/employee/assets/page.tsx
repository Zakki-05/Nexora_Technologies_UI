'use client';

import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { PageHeader, PanelSpinner, StatusBadge, formatDateStr } from '@/components/shared/UiPrimitives';
import { operationsService } from '@/services/operationsService';
import { Laptop } from 'lucide-react';

export default function EmployeeAssetsPage() {
  const { data: assets = [], isLoading } = useQuery({
    queryKey: ['emp-my-assets'],
    queryFn: () => operationsService.listMyAssets(),
  });

  return (
    <DashboardShell>
      <PageHeader
        title="My Assigned Assets"
        subtitle="Corporate laptops, monitors, and equipment issued to you"
      />

      {isLoading ? (
        <PanelSpinner />
      ) : assets.length === 0 ? (
        <div className="p-10 rounded-2xl border border-[var(--border)] bg-[var(--surface)] text-center text-xs text-[var(--text-secondary)]">
          <Laptop className="w-6 h-6 mx-auto mb-2 opacity-50" />
          No corporate assets are currently assigned to your profile.
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {assets.map((a) => (
            <div key={a.id} className="p-5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-bold text-blue-500">{a.asset_tag}</span>
                <StatusBadge status={a.status} />
              </div>
              <h3 className="text-sm font-bold text-[var(--text-primary)]">{a.name}</h3>
              <p className="text-xs text-[var(--text-secondary)]">
                Category: {a.category} {a.serial_number ? `• S/N: ${a.serial_number}` : ''}
              </p>
              <p className="text-[11px] text-[var(--text-secondary)]">
                Issued: {formatDateStr(a.assigned_date)}
              </p>
            </div>
          ))}
        </div>
      )}
    </DashboardShell>
  );
}
