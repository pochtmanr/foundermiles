import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Play, Pause, Square } from 'lucide-react-native';
import { useAppTheme } from '../../utils/theme';

/**
 * Control buttons for run states
 * - Pre-run: Large START button
 * - Running: Pause button
 * - Paused: Resume and Finish buttons
 */
export default function ControlButtons({
  isRunning,
  isPaused,
  isIdle,
  onStart,
  onPause,
  onResume,
  onFinish,
}) {
  const { colors } = useAppTheme();

  // Idle state - Show START button
  if (isIdle) {
    return (
      <View style={styles.container}>
        <TouchableOpacity
          style={[styles.startButton, { backgroundColor: colors.green }]}
          onPress={onStart}
          activeOpacity={0.8}
        >
          <Play size={36} color="#FFFFFF" fill="#FFFFFF" />
        </TouchableOpacity>
        <Text style={[styles.hintText, { color: colors.secondary, fontFamily: 'Montserrat_500Medium' }]}>
          Tap to start your run
        </Text>
      </View>
    );
  }

  // Running state - Show PAUSE button
  if (isRunning) {
    return (
      <View style={styles.container}>
        <TouchableOpacity
          style={[styles.pauseButton, { backgroundColor: colors.orange }]}
          onPress={onPause}
          activeOpacity={0.8}
        >
          <Pause size={32} color="#FFFFFF" fill="#FFFFFF" />
        </TouchableOpacity>
      </View>
    );
  }

  // Paused state - Show RESUME and FINISH buttons
  if (isPaused) {
    return (
      <View style={styles.pausedContainer}>
        {/* Resume button */}
        <TouchableOpacity
          style={[styles.resumeButton, { backgroundColor: colors.green }]}
          onPress={onResume}
          activeOpacity={0.8}
        >
          <Play size={28} color="#FFFFFF" fill="#FFFFFF" />
          <Text style={[styles.buttonText, { fontFamily: 'Montserrat_600SemiBold' }]}>
            RESUME
          </Text>
        </TouchableOpacity>

        {/* Finish button */}
        <TouchableOpacity
          style={[styles.finishButton, { backgroundColor: 'rgba(255, 59, 48, 0.1)', borderColor: '#FF3B30' }]}
          onPress={onFinish}
          activeOpacity={0.8}
        >
          <Square size={24} color="#FF3B30" fill="#FF3B30" />
          <Text style={[styles.finishText, { fontFamily: 'Montserrat_600SemiBold' }]}>
            FINISH
          </Text>
        </TouchableOpacity>
      </View>
    );
  }

  return null;
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    gap: 16,
  },
  startButton: {
    width: 88,
    height: 88,
    borderRadius: 44,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  pauseButton: {
    width: 72,
    height: 72,
    borderRadius: 36,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  hintText: {
    fontSize: 14,
    marginTop: 8,
  },
  pausedContainer: {
    gap: 16,
    alignItems: 'center',
    width: '100%',
    paddingHorizontal: 20,
  },
  resumeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 18,
    paddingHorizontal: 48,
    borderRadius: 40,
    gap: 12,
    width: '100%',
    maxWidth: 280,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 18,
    letterSpacing: 1,
  },
  finishButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    paddingHorizontal: 32,
    borderRadius: 30,
    borderWidth: 2,
    gap: 8,
    width: '100%',
    maxWidth: 200,
  },
  finishText: {
    color: '#FF3B30',
    fontSize: 16,
    letterSpacing: 1,
  },
});
