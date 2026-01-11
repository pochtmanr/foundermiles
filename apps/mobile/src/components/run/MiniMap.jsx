import React, { useRef, useEffect } from 'react';
import { View, Text, StyleSheet, Platform } from 'react-native';
import { MapPin } from 'lucide-react-native';
import { useAppTheme } from '../../utils/theme';

// Only import MapView on native platforms
let MapView, Polyline, Marker;
if (Platform.OS !== 'web') {
  const Maps = require('react-native-maps');
  MapView = Maps.default;
  Polyline = Maps.Polyline;
  Marker = Maps.Marker;
}

/**
 * Mini map widget showing current route
 */
export default function MiniMap({
  currentPosition,
  routeCoordinates,
  followUser = true,
}) {
  const { colors } = useAppTheme();
  const mapRef = useRef(null);

  // Auto-follow user when position changes
  useEffect(() => {
    if (followUser && currentPosition && mapRef.current && Platform.OS !== 'web') {
      mapRef.current.animateToRegion({
        latitude: currentPosition.latitude,
        longitude: currentPosition.longitude,
        latitudeDelta: 0.005,
        longitudeDelta: 0.005,
      }, 500);
    }
  }, [currentPosition, followUser]);

  // Web fallback
  if (Platform.OS === 'web') {
    return (
      <View style={[styles.container, styles.webFallback, { backgroundColor: colors.surfaceVariant }]}>
        <MapPin size={24} color={colors.secondary} />
        <Text style={[styles.webText, { color: colors.secondary, fontFamily: 'Montserrat_500Medium' }]}>
          Map view on mobile
        </Text>
      </View>
    );
  }

  if (!currentPosition) {
    return (
      <View style={[styles.container, styles.loading, { backgroundColor: colors.surfaceVariant }]}>
        <Text style={[styles.loadingText, { color: colors.secondary, fontFamily: 'Montserrat_500Medium' }]}>
          Loading map...
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        style={StyleSheet.absoluteFill}
        initialRegion={{
          latitude: currentPosition.latitude,
          longitude: currentPosition.longitude,
          latitudeDelta: 0.005,
          longitudeDelta: 0.005,
        }}
        showsUserLocation
        showsMyLocationButton={false}
        showsCompass={false}
        scrollEnabled={false}
        zoomEnabled={false}
        rotateEnabled={false}
        pitchEnabled={false}
      >
        {/* Route polyline */}
        {routeCoordinates && routeCoordinates.length > 1 && (
          <Polyline
            coordinates={routeCoordinates.map((coord) => ({
              latitude: coord.latitude,
              longitude: coord.longitude,
            }))}
            strokeColor={colors.blue}
            strokeWidth={4}
          />
        )}
      </MapView>

      {/* Map overlay gradient for better stat visibility */}
      <View style={styles.gradientOverlay} pointerEvents="none" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    height: 150,
    borderRadius: 16,
    overflow: 'hidden',
  },
  webFallback: {
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  webText: {
    fontSize: 14,
  },
  loading: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 14,
  },
  gradientOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'transparent',
  },
});
