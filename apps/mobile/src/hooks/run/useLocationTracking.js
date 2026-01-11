import { useState, useEffect, useCallback, useRef } from 'react';
import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import { Platform } from 'react-native';
import { useRunStore, RUN_STATUS } from '../../stores/runStore';
import {
  calculateHaversineDistance,
  filterGPSJump,
  calculatePace,
  calculateSpeed,
  estimateCalories,
} from '../../utils/run/calculations';

const LOCATION_TASK_NAME = 'FOUNDMILES_BACKGROUND_LOCATION';

// Define the background task
TaskManager.defineTask(LOCATION_TASK_NAME, async ({ data, error }) => {
  if (error) {
    console.error('Background location error:', error);
    return;
  }

  if (data) {
    const { locations } = data;
    // Background locations are handled via the store
    // This task runs even when app is backgrounded
    if (locations && locations.length > 0) {
      const { status, routeCoordinates, addLocationPoint, updateDistance } = useRunStore.getState();

      if (status === RUN_STATUS.RUNNING) {
        locations.forEach((location) => {
          const point = {
            latitude: location.coords.latitude,
            longitude: location.coords.longitude,
            altitude: location.coords.altitude,
            timestamp: location.timestamp,
            accuracy: location.coords.accuracy,
          };

          const lastPoint = routeCoordinates[routeCoordinates.length - 1];

          // Filter GPS jumps
          if (filterGPSJump(point, lastPoint)) {
            addLocationPoint(point);

            // Update distance
            if (lastPoint) {
              const segmentDistance = calculateHaversineDistance(
                lastPoint.latitude,
                lastPoint.longitude,
                point.latitude,
                point.longitude
              );
              const newDistance = useRunStore.getState().distance + segmentDistance;
              updateDistance(newDistance);
            }
          }
        });
      }
    }
  }
});

/**
 * Hook for location tracking during runs
 */
