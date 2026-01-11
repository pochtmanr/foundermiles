import { useCallback, useEffect, useRef } from 'react';
import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';
import { useRunStore, RUN_STATUS } from '../../stores/runStore';
import { useTimer } from './useTimer';
import { useLocationTracking } from './useLocationTracking';
import { useRunStats } from './useRunStats';

/**
 * Main hook that orchestrates all run tracking functionality
 */
export function useRunTracker() {
  const countdownIntervalRef = useRef(null);
  const lastKmRef = useRef(0);

  const {
    status,
    countdownValue,
    routeCoordinates,
    distance,
    startCountdown,
    updateCountdown,
    startRun,
    pauseRun,
    resumeRun,
    finishRun,
    reset,
    getRunSummary,
    getElapsedPauseTime,
  } = useRunStore();

  // Use timer hook
  const { duration } = useTimer();

  // Use location tracking hook
  const {
    currentPosition,
    hasPermission,
    isTracking,
    permissionError,
    requestPermissions,
    getCurrentPosition,
    startTracking,
    stopTracking,
  } = useLocationTracking();

  // Use stats hook
  const stats = useRunStats();

  // Haptic feedback helper
  const triggerHaptic = useCallback(async (type) => {
    if (Platform.OS === 'web') return;

    try {
      switch (type) {
        case 'countdown':
          await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          break;
        case 'go':
          await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
          break;
        case 'pause':
        case 'resume':
          await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          break;
        case 'milestone':
          await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          break;
        default:
          await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
    } catch (error) {
      console.warn('Haptic feedback error:', error);
    }
  }, []);

  // Handle countdown sequence
  const handleStartRun = useCallback(async () => {
    // Ensure we have location permission
    if (!hasPermission) {
      const granted = await requestPermissions();
      if (!granted) return;
    }

    // Start countdown
    startCountdown();
    triggerHaptic('countdown');

    // Countdown sequence: 3, 2, 1, GO!
    let count = 3;

    countdownIntervalRef.current = setInterval(() => {
      count--;

      if (count > 0) {
        updateCountdown(count);
        triggerHaptic('countdown');
      } else if (count === 0) {
        updateCountdown(0); // "GO!" state
        triggerHaptic('go');

        // Short delay then start run
        setTimeout(() => {
          startRun();
          startTracking();
        }, 500);

        clearInterval(countdownIntervalRef.current);
        countdownIntervalRef.current = null;
      }
    }, 1000);
  }, [hasPermission, requestPermissions, startCountdown, updateCountdown, triggerHaptic, startRun, startTracking]);

  // Handle pause
  const handlePause = useCallback(() => {
    pauseRun();
    triggerHaptic('pause');
  }, [pauseRun, triggerHaptic]);

  // Handle resume with quick countdown
  const handleResume = useCallback(() => {
    triggerHaptic('resume');

    // Quick countdown (optional - can be made instant via settings)
    let count = 3;
    updateCountdown(count);
    startCountdown();

    countdownIntervalRef.current = setInterval(() => {
      count--;

      if (count > 0) {
        updateCountdown(count);
        triggerHaptic('countdown');
      } else if (count === 0) {
        updateCountdown(0);
        triggerHaptic('go');

        setTimeout(() => {
          resumeRun();
        }, 300);

        clearInterval(countdownIntervalRef.current);
        countdownIntervalRef.current = null;
      }
    }, 500); // Faster countdown on resume
  }, [resumeRun, startCountdown, updateCountdown, triggerHaptic]);

  // Handle instant resume (no countdown)
  const handleResumeInstant = useCallback(() => {
    triggerHaptic('resume');
    resumeRun();
  }, [resumeRun, triggerHaptic]);

  // Handle finish
  const handleFinish = useCallback(() => {
    finishRun();
    stopTracking();
  }, [finishRun, stopTracking]);

  // Handle reset (go back to idle)
  const handleReset = useCallback(() => {
    reset();
    if (countdownIntervalRef.current) {
      clearInterval(countdownIntervalRef.current);
      countdownIntervalRef.current = null;
    }
  }, [reset]);

  // Monitor for kilometer milestones
  useEffect(() => {
    const currentKm = Math.floor(distance / 1000);

    if (currentKm > lastKmRef.current && currentKm > 0) {
      // New kilometer completed
      triggerHaptic('milestone');
      lastKmRef.current = currentKm;
    }
  }, [distance, triggerHaptic]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (countdownIntervalRef.current) {
        clearInterval(countdownIntervalRef.current);
      }
    };
  }, []);

  return {
    // Status
    status,
    countdownValue,
    isRunning: status === RUN_STATUS.RUNNING,
    isPaused: status === RUN_STATUS.PAUSED,
    isCountdown: status === RUN_STATUS.COUNTDOWN,
    isFinished: status === RUN_STATUS.FINISHED,
    isIdle: status === RUN_STATUS.IDLE,

    // Location
    currentPosition,
    hasPermission,
    isTracking,
    permissionError,
    routeCoordinates,

    // Stats
    ...stats,
    elapsedPauseTime: getElapsedPauseTime(),

    // Actions
    startRun: handleStartRun,
    pause: handlePause,
    resume: handleResume,
    resumeInstant: handleResumeInstant,
    finish: handleFinish,
    reset: handleReset,
    requestPermissions,
    getCurrentPosition,

    // Summary data
    getRunSummary,
  };
}
