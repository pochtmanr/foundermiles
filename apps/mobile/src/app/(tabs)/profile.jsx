import React, { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Platform,
  Linking,
  Pressable,
  Share,
  useWindowDimensions,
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
  ChevronRight,
  Settings,
  History,
  Shield,
  FileText,
  LogOut,
  Share2,
  Star,
} from "lucide-react-native";
import { FontAwesome } from "@expo/vector-icons";
import * as WebBrowser from "expo-web-browser";
import * as AppleAuthentication from "expo-apple-authentication";
import Constants from "expo-constants";
import { ScrollShadow, useToast, Toast } from "heroui-native";
import { LinearGradient } from "expo-linear-gradient";
import { useAppTheme } from "../../utils/theme";
import Avatar from "../../components/Avatar";
import { useUser } from "../../utils/auth/useUser";
import { useAuthStore } from "../../utils/auth/store";
import { supabase } from "../../lib/supabase";

// Required for OAuth to complete properly
WebBrowser.maybeCompleteAuthSession();

const PRIVACY_POLICY_URL = "https://www.simnetiq.store/privacy-policy";
const TERMS_OF_SERVICE_URL = "https://www.simnetiq.store/terms-of-service";

export default function ProfileScreen() {
  const { colors, isDark } = useAppTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { toast } = useToast();
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [signingInProvider, setSigningInProvider] = useState(null);

  // iPad layout: constrain button width
  const isTablet = width > 600;
  const maxButtonWidth = isTablet ? 400 : undefined;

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

  // Native Apple Sign In
  const handleAppleSignIn = async () => {
    setIsSigningIn(true);
    setSigningInProvider("apple");

    try {
      const credential = await AppleAuthentication.signInAsync({
        requestedScopes: [
          AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
          AppleAuthentication.AppleAuthenticationScope.EMAIL,
        ],
      });

      if (credential.identityToken) {
        const { data, error } = await supabase.auth.signInWithIdToken({
          provider: "apple",
          token: credential.identityToken,
        });

        if (error) throw error;

        // Update profile with Apple name if provided (only on first sign in)
        if (credential.fullName?.givenName && data?.user) {
          const fullName = [credential.fullName.givenName, credential.fullName.familyName]
            .filter(Boolean)
            .join(" ");

          if (fullName) {
            await supabase.from("profiles").upsert({
              id: data.user.id,
              username: fullName,
              updated_at: new Date().toISOString(),
            });
          }
        }
      }
    } catch (error) {
      if (error.code === "ERR_REQUEST_CANCELED") {
        // User cancelled - don't show error
        return;
      }
      console.error("Apple sign in error:", error);
      toast.show({
        component: (props) => (
          <Toast variant="danger" {...props}>
            <Toast.Title>Sign In Failed</Toast.Title>
            <Toast.Description>Could not sign in with Apple. Please try again.</Toast.Description>
          </Toast>
        ),
      });
    } finally {
      setIsSigningIn(false);
      setSigningInProvider(null);
    }
  };

  // Google OAuth Sign In
  const handleGoogleSignIn = async () => {
    setIsSigningIn(true);
    setSigningInProvider("google");

    try {
      const scheme = Constants.expoConfig?.scheme || "foundmiles";
      const redirectUrl = `${scheme}://auth/callback`;

      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: redirectUrl,
          skipBrowserRedirect: true,
        },
      });

      if (error) throw error;

      if (data?.url) {
        const result = await WebBrowser.openAuthSessionAsync(
          data.url,
          redirectUrl
        );

        if (result.type === "success" && result.url) {
          const url = new URL(result.url);
          const params = new URLSearchParams(url.hash.substring(1));
          const accessToken = params.get("access_token");
          const refreshToken = params.get("refresh_token");

          if (accessToken) {
            await supabase.auth.setSession({
              access_token: accessToken,
              refresh_token: refreshToken || "",
            });
          }
        }
      }
    } catch (error) {
      console.error("Google sign in error:", error);
      toast.show({
        component: (props) => (
          <Toast variant="danger" {...props}>
            <Toast.Title>Sign In Failed</Toast.Title>
            <Toast.Description>Could not sign in with Google. Please try again.</Toast.Description>
          </Toast>
        ),
      });
    } finally {
      setIsSigningIn(false);
      setSigningInProvider(null);
    }
  };

  const handleSignOut = async () => {
    Alert.alert(
      "Sign Out",
      "Are you sure you want to sign out?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Sign Out",
          style: "destructive",
          onPress: async () => {
            await signOut();
            toast.show({
              component: (props) => (
                <Toast variant="success" {...props}>
                  <Toast.Title>Signed Out</Toast.Title>
                  <Toast.Description>You've been signed out successfully.</Toast.Description>
                </Toast>
              ),
            });
          },
        },
      ]
    );
  };

  const handleShareProfile = async () => {
    try {
      await Share.share({
        message: `Check out my running profile on FoundMiles!`,
        url: `https://foundmiles.com/profile/${user?.id}`,
      });
    } catch (error) {
      console.error("Error sharing:", error);
    }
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

  // Menu item component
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

  // Unauthenticated Screen
  if (!user) {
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
              paddingTop: insets.top + 60,
              paddingHorizontal: 24,
              paddingBottom: insets.bottom + 100,
            }}
            showsVerticalScrollIndicator={false}
          >
            {/* Logo */}
            <View style={{ alignItems: "center", marginBottom: 32 }}>
              <Image
                source={isDark
                  ? require("../../../public/runclublogo.png")
                  : require("../../../public/runclublogowhite.png")
                }
                style={{ width: 120, height: 120, borderRadius: 28 }}
                contentFit="cover"
              />
            </View>

            {/* Header */}
            <View style={{ alignItems: "center", marginBottom: 48 }}>
              <Text
                style={{
                  fontFamily: "Montserrat_600SemiBold",
                  fontSize: 28,
                  color: colors.primary,
                  textAlign: "center",
                  marginBottom: 12,
                }}
              >
                Welcome to FoundMiles
              </Text>

              <Text
                style={{
                  fontFamily: "Montserrat_500Medium",
                  fontSize: 16,
                  color: colors.secondary,
                  textAlign: "center",
                  lineHeight: 24,
                }}
              >
                Sign in to track your runs, join events, and connect with the running community.
              </Text>
            </View>

            {/* Sign In Buttons */}
            <View style={{ marginBottom: 32, alignItems: isTablet ? "center" : "stretch" }}>
              {/* Google Sign In */}
              <TouchableOpacity
                onPress={handleGoogleSignIn}
                disabled={isSigningIn}
                style={{
                  backgroundColor: colors.surface,
                  borderRadius: 24,
                  padding: 18,
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "center",
                  marginBottom: 16,
                  borderWidth: 1,
                  borderColor: colors.border,
                  opacity: isSigningIn && signingInProvider !== "google" ? 0.5 : 1,
                  maxWidth: maxButtonWidth,
                  width: "100%",
                }}
              >
                {isSigningIn && signingInProvider === "google" ? (
                  <ActivityIndicator size="small" color={colors.primary} />
                ) : (
                  <>
                    <FontAwesome name="google" size={20} color={colors.primary} style={{ marginRight: 12 }} />
                    <Text
                      style={{
                        fontFamily: "Montserrat_600SemiBold",
                        fontSize: 16,
                        color: colors.primary,
                      }}
                    >
                      Continue with Google
                    </Text>
                  </>
                )}
              </TouchableOpacity>

              {/* Apple Sign In (iOS only) - Native implementation */}
              {Platform.OS === "ios" && (
                <TouchableOpacity
                  onPress={handleAppleSignIn}
                  disabled={isSigningIn}
                  style={{
                    backgroundColor: "#000000",
                    borderRadius: 24,
                    padding: 18,
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "center",
                    opacity: isSigningIn && signingInProvider !== "apple" ? 0.5 : 1,
                    maxWidth: maxButtonWidth,
                    width: "100%",
                  }}
                >
                  {isSigningIn && signingInProvider === "apple" ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <>
                      <FontAwesome name="apple" size={22} color="#FFFFFF" style={{ marginRight: 12 }} />
                      <Text
                        style={{
                          fontFamily: "Montserrat_600SemiBold",
                          fontSize: 16,
                          color: "#FFFFFF",
                        }}
                      >
                        Continue with Apple
                      </Text>
                    </>
                  )}
                </TouchableOpacity>
              )}
            </View>

            {/* Legal Links */}
            <View style={{ alignItems: "center" }}>
              <Text
                style={{
                  fontFamily: "Montserrat_500Medium",
                  fontSize: 12,
                  color: colors.tertiary,
                  textAlign: "center",
                  lineHeight: 20,
                }}
              >
                By continuing, you agree to our{" "}
                <Text
                  style={{ color: colors.accent, textDecorationLine: "underline" }}
                  onPress={() => Linking.openURL(TERMS_OF_SERVICE_URL)}
                >
                  Terms of Service
                </Text>
                {" "}and{" "}
                <Text
                  style={{ color: colors.accent, textDecorationLine: "underline" }}
                  onPress={() => Linking.openURL(PRIVACY_POLICY_URL)}
                >
                  Privacy Policy
                </Text>
              </Text>
            </View>
          </ScrollView>
        </ScrollShadow>
      </View>
    );
  }

  // Authenticated Screen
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
            paddingTop: insets.top + 12,
            paddingHorizontal: 20,
            paddingBottom: insets.bottom + 100,
          }}
          showsVerticalScrollIndicator={false}
        >
          {/* Header */}
          <View style={{ paddingBottom: 20 }}>
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
              <Text
                style={{
                  fontFamily: "Montserrat_600SemiBold",
                  fontSize: 28,
                  color: colors.primary,
                }}
              >
                Profile
              </Text>
              <TouchableOpacity
                onPress={handleShareProfile}
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 20,
                  borderWidth: 1,
                  justifyContent: "center",
                  alignItems: "center",
                  ...glassButtonStyle,
                }}
              >
                <Share2 size={20} color={colors.primary} />
              </TouchableOpacity>
            </View>
            <Text
              style={{
                fontFamily: "Montserrat_500Medium",
                fontSize: 14,
                color: colors.secondary,
                marginTop: 4,
              }}
            >
              Your running journey
            </Text>
          </View>

          {/* User Info Card - Horizontal Layout */}
          <Pressable
            onPress={() => router.push("/edit-profile")}
            style={({ pressed }) => ({
              borderRadius: 20,
              padding: 20,
              marginBottom: 24,
              borderWidth: 1,
              opacity: pressed ? 0.7 : 1,
              ...glassCardStyle,
            })}
          >
            <View style={{ flexDirection: "row", alignItems: "center" }}>
              {/* Avatar */}
              <Avatar url={user.avatar_url} name={user.name} size={64} />

              {/* User Info */}
              <View style={{ flex: 1, marginLeft: 16 }}>
                <Text
                  style={{
                    fontFamily: "Montserrat_600SemiBold",
                    fontSize: 20,
                    color: colors.primary,
                    marginBottom: 4,
                  }}
                  numberOfLines={1}
                >
                  {user.name}
                </Text>
                <Text
                  style={{
                    fontFamily: "Montserrat_500Medium",
                    fontSize: 14,
                    color: colors.secondary,
                  }}
                  numberOfLines={1}
                >
                  {user.email}
                </Text>
              </View>

              {/* Arrow Right */}
              <ChevronRight size={20} color={colors.tertiary} />
            </View>
          </Pressable>

          {/* Activity Menu Items */}
          <View style={{ marginBottom: 24 }}>
            <Text
              style={{
                fontSize: 14,
                fontFamily: "Montserrat_600SemiBold",
                color: colors.secondary,
                marginBottom: 16,
                textTransform: "uppercase",
                letterSpacing: 0.5,
              }}
            >
              Activity
            </Text>

            <MenuItem
              icon={History}
              title="Run History"
              subtitle="View all your runs and detailed stats"
              onPress={() => router.push("/run-history")}
            />

            <MenuItem
              icon={Settings}
              title="Settings"
              subtitle="Theme and account settings"
              onPress={() => router.push("/settings")}
            />
          </View>

          {/* Support Menu Items */}
          <View style={{ marginBottom: 24 }}>
            <Text
              style={{
                fontSize: 14,
                fontFamily: "Montserrat_600SemiBold",
                color: colors.secondary,
                marginBottom: 16,
                textTransform: "uppercase",
                letterSpacing: 0.5,
              }}
            >
              Support
            </Text>

            <MenuItem
              icon={Star}
              title="Rate App"
              subtitle="Love FoundMiles? Leave a review!"
              onPress={() => {
                const appStoreUrl = Platform.OS === 'ios'
                  ? 'https://apps.apple.com/app/idYOUR_APP_ID?action=write-review'
                  : 'https://play.google.com/store/apps/details?id=YOUR_PACKAGE_NAME';
                Linking.openURL(appStoreUrl);
              }}
            />

            <MenuItem
              icon={Shield}
              title="Privacy Policy"
              subtitle="How we protect your data"
              onPress={() => openExternalLink(PRIVACY_POLICY_URL, "Privacy Policy")}
            />

            <MenuItem
              icon={FileText}
              title="Terms of Service"
              subtitle="Our terms and conditions"
              onPress={() => openExternalLink(TERMS_OF_SERVICE_URL, "Terms of Service")}
            />
          </View>

          {/* Sign Out Button */}
          <TouchableOpacity
            onPress={handleSignOut}
            activeOpacity={0.8}
            style={{
              backgroundColor: colors.danger,
              borderRadius: 24,
              paddingVertical: 16,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              marginBottom: 24,
              gap: 8,
            }}
          >
            <LogOut size={20} color="#FFFFFF" />
            <Text
              style={{
                fontFamily: "Montserrat_600SemiBold",
                fontSize: 16,
                color: "#FFFFFF",
              }}
            >
              Sign Out
            </Text>
          </TouchableOpacity>

          {/* App Version */}
          <View style={{ alignItems: "center", paddingVertical: 20 }}>
            <Text
              style={{
                fontFamily: "Montserrat_500Medium",
                fontSize: 12,
                color: colors.tertiary,
              }}
            >
              FoundMiles v1.0.2
            </Text>
          </View>
        </ScrollView>
      </ScrollShadow>
    </View>
  );
}
