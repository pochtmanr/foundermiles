import React, { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Linking,
  Pressable,
} from "react-native";
import { Image } from "expo-image";
import { StatusBar } from "expo-status-bar";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  useFonts,
  Montserrat_500Medium,
  Montserrat_600SemiBold,
} from "@expo-google-fonts/montserrat";
import {
  ArrowLeft,
  Sun,
  Moon,
  Smartphone,
  HelpCircle,
  Trash2,
  ChevronRight,
  Check,
  Mail,
  User,
  AlertCircle,
} from "lucide-react-native";
import { ScrollShadow, useToast, Toast } from "heroui-native";
import { LinearGradient } from "expo-linear-gradient";
import { useAppTheme, THEME_OPTIONS } from "../utils/theme";
import { useThemeStore } from "../stores/themeStore";
import { useUser } from "../utils/auth/useUser";
import { useAuthStore } from "../utils/auth/store";
import { supabase } from "../lib/supabase";

export default function SettingsScreen() {
  const { colors, isDark, themePreference } = useAppTheme();
  const { setThemePreference } = useThemeStore();
  const insets = useSafeAreaInsets();
  const { toast } = useToast();
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);

  const user = useUser();
  const { signOut } = useAuthStore();

  const [fontsLoaded] = useFonts({
    Montserrat_500Medium,
    Montserrat_600SemiBold,
  });

  // Glass styles
  const glassButtonStyle = {
    backgroundColor: isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.05)',
    borderColor: isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.08)',
  };

  const glassCardStyle = {
    backgroundColor: isDark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(255, 255, 255, 0.8)',
    borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.05)',
  };

  const iconContainerStyle = {
    backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.05)',
  };
  const iconColor = isDark ? colors.secondary : colors.icon;

  const handleDeleteAccount = async () => {
    Alert.alert(
      "Delete Account",
      "Are you sure you want to delete your account? This action cannot be undone and all your data will be permanently removed.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            setIsDeletingAccount(true);
            try {
              const { data: { user: authUser } } = await supabase.auth.getUser();
              if (!authUser) throw new Error("No user found");

              await supabase.from("runs").delete().eq("user_id", authUser.id);
              await supabase.from("event_participants").delete().eq("user_id", authUser.id);
              await supabase.from("profiles").delete().eq("id", authUser.id);

              await signOut();
              router.replace("/(tabs)/profile");

              toast.show({
                component: (props) => (
                  <Toast variant="success" {...props}>
                    <Toast.Title>Account Deleted</Toast.Title>
                    <Toast.Description>Your account has been successfully deleted.</Toast.Description>
                  </Toast>
                ),
              });
            } catch (error) {
              console.error("Error deleting account:", error);
              toast.show({
                component: (props) => (
                  <Toast variant="danger" {...props}>
                    <Toast.Title>Error</Toast.Title>
                    <Toast.Description>Could not delete your account. Please try again.</Toast.Description>
                  </Toast>
                ),
              });
            } finally {
              setIsDeletingAccount(false);
            }
          },
        },
      ]
    );
  };

  const openExternalLink = async (url, title) => {
    try {
      const supported = await Linking.canOpenURL(url);
      if (supported) {
        await Linking.openURL(url);
      } else {
        toast.show({
          component: (props) => (
            <Toast variant="danger" {...props}>
              <Toast.Title>Error</Toast.Title>
              <Toast.Description>Cannot open {title}</Toast.Description>
            </Toast>
          ),
        });
      }
    } catch (error) {
      console.error("Error opening link:", error);
      toast.show({
        component: (props) => (
          <Toast variant="danger" {...props}>
            <Toast.Title>Error</Toast.Title>
            <Toast.Description>Could not open {title}</Toast.Description>
          </Toast>
        ),
      });
    }
  };

  if (!fontsLoaded) {
    return null;
  }

  const ThemeOption = ({ option, icon: Icon, label }) => {
    const isSelected = themePreference === option;
    return (
      <Pressable
        onPress={() => setThemePreference(option)}
        style={({ pressed }) => ({
          flex: 1,
          borderRadius: 16,
          padding: 16,
          alignItems: "center",
          borderWidth: 1,
          opacity: pressed ? 0.7 : 1,
          backgroundColor: isSelected
            ? (isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.08)')
            : (isDark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(255, 255, 255, 0.8)'),
          borderColor: isSelected
            ? colors.primary
            : (isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.05)'),
        })}
      >
        <Icon size={24} color={isSelected ? colors.primary : colors.secondary} />
        <Text
          style={{
            fontFamily: "Montserrat_500Medium",
            fontSize: 12,
            color: isSelected ? colors.primary : colors.secondary,
            marginTop: 8,
          }}
        >
          {label}
        </Text>
        {isSelected && (
          <View
            style={{
              position: "absolute",
              top: 8,
              right: 8,
              width: 18,
              height: 18,
              borderRadius: 9,
              backgroundColor: colors.accent,
              justifyContent: "center",
              alignItems: "center",
            }}
          >
            <Check size={12} color={colors.accentForeground} />
          </View>
        )}
      </Pressable>
    );
  };

  const MenuItem = ({ icon: Icon, title, subtitle, onPress, showChevron = true }) => (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => ({
        borderRadius: 16,
        padding: 16,
        flexDirection: "row",
        alignItems: "center",
        marginBottom: 12,
        borderWidth: 1,
        opacity: pressed ? 0.7 : 1,
        ...glassCardStyle,
      })}
    >
      <View
        style={{
          width: 40,
          height: 40,
          borderRadius: 12,
          justifyContent: "center",
          alignItems: "center",
          marginRight: 12,
          ...iconContainerStyle,
        }}
      >
        <Icon size={20} color={iconColor} />
      </View>
      <View style={{ flex: 1 }}>
        <Text
          style={{
            fontFamily: "Montserrat_600SemiBold",
            fontSize: 15,
            color: colors.primary,
            marginBottom: subtitle ? 2 : 0,
          }}
        >
          {title}
        </Text>
        {subtitle && (
          <Text
            style={{
              fontFamily: "Montserrat_500Medium",
              fontSize: 13,
              color: colors.secondary,
            }}
          >
            {subtitle}
          </Text>
        )}
      </View>
      {showChevron && <ChevronRight size={18} color={colors.tertiary} />}
    </Pressable>
  );

  const Divider = () => (
    <View style={{ height: 1, backgroundColor: isDark ? 'rgba(255, 255, 255, 0.06)' : 'rgba(0, 0, 0, 0.04)', marginLeft: 68, marginVertical: 4 }} />
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <StatusBar style={isDark ? "light" : "dark"} />

      <ScrollShadow
        size={60}
        LinearGradientComponent={LinearGradient}
        color={colors.background}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={{
            paddingTop: insets.top + 8,
            paddingBottom: insets.bottom + 40,
          }}
          showsVerticalScrollIndicator={false}
        >
          {/* Header */}
          <View style={{ paddingHorizontal: 16, paddingBottom: 16 }}>
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
              <TouchableOpacity
                onPress={() => router.back()}
                style={{ width: 40, height: 40, borderRadius: 20, borderWidth: 1, justifyContent: "center", alignItems: "center", ...glassButtonStyle }}
              >
                <ArrowLeft size={20} color={colors.primary} />
              </TouchableOpacity>

              <Text style={{ fontFamily: "Montserrat_600SemiBold", fontSize: 18, color: colors.primary, flex: 1, textAlign: "center" }}>
                Settings
              </Text>

              <View style={{ width: 40 }} />
            </View>
          </View>

          <View style={{ paddingHorizontal: 16 }}>
            {/* Account Info */}
            {user && (
              <View style={{ marginBottom: 24 }}>
                <Text
                  style={{
                    fontSize: 14,
                    fontFamily: "Montserrat_600SemiBold",
                    color: colors.secondary,
                    marginBottom: 12,
                    textTransform: "uppercase",
                    letterSpacing: 0.5,
                  }}
                >
                  Account
                </Text>

                <View style={{ borderRadius: 16, borderWidth: 1, overflow: "hidden", ...glassCardStyle }}>
                  {/* Name Row */}
                  <View style={{ flexDirection: "row", alignItems: "center", padding: 16 }}>
                    {user.avatar_url ? (
                      <Image
                        source={{ uri: user.avatar_url }}
                        style={{ width: 40, height: 40, borderRadius: 20, marginRight: 12 }}
                        contentFit="cover"
                      />
                    ) : (
                      <View
                        style={{
                          width: 40,
                          height: 40,
                          borderRadius: 20,
                          justifyContent: "center",
                          alignItems: "center",
                          marginRight: 12,
                          ...iconContainerStyle,
                        }}
                      >
                        <User size={20} color={iconColor} />
                      </View>
                    )}
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontFamily: "Montserrat_500Medium", fontSize: 12, color: colors.secondary }}>
                        Name
                      </Text>
                      <Text style={{ fontFamily: "Montserrat_600SemiBold", fontSize: 15, color: colors.primary }}>
                        {user.name || "Not set"}
                      </Text>
                    </View>
                  </View>

                  <Divider />

                  {/* Email Row */}
                  <View style={{ flexDirection: "row", alignItems: "center", padding: 16 }}>
                    <View
                      style={{
                        width: 40,
                        height: 40,
                        borderRadius: 20,
                        justifyContent: "center",
                        alignItems: "center",
                        marginRight: 12,
                        ...iconContainerStyle,
                      }}
                    >
                      <Mail size={20} color={iconColor} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontFamily: "Montserrat_500Medium", fontSize: 12, color: colors.secondary }}>
                        Email
                      </Text>
                      <Text style={{ fontFamily: "Montserrat_600SemiBold", fontSize: 15, color: colors.primary }}>
                        {user.email}
                      </Text>
                    </View>
                  </View>
                </View>
              </View>
            )}

            {/* Theme Section */}
            <View style={{ marginBottom: 24 }}>
              <Text
                style={{
                  fontSize: 14,
                  fontFamily: "Montserrat_600SemiBold",
                  color: colors.secondary,
                  marginBottom: 12,
                  textTransform: "uppercase",
                  letterSpacing: 0.5,
                }}
              >
                Appearance
              </Text>

              <View style={{ flexDirection: "row", gap: 12 }}>
                <ThemeOption option={THEME_OPTIONS.LIGHT} icon={Sun} label="Light" />
                <ThemeOption option={THEME_OPTIONS.DARK} icon={Moon} label="Dark" />
                <ThemeOption option={THEME_OPTIONS.SYSTEM} icon={Smartphone} label="System" />
              </View>
            </View>

            {/* Support Section */}
            <View style={{ marginBottom: 24 }}>
              <Text
                style={{
                  fontSize: 14,
                  fontFamily: "Montserrat_600SemiBold",
                  color: colors.secondary,
                  marginBottom: 12,
                  textTransform: "uppercase",
                  letterSpacing: 0.5,
                }}
              >
                Support
              </Text>

              <MenuItem
                icon={HelpCircle}
                title="Help Center"
                subtitle="Get support and FAQs"
                onPress={() => openExternalLink("mailto:support@foundmiles.com", "Help")}
              />
            </View>

            {/* Danger Zone */}
            {user && (
              <View style={{ marginBottom: 24 }}>
                <Text
                  style={{
                    fontSize: 14,
                    fontFamily: "Montserrat_600SemiBold",
                    color: colors.secondary,
                    marginBottom: 12,
                    textTransform: "uppercase",
                    letterSpacing: 0.5,
                  }}
                >
                  Danger Zone
                </Text>

                <TouchableOpacity
                  onPress={handleDeleteAccount}
                  disabled={isDeletingAccount}
                  activeOpacity={0.7}
                  style={{
                    backgroundColor: "transparent",
                    borderRadius: 14,
                    paddingVertical: 16,
                    alignItems: "center",
                    flexDirection: "row",
                    justifyContent: "center",
                    borderWidth: 1,
                    borderColor: colors.danger,
                  }}
                >
                  {isDeletingAccount ? (
                    <ActivityIndicator size="small" color={colors.danger} />
                  ) : (
                    <>
                      <Trash2 size={18} color={colors.danger} style={{ marginRight: 8 }} />
                      <Text
                        style={{
                          fontFamily: "Montserrat_600SemiBold",
                          fontSize: 15,
                          color: colors.danger,
                        }}
                      >
                        Delete Account
                      </Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>
            )}

            {/* App Version */}
            <View style={{ alignItems: "center", paddingVertical: 20 }}>
              <Text
                style={{
                  fontFamily: "Montserrat_500Medium",
                  fontSize: 12,
                  color: colors.tertiary,
                }}
              >
                FoundMiles v1.0.0
              </Text>
            </View>
          </View>
        </ScrollView>
      </ScrollShadow>
    </View>
  );
}
