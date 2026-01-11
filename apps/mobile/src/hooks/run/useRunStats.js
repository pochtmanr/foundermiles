import { useMemo } from 'react';
import { useRunStore } from '../../stores/runStore';
import {
  formatDuration,
  formatPace,
  formatDistance,
  formatSpeed,
  formatCalories,
} from '../../utils/run/formatters';

/**
 * Hook for accessing formatted run statistics
 */
export function useRunStats() {
  const {
    duration,
    distance,
    currentPace,
    averagePace,
    currentSpeed,
    averageSpeed,
    calories,
    splits,
  } = useRunStore();

  // Format all stats for display
  const formattedStats = useMemo(() => ({
    // Duration
    duration: formatDuration(duration),
    durationRaw: duration,

    // Distance
    distance: formatDistance(distance),
    distanceRaw: distance,

    // Pace
    currentPace: formatPace(currentPace),
    currentPaceRaw: currentPace,
    averagePace: formatPace(averagePace),
    averagePaceRaw: averagePace,

    // Speed
    currentSpeed: formatSpeed(currentSpeed),
    currentSpeedRaw: currentSpeed,
    averageSpeed: formatSpeed(averageSpeed),
    averageSpeedRaw: averageSpeed,

    // Calories
    calories: formatCalories(calories),
    caloriesRaw: calories,

    // Splits
    splits: splits.map((split) => ({
      ...split,
      paceFormatted: formatPace(split.pace),
      timeFormatted: formatDuration(split.time),
    })),
  }), [duration, distance, currentPace, averagePace, currentSpeed, averageSpeed, calories, splits]);

  return formattedStats;
}
