"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { getDashboardRepository } from "@/services/dashboard";
import {
  createDefaultFilters,
  resolveCascadingFilters,
} from "@/services/dashboard/catalog";
import {
  fetchPautaDetails,
  invalidatePautaDetailsCache,
} from "@/services/dashboard/pautaDetailsService";
import type {
  DashboardFilters,
  DashboardSnapshot,
  PautaDetailsData,
  ShiftScenarioKey,
} from "@/types/dashboard";

const EMPTY_PAUTA_DETAILS: PautaDetailsData = {
  totalMatchedLeads: 0,
  campaigns: [],
  schools: [],
  modalities: [],
  searchTerms: [],
  leads: [],
  dailyBreakdown: [],
};

export function useDashboardData(
  initialSnapshot: DashboardSnapshot,
  initialPautaDetails: PautaDetailsData = EMPTY_PAUTA_DETAILS,
  initialError: string | null = null
) {
  const [filters, setFilters] = useState<DashboardFilters>(
    initialSnapshot.filters ?? createDefaultFilters()
  );
  const [rebalanced, setRebalanced] = useState<boolean>(false);
  const [shiftScenario, setShiftScenario] = useState<ShiftScenarioKey>("actual");
  const [snapshot, setSnapshot] = useState<DashboardSnapshot>(initialSnapshot);
  const [pautaDetails, setPautaDetails] =
    useState<PautaDetailsData>(initialPautaDetails);
  const [error, setError] = useState<string | null>(initialError);
  const [isPending, startTransition] = useTransition();
  const [realtimePulse, setRealtimePulse] = useState<boolean>(false);
  const isFirstMount = useRef<boolean>(true);
  const requestSeqRef = useRef<number>(0);

  const fetchSnapshot = useCallback(
    async (
      nextFilters: DashboardFilters,
      nextRebalanced: boolean,
      nextScenario: ShiftScenarioKey,
      bustCache = false
    ) => {
      const reqId = ++requestSeqRef.current;
      if (bustCache) invalidatePautaDetailsCache();

      try {
        const repo = getDashboardRepository();
        // Run RPC first (no DB contention), then projected detail query (cached in-memory for 60s)
        const fresh = await repo.getSnapshot(nextFilters, {
          rebalanced: nextRebalanced,
          shiftScenario: nextScenario,
        });
        if (reqId !== requestSeqRef.current) return;

        startTransition(() => {
          setSnapshot(fresh);
          setError(null);
        });

        const freshDetails = await fetchPautaDetails(nextFilters);
        if (reqId !== requestSeqRef.current) return;

        startTransition(() => {
          setPautaDetails(freshDetails);
        });
      } catch (err) {
        if (reqId !== requestSeqRef.current) return;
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

  useEffect(() => {
    if (isFirstMount.current) {
      isFirstMount.current = false;
      if (!initialError) return;
    }
    void fetchSnapshot(filters, rebalanced, shiftScenario);
  }, [filters, rebalanced, shiftScenario, fetchSnapshot, initialError]);

  useEffect(() => {
    const repo = getDashboardRepository();
    const unsubscribe = repo.subscribeRealtime(() => {
      setRealtimePulse(true);
      void fetchSnapshot(filters, rebalanced, shiftScenario, true);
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
    void fetchSnapshot(filters, rebalanced, shiftScenario, true);
  }, [fetchSnapshot, filters, rebalanced, shiftScenario]);

  return {
    filters,
    snapshot,
    pautaDetails,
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
