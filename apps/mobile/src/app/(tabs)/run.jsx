import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Platform } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { router } from 'expo-router';
import {
  useFonts,
  Montserrat_500Medium,
  Montserrat_600SemiBold,
} from '@expo-google-fonts/montserrat';
import { MapPin as MapPinIcon } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Location from 'expo-location';
import * as Haptics from 'expo-haptics';
import { useAppTheme } from '../../utils/theme';
import { supabase } from '../../lib/supabase';

// Import stores and utilities
import { useRunStore, RUN_STATUS } from '../../stores/runStore';
import { formatDuration, formatDistance, formatPace } from '../../utils/run/formatters';
import {
  calculateHaversineDistance,
  filterGPSJump,
  calculatePace as calcPace,
  calculateSpeed,
  estimateCalories,
} from '../../utils/run/calculations';

// Components
import CountdownOverlay from '../../components/run/CountdownOverlay';
import SwipeToStart from '../../components/run/SwipeToStart';
import { StatsCard, ControlsCard } from '../../components/run/RunControlCard';
import FinishConfirmModal from '../../components/run/FinishConfirmModal';

// Only import MapView on native platforms
let MapView, Polyline;
if (Platform.OS !== 'web') {
  const Maps = require('react-native-maps');
  MapView = Maps.default;
  Polyline = Maps.Polyline;
}

