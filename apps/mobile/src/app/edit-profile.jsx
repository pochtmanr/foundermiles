import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
} from "react-native";
import { Image } from "expo-image";
import { StatusBar } from "expo-status-bar";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  useFonts,
  Montserrat_400Regular,
  Montserrat_500Medium,
  Montserrat_600SemiBold,
} from "@expo-google-fonts/montserrat";
import {
  ArrowLeft,
  User,
  Check,
  Camera,
  Link,
  Github,
  Linkedin,
  Globe,
  X,
} from "lucide-react-native";
import * as ImagePicker from "expo-image-picker";
import { ScrollShadow, useToast, Toast } from "heroui-native";
import { LinearGradient } from "expo-linear-gradient";
import { useAppTheme } from "../utils/theme";
import Avatar from "../components/Avatar";
import { useUser } from "../utils/auth/useUser";
import { useAuthStore } from "../utils/auth/store";
import { supabase } from "../lib/supabase";

// Input field component - must be outside main component to avoid re-mounting
const InputField = ({
  icon: Icon,
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType = "default",
  autoCapitalize = "none",
  colors,
  glassCardStyle,
  iconContainerStyle,
  iconColor,
}) => (
  <View style={{ marginBottom: 16 }}>
    <Text
      style={{
        fontSize: 13,
        fontFamily: "Montserrat_600SemiBold",
        color: colors.secondary,
        marginBottom: 8,
        textTransform: "uppercase",
        letterSpacing: 0.5,
      }}
    >
      {label}
    </Text>
    <View
      style={{
        borderRadius: 16,
        borderWidth: 1,
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: 16,
        ...glassCardStyle,
      }}
    >
      <View style={{ width: 36, height: 36, borderRadius: 10, justifyContent: "center", alignItems: "center", ...iconContainerStyle }}>
        <Icon size={18} color={iconColor} />
      </View>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.placeholder}
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize}
        autoCorrect={false}
        style={{
          flex: 1,
          fontFamily: "Montserrat_500Medium",
          fontSize: 15,
          color: colors.primary,
          paddingVertical: 14,
          marginLeft: 12,
        }}
      />
      {value.length > 0 && (
        <TouchableOpacity onPress={() => onChangeText("")} style={{ padding: 4 }}>
          <X size={16} color={colors.tertiary} />
        </TouchableOpacity>
      )}
    </View>
  </View>
);

