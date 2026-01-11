import { create } from 'zustand';

/**
 * Run status states
 */
export const RUN_STATUS = {
  IDLE: 'idle',
  COUNTDOWN: 'countdown',
  RUNNING: 'running',
  PAUSED: 'paused',
  FINISHED: 'finished',
};

/**
 * Zustand store for managing run state
 */
export const useRunStore = create((set, get) => ({
  // Run status
  status: RUN_STATUS.IDLE,

  // Timing
  startTime: null,
  duration: 0,
  pauseStartTime: null,
  totalPausedDuration: 0,

  // Distance and route
  distance: 0,
  routeCoordinates: [],

  // Current stats
  currentPace: 0,
  averagePace: 0,
  currentSpeed: 0,
  averageSpeed: 0,

  // Splits
  splits: [],
  lastSplitDistance: 0,
  lastSplitTime: 0,

  // Calories
  calories: 0,

  // Countdown
  countdownValue: 3,

  // Actions

  /**
   * Start the countdown sequence
   */
  startCountdown: () => {
    set({
      status: RUN_STATUS.COUNTDOWN,
      countdownValue: 3,
    });
  },

  /**
   * Update countdown value
   */
  updateCountdown: (value) => {
    set({ countdownValue: value });
  },

  /**
   * Start the run (called after countdown completes)
   */
  startRun: () => {
    const now = Date.now();
    set({
      status: RUN_STATUS.RUNNING,
      startTime: now,
      duration: 0,
      distance: 0,
      routeCoordinates: [],
      currentPace: 0,
      averagePace: 0,
      currentSpeed: 0,
      averageSpeed: 0,
      splits: [],
      lastSplitDistance: 0,
      lastSplitTime: now,
      calories: 0,
      pauseStartTime: null,
      totalPausedDuration: 0,
    });
  },

  /**
   * Pause the run
   */
  pauseRun: () => {
    set({
      status: RUN_STATUS.PAUSED,
      pauseStartTime: Date.now(),
    });
  },

  /**
   * Resume the run
   */
  resumeRun: () => {
    const { pauseStartTime, totalPausedDuration } = get();
    const pausedTime = pauseStartTime ? Date.now() - pauseStartTime : 0;

    set({
      status: RUN_STATUS.RUNNING,
      pauseStartTime: null,
      totalPausedDuration: totalPausedDuration + pausedTime,
    });
  },

  /**
   * Finish the run
   */
  finishRun: () => {
    set({ status: RUN_STATUS.FINISHED });
  },

  /**
   * Reset the run to idle state
   */
  reset: () => {
    set({
      status: RUN_STATUS.IDLE,
      startTime: null,
      duration: 0,
      pauseStartTime: null,
      totalPausedDuration: 0,
      distance: 0,
      routeCoordinates: [],
      currentPace: 0,
      averagePace: 0,
      currentSpeed: 0,
      averageSpeed: 0,
      splits: [],
      lastSplitDistance: 0,
      lastSplitTime: 0,
      calories: 0,
      countdownValue: 3,
    });
  },

  /**
   * Update duration (called every second)
   */
  updateDuration: (duration) => {
    set({ duration });
  },

  /**
   * Add a new location point to the route
   */
  addLocationPoint: (point) => {
    const { routeCoordinates, status } = get();

    // Only add points while running (not paused)
    if (status !== RUN_STATUS.RUNNING) return;

    set({
      routeCoordinates: [...routeCoordinates, point],
    });
  },

  /**
   * Update distance (in meters)
   */
  updateDistance: (distance) => {
    set({ distance });
  },

  /**
   * Update current pace (seconds per km)
   */
  updateCurrentPace: (pace) => {
    set({ currentPace: pace });
  },

  /**
   * Update average pace (seconds per km)
   */
  updateAveragePace: (pace) => {
    set({ averagePace: pace });
  },

  /**
   * Update current speed (km/h)
   */
  updateCurrentSpeed: (speed) => {
    set({ currentSpeed: speed });
  },

  /**
   * Update average speed (km/h)
   */
  updateAverageSpeed: (speed) => {
    set({ averageSpeed: speed });
  },

  /**
   * Update calories
   */
  updateCalories: (calories) => {
    set({ calories });
  },

  /**
   * Add a new split (when completing a kilometer)
   */
  addSplit: (split) => {
    const { splits, distance, startTime, totalPausedDuration } = get();
    const now = Date.now();

    set({
      splits: [...splits, split],
      lastSplitDistance: distance,
      lastSplitTime: now,
    });
  },

  /**
   * Get the elapsed pause time (when paused)
   */
  getElapsedPauseTime: () => {
    const { pauseStartTime } = get();
    if (!pauseStartTime) return 0;
    return Math.floor((Date.now() - pauseStartTime) / 1000);
  },

  /**
   * Get run summary data
   */
  getRunSummary: () => {
    const state = get();
    return {
      startTime: state.startTime,
      duration: state.duration,
      distance: state.distance,
      averagePace: state.averagePace,
      averageSpeed: state.averageSpeed,
      calories: state.calories,
      splits: state.splits,
      routeCoordinates: state.routeCoordinates,
    };
  },
}));
