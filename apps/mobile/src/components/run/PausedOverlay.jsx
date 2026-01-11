import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Pause } from 'lucide-react-native';
import { useAppTheme } from '../../utils/theme';
import { formatDuration } from '../../utils/run/formatters';
import StatsPanel from './StatsPanel';
import ControlButtons from './ControlButtons';

/**
 * Paused state overlay
 * Shows frozen stats with resume/finish options
 */
export default function PausedOverlay({
  duration,
  distance,
  currentPace,
  averagePace,
  calories,
  onResume,
  onFinish,
}) {
  const { colors } = useAppTheme();
  const [pauseElapsed, setPauseElapsed] = useState(0);

  // Track elapsed pause time
  useEffect(() => {
    const interval = setInterval(() => {
      setPauseElapsed((prev) => prev + 1);
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  return (
    <View style={styles.container}>
      {/* Paused indicator */}
      <View style={[styles.pausedBadge, { backgroundColor: colors.orange }]}>
        <Pause size={16} color="#FFFFFF" fill="#FFFFFF" />
        <Text style={[styles.pausedText, { fontFamily: 'Montserrat_600SemiBold' }]}>
          PAUSED
        </Text>
        <Text style={[styles.pausedTime, { fontFamily: 'Montserrat_500Medium' }]}>
          {formatDuration(pauseElapsed)}
        </Text>
      </View>

      {/* Frozen stats */}
      <View style={styles.statsContainer}>
        <StatsPanel
          duration={duration}
          distance={distance}
          currentPace={currentPace}
          averagePace={averagePace}
          calories={calories}
          showSecondary={false}
        />
      </View>

      {/* Control buttons */}
      <View style={styles.buttonsContainer}>
        <ControlButtons
          isPaused={true}
          onResume={onResume}
          onFinish={onFinish}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  pausedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 30,
    gap: 8,
    marginBottom: 24,
  },
  pausedText: {
    color: '#FFFFFF',
    fontSize: 14,
    letterSpacing: 1,
  },
  pausedTime: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 14,
    marginLeft: 8,
  },
  statsContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  buttonsContainer: {
    paddingBottom: 40,
  },
});
