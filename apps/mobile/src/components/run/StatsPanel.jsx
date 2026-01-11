import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useAppTheme } from '../../utils/theme';

/**
 * Stats panel showing duration, distance, and pace
 * Uses monospace-style numbers to prevent layout shifts
 */
export default function StatsPanel({
  duration,
  distance,
  currentPace,
  averagePace,
  calories,
  showSecondary = true,
}) {
  const { colors } = useAppTheme();

  return (
    <View style={[styles.container, { backgroundColor: colors.surface }]}>
      {/* Primary stat: Duration */}
      <View style={styles.primaryStat}>
        <Text
          style={[
            styles.primaryValue,
            { color: colors.primary, fontFamily: 'Montserrat_600SemiBold' },
          ]}
        >
          {duration}
        </Text>
        <Text
          style={[
            styles.primaryLabel,
            { color: colors.secondary, fontFamily: 'Montserrat_500Medium' },
          ]}
        >
          DURATION
        </Text>
      </View>

      {/* Divider */}
      <View style={[styles.divider, { backgroundColor: colors.border }]} />

      {/* Secondary stats row */}
      <View style={styles.secondaryRow}>
        <View style={styles.secondaryStat}>
          <Text
            style={[
              styles.secondaryValue,
              { color: colors.primary, fontFamily: 'Montserrat_600SemiBold' },
            ]}
          >
            {distance}
            <Text style={[styles.unit, { color: colors.secondary }]}> km</Text>
          </Text>
          <Text
            style={[
              styles.secondaryLabel,
              { color: colors.secondary, fontFamily: 'Montserrat_500Medium' },
            ]}
          >
            DISTANCE
          </Text>
        </View>

        <View style={[styles.verticalDivider, { backgroundColor: colors.border }]} />

        <View style={styles.secondaryStat}>
          <Text
            style={[
              styles.secondaryValue,
              { color: colors.primary, fontFamily: 'Montserrat_600SemiBold' },
            ]}
          >
            {currentPace}
          </Text>
          <Text
            style={[
              styles.secondaryLabel,
              { color: colors.secondary, fontFamily: 'Montserrat_500Medium' },
            ]}
          >
            PACE
          </Text>
        </View>
      </View>

      {/* Additional stats (optional) */}
      {showSecondary && (
        <>
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
          <View style={styles.tertiaryRow}>
            <View style={styles.tertiaryStat}>
              <Text
                style={[
                  styles.tertiaryValue,
                  { color: colors.primary, fontFamily: 'Montserrat_600SemiBold' },
                ]}
              >
                {averagePace}
              </Text>
              <Text
                style={[
                  styles.tertiaryLabel,
                  { color: colors.secondary, fontFamily: 'Montserrat_500Medium' },
                ]}
              >
                AVG PACE
              </Text>
            </View>

            <View style={styles.tertiaryStat}>
              <Text
                style={[
                  styles.tertiaryValue,
                  { color: colors.primary, fontFamily: 'Montserrat_600SemiBold' },
                ]}
              >
                {calories}
              </Text>
              <Text
                style={[
                  styles.tertiaryLabel,
                  { color: colors.secondary, fontFamily: 'Montserrat_500Medium' },
                ]}
              >
                CALORIES
              </Text>
            </View>
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: 20,
    padding: 20,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 8,
  },
  primaryStat: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  primaryValue: {
    fontSize: 56,
    fontVariant: ['tabular-nums'],
    letterSpacing: 2,
  },
  primaryLabel: {
    fontSize: 12,
    letterSpacing: 2,
    marginTop: 4,
  },
  divider: {
    height: 1,
    marginVertical: 16,
  },
  secondaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  secondaryStat: {
    flex: 1,
    alignItems: 'center',
  },
  secondaryValue: {
    fontSize: 32,
    fontVariant: ['tabular-nums'],
  },
  secondaryLabel: {
    fontSize: 11,
    letterSpacing: 1.5,
    marginTop: 4,
  },
  unit: {
    fontSize: 16,
  },
  verticalDivider: {
    width: 1,
    height: 50,
    marginHorizontal: 16,
  },
  tertiaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  tertiaryStat: {
    flex: 1,
    alignItems: 'center',
  },
  tertiaryValue: {
    fontSize: 20,
    fontVariant: ['tabular-nums'],
  },
  tertiaryLabel: {
    fontSize: 10,
    letterSpacing: 1,
    marginTop: 2,
  },
});
