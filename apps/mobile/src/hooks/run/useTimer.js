import { useEffect, useRef, useCallback } from 'react';
import { useRunStore, RUN_STATUS } from '../../stores/runStore';

/**
 * Hook for managing run duration timer
 * Handles pause/resume and tracks total paused duration
 */
export function useTimer() {
  const intervalRef = useRef(null);

  const {
    status,
    startTime,
    totalPausedDuration,
    duration,
    updateDuration,
  } = useRunStore();

  // Calculate and update duration every second
  const tick = useCallback(() => {
    if (!startTime) return;

    const now = Date.now();
    const elapsed = now - startTime - totalPausedDuration;
    const durationSeconds = Math.floor(elapsed / 1000);

    updateDuration(Math.max(0, durationSeconds));
  }, [startTime, totalPausedDuration, updateDuration]);

  // Start/stop timer based on run status
  useEffect(() => {
    if (status === RUN_STATUS.RUNNING) {
      // Clear any existing interval
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }

      // Start new interval
      intervalRef.current = setInterval(tick, 1000);

      // Initial tick
      tick();
    } else {
      // Stop interval when not running
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [status, tick]);

  return {
    duration,
  };
}
