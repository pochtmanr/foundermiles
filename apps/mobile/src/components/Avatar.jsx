import React from "react";
import { View, Text } from "react-native";
import { Image } from "expo-image";
import { useAppTheme } from "../utils/theme";

/**
 * Reusable Avatar component with Google profile image support and fallback
 *
 * @param {string} url - Avatar URL (Google profile image or custom)
 * @param {string} name - User name for fallback initial
 * @param {number} size - Avatar size in pixels (default: 40)
 * @param {object} style - Additional container styles
 * @param {string} borderColor - Border color for stacked avatars
 * @param {number} borderWidth - Border width for stacked avatars
 */
export default function Avatar({
  url,
  name,
  size = 40,
  style,
  borderColor,
  borderWidth = 0,
}) {
  const { colors } = useAppTheme();

  const containerStyle = {
    width: size,
    height: size,
    borderRadius: size / 2,
    overflow: "hidden",
    ...(borderWidth > 0 && { borderWidth, borderColor }),
    ...style,
  };

  if (url) {
    return (
      <View style={containerStyle}>
        <Image
          source={{ uri: url }}
          style={{ width: size, height: size, borderRadius: size / 2 }}
          contentFit="cover"
          transition={200}
        />
      </View>
    );
  }

  // Fallback with initial
  const initial = name?.charAt(0)?.toUpperCase() || "?";
  const fontSize = Math.round(size * 0.4);

  return (
    <View
      style={[
        containerStyle,
        {
          backgroundColor: colors.surfaceVariant,
          justifyContent: "center",
          alignItems: "center",
        },
      ]}
    >
      <Text
        style={{
          fontSize,
          fontWeight: "600",
          color: colors.primary,
        }}
      >
        {initial}
      </Text>
    </View>
  );
}

/**
 * Stacked avatars component for participant previews
 */
export function AvatarStack({
  participants = [],
  maxVisible = 5,
  size = 24,
  overlap = 10,
  showCount = true,
}) {
  const { colors } = useAppTheme();
  const visible = participants.slice(0, maxVisible);
  const remaining = participants.length - maxVisible;

  return (
    <View style={{ flexDirection: "row", alignItems: "center" }}>
      {visible.map((participant, index) => (
        <View
          key={participant.id || index}
          style={{
            marginLeft: index > 0 ? -overlap : 0,
            borderWidth: 2,
            borderColor: colors.background,
            borderRadius: (size + 4) / 2,
            zIndex: maxVisible - index,
          }}
        >
          <Avatar
            url={participant.avatar_url}
            name={participant.username || participant.name}
            size={size}
          />
        </View>
      ))}
      {showCount && remaining > 0 && (
        <View
          style={{
            marginLeft: -overlap,
            width: size + 4,
            height: size + 4,
            borderRadius: (size + 4) / 2,
            backgroundColor: colors.accent,
            borderWidth: 2,
            borderColor: colors.background,
            justifyContent: "center",
            alignItems: "center",
            zIndex: 0,
          }}
        >
          <Text
            style={{
              fontSize: Math.round(size * 0.35),
              fontWeight: "600",
              color: colors.accentForeground,
            }}
          >
            +{remaining}
          </Text>
        </View>
      )}
    </View>
  );
}