export default function RunScreen() {
  const { colors, isDark } = useAppTheme();
  const insets = useSafeAreaInsets();

  const [fontsLoaded] = useFonts({
    Montserrat_500Medium,
    Montserrat_600SemiBold,
  });

  // Local state
  const [currentPosition, setCurrentPosition] = useState(null);
  const [showFinishModal, setShowFinishModal] = useState(false);
  const locationSubscriptionRef = useRef(null);
  const timerRef = useRef(null);
  const countdownRef = useRef(null);

  // Store state
  const status = useRunStore((state) => state.status);
  const countdownValue = useRunStore((state) => state.countdownValue);
  const duration = useRunStore((state) => state.duration);
  const distance = useRunStore((state) => state.distance);
  const routeCoordinates = useRunStore((state) => state.routeCoordinates);
  const currentPace = useRunStore((state) => state.currentPace);
  const averagePace = useRunStore((state) => state.averagePace);
  const calories = useRunStore((state) => state.calories);

  const startCountdown = useRunStore((state) => state.startCountdown);
  const updateCountdown = useRunStore((state) => state.updateCountdown);
  const startRun = useRunStore((state) => state.startRun);
  const pauseRun = useRunStore((state) => state.pauseRun);
  const resumeRun = useRunStore((state) => state.resumeRun);
  const finishRun = useRunStore((state) => state.finishRun);
  const reset = useRunStore((state) => state.reset);
  const updateDuration = useRunStore((state) => state.updateDuration);
  const addLocationPoint = useRunStore((state) => state.addLocationPoint);
  const updateDistance = useRunStore((state) => state.updateDistance);
  const updateCurrentPace = useRunStore((state) => state.updateCurrentPace);
  const updateAveragePace = useRunStore((state) => state.updateAveragePace);
  const updateCalories = useRunStore((state) => state.updateCalories);

  const isIdle = status === RUN_STATUS.IDLE;
  const isCountdown = status === RUN_STATUS.COUNTDOWN;
  const isRunning = status === RUN_STATUS.RUNNING;
  const isPaused = status === RUN_STATUS.PAUSED;

  // Timer effect
  useEffect(() => {
    if (isRunning) {
      const startTime = Date.now() - duration * 1000;
      timerRef.current = setInterval(() => {
        const elapsed = Math.floor((Date.now() - startTime) / 1000);
        updateDuration(elapsed);
      }, 1000);
    } else {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isRunning]);

  // Get initial location
  useEffect(() => {
    (async () => {
      const { status: permStatus } = await Location.requestForegroundPermissionsAsync();
      if (permStatus === 'granted') {
        try {
          const location = await Location.getCurrentPositionAsync({
            accuracy: Location.Accuracy.High,
          });
          setCurrentPosition({
            latitude: location.coords.latitude,
            longitude: location.coords.longitude,
            latitudeDelta: 0.01,
            longitudeDelta: 0.01,
          });
        } catch (e) {
          console.log('Location error:', e);
        }
      }
    })();
  }, []);

  // Location tracking effect
  useEffect(() => {
    const startTracking = async () => {
      if (Platform.OS === 'web') return;

      locationSubscriptionRef.current = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.BestForNavigation,
          distanceInterval: 5,
          timeInterval: 1000,
        },
        (location) => {
          const currentStatus = useRunStore.getState().status;
          if (currentStatus !== RUN_STATUS.RUNNING) return;

          const point = {
            latitude: location.coords.latitude,
            longitude: location.coords.longitude,
            timestamp: location.timestamp,
          };

          setCurrentPosition({
            latitude: point.latitude,
            longitude: point.longitude,
            latitudeDelta: 0.01,
            longitudeDelta: 0.01,
          });

          const coords = useRunStore.getState().routeCoordinates;
          const lastPoint = coords[coords.length - 1];

          if (!lastPoint || filterGPSJump(point, lastPoint)) {
            addLocationPoint(point);

            if (lastPoint) {
              const segmentDistance = calculateHaversineDistance(
                lastPoint.latitude,
                lastPoint.longitude,
                point.latitude,
                point.longitude
              );
              const currentDistance = useRunStore.getState().distance;
              const newDistance = currentDistance + segmentDistance;
              updateDistance(newDistance);

              const currentDuration = useRunStore.getState().duration;
              if (newDistance > 0 && currentDuration > 0) {
                const avgPace = calcPace(currentDuration, newDistance);
                updateAveragePace(avgPace);
                updateCurrentPace(avgPace);
                updateCalories(estimateCalories(newDistance, currentDuration / 60));
              }
            }
          }
        }
      );
    };

    if (isRunning) {
      startTracking();
    }

    return () => {
      if (locationSubscriptionRef.current) {
        locationSubscriptionRef.current.remove();
        locationSubscriptionRef.current = null;
      }
    };
  }, [isRunning]);

  // Handle start
  const handleStart = async () => {
    if (Platform.OS !== 'web') {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
    startCountdown();

    let count = 3;
    countdownRef.current = setInterval(() => {
      count--;
      if (count > 0) {
        updateCountdown(count);
        if (Platform.OS !== 'web') {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        }
      } else if (count === 0) {
        updateCountdown(0);
        if (Platform.OS !== 'web') {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
        }
        setTimeout(() => startRun(), 500);
        clearInterval(countdownRef.current);
        countdownRef.current = null;
      }
    }, 1000);
  };

  // Handle pause
  const handlePause = () => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    pauseRun();
  };

  // Handle resume
  const handleResume = () => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    resumeRun();
  };

  // Handle finish
  const handleFinish = async () => {
    // Close modal immediately
    setShowFinishModal(false);
    finishRun();

    const startTime = Date.now() - duration * 1000;
    const endTime = Date.now();

    // Convert route coordinates to GeoJSON LineString format
    const routeGeoJSON = routeCoordinates.length > 1 ? {
      type: 'LineString',
      coordinates: routeCoordinates.map(coord => [coord.longitude, coord.latitude]),
    } : null;

    // Calculate average pace in seconds per km (distance is in meters)
    const distanceInKm = distance / 1000;
    const avgPaceSeconds = distanceInKm > 0 ? Math.round(duration / distanceInKm) : null;

    const summary = {
      startTime,
      duration,
      distance,
      averagePace,
      averageSpeed: calculateSpeed(duration, distance),
      calories,
      splits: [],
      routeCoordinates,
    };

    // Navigate to results first
    router.push({
      pathname: '/run-results',
      params: { summary: JSON.stringify(summary) },
    });

    // Save run to Supabase in background
    try {
      const { data: { user } } = await supabase.auth.getUser();

      if (user && distance > 0) {
        const { error } = await supabase.from('runs').insert({
          user_id: user.id,
          started_at: new Date(startTime).toISOString(),
          ended_at: new Date(endTime).toISOString(),
          distance_km: parseFloat(distanceInKm.toFixed(3)),
          duration_seconds: duration,
          route_geojson: routeGeoJSON,
          avg_pace_per_km: avgPaceSeconds,
        });

        if (error) {
          console.error('Error saving run:', error);
        }
      }
    } catch (error) {
      console.error('Error saving run to Supabase:', error);
    }

    setTimeout(() => reset(), 100);
  };

  // Cleanup
  useEffect(() => {
    return () => {
      if (countdownRef.current) clearInterval(countdownRef.current);
      if (timerRef.current) clearInterval(timerRef.current);
      if (locationSubscriptionRef.current) locationSubscriptionRef.current.remove();
    };
  }, []);

  // Loading
  if (!fontsLoaded) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background, justifyContent: 'center', alignItems: 'center' }]}>
        <Text style={{ color: colors.secondary, fontFamily: 'Montserrat_500Medium' }}>Loading...</Text>
      </View>
    );
  }

  // Render map
  const renderMap = () => {
    if (Platform.OS === 'web') {
      return (
        <View style={[StyleSheet.absoluteFill, styles.mapPlaceholder, { backgroundColor: colors.surfaceVariant }]}>
          <MapPinIcon size={48} color={colors.secondary} />
          <Text style={[styles.mapPlaceholderText, { color: colors.secondary, fontFamily: 'Montserrat_500Medium' }]}>
            Map view available on mobile
          </Text>
        </View>
      );
    }

    if (!currentPosition) {
      return (
        <View style={[StyleSheet.absoluteFill, styles.mapPlaceholder, { backgroundColor: colors.surfaceVariant }]}>
          <Text style={{ color: colors.secondary, fontFamily: 'Montserrat_500Medium' }}>Getting location...</Text>
        </View>
      );
    }

    return (
      <MapView
        style={StyleSheet.absoluteFill}
        initialRegion={currentPosition}
        showsUserLocation
        showsMyLocationButton={false}
        followsUserLocation={isIdle || isRunning}
      >
        {routeCoordinates.length > 1 && (
          <Polyline
            coordinates={routeCoordinates}
            strokeColor={colors.blue}
            strokeWidth={4}
          />
        )}
      </MapView>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar style={isDark ? 'light' : 'dark'} />

      {/* Map background */}
      {(isIdle || isRunning || isPaused) && renderMap()}

      {/* Countdown overlay */}
      {isCountdown && <CountdownOverlay value={countdownValue} />}

      {/* Stats Card at top when running or paused */}
      {(isRunning || isPaused) && (
        <View style={[styles.statsCardContainer, { top: insets.top + 20 }]}>
          <StatsCard
            duration={formatDuration(duration)}
            distance={formatDistance(distance)}
            pace={formatPace(currentPace)}
            isPaused={isPaused}
          />
        </View>
      )}

      {/* Controls Card at bottom when running or paused */}
      {(isRunning || isPaused) && (
        <View style={[styles.controlsCardContainer, { paddingBottom: insets.bottom + 100 }]}>
          <ControlsCard
            isPaused={isPaused}
            onPause={handlePause}
            onResume={handleResume}
            onStop={() => setShowFinishModal(true)}
          />
        </View>
      )}

      {/* Swipe to Start when idle */}
      {isIdle && (
        <View style={[styles.startContainer, { paddingBottom: insets.bottom + 120 }]}>
          <SwipeToStart onSwipeComplete={handleStart} />
        </View>
      )}

      {/* Finish modal */}
      <FinishConfirmModal
        visible={showFinishModal}
        onCancel={() => setShowFinishModal(false)}
        onConfirm={handleFinish}
        duration={formatDuration(duration)}
        distance={formatDistance(distance)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  mapPlaceholder: {
    justifyContent: 'center',
    alignItems: 'center',
    gap: 16,
  },
  mapPlaceholderText: {
    fontSize: 16,
  },
  statsCardContainer: {
    position: 'absolute',
    left: 16,
    right: 16,
  },
  controlsCardContainer: {
    position: 'absolute',
    bottom: 0,
    left: 16,
    right: 16,
  },
  startContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
});
