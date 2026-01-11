import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Share,
  Platform,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { router, useLocalSearchParams } from 'expo-router';
import {
  useFonts,
  Montserrat_400Regular,
  Montserrat_500Medium,
  Montserrat_600SemiBold,
} from '@expo-google-fonts/montserrat';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  X,
  Share2,
  MapPin,
  Timer,
  TrendingUp,
  Flame,
  Activity,
  ChevronRight,
} from 'lucide-react-native';
import { useAppTheme } from '../utils/theme';
import {
  formatDuration,
  formatPace,
  formatDistance,
  formatSpeed,
  formatCalories,
  formatRunDate,
} from '../utils/run/formatters';

// Only import MapView on native platforms
let MapView, Polyline, Marker;
if (Platform.OS !== 'web') {
  const Maps = require('react-native-maps');
  MapView = Maps.default;
  Polyline = Maps.Polyline;
  Marker = Maps.Marker;
}

export default function RunResultsScreen() {
  const { colors, isDark } = useAppTheme();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams();

  const [activeTab, setActiveTab] = useState('summary');

  const [fontsLoaded] = useFonts({
    Montserrat_400Regular,
    Montserrat_500Medium,
    Montserrat_600SemiBold,
  });

  // Parse summary data from params
  const summary = params.summary ? JSON.parse(params.summary) : null;

  // Share run
  const handleShare = async () => {
    if (!summary) return;

    const message = `I just ran ${formatDistance(summary.distance)} km in ${formatDuration(summary.duration)}! 🏃‍♂️

Average pace: ${formatPace(summary.averagePace)} /km
Calories burned: ~${formatCalories(summary.calories)} kcal

Tracked with FoundMiles`;

    try {
      await Share.share({
        message,
        title: 'My Run',
      });
    } catch (error) {
      console.error('Error sharing:', error);
    }
  };

  // Close results
  const handleClose = () => {
    router.back();
  };

  if (!fontsLoaded || !summary) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
        <Text style={[styles.loadingText, { color: colors.secondary }]}>
          Loading results...
        </Text>
      </View>
    );
  }

  // Calculate map region from route
  const getMapRegion = () => {
    if (!summary.routeCoordinates || summary.routeCoordinates.length === 0) {
      return null;
    }

    const coords = summary.routeCoordinates;
    const lats = coords.map((c) => c.latitude);
    const lngs = coords.map((c) => c.longitude);

    const minLat = Math.min(...lats);
    const maxLat = Math.max(...lats);
    const minLng = Math.min(...lngs);
    const maxLng = Math.max(...lngs);

    return {
      latitude: (minLat + maxLat) / 2,
      longitude: (minLng + maxLng) / 2,
      latitudeDelta: (maxLat - minLat) * 1.5 + 0.01,
      longitudeDelta: (maxLng - minLng) * 1.5 + 0.01,
    };
  };

  // Render Summary Tab
  const renderSummaryTab = () => (
    <ScrollView
      style={styles.tabContent}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ paddingBottom: 40 }}
    >
      {/* Hero stat - Distance */}
      <View style={[styles.heroCard, { backgroundColor: colors.surface }]}>
        <Text style={[styles.heroValue, { color: colors.primary, fontFamily: 'Montserrat_600SemiBold' }]}>
          {formatDistance(summary.distance)}
        </Text>
        <Text style={[styles.heroUnit, { color: colors.green, fontFamily: 'Montserrat_600SemiBold' }]}>
          KILOMETERS
        </Text>
        <Text style={[styles.heroDate, { color: colors.secondary, fontFamily: 'Montserrat_500Medium' }]}>
          {formatRunDate(summary.startTime)}
        </Text>
      </View>

      {/* Stats grid */}
      <View style={styles.statsGrid}>
        <View style={[styles.statCard, { backgroundColor: colors.surface }]}>
          <View style={[styles.statIconContainer, { backgroundColor: colors.orangeLight }]}>
            <Timer size={20} color={colors.orange} />
          </View>
          <Text style={[styles.statValue, { color: colors.primary, fontFamily: 'Montserrat_600SemiBold' }]}>
            {formatDuration(summary.duration)}
          </Text>
          <Text style={[styles.statLabel, { color: colors.secondary, fontFamily: 'Montserrat_500Medium' }]}>
            Duration
          </Text>
        </View>

        <View style={[styles.statCard, { backgroundColor: colors.surface }]}>
          <View style={[styles.statIconContainer, { backgroundColor: colors.blueLight }]}>
            <Activity size={20} color={colors.blue} />
          </View>
          <Text style={[styles.statValue, { color: colors.primary, fontFamily: 'Montserrat_600SemiBold' }]}>
            {formatPace(summary.averagePace)}
          </Text>
          <Text style={[styles.statLabel, { color: colors.secondary, fontFamily: 'Montserrat_500Medium' }]}>
            Avg Pace
          </Text>
        </View>

        <View style={[styles.statCard, { backgroundColor: colors.surface }]}>
          <View style={[styles.statIconContainer, { backgroundColor: colors.greenLight }]}>
            <TrendingUp size={20} color={colors.green} />
          </View>
          <Text style={[styles.statValue, { color: colors.primary, fontFamily: 'Montserrat_600SemiBold' }]}>
            {formatSpeed(summary.averageSpeed)} km/h
          </Text>
          <Text style={[styles.statLabel, { color: colors.secondary, fontFamily: 'Montserrat_500Medium' }]}>
            Avg Speed
          </Text>
        </View>

        <View style={[styles.statCard, { backgroundColor: colors.surface }]}>
          <View style={[styles.statIconContainer, { backgroundColor: 'rgba(255, 149, 0, 0.1)' }]}>
            <Flame size={20} color="#FF9500" />
          </View>
          <Text style={[styles.statValue, { color: colors.primary, fontFamily: 'Montserrat_600SemiBold' }]}>
            ~{formatCalories(summary.calories)}
          </Text>
          <Text style={[styles.statLabel, { color: colors.secondary, fontFamily: 'Montserrat_500Medium' }]}>
            Calories
          </Text>
        </View>
      </View>

      {/* Splits section */}
      {summary.splits && summary.splits.length > 0 && (
        <View style={[styles.splitsSection, { backgroundColor: colors.surface }]}>
          <Text style={[styles.sectionTitle, { color: colors.primary, fontFamily: 'Montserrat_600SemiBold' }]}>
            Splits
          </Text>
          {summary.splits.map((split, index) => (
            <View
              key={index}
              style={[
                styles.splitRow,
                index < summary.splits.length - 1 && { borderBottomWidth: 1, borderBottomColor: colors.border },
              ]}
            >
              <View style={styles.splitKm}>
                <Text style={[styles.splitKmText, { color: colors.primary, fontFamily: 'Montserrat_600SemiBold' }]}>
                  {split.km}
                </Text>
                <Text style={[styles.splitKmUnit, { color: colors.secondary, fontFamily: 'Montserrat_500Medium' }]}>
                  km
                </Text>
              </View>
              <Text style={[styles.splitPace, { color: colors.primary, fontFamily: 'Montserrat_600SemiBold' }]}>
                {formatPace(split.pace)}
              </Text>
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );

  // Render Map Tab
  const renderMapTab = () => {
    const region = getMapRegion();

    if (Platform.OS === 'web' || !region) {
      return (
        <View style={[styles.mapPlaceholder, { backgroundColor: colors.surfaceVariant }]}>
          <MapPin size={48} color={colors.secondary} />
          <Text style={[styles.mapPlaceholderText, { color: colors.secondary, fontFamily: 'Montserrat_500Medium' }]}>
            {Platform.OS === 'web' ? 'Map view available on mobile' : 'No route data available'}
          </Text>
        </View>
      );
    }

    return (
      <View style={styles.mapContainer}>
        <MapView
          style={StyleSheet.absoluteFill}
          initialRegion={region}
          showsUserLocation={false}
          showsMyLocationButton={false}
        >
          {/* Route polyline */}
          <Polyline
            coordinates={summary.routeCoordinates.map((c) => ({
              latitude: c.latitude,
              longitude: c.longitude,
            }))}
            strokeColor={colors.green}
            strokeWidth={4}
          />

          {/* Start marker */}
          {summary.routeCoordinates.length > 0 && (
            <Marker
              coordinate={{
                latitude: summary.routeCoordinates[0].latitude,
                longitude: summary.routeCoordinates[0].longitude,
              }}
              title="Start"
            >
              <View style={[styles.markerStart, { backgroundColor: colors.green }]}>
                <Text style={styles.markerText}>S</Text>
              </View>
            </Marker>
          )}

          {/* End marker */}
          {summary.routeCoordinates.length > 1 && (
            <Marker
              coordinate={{
                latitude: summary.routeCoordinates[summary.routeCoordinates.length - 1].latitude,
                longitude: summary.routeCoordinates[summary.routeCoordinates.length - 1].longitude,
              }}
              title="Finish"
            >
              <View style={[styles.markerEnd, { backgroundColor: '#FF3B30' }]}>
                <Text style={styles.markerText}>F</Text>
              </View>
            </Marker>
          )}
        </MapView>

        {/* Map overlay with stats */}
        <View style={[styles.mapOverlay, { backgroundColor: colors.surface }]}>
          <View style={styles.mapOverlayRow}>
            <Text style={[styles.mapOverlayValue, { color: colors.primary, fontFamily: 'Montserrat_600SemiBold' }]}>
              {formatDistance(summary.distance)} km
            </Text>
            <Text style={[styles.mapOverlayValue, { color: colors.primary, fontFamily: 'Montserrat_600SemiBold' }]}>
              {formatDuration(summary.duration)}
            </Text>
          </View>
        </View>
      </View>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar style={isDark ? 'light' : 'dark'} />

      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 16 }]}>
        <TouchableOpacity
          style={[styles.headerButton, { backgroundColor: colors.surfaceVariant }]}
          onPress={handleClose}
        >
          <X size={20} color={colors.primary} />
        </TouchableOpacity>

        <Text style={[styles.headerTitle, { color: colors.primary, fontFamily: 'Montserrat_600SemiBold' }]}>
          Run Complete
        </Text>

        <TouchableOpacity
          style={[styles.headerButton, { backgroundColor: colors.surfaceVariant }]}
          onPress={handleShare}
        >
          <Share2 size={20} color={colors.primary} />
        </TouchableOpacity>
      </View>

      {/* Tab bar */}
      <View style={[styles.tabBar, { borderBottomColor: colors.border }]}>
        <TouchableOpacity
          style={[
            styles.tab,
            activeTab === 'summary' && [styles.tabActive, { borderBottomColor: colors.green }],
          ]}
          onPress={() => setActiveTab('summary')}
        >
          <Text
            style={[
              styles.tabText,
              { fontFamily: 'Montserrat_600SemiBold' },
              { color: activeTab === 'summary' ? colors.primary : colors.secondary },
            ]}
          >
            Summary
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.tab,
            activeTab === 'map' && [styles.tabActive, { borderBottomColor: colors.green }],
          ]}
          onPress={() => setActiveTab('map')}
        >
          <Text
            style={[
              styles.tabText,
              { fontFamily: 'Montserrat_600SemiBold' },
              { color: activeTab === 'map' ? colors.primary : colors.secondary },
            ]}
          >
            Map
          </Text>
        </TouchableOpacity>
      </View>

      {/* Tab content */}
      {activeTab === 'summary' ? renderSummaryTab() : renderMapTab()}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 14,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  headerButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 18,
  },
  tabBar: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    marginHorizontal: 20,
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabActive: {
    borderBottomWidth: 2,
  },
  tabText: {
    fontSize: 14,
  },
  tabContent: {
    flex: 1,
    padding: 20,
  },
  heroCard: {
    borderRadius: 20,
    padding: 32,
    alignItems: 'center',
    marginBottom: 20,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  heroValue: {
    fontSize: 72,
    fontVariant: ['tabular-nums'],
  },
  heroUnit: {
    fontSize: 16,
    letterSpacing: 3,
    marginTop: 4,
  },
  heroDate: {
    fontSize: 14,
    marginTop: 16,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 20,
  },
  statCard: {
    width: '48%',
    flex: 1,
    minWidth: '45%',
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  statIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  statValue: {
    fontSize: 20,
    fontVariant: ['tabular-nums'],
  },
  statLabel: {
    fontSize: 12,
    marginTop: 4,
  },
  splitsSection: {
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  sectionTitle: {
    fontSize: 16,
    marginBottom: 12,
  },
  splitRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
  },
  splitKm: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
  },
  splitKmText: {
    fontSize: 18,
  },
  splitKmUnit: {
    fontSize: 12,
  },
  splitPace: {
    fontSize: 18,
  },
  mapContainer: {
    flex: 1,
  },
  mapPlaceholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 16,
  },
  mapPlaceholderText: {
    fontSize: 16,
  },
  mapOverlay: {
    position: 'absolute',
    bottom: 20,
    left: 20,
    right: 20,
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  mapOverlayRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  mapOverlayValue: {
    fontSize: 18,
  },
  markerStart: {
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  markerEnd: {
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  markerText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
});