export function useLocationTracking() {
  const [currentPosition, setCurrentPosition] = useState(null);
  const [hasPermission, setHasPermission] = useState(false);
  const [isTracking, setIsTracking] = useState(false);
  const [permissionError, setPermissionError] = useState(null);

  const locationSubscription = useRef(null);
  const recentPositions = useRef([]); // For rolling pace calculation

  const {
    status,
    routeCoordinates,
    duration,
    distance,
    addLocationPoint,
    updateDistance,
    updateCurrentPace,
    updateAveragePace,
    updateCurrentSpeed,
    updateAverageSpeed,
    updateCalories,
    splits,
    lastSplitDistance,
    addSplit,
  } = useRunStore();

  // Request permissions
  const requestPermissions = useCallback(async () => {
    try {
      // Request foreground permission first
      const { status: foregroundStatus } = await Location.requestForegroundPermissionsAsync();

      if (foregroundStatus !== 'granted') {
        setPermissionError('Foreground location permission denied');
        return false;
      }

      // Request background permission
      if (Platform.OS !== 'web') {
        const { status: backgroundStatus } = await Location.requestBackgroundPermissionsAsync();

        if (backgroundStatus !== 'granted') {
          console.warn('Background location permission denied. Tracking will only work in foreground.');
        }
      }

      setHasPermission(true);
      setPermissionError(null);
      return true;
    } catch (error) {
      console.error('Permission request error:', error);
      setPermissionError(error.message);
      return false;
    }
  }, []);

  // Get current position
  const getCurrentPosition = useCallback(async () => {
    try {
      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });

      const position = {
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
      };

      setCurrentPosition(position);
      return position;
    } catch (error) {
      console.error('Get current position error:', error);
      return null;
    }
  }, []);

  // Start location tracking
  const startTracking = useCallback(async () => {
    if (Platform.OS === 'web') {
      console.warn('Location tracking not supported on web');
      return;
    }

    const hasPerms = await requestPermissions();
    if (!hasPerms) return;

    try {
      // Start foreground location updates
      locationSubscription.current = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.BestForNavigation,
          distanceInterval: 5, // Update every 5 meters
          timeInterval: 1000, // Or every 1 second
        },
        (location) => {
          handleLocationUpdate(location);
        }
      );

      // Start background location updates
      const hasBackgroundTask = await TaskManager.isTaskRegisteredAsync(LOCATION_TASK_NAME);

      if (!hasBackgroundTask) {
        await Location.startLocationUpdatesAsync(LOCATION_TASK_NAME, {
          accuracy: Location.Accuracy.BestForNavigation,
          distanceInterval: 5,
          timeInterval: 1000,
          showsBackgroundLocationIndicator: true,
          foregroundService: {
            notificationTitle: 'FoundMiles',
            notificationBody: 'Tracking your run...',
            notificationColor: '#00C896',
          },
        });
      }

      setIsTracking(true);
      recentPositions.current = [];
    } catch (error) {
      console.error('Start tracking error:', error);
    }
  }, [requestPermissions]);

  // Handle location updates
  const handleLocationUpdate = useCallback((location) => {
    const { status, routeCoordinates, distance, duration } = useRunStore.getState();

    if (status !== RUN_STATUS.RUNNING) return;

    const point = {
      latitude: location.coords.latitude,
      longitude: location.coords.longitude,
      altitude: location.coords.altitude,
      timestamp: location.timestamp,
      accuracy: location.coords.accuracy,
      speed: location.coords.speed,
    };

    // Update current position for map
    setCurrentPosition({
      latitude: point.latitude,
      longitude: point.longitude,
      latitudeDelta: 0.01,
      longitudeDelta: 0.01,
    });

    const lastPoint = routeCoordinates[routeCoordinates.length - 1];

    // Filter GPS jumps
    if (!filterGPSJump(point, lastPoint)) {
      return;
    }

    // Add to route
    addLocationPoint(point);

    // Calculate distance
    if (lastPoint) {
      const segmentDistance = calculateHaversineDistance(
        lastPoint.latitude,
        lastPoint.longitude,
        point.latitude,
        point.longitude
      );
      const newDistance = distance + segmentDistance;
      updateDistance(newDistance);

      // Check for kilometer milestone
      const currentKm = Math.floor(newDistance / 1000);
      const previousKm = Math.floor(distance / 1000);

      if (currentKm > previousKm && currentKm > 0) {
        // Completed a new kilometer
        const splitTime = duration - (splits.length > 0 ? splits.reduce((acc, s) => acc + s.time, 0) : 0);
        addSplit({
          km: currentKm,
          time: splitTime,
          pace: splitTime, // Pace for 1km = time for 1km
        });
      }
    }

    // Update recent positions for rolling pace calculation
    recentPositions.current.push(point);

    // Keep only last 30 seconds of positions
    const thirtySecondsAgo = Date.now() - 30000;
    recentPositions.current = recentPositions.current.filter(
      (p) => p.timestamp > thirtySecondsAgo
    );

    // Calculate current pace (rolling 30-second window)
    if (recentPositions.current.length >= 2) {
      const positions = recentPositions.current;
      const oldestPos = positions[0];
      const newestPos = positions[positions.length - 1];

      let windowDistance = 0;
      for (let i = 1; i < positions.length; i++) {
        windowDistance += calculateHaversineDistance(
          positions[i - 1].latitude,
          positions[i - 1].longitude,
          positions[i].latitude,
          positions[i].longitude
        );
      }

      const windowTime = (newestPos.timestamp - oldestPos.timestamp) / 1000;

      if (windowDistance > 0 && windowTime > 0) {
        const currentPace = calculatePace(windowTime, windowDistance);
        const currentSpeed = calculateSpeed(windowTime, windowDistance);
        updateCurrentPace(currentPace);
        updateCurrentSpeed(currentSpeed);
      }
    }

    // Calculate average pace and speed
    const newDistance = useRunStore.getState().distance;
    if (newDistance > 0 && duration > 0) {
      const avgPace = calculatePace(duration, newDistance);
      const avgSpeed = calculateSpeed(duration, newDistance);
      updateAveragePace(avgPace);
      updateAverageSpeed(avgSpeed);

      // Calculate calories
      const durationMinutes = duration / 60;
      const calories = estimateCalories(newDistance, durationMinutes);
      updateCalories(calories);
    }
  }, []);

  // Stop location tracking
  const stopTracking = useCallback(async () => {
    try {
      // Stop foreground subscription
      if (locationSubscription.current) {
        locationSubscription.current.remove();
        locationSubscription.current = null;
      }

      // Stop background updates
      const hasBackgroundTask = await TaskManager.isTaskRegisteredAsync(LOCATION_TASK_NAME);
      if (hasBackgroundTask) {
        await Location.stopLocationUpdatesAsync(LOCATION_TASK_NAME);
      }

      setIsTracking(false);
      recentPositions.current = [];
    } catch (error) {
      console.error('Stop tracking error:', error);
    }
  }, []);

  // Initialize - get current position on mount
  useEffect(() => {
    if (Platform.OS !== 'web') {
      requestPermissions().then(() => {
        getCurrentPosition();
      });
    }
  }, []);

  // Start/stop tracking based on run status
  useEffect(() => {
    if (status === RUN_STATUS.RUNNING && !isTracking) {
      startTracking();
    } else if (status === RUN_STATUS.FINISHED || status === RUN_STATUS.IDLE) {
      stopTracking();
    }
    // Note: We don't stop tracking on PAUSED to maintain GPS accuracy
  }, [status]);

  return {
    currentPosition,
    hasPermission,
    isTracking,
    permissionError,
    requestPermissions,
    getCurrentPosition,
    startTracking,
    stopTracking,
  };
}
