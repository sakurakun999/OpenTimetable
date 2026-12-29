import { useCallback, useEffect, useRef } from 'react';

interface UseDragCellSelectionOptions {
  enabled: boolean;
  selectedKeys: string[];
  onChangeSelectedKeys: (keys: string[]) => void;
  getRangeKeys: (startKey: string, endKey: string) => string[];
}

export function useDragCellSelection({
  enabled,
  selectedKeys,
  onChangeSelectedKeys,
  getRangeKeys,
}: UseDragCellSelectionOptions) {
  const activePointerIdRef = useRef<number | null>(null);
  const startKeyRef = useRef<string | null>(null);
  const lastHoverKeyRef = useRef<string | null>(null);
  const initialKeysRef = useRef<Set<string>>(new Set());
  const modeRef = useRef<'select' | 'deselect'>('select');
  const suppressNextClickRef = useRef(false);
  const suppressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const latestSelectedKeysRef = useRef(selectedKeys);
  const latestCallbacksRef = useRef({ onChangeSelectedKeys, getRangeKeys });

  useEffect(() => {
    latestSelectedKeysRef.current = selectedKeys;
  }, [selectedKeys]);

  useEffect(() => {
    latestCallbacksRef.current = { onChangeSelectedKeys, getRangeKeys };
  }, [onChangeSelectedKeys, getRangeKeys]);

  const clearSuppressTimer = useCallback(() => {
    if (suppressTimerRef.current !== null) {
      clearTimeout(suppressTimerRef.current);
      suppressTimerRef.current = null;
    }
  }, []);

  const applyRange = useCallback((startKey: string, endKey: string) => {
    const rangeKeys = latestCallbacksRef.current.getRangeKeys(startKey, endKey);
    const next = new Set(initialKeysRef.current);
    if (modeRef.current === 'select') {
      for (const k of rangeKeys) {
        next.add(k);
      }
    } else {
      for (const k of rangeKeys) {
        next.delete(k);
      }
    }
    latestCallbacksRef.current.onChangeSelectedKeys(Array.from(next));
  }, []);

  const stopDragging = useCallback(() => {
    activePointerIdRef.current = null;
    startKeyRef.current = null;
    lastHoverKeyRef.current = null;
  }, []);

  useEffect(() => {
    if (!enabled) {
      stopDragging();
      clearSuppressTimer();
      suppressNextClickRef.current = false;
      return;
    }

    const handlePointerMove = (e: PointerEvent) => {
      if (activePointerIdRef.current === null || e.pointerId !== activePointerIdRef.current) {
        return;
      }
      const startKey = startKeyRef.current;
      if (!startKey) return;

      const el = document
        .elementFromPoint(e.clientX, e.clientY)
        ?.closest<HTMLElement>('[data-cell-key]');
      const hoverKey = el?.dataset.cellKey;
      if (!hoverKey || hoverKey === lastHoverKeyRef.current) return;

      lastHoverKeyRef.current = hoverKey;
      applyRange(startKey, hoverKey);
    };

    const handlePointerUp = (e: PointerEvent) => {
      if (activePointerIdRef.current === null || e.pointerId !== activePointerIdRef.current) {
        return;
      }
      const movedAcrossCells = startKeyRef.current !== lastHoverKeyRef.current;
      stopDragging();
      clearSuppressTimer();
      if (movedAcrossCells) {
        suppressNextClickRef.current = false;
      } else {
        suppressTimerRef.current = setTimeout(() => {
          suppressNextClickRef.current = false;
          suppressTimerRef.current = null;
        }, 300);
      }
    };

    const handlePointerCancel = (e: PointerEvent) => {
      if (activePointerIdRef.current === null || e.pointerId !== activePointerIdRef.current) {
        return;
      }
      latestCallbacksRef.current.onChangeSelectedKeys(Array.from(initialKeysRef.current));
      stopDragging();
      clearSuppressTimer();
      suppressNextClickRef.current = false;
    };

    const handleWindowBlur = () => {
      if (activePointerIdRef.current === null) return;
      stopDragging();
      clearSuppressTimer();
      suppressNextClickRef.current = false;
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerCancel);
    window.addEventListener('blur', handleWindowBlur);

    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerCancel);
      window.removeEventListener('blur', handleWindowBlur);
      clearSuppressTimer();
    };
  }, [enabled, applyRange, stopDragging, clearSuppressTimer]);

  const handleCellPointerDown = useCallback(
    (e: React.PointerEvent, cellKey: string) => {
      if (!enabled) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (activePointerIdRef.current !== null) return;

      clearSuppressTimer();
      activePointerIdRef.current = e.pointerId;
      startKeyRef.current = cellKey;
      lastHoverKeyRef.current = cellKey;

      const initial = new Set(latestSelectedKeysRef.current);
      initialKeysRef.current = initial;
      modeRef.current = initial.has(cellKey) ? 'deselect' : 'select';
      suppressNextClickRef.current = true;

      applyRange(cellKey, cellKey);
    },
    [enabled, applyRange, clearSuppressTimer],
  );

  const shouldSuppressClick = useCallback(() => {
    if (!suppressNextClickRef.current) return false;
    suppressNextClickRef.current = false;
    clearSuppressTimer();
    return true;
  }, [clearSuppressTimer]);

  return {
    handleCellPointerDown,
    shouldSuppressClick,
  };
}