export default function EditProfileScreen() {
  const { colors, isDark } = useAppTheme();
  const insets = useSafeAreaInsets();
  const { toast } = useToast();
  const user = useUser();
  const { refreshUser } = useAuthStore();

  const [displayName, setDisplayName] = useState("");
  const [linkedinUrl, setLinkedinUrl] = useState("");
  const [githubUrl, setGithubUrl] = useState("");
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [newAvatarUri, setNewAvatarUri] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);

  // Store original values to compare against
  const originalValues = useRef({
    name: "",
    linkedin: "",
    github: "",
    website: "",
  });
  const isInitialized = useRef(false);

  const [fontsLoaded] = useFonts({
    Montserrat_400Regular,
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

  useEffect(() => {
    // Only initialize once to prevent resetting user edits
    if (user && !isInitialized.current) {
      isInitialized.current = true;
      const name = user.name || "";
      setDisplayName(name);
      setAvatarUrl(user.avatar_url || "");
      originalValues.current.name = name;
      // Load social links from profile
      loadProfileData();
    }
  }, [user]);

  const loadProfileData = async () => {
    try {
      const { data: { user: authUser } } = await supabase.auth.getUser();
      if (!authUser) return;

      const { data: profile } = await supabase
        .from("profiles")
        .select("linkedin_url, github_url, website_url")
        .eq("id", authUser.id)
        .single();

      if (profile) {
        const linkedin = profile.linkedin_url || "";
        const github = profile.github_url || "";
        const website = profile.website_url || "";

        setLinkedinUrl(linkedin);
        setGithubUrl(github);
        setWebsiteUrl(website);

        // Store original values
        originalValues.current.linkedin = linkedin;
        originalValues.current.github = github;
        originalValues.current.website = website;
      }
    } catch (error) {
      console.error("Error loading profile:", error);
    }
  };

  // Compute hasChanges without causing re-renders on every keystroke
  const hasChanges =
    (displayName.trim() !== originalValues.current.name && displayName.trim().length > 0) ||
    newAvatarUri !== null ||
    linkedinUrl !== originalValues.current.linkedin ||
    githubUrl !== originalValues.current.github ||
    websiteUrl !== originalValues.current.website;

  const handlePickImage = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== "granted") {
        Alert.alert("Permission Required", "Please enable photo library access in settings");
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        setNewAvatarUri(result.assets[0].uri);
      }
    } catch (error) {
      console.error("Error picking image:", error);
      toast.show({
        component: (props) => (
          <Toast variant="danger" {...props}>
            <Toast.Title>Error</Toast.Title>
            <Toast.Description>Could not access photo library</Toast.Description>
          </Toast>
        ),
      });
    }
  };

  const handleTakePhoto = async () => {
    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== "granted") {
        Alert.alert("Permission Required", "Please enable camera access in settings");
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        setNewAvatarUri(result.assets[0].uri);
      }
    } catch (error) {
      console.error("Error taking photo:", error);
      toast.show({
        component: (props) => (
          <Toast variant="danger" {...props}>
            <Toast.Title>Error</Toast.Title>
            <Toast.Description>Could not access camera</Toast.Description>
          </Toast>
        ),
      });
    }
  };

  const showPhotoOptions = () => {
    Alert.alert(
      "Change Photo",
      "Choose an option",
      [
        { text: "Take Photo", onPress: handleTakePhoto },
        { text: "Choose from Library", onPress: handlePickImage },
        ...(newAvatarUri ? [{ text: "Remove", style: "destructive", onPress: () => setNewAvatarUri(null) }] : []),
        { text: "Cancel", style: "cancel" },
      ]
    );
  };

  const uploadAvatar = async (uri) => {
    try {
      const { data: { user: authUser } } = await supabase.auth.getUser();
      if (!authUser) throw new Error("No user");

      // Get file extension
      const fileExt = uri.split('.').pop()?.toLowerCase() || 'jpg';
      const fileName = `${authUser.id}-${Date.now()}.${fileExt}`;

      // Fetch the image as blob (same as create-event)
      const response = await fetch(uri);
      const blob = await response.blob();

      // Convert blob to ArrayBuffer
      const arrayBuffer = await new Response(blob).arrayBuffer();

      // Upload to Supabase storage
      const { data, error } = await supabase.storage
        .from("avatars")
        .upload(fileName, arrayBuffer, {
          contentType: `image/${fileExt === 'jpg' ? 'jpeg' : fileExt}`,
          cacheControl: "3600",
          upsert: true,
        });

      if (error) throw error;

      // Get public URL
      const { data: urlData } = supabase.storage
        .from("avatars")
        .getPublicUrl(fileName);

      return urlData.publicUrl;
    } catch (error) {
      console.error("Error uploading avatar:", error);
      throw error;
    }
  };

  const handleSave = async () => {
    if (!displayName.trim()) {
      Alert.alert("Error", "Please enter a display name");
      return;
    }

    setIsSaving(true);
    try {
      const { data: { user: authUser } } = await supabase.auth.getUser();
      if (!authUser) throw new Error("No user found");

      let newAvatarUrl = avatarUrl;

      // Upload new avatar if selected
      if (newAvatarUri) {
        setIsUploadingPhoto(true);
        try {
          newAvatarUrl = await uploadAvatar(newAvatarUri);
        } catch (error) {
          toast.show({
            component: (props) => (
              <Toast variant="danger" {...props}>
                <Toast.Title>Photo Upload Failed</Toast.Title>
                <Toast.Description>Profile will be saved without the new photo</Toast.Description>
              </Toast>
            ),
          });
        }
        setIsUploadingPhoto(false);
      }

      // Update user metadata in Supabase Auth
      const { error: authError } = await supabase.auth.updateUser({
        data: {
          username: displayName.trim(),
          avatar_url: newAvatarUrl,
        }
      });

      if (authError) throw authError;

      // Update the profiles table
      const { error: profileError } = await supabase
        .from("profiles")
        .update({
          username: displayName.trim(),
          avatar_url: newAvatarUrl,
          linkedin_url: linkedinUrl.trim() || null,
          github_url: githubUrl.trim() || null,
          website_url: websiteUrl.trim() || null,
        })
        .eq("id", authUser.id);

      if (profileError) {
        console.error("Profile update error:", profileError);
      }

      // Refresh the user data in the store
      if (refreshUser) {
        await refreshUser();
      }

      toast.show({
        component: (props) => (
          <Toast variant="success" {...props}>
            <Toast.Title>Profile Updated</Toast.Title>
            <Toast.Description>Your changes have been saved</Toast.Description>
          </Toast>
        ),
      });

      router.back();
    } catch (error) {
      console.error("Error updating profile:", error);
      toast.show({
        component: (props) => (
          <Toast variant="danger" {...props}>
            <Toast.Title>Error</Toast.Title>
            <Toast.Description>Could not update your profile</Toast.Description>
          </Toast>
        ),
      });
    } finally {
      setIsSaving(false);
    }
  };

  if (!fontsLoaded) {
    return null;
  }

  // Common props for InputField
  const inputFieldProps = { colors, glassCardStyle, iconContainerStyle, iconColor };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <StatusBar style={isDark ? "light" : "dark"} />

      <ScrollShadow
        size={60}
        LinearGradientComponent={LinearGradient}
        color={colors.background}
        style={{ flex: 1 }}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={{ flex: 1 }}
        >
          <ScrollView
            contentContainerStyle={{
              paddingTop: insets.top + 8,
              paddingHorizontal: 20,
              paddingBottom: insets.bottom + 40,
            }}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {/* Header */}
            <View style={{ paddingBottom: 24 }}>
              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                <TouchableOpacity
                  onPress={() => router.back()}
                  style={{ width: 40, height: 40, borderRadius: 20, borderWidth: 1, justifyContent: "center", alignItems: "center", ...glassButtonStyle }}
                >
                  <ArrowLeft size={20} color={colors.primary} />
                </TouchableOpacity>

                <Text style={{ fontFamily: "Montserrat_600SemiBold", fontSize: 18, color: colors.primary }}>
                  Edit Profile
                </Text>

                <TouchableOpacity
                  onPress={handleSave}
                  disabled={!hasChanges || isSaving}
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 20,
                    backgroundColor: hasChanges ? colors.success : colors.surfaceVariant,
                    justifyContent: "center",
                    alignItems: "center",
                    opacity: hasChanges ? 1 : 0.5,
                  }}
                >
                  {isSaving ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Check size={20} color={hasChanges ? "#FFFFFF" : colors.secondary} />
                  )}
                </TouchableOpacity>
              </View>
            </View>

            {/* Avatar with Change Photo */}
            <Pressable
              onPress={showPhotoOptions}
              style={{ alignItems: "center", marginBottom: 32 }}
            >
              <View style={{ position: "relative" }}>
                {newAvatarUri ? (
                  <Image
                    source={{ uri: newAvatarUri }}
                    style={{ width: 100, height: 100, borderRadius: 50 }}
                    contentFit="cover"
                  />
                ) : (
                  <Avatar url={avatarUrl} name={displayName} size={100} />
                )}

                {/* Camera overlay button */}
                <View
                  style={{
                    position: "absolute",
                    bottom: 0,
                    right: 0,
                    width: 36,
                    height: 36,
                    borderRadius: 18,
                    backgroundColor: colors.accent,
                    justifyContent: "center",
                    alignItems: "center",
                    borderWidth: 3,
                    borderColor: colors.background,
                  }}
                >
                  {isUploadingPhoto ? (
                    <ActivityIndicator size="small" color={colors.accentForeground} />
                  ) : (
                    <Camera size={16} color={colors.accentForeground} />
                  )}
                </View>
              </View>

              <Text
                style={{
                  fontFamily: "Montserrat_600SemiBold",
                  fontSize: 14,
                  color: colors.primary,
                  marginTop: 12,
                }}
              >
                Change Photo
              </Text>
              <Text
                style={{
                  fontFamily: "Montserrat_500Medium",
                  fontSize: 13,
                  color: colors.secondary,
                  marginTop: 4,
                }}
              >
                {user?.email}
              </Text>
            </Pressable>

            {/* Basic Info Section */}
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
                Basic Info
              </Text>

              <InputField
                icon={User}
                label="Display Name"
                value={displayName}
                onChangeText={setDisplayName}
                placeholder="Enter your name"
                autoCapitalize="words"
                {...inputFieldProps}
              />
            </View>

            {/* Social Links Section */}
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
                Social Links
              </Text>

              <InputField
                icon={Linkedin}
                label="LinkedIn"
                value={linkedinUrl}
                onChangeText={setLinkedinUrl}
                placeholder="linkedin.com/in/username"
                keyboardType="url"
                {...inputFieldProps}
              />

              <InputField
                icon={Github}
                label="GitHub"
                value={githubUrl}
                onChangeText={setGithubUrl}
                placeholder="github.com/username"
                keyboardType="url"
                {...inputFieldProps}
              />

              <InputField
                icon={Globe}
                label="Website"
                value={websiteUrl}
                onChangeText={setWebsiteUrl}
                placeholder="yourwebsite.com"
                keyboardType="url"
                {...inputFieldProps}
              />
            </View>

            {/* Save Button */}
            <TouchableOpacity
              onPress={handleSave}
              disabled={!hasChanges || isSaving}
              activeOpacity={0.8}
              style={{
                backgroundColor: hasChanges ? colors.accent : colors.surfaceVariant,
                borderRadius: 16,
                paddingVertical: 18,
                alignItems: "center",
                opacity: hasChanges ? 1 : 0.6,
              }}
            >
              {isSaving ? (
                <ActivityIndicator size="small" color={colors.accentForeground} />
              ) : (
                <Text
                  style={{
                    fontFamily: "Montserrat_600SemiBold",
                    fontSize: 16,
                    color: hasChanges ? colors.accentForeground : colors.secondary,
                  }}
                >
                  Save Changes
                </Text>
              )}
            </TouchableOpacity>

            {/* Helper text */}
            <Text
              style={{
                fontFamily: "Montserrat_400Regular",
                fontSize: 12,
                color: colors.tertiary,
                textAlign: "center",
                marginTop: 16,
                lineHeight: 18,
              }}
            >
              Social links will be visible on your public profile
            </Text>
          </ScrollView>
        </KeyboardAvoidingView>
      </ScrollShadow>
    </View>
  );
}
