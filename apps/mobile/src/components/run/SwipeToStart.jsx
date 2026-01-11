import React, { useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  PanResponder,
  Dimensions,
  Platform,
} from 'react-native';
import { Play, ChevronRight } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { useAppTheme } from '../../utils/theme';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const SLIDER_WIDTH = SCREEN_WIDTH - 48;
const THUMB_SIZE = 64;
const TRACK_PADDING = 6;
const SLIDE_THRESHOLD = SLIDER_WIDTH - THUMB_SIZE - TRACK_PADDING * 2 - 20;

export default function SwipeToStart({ onSwipeComplete }) {
  const { colors, isDark } = useAppTheme();
  const translateX = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(1)).current;
  const hasTriggered = useRef(false);

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,

      onPanResponderGrant: () => {
        hasTriggered.current = false;
        Animated.spring(scale, {
          toValue: 0.95,
          useNativeDriver: true,
        }).start();

        if (Platform.OS !== 'web') {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        }
      },

      onPanResponderMove: (_, gestureState) => {
        const newX = Math.max(0, Math.min(gestureState.dx, SLIDE_THRESHOLD));
        translateX.setValue(newX);

        // Trigger haptic when reaching threshold
        if (newX >= SLIDE_THRESHOLD && !hasTriggered.current) {
          hasTriggered.current = true;
          if (Platform.OS !== 'web') {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
          }
        }
      },

      onPanResponderRelease: (_, gestureState) => {
        Animated.spring(scale, {
          toValue: 1,
          useNativeDriver: true,
        }).start();

        if (gestureState.dx >= SLIDE_THRESHOLD) {
          // Success - animate to end and trigger
          Animated.timing(translateX, {
            toValue: SLIDE_THRESHOLD,
            duration: 100,
            useNativeDriver: true,
          }).start(() => {
            if (Platform.OS !== 'web') {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            }
            onSwipeComplete?.();
            // Reset after a brief delay
            setTimeout(() => {
              Animated.spring(translateX, {
                toValue: 0,
                useNativeDriver: true,
              }).start();
            }, 300);
          });
        } else {
          // Snap back
          Animated.spring(translateX, {
            toValue: 0,
            friction: 5,
            useNativeDriver: true,
          }).start();
        }
      },
    })
  ).current;

  // Animated opacity for hint text (fades as you slide)
  const hintOpacity = translateX.interpolate({
    inputRange: [0, SLIDE_THRESHOLD / 2],
    outputRange: [1, 0],
    extrapolate: 'clamp',
  });

  // Animated chevrons
  const chevronOpacity = translateX.interpolate({
    inputRange: [0, SLIDE_THRESHOLD / 3],
    outputRange: [0.6, 0],
    extrapolate: 'clamp',
  });

  // Always black on white for visibility
  const containerBg = '#FFFFFF';
  const containerBorder = 'rgba(0, 0, 0, 0.1)';
  const textColor = 'rgba(0, 0, 0, 0.6)';
  const chevronColor = 'rgba(0, 0, 0, 0.3)';
  const thumbColor = '#000000';
  const thumbIconColor = '#FFFFFF';

  return (
    <Animated.View
      style={[
        styles.container,
        {
          backgroundColor: containerBg,
          borderColor: containerBorder,
          transform: [{ scale }],
        },
      ]}
    >
      {/* Track background with gradient effect */}
      <View style={styles.track}>
        {/* Animated chevrons */}
        <Animated.View style={[styles.chevronsContainer, { opacity: chevronOpacity }]}>
          <ChevronRight size={20} color={chevronColor} style={{ opacity: 0.5 }} />
          <ChevronRight size={20} color={chevronColor} style={{ opacity: 0.7, marginLeft: -8 }} />
          <ChevronRight size={20} color={chevronColor} style={{ opacity: 1, marginLeft: -8 }} />
        </Animated.View>

        {/* Hint text */}
        <Animated.Text
          style={[
            styles.hintText,
            {
              color: textColor,
              fontFamily: 'Montserrat_600SemiBold',
              opacity: hintOpacity,
            },
          ]}
        >
          Swipe to start
        </Animated.Text>
      </View>

      {/* Draggable thumb */}
      <Animated.View
        {...panResponder.panHandlers}
        style={[
          styles.thumb,
          {
            backgroundColor: thumbColor,
            transform: [{ translateX }],
          },
        ]}
      >
        <Play size={28} color={thumbIconColor} fill={thumbIconColor} />
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: SLIDER_WIDTH,
    height: THUMB_SIZE + TRACK_PADDING * 2,
    borderRadius: (THUMB_SIZE + TRACK_PADDING * 2) / 2,
    borderWidth: 2,
    justifyContent: 'center',
    overflow: 'hidden',
  },
  track: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  chevronsContainer: {
    flexDirection: 'row',
    position: 'absolute',
    right: 24,
  },
  hintText: {
    fontSize: 16,
    letterSpacing: 1,
  },
  thumb: {
    position: 'absolute',
    left: TRACK_PADDING,
    width: THUMB_SIZE,
    height: THUMB_SIZE,
    borderRadius: THUMB_SIZE / 2,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
});
