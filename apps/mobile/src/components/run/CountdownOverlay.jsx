import React, { useEffect } from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import { MotiView } from 'moti';
import { useAppTheme } from '../../utils/theme';

const { width, height } = Dimensions.get('window');

/**
 * Full-screen countdown overlay
 * Shows 3, 2, 1, GO! sequence with animations
 */
export default function CountdownOverlay({ value, onComplete }) {
  const { colors } = useAppTheme();

  const isGo = value === 0;
  const displayValue = isGo ? 'GO!' : value.toString();

  return (
    <View style={[styles.container, { backgroundColor: 'rgba(0, 0, 0, 0.9)' }]}>
      <MotiView
        key={value}
        from={{
          opacity: 0,
          scale: 0.5,
        }}
        animate={{
          opacity: 1,
          scale: 1,
        }}
        exit={{
          opacity: 0,
          scale: 1.5,
        }}
        transition={{
          type: 'timing',
          duration: 300,
        }}
        style={styles.textContainer}
      >
        <Text
          style={[
            styles.countdownText,
            {
              color: isGo ? colors.green : '#FFFFFF',
              fontFamily: 'Montserrat_600SemiBold',
            },
          ]}
        >
          {displayValue}
        </Text>
      </MotiView>

      {/* Progress indicator */}
      <View style={styles.progressContainer}>
        {[3, 2, 1].map((num) => (
          <View
            key={num}
            style={[
              styles.progressDot,
              {
                backgroundColor: value <= num && value !== 0
                  ? colors.green
                  : 'rgba(255, 255, 255, 0.3)',
              },
            ]}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  textContainer: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  countdownText: {
    fontSize: 120,
    fontWeight: '600',
    textAlign: 'center',
  },
  progressContainer: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 60,
  },
  progressDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
});
