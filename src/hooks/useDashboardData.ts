"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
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

export function useDashboardData(
  initialSnapshot: DashboardSnapshot,
  initialError: string | null = null
) {
  const [filters, setFilters] = useState<DashboardFilters>(
    initialSnapshot.filters ?? createDefaultFilters()
  );
  const [rebalanced, setRebalanced] = useState<boolean>(false);
  const [shiftScenario, setShiftScenario] = useState<ShiftScenarioKey>("actual");
  const [snapshot, setSnapshot] = useState<DashboardSnapshot>(initialSnapshot);
  const [error, setError] = useState<string | null>(initialError);
  const [isPending, startTransition] = useTransition();
  const [realtimePulse, setRealtimePulse] = useState<boolean>(false);
  const isFirstMount = useRef<boolean>(true);

  const fetchSnapshot = useCallback(
    async (
      nextFilters: DashboardFilters,
      nextRebalanced: boolean,
      nextScenario: ShiftScenarioKey
    ) => {
      try {
        const repo = getDashboardRepository();
        const fresh = await repo.getSnapshot(nextFilters, {
          rebalanced: nextRebalanced,
          shiftScenario: nextScenario,
        });
        startTransition(() => {
          setSnapshot(fresh);
          setError(null);
        });
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Error desconocido al consultar Supabase.";
        startTransition(() => {
          setError(message);
        });
      }
    },
    []
  );

  // Refetch whenever filters, rebalance toggle, or shift scenario change (skip redundant first mount if SSR succeeded)
  useEffect(() => {
    if (isFirstMount.current) {
      isFirstMount.current = false;
      if (!initialError) return;
    }
    void fetchSnapshot(filters, rebalanced, shiftScenario);
  }, [filters, rebalanced, shiftScenario, fetchSnapshot, initialError]);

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

  const retry = useCallback(() => {
    void fetchSnapshot(filters, rebalanced, shiftScenario);
  }, [fetchSnapshot, filters, rebalanced, shiftScenario]);

  return {
    filters,
    snapshot,
    error,
    rebalanced,
    shiftScenario,
    isPending,
    realtimePulse,
    updateFilters,
    resetFilters,
    toggleRebalance,
    setShiftScenario,
    retry,
  };
}
