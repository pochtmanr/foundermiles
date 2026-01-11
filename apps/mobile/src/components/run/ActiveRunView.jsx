import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Pause, Lock, Unlock } from 'lucide-react-native';
import { useKeepAwake } from 'expo-keep-awake';
import { useAppTheme } from '../../utils/theme';
import { formatTimeOfDay } from '../../utils/run/formatters';
import StatsPanel from './StatsPanel';
import MiniMap from './MiniMap';
import ControlButtons from './ControlButtons';

/**
 * Active run view showing stats, map, and controls
 */
export default function ActiveRunView({
  duration,
  distance,
  currentPace,
  averagePace,
  calories,
  currentPosition,
  routeCoordinates,
  onPause,
  insets,
}) {
  const { colors } = useAppTheme();
  const [isLocked, setIsLocked] = useState(false);

  // Keep screen awake during run
  useKeepAwake();

  const toggleLock = () => {
    setIsLocked(!isLocked);
  };

  // Lock screen prevents accidental touches
  if (isLocked) {
    return (
      <TouchableOpacity
        style={[styles.lockOverlay, { backgroundColor: 'rgba(0, 0, 0, 0.85)' }]}
        onPress={toggleLock}
        activeOpacity={1}
      >
        <Lock size={48} color="#FFFFF" />
        <Text style={[styles.lockText, { fontFamily: 'Montserrat_600SemiBold' }]}>
          Screen Locked
        </Text>
        <Text style={[styles.lockHint, { fontFamily: 'Montserrat_500Medium' }]}>
          Tap anywhere to unlock
        </Text>

        {/* Show minimal stats while locked */}
        <View style={styles.lockedStats}>
          <Text style={[styles.lockedStatValue, { fontFamily: 'Montserrat_600SemiBold' }]}>
            {duration}
          </Text>
          <Text style={[styles.lockedStatLabel, { fontFamily: 'Montserrat_500Medium' }]}>
            {distance} km
          </Text>
        </View>
      </TouchableOpacity>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header bar */}
      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        <TouchableOpacity
          style={[styles.headerButton, { backgroundColor: colors.surface }]}
          onPress={onPause}
        >
          <Pause size={20} color={colors.orange} />
        </TouchableOpacity>

        <Text style={[styles.timeOfDay, { color: colors.secondary, fontFamily: 'Montserrat_500Medium' }]}>
          {formatTimeOfDay(Date.now())}
        </Text>

        <TouchableOpacity
          style={[styles.headerButton, { backgroundColor: colors.surface }]}
          onPress={toggleLock}
        >
          <Unlock size={20} color={colors.primary} />
        </TouchableOpacity>
      </View>

      {/* Main content */}
      <View style={styles.content}>
        {/* Stats panel */}
        <View style={styles.statsSection}>
          <StatsPanel
            duration={duration}
            distance={distance}
            currentPace={currentPace}
            averagePace={averagePace}
            calories={calories}
            showSecondary={true}
          />
        </View>

        {/* Mini map */}
        <View style={styles.mapSection}>
          <MiniMap
            currentPosition={currentPosition}
            routeCoordinates={routeCoordinates}
          />
        </View>
      </View>

      {/* Bottom control */}
      <View style={[styles.bottomControl, { paddingBottom: insets.bottom + 20 }]}>
        <ControlButtons
          isRunning={true}
          onPause={onPause}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  headerButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 4,
  },
  timeOfDay: {
    fontSize: 14,
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
    gap: 20,
  },
  statsSection: {
    flex: 0,
  },
  mapSection: {
    flex: 1,
    maxHeight: 200,
  },
  bottomControl: {
    alignItems: 'center',
    paddingTop: 20,
  },
  lockOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 100,
  },
  lockText: {
    color: '#FFFFF',
    fontSize: 24,
    marginTop: 20,
  },
  lockHint: {
    color: 'rgba(255, 255, 255, 0.6)',
    fontSize: 14,
    marginTop: 8,
  },
  lockedStats: {
    position: 'absolute',
    bottom: 80,
    alignItems: 'center',
  },
  lockedStatValue: {
    color: '#FFFFF',
    fontSize: 48,
  },
  lockedStatLabel: {
    color: 'rgba(255, 255, 255, 0.6)',
    fontSize: 16,
    marginTop: 4,
  },
});
