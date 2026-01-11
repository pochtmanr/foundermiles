import React, { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  Platform,
  ActivityIndicator,
  StyleSheet,
  Alert,
} from "react-native";
import { Svg, G, Rect } from "react-native-svg";
import { Check } from "lucide-react-native";

// Apple Wallet icon - stacked cards design
const AppleWalletIcon = ({ size = 24, color = "#FFFFFF" }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <G>
      <Rect x="3" y="4" width="18" height="3" rx="1" fill={color} opacity="0.4" />
      <Rect x="3" y="8" width="18" height="3" rx="1" fill={color} opacity="0.6" />
      <Rect x="3" y="12" width="18" height="8" rx="2" fill={color} />
    </G>
  </Svg>
);

/**
 * Add to Apple Wallet Button
 *
 * Displays an official-style Apple Wallet button for event passes.
 * Only renders on iOS devices.
 *
 * Note: Full PassKit integration requires a backend that generates
 * signed .pkpass files. See docs/apple-wallet-integration.md
 */
export default function AddToWalletButton({
  event,
  onSuccess,
  onError,
  style
}) {
  // TODO: Enable when backend pass generation is ready
  // Feature hidden for initial App Store release
  return null;

  const [isLoading, setIsLoading] = useState(false);
  const [isAdded, setIsAdded] = useState(false);

  // Only render on iOS
  if (Platform.OS !== "ios") {
    return null;
  }

  const handleAddToWallet = async () => {
    if (isLoading || isAdded) return;

    setIsLoading(true);

    // Simulate a brief loading state
    await new Promise(resolve => setTimeout(resolve, 300));

    setIsLoading(false);

    Alert.alert(
      "Add to Apple Wallet",
      `Add "${event.title}" to your Apple Wallet for easy check-in at the event.\n\nThis feature will be available once the pass generation server is set up.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Preview",
          onPress: () => {
            setIsAdded(true);
            onSuccess?.();
          },
        },
      ]
    );
  };

  return (
    <TouchableOpacity
      onPress={handleAddToWallet}
      disabled={isLoading || isAdded}
      activeOpacity={0.85}
      style={[
        styles.button,
        isAdded && styles.buttonSuccess,
        style,
      ]}
    >
      {isLoading ? (
        <ActivityIndicator size="small" color="#FFFFFF" />
      ) : (
        <>
          {isAdded ? (
            <Check size={20} color="#FFFFFF" strokeWidth={2.5} />
          ) : (
            <AppleWalletIcon size={22} color="#FFFFFF" />
          )}
          <View style={styles.textContainer}>
            <Text style={styles.labelText}>
              {isAdded ? "Added to" : "Add to"}
            </Text>
            <Text style={styles.walletText}>Apple Wallet</Text>
          </View>
        </>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#000000",
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 14,
    gap: 12,
    minHeight: 52,
  },
  buttonSuccess: {
    backgroundColor: "#30D158",
  },
  textContainer: {
    alignItems: "flex-start",
  },
  labelText: {
    fontFamily: "Montserrat_500Medium",
    fontSize: 11,
    color: "#FFFFFF",
    opacity: 0.9,
    letterSpacing: 0.2,
    marginBottom: 1,
  },
  walletText: {
    fontFamily: "Montserrat_600SemiBold",
    fontSize: 16,
    color: "#FFFFFF",
    letterSpacing: 0.2,
  },
});
