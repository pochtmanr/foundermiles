import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  Modal,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  TouchableWithoutFeedback,
  Keyboard,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuthModal, useAuthStore } from "../utils/auth/store";
import { useAppTheme } from "../utils/theme";
import { supabase } from "../lib/supabase";
import { X } from "lucide-react-native";

export const AuthModal = () => {
  const { colors, isDark } = useAppTheme();
  const { isOpen, mode, close } = useAuthModal();
  const { user } = useAuthStore();
  const insets = useSafeAreaInsets();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [currentMode, setCurrentMode] = useState(mode);

  // Debug logging
  useEffect(() => {
    console.log("[AuthModal] isOpen:", isOpen, "user:", !!user, "mode:", mode);
  }, [isOpen, user, mode]);

  useEffect(() => {
    if (isOpen) {
      setCurrentMode(mode);
      setError("");
    }
  }, [isOpen, mode]);

  // Close modal if user becomes authenticated
  useEffect(() => {
    if (user && isOpen) {
      console.log("[AuthModal] Closing - user authenticated");
      close();
    }
  }, [user, isOpen, close]);

  const handleSignIn = async () => {
    if (!email || !password) {
      setError("Please fill in all fields");
      return;
    }

    setIsLoading(true);
    setError("");

    try {
      const { data, error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (signInError) {
        setError(signInError.message);
      } else {
        setEmail("");
        setPassword("");
        close();
      }
    } catch (err) {
      setError(err.message || "Sign in failed");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignUp = async () => {
    if (!email || !password) {
      setError("Please fill in all fields");
      return;
    }

    if (password.length < 6) {
      setError("Password must be at least 6 characters");
      return;
    }

    setIsLoading(true);
    setError("");

    try {
      const generatedUsername = username || `user_${Date.now()}`;

      const { data, error: signUpError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            username: generatedUsername,
          },
        },
      });

      if (signUpError) {
        setError(signUpError.message);
        return;
      }

      // If signup succeeded and we have a user, try to create profile manually
      if (data.user) {
        await supabase
          .from("profiles")
          .upsert({
            id: data.user.id,
            username: generatedUsername,
          }, { onConflict: 'id' })
          .select();
      }

      if (data.user && !data.session) {
        setError("Check your email to confirm your account");
      } else {
        setEmail("");
        setPassword("");
        setUsername("");
        close();
      }
    } catch (err) {
      setError(err.message || "Sign up failed");
    } finally {
      setIsLoading(false);
    }
  };

  const toggleMode = () => {
    setCurrentMode(currentMode === "signin" ? "signup" : "signin");
    setError("");
  };

  const isSignIn = currentMode === "signin";

  // Don't render if user is already authenticated
  if (user) {
    return null;
  }

  return (
    <Modal
      visible={isOpen}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={close}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1, backgroundColor: colors.background }}
      >
        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
          <View style={{ flex: 1 }}>
            {/* Header */}
            <View
              style={{
                flexDirection: "row",
                justifyContent: "flex-end",
                padding: 16,
                paddingTop: insets.top > 0 ? insets.top : 16,
              }}
            >
              <TouchableOpacity
                onPress={close}
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 18,
                  backgroundColor: colors.surfaceVariant,
                  justifyContent: "center",
                  alignItems: "center",
                }}
              >
                <X size={20} color={colors.secondary} />
              </TouchableOpacity>
            </View>

            <ScrollView
              style={{ flex: 1 }}
              contentContainerStyle={{ padding: 24, paddingBottom: 50 }}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              <Text
                style={{
                  fontSize: 24,
                  fontWeight: "600",
                  color: colors.primary,
                  textAlign: "center",
                  marginBottom: 8,
                }}
              >
                {isSignIn ? "Welcome Back" : "Create Account"}
              </Text>

              <Text
                style={{
                  fontSize: 14,
                  color: colors.secondary,
                  textAlign: "center",
                  marginBottom: 32,
                }}
              >
                {isSignIn
                  ? "Sign in to continue"
                  : "Join the running community"}
              </Text>

              {error ? (
                <View
                  style={{
                    backgroundColor: "#FEE2E2",
                    padding: 12,
                    borderRadius: 12,
                    marginBottom: 16,
                  }}
                >
                  <Text
                    style={{
                      fontSize: 14,
                      color: "#EF4444",
                      textAlign: "center",
                    }}
                  >
                    {error}
                  </Text>
                </View>
              ) : null}

              {!isSignIn && (
                <View style={{ marginBottom: 16 }}>
                  <Text
                    style={{
                      fontSize: 14,
                      fontWeight: "500",
                      color: colors.primary,
                      marginBottom: 8,
                    }}
                  >
                    Username (optional)
                  </Text>
                  <TextInput
                    value={username}
                    onChangeText={setUsername}
                    placeholder="Your display name"
                    placeholderTextColor={colors.tertiary}
                    autoCapitalize="none"
                    style={{
                      backgroundColor: colors.surfaceVariant,
                      borderRadius: 12,
                      padding: 16,
                      fontSize: 16,
                      color: colors.primary,
                    }}
                  />
                </View>
              )}

              <View style={{ marginBottom: 16 }}>
                <Text
                  style={{
                    fontSize: 14,
                    fontWeight: "500",
                    color: colors.primary,
                    marginBottom: 8,
                  }}
                >
                  Email
                </Text>
                <TextInput
                  value={email}
                  onChangeText={setEmail}
                  placeholder="your@email.com"
                  placeholderTextColor={colors.tertiary}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  style={{
                    backgroundColor: colors.surfaceVariant,
                    borderRadius: 12,
                    padding: 16,
                    fontSize: 16,
                    color: colors.primary,
                  }}
                />
              </View>

              <View style={{ marginBottom: 24 }}>
                <Text
                  style={{
                    fontSize: 14,
                    fontWeight: "500",
                    color: colors.primary,
                    marginBottom: 8,
                  }}
                >
                  Password
                </Text>
                <TextInput
                  value={password}
                  onChangeText={setPassword}
                  placeholder="Enter your password"
                  placeholderTextColor={colors.tertiary}
                  secureTextEntry
                  style={{
                    backgroundColor: colors.surfaceVariant,
                    borderRadius: 12,
                    padding: 16,
                    fontSize: 16,
                    color: colors.primary,
                  }}
                />
              </View>

              <TouchableOpacity
                onPress={isSignIn ? handleSignIn : handleSignUp}
                disabled={isLoading}
                style={{
                  backgroundColor: isLoading ? colors.tertiary : colors.blue,
                  borderRadius: 12,
                  padding: 16,
                  alignItems: "center",
                  marginBottom: 16,
                }}
              >
                {isLoading ? (
                  <ActivityIndicator color="#FFFFF" />
                ) : (
                  <Text
                    style={{
                      fontSize: 16,
                      fontWeight: "600",
                      color: "#FFFFF",
                    }}
                  >
                    {isSignIn ? "Sign In" : "Create Account"}
                  </Text>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                onPress={toggleMode}
                style={{ alignItems: "center" }}
              >
                <Text style={{ fontSize: 14, color: colors.secondary }}>
                  {isSignIn ? "Don't have an account? " : "Already have an account? "}
                  <Text style={{ color: colors.blue, fontWeight: "600" }}>
                    {isSignIn ? "Sign Up" : "Sign In"}
                  </Text>
                </Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </TouchableWithoutFeedback>
      </KeyboardAvoidingView>
    </Modal>
  );
};

export default AuthModal;
