import React, { useEffect, useRef } from "react";
import { View, Animated, Image } from "react-native";
import { useAppTheme } from "../utils/theme";

// Splash images
const darkSplash = require("../../public/splashdarktheme.jpg");
const lightSplash = require("../../public/splashlighttheme.jpg");

export default function SplashScreen() {
  const { isDark } = useAppTheme();
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.95)).current;

  // Theme-specific splash image
  const splashImage = isDark ? darkSplash : lightSplash;

  useEffect(() => {
    // Fade in and scale animation
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        tension: 20,
        friction: 7,
        useNativeDriver: true,
      }),
    ]).start();
  }, [fadeAnim, scaleAnim]);

  return (
    <Animated.View
      style={{
        flex: 1,
        opacity: fadeAnim,
        transform: [{ scale: scaleAnim }],
      }}
    >
      <Image
        source={splashImage}
        style={{
          width: "100%",
          height: "100%",
        }}
        resizeMode="cover"
      />
    </Animated.View>
  );
}
