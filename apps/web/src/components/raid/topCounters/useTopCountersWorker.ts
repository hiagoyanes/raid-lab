// Manages the Top Counters Web Worker lifecycle and discards stale responses
// when the user changes boss, level, sort or filters mid-calculation.
import { useEffect, useRef, useState } from 'react';
import type { BattleConfig, TopCounterEntry, TopCounterFilters, TopCounterSort } from '@raid-lab/engine/types';
import { rankTopCounters } from '@raid-lab/engine';
import type { TopCountersWorkerRequest, TopCountersWorkerResponse } from './topCounters.worker';

interface RankingState {
  failed?: boolean;
  entries: TopCounterEntry[];
  sortBy: TopCounterSort;
  isUpdating: boolean;
}

function createWorker(): Worker | null {
  if (typeof Worker === 'undefined') return null;
  try {
    return new Worker(new URL('./topCounters.worker.ts', import.meta.url), { type: 'module' });
  } catch {
    return null;
  }
}

export function useTopCountersWorker(
  config: BattleConfig,
  filters: TopCounterFilters,
  sortBy: TopCounterSort,
  counterLevel: number
): RankingState {
  const workerRef = useRef<Worker | null>(null);
  const latestRequestId = useRef(0);
  const [state, setState] = useState<RankingState>({
    entries: [],
    sortBy,
    isUpdating: true,
  });

  useEffect(() => {
    const worker = createWorker();
    workerRef.current = worker;
    if (!worker) return undefined;

    const handleMessage = (event: MessageEvent<TopCountersWorkerResponse>) => {
      if (event.data.requestId !== latestRequestId.current) return;
      setState({
        entries: event.data.entries,
        sortBy: event.data.sortBy,
        isUpdating: false,
      });
    };

    worker.onerror = () => {
      worker.terminate();
      workerRef.current = null;
      setState((prev) => ({ ...prev, failed: true, isUpdating: false }));
    };
    worker.addEventListener('message', handleMessage);
    return () => {
      worker.removeEventListener('message', handleMessage);
      worker.terminate();
      workerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const requestId = latestRequestId.current + 1;
    latestRequestId.current = requestId;
    const worker = workerRef.current;

    if (!worker) {
      const entries = rankTopCounters(config, filters, sortBy, counterLevel, Infinity);
      setState({ entries, sortBy, isUpdating: false });
      return;
    }

    setState((prev) => (prev.isUpdating ? prev : { ...prev, isUpdating: true }));
    const payload: TopCountersWorkerRequest = {
      requestId,
      config,
      filters,
      sortBy,
      counterLevel,
    };
    worker.postMessage(payload);
  }, [config, filters, sortBy, counterLevel]);

  return state;
}
