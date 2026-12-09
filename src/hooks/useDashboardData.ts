"use client";

import { useCallback, useEffect, useState, useTransition } from "react";
import { getDashboardRepository } from "@/services/dashboard";
import {
  createDefaultFilters,
  resolveCascadingFilters,
} from "@/services/dashboard/catalog";
import type {
  DashboardFilters,
  DashboardSnapshot,
  ShiftScenarioKey,
} from "@/types/dashboard";

export function useDashboardData(initialSnapshot: DashboardSnapshot) {
  const [filters, setFilters] = useState<DashboardFilters>(
    initialSnapshot.filters ?? createDefaultFilters()
  );
  const [rebalanced, setRebalanced] = useState<boolean>(false);
  const [shiftScenario, setShiftScenario] = useState<ShiftScenarioKey>("actual");
  const [snapshot, setSnapshot] = useState<DashboardSnapshot>(initialSnapshot);
  const [isPending, startTransition] = useTransition();
  const [realtimePulse, setRealtimePulse] = useState<boolean>(false);

  const fetchSnapshot = useCallback(
    async (
      nextFilters: DashboardFilters,
      nextRebalanced: boolean,
      nextScenario: ShiftScenarioKey
    ) => {
      const repo = getDashboardRepository();
      const fresh = await repo.getSnapshot(nextFilters, {
        rebalanced: nextRebalanced,
        shiftScenario: nextScenario,
      });
      startTransition(() => {
        setSnapshot(fresh);
      });
    },
    []
  );

  // Refetch whenever filters, rebalance toggle, or shift scenario change
  useEffect(() => {
    void fetchSnapshot(filters, rebalanced, shiftScenario);
  }, [filters, rebalanced, shiftScenario, fetchSnapshot]);

  // Subscribe to Supabase Realtime updates (decoupled through repository)
  useEffect(() => {
    const repo = getDashboardRepository();
    const unsubscribe = repo.subscribeRealtime(() => {
      setRealtimePulse(true);
      void fetchSnapshot(filters, rebalanced, shiftScenario);
      setTimeout(() => setRealtimePulse(false), 1800);
    });
    return unsubscribe;
  }, [filters, rebalanced, shiftScenario, fetchSnapshot]);

  const updateFilters = useCallback((patch: Partial<DashboardFilters>) => {
    setFilters((prev) => resolveCascadingFilters(prev, patch));
  }, []);

  const resetFilters = useCallback(() => {
    setFilters(createDefaultFilters());
  }, []);

  const toggleRebalance = useCallback(() => {
    setRebalanced((prev) => !prev);
  }, []);

  return {
    filters,
    snapshot,
    rebalanced,
    shiftScenario,
    isPending,
    realtimePulse,
    updateFilters,
    resetFilters,
    toggleRebalance,
    setShiftScenario,
  };
}
