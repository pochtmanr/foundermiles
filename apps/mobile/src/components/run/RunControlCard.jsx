import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Platform,
} from 'react-native';
import { Play, Pause, Square } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { useAppTheme } from '../../utils/theme';

export function StatsCard({ duration, distance, pace, isPaused }) {
  const { colors } = useAppTheme();

  return (
    <View style={[styles.statsCard, { backgroundColor: colors.surface }]}>
      {/* Paused indicator */}
      {isPaused && (
        <View style={[styles.pausedBadge, { backgroundColor: colors.orange }]}>
          <Text style={[styles.pausedBadgeText, { fontFamily: 'Montserrat_600SemiBold' }]}>
            PAUSED
          </Text>
        </View>
      )}

      {/* Timer Section */}
      <View style={styles.timerSection}>
        <Text
          style={[
            styles.timerValue,
            {
              color: colors.primary,
              fontFamily: 'Montserrat_600SemiBold',
            },
          ]}
        >
          {duration}
        </Text>
        <Text
          style={[
            styles.timerLabel,
            { color: colors.secondary, fontFamily: 'Montserrat_500Medium' },
          ]}
        >
          DURATION
        </Text>
      </View>

      {/* Divider */}
      <View style={[styles.divider, { backgroundColor: colors.border }]} />

      {/* Stats Row */}
      <View style={styles.statsRow}>
        <View style={styles.statItem}>
          <Text
            style={[
              styles.statValue,
              { color: colors.primary, fontFamily: 'Montserrat_600SemiBold' },
            ]}
          >
            {distance}
            <Text style={[styles.statUnit, { color: colors.secondary }]}> km</Text>
          </Text>
          <Text
            style={[
              styles.statLabel,
              { color: colors.secondary, fontFamily: 'Montserrat_500Medium' },
            ]}
          >
            DISTANCE
          </Text>
        </View>

        <View style={[styles.statDivider, { backgroundColor: colors.border }]} />

        <View style={styles.statItem}>
          <Text
            style={[
              styles.statValue,
              { color: colors.primary, fontFamily: 'Montserrat_600SemiBold' },
            ]}
          >
            {pace}
          </Text>
          <Text
            style={[
              styles.statLabel,
              { color: colors.secondary, fontFamily: 'Montserrat_500Medium' },
            ]}
          >
            PACE
          </Text>
        </View>
      </View>
    </View>
  );
}

export function ControlsCard({ isPaused, onPause, onResume, onStop }) {
  const { colors, isDark } = useAppTheme();

  const handlePauseResume = () => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
    if (isPaused) {
      onResume?.();
    } else {
      onPause?.();
    }
  };

  const handleStop = () => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    }
    onStop?.();
  };

  return (
    <View style={[styles.controlsCard, { backgroundColor: colors.surface }]}>
      {/* Control Buttons */}
      <View style={styles.buttonsRow}>
        {/* Pause/Resume Button */}
        <TouchableOpacity
          style={[
            styles.controlButton,
            {
              backgroundColor: isPaused ? colors.green : colors.orange,
            },
          ]}
          onPress={handlePauseResume}
          activeOpacity={0.8}
        >
          {isPaused ? (
            <Play size={28} color="#FFFFFF" fill="#FFFFFF" />
          ) : (
            <Pause size={28} color="#FFFFFF" fill="#FFFFFF" />
          )}
        </TouchableOpacity>

        {/* Stop Button */}
        <TouchableOpacity
          style={[
            styles.controlButton,
            styles.stopButton,
            {
              backgroundColor: isDark ? 'rgba(239, 68, 68, 0.15)' : '#FEE2E2',
              borderColor: '#EF4444',
            },
          ]}
          onPress={handleStop}
          activeOpacity={0.8}
        >
          <Square size={24} color="#EF4444" fill="#EF4444" />
        </TouchableOpacity>
      </View>

      {/* Button Labels */}
      <View style={styles.labelsRow}>
        <Text
          style={[
            styles.buttonLabel,
            { color: colors.secondary, fontFamily: 'Montserrat_500Medium' },
          ]}
        >
          {isPaused ? 'Resume' : 'Pause'}
        </Text>
        <Text
          style={[
            styles.buttonLabel,
            { color: colors.secondary, fontFamily: 'Montserrat_500Medium' },
          ]}
        >
          Stop
        </Text>
      </View>
    </View>
  );
}

// Default export for backwards compatibility
export default function RunControlCard(props) {
  return (
    <View style={styles.container}>
      <StatsCard
        duration={props.duration}
        distance={props.distance}
        pace={props.pace}
        isPaused={props.isPaused}
      />
      <ControlsCard
        isPaused={props.isPaused}
        onPause={props.onPause}
        onResume={props.onResume}
        onStop={props.onStop}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 12,
  },
  statsCard: {
    borderRadius: 24,
    padding: 24,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 8,
  },
  controlsCard: {
    borderRadius: 24,
    padding: 20,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 8,
  },
  pausedBadge: {
    position: 'absolute',
    top: -14,
    alignSelf: 'center',
    paddingVertical: 6,
    paddingHorizontal: 16,
    borderRadius: 20,
  },
  pausedBadgeText: {
    color: '#FFFFFF',
    fontSize: 12,
    letterSpacing: 2,
  },
  timerSection: {
    alignItems: 'center',
    marginBottom: 16,
  },
  timerValue: {
    fontSize: 52,
    fontVariant: ['tabular-nums'],
    letterSpacing: 2,
  },
  timerLabel: {
    fontSize: 12,
    letterSpacing: 2,
    marginTop: 4,
  },
  divider: {
    height: 1,
    marginBottom: 16,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 24,
    fontVariant: ['tabular-nums'],
  },
  statUnit: {
    fontSize: 14,
  },
  statLabel: {
    fontSize: 10,
    letterSpacing: 1.5,
    marginTop: 4,
  },
  statDivider: {
    width: 1,
    height: 40,
    marginHorizontal: 16,
  },
  buttonsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 32,
  },
  controlButton: {
    width: 72,
    height: 72,
    borderRadius: 36,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 6,
  },
  stopButton: {
    borderWidth: 2,
    shadowOpacity: 0.1,
  },
  labelsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 32,
    marginTop: 12,
  },
  buttonLabel: {
    width: 72,
    textAlign: 'center',
    fontSize: 12,
  },
});
