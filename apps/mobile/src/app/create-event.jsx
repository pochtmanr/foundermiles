import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  ScrollView,
  Alert,
  TouchableOpacity,
  ActivityIndicator,
  TextInput,
  Modal,
  FlatList,
  Dimensions,
} from "react-native";
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { StatusBar } from "expo-status-bar";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  ArrowLeft,
  MapPin,
  Calendar as CalendarIcon,
  Clock,
  Route,
  FileText,
  Navigation,
  X,
  Plus,
  ChevronLeft,
  ChevronRight,
  Check,
  ImageIcon,
  Camera,
  Trash2,
} from "lucide-react-native";
import * as Location from "expo-location";
import { Calendar } from "react-native-calendars";
import { useAppTheme } from "../utils/theme";
import { supabase } from "../lib/supabase";

// Generate time slots in 30-minute increments
const TIME_SLOTS = [];
for (let hour = 0; hour < 24; hour++) {
  for (let min = 0; min < 60; min += 30) {
    const h = hour.toString().padStart(2, "0");
    const m = min.toString().padStart(2, "0");
    TIME_SLOTS.push({ value: `${h}:${m}`, label: `${h}:${m}` });
  }
}

// Styled input component - defined outside to prevent re-renders
const StyledInput = ({
  label,
  value,
  onChangeText,
  placeholder,
  multiline = false,
  numberOfLines = 1,
  keyboardType = "default",
  maxLength,
  required = false,
  helperText,
  style,
  rightElement,
  colors,
  isDark,
}) => (
  <View style={{ marginBottom: 16 }}>
    {label && (
      <Text style={{
        fontSize: 14,
        fontWeight: "500",
        color: colors.primary,
        marginBottom: 8
      }}>
        {label}
        {required && <Text style={{ color: colors.blue }}> *</Text>}
      </Text>
    )}
    <View style={{ position: "relative" }}>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.tertiary}
        multiline={multiline}
        numberOfLines={numberOfLines}
        keyboardType={keyboardType}
        maxLength={maxLength}
        style={[
          {
            backgroundColor: isDark ? "rgba(255,255,255,0.08)" : "#F5F5F7",
            borderRadius: 12,
            paddingHorizontal: 16,
            paddingVertical: 14,
            fontSize: 16,
            color: colors.primary,
            borderWidth: 1,
            borderColor: isDark ? "rgba(255,255,255,0.12)" : "#E5E5E7",
            minHeight: multiline ? 80 : undefined,
            textAlignVertical: multiline ? "top" : "center",
          },
          style,
        ]}
      />
      {rightElement}
    </View>
    {helperText && (
      <Text style={{ fontSize: 12, color: colors.tertiary, marginTop: 6 }}>
        {helperText}
      </Text>
    )}
  </View>
);

export default function CreateEventScreen() {
  const { colors, isDark } = useAppTheme();
  const insets = useSafeAreaInsets();

  // Form state
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [locationName, setLocationName] = useState("");
  const [locationQuery, setLocationQuery] = useState("");
  const [latitude, setLatitude] = useState(null);
  const [longitude, setLongitude] = useState(null);
  const [distance, setDistance] = useState("5");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");

  // UI state
  const [isLoading, setIsLoading] = useState(false);
  const [isSearchingLocation, setIsSearchingLocation] = useState(false);
  const [isGettingCurrentLocation, setIsGettingCurrentLocation] = useState(false);
  const [locationSuggestions, setLocationSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [image, setImage] = useState(null);
  const [isUploadingImage, setIsUploadingImage] = useState(false);

  const timeListRef = useRef(null);

  // Pick image from library
  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("Permission needed", "Please allow access to your photo library");
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [16, 9],
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      setImage(result.assets[0]);
    }
  };

  // Take photo with camera
  const takePhoto = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("Permission needed", "Please allow access to your camera");
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [16, 9],
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      setImage(result.assets[0]);
    }
  };

  // Upload image to Supabase storage
  const uploadImage = async () => {
    if (!image) return null;

    setIsUploadingImage(true);
    try {
      const uri = image.uri;
      const fileExt = uri.split(".").pop()?.toLowerCase() || "jpg";
      const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
      const filePath = `events/${fileName}`;

      // Fetch the image as blob
      const response = await fetch(uri);
      const blob = await response.blob();

      // Convert blob to ArrayBuffer
      const arrayBuffer = await new Response(blob).arrayBuffer();

      // Upload to Supabase storage
      const { data, error } = await supabase.storage
        .from("meetings")
        .upload(filePath, arrayBuffer, {
          contentType: image.mimeType || `image/${fileExt === "jpg" ? "jpeg" : fileExt}`,
          cacheControl: "3600",
          upsert: false,
        });

      if (error) throw error;

      // Get public URL
      const { data: urlData } = supabase.storage
        .from("meetings")
        .getPublicUrl(filePath);

      return urlData.publicUrl;
    } catch (error) {
      console.error("Upload error:", error);
      Alert.alert("Upload Error", "Failed to upload image. Please try again.");
      return null;
    } finally {
      setIsUploadingImage(false);
    }
  };

  // Request location permission on mount
  useEffect(() => {
    (async () => {
      await Location.requestForegroundPermissionsAsync();
    })();
  }, []);

  // Debounced location search
  useEffect(() => {
    if (locationQuery.length < 3) {
      setLocationSuggestions([]);
      setShowSuggestions(false);
      return;
    }

    const timeoutId = setTimeout(async () => {
      setIsSearchingLocation(true);
      try {
        const results = await Location.geocodeAsync(locationQuery);

        if (results.length > 0) {
          const suggestions = await Promise.all(
            results.slice(0, 5).map(async (result) => {
              const addresses = await Location.reverseGeocodeAsync({
                latitude: result.latitude,
                longitude: result.longitude,
              });
              const addr = addresses[0];
              return {
                id: `${result.latitude}-${result.longitude}`,
                name: [addr?.name, addr?.street].filter(Boolean).join(", ") || locationQuery,
                address: [addr?.city, addr?.region, addr?.country].filter(Boolean).join(", "),
                latitude: result.latitude,
                longitude: result.longitude,
              };
            })
          );
          setLocationSuggestions(suggestions);
          setShowSuggestions(true);
        } else {
          setLocationSuggestions([]);
        }
      } catch (error) {
        console.log("Geocoding error:", error);
        setLocationSuggestions([]);
      } finally {
        setIsSearchingLocation(false);
      }
    }, 500);

    return () => clearTimeout(timeoutId);
  }, [locationQuery]);

  const getCurrentLocation = async () => {
    setIsGettingCurrentLocation(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        Alert.alert("Permission Denied", "Please enable location access");
        return;
      }

      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      const addresses = await Location.reverseGeocodeAsync({
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
      });

      if (addresses.length > 0) {
        const addr = addresses[0];
        const name = [addr.name, addr.street, addr.city].filter(Boolean).join(", ");
        setLocationName(name);
        setLocationQuery(name);
        setLatitude(location.coords.latitude);
        setLongitude(location.coords.longitude);
        setShowSuggestions(false);
      }
    } catch (error) {
      console.error("Location error:", error);
      Alert.alert("Error", "Could not get current location");
    } finally {
      setIsGettingCurrentLocation(false);
    }
  };

  const selectLocation = (suggestion) => {
    setLocationName(suggestion.name + (suggestion.address ? `, ${suggestion.address}` : ""));
    setLocationQuery(suggestion.name);
    setLatitude(suggestion.latitude);
    setLongitude(suggestion.longitude);
    setShowSuggestions(false);
  };

  const clearLocation = () => {
    setLocationName("");
    setLocationQuery("");
    setLatitude(null);
    setLongitude(null);
  };

  const handleCreate = async () => {
    if (!title.trim()) {
      Alert.alert("Missing Info", "Please enter an event title");
      return;
    }
    if (!locationName.trim() || latitude === null || longitude === null) {
      Alert.alert("Missing Info", "Please select a meeting point");
      return;
    }
    if (!date.trim() || !time.trim()) {
      Alert.alert("Missing Info", "Please enter date and time");
      return;
    }

    setIsLoading(true);

    try {
      const { data: { user }, error: userError } = await supabase.auth.getUser();

      if (userError || !user) {
        Alert.alert("Error", "Please sign in to create an event");
        return;
      }

      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .single();

      if (profile?.role !== "admin") {
        Alert.alert("Error", "Only admins can create events");
        return;
      }

      const startTime = new Date(`${date}T${time}:00`);
      if (isNaN(startTime.getTime())) {
        Alert.alert("Error", "Invalid date or time format");
        return;
      }

      // Upload image if selected
      let imageUrl = null;
      if (image) {
        imageUrl = await uploadImage();
        if (!imageUrl && image) {
          // Upload failed but image was selected
          return;
        }
      }

      const { error } = await supabase
        .from("events")
        .insert({
          creator_id: user.id,
          title: title.trim(),
          description: description.trim() || null,
          location_name: locationName.trim(),
          location_lat: latitude,
          location_lng: longitude,
          distance_km: parseFloat(distance) || 5,
          start_time: startTime.toISOString(),
          status: "upcoming",
          image_url: imageUrl,
        });

      if (error) throw error;

      Alert.alert("Success", "Event created!", [
        { text: "OK", onPress: () => router.back() },
      ]);
    } catch (error) {
      console.error("Create error:", error);
      Alert.alert("Error", error.message || "Could not create event");
    } finally {
      setIsLoading(false);
    }
  };

  const today = new Date().toISOString().split("T")[0];

  // Consistent accent color for all icons
  const accentColor = colors.blue;
  const accentBgColor = isDark ? "rgba(59, 130, 246, 0.15)" : colors.blueLight;

  const SectionHeader = ({ icon: Icon, title }) => (
    <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 12 }}>
      <View
        style={{
          width: 32,
          height: 32,
          borderRadius: 8,
          backgroundColor: accentBgColor,
          justifyContent: "center",
          alignItems: "center",
          marginRight: 10,
        }}
      >
        <Icon size={16} color={accentColor} />
      </View>
      <Text style={{ fontSize: 16, fontWeight: "600", color: colors.primary }}>
        {title}
      </Text>
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <StatusBar style={isDark ? "light" : "dark"} />

      {/* Header */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          paddingTop: insets.top + 8,
          paddingHorizontal: 16,
          paddingBottom: 16,
          borderBottomWidth: 1,
          borderBottomColor: colors.border,
          backgroundColor: colors.background,
        }}
      >
        <TouchableOpacity
          onPress={() => router.back()}
          style={{
            width: 40,
            height: 40,
            borderRadius: 20,
            backgroundColor: colors.surfaceVariant,
            justifyContent: "center",
            alignItems: "center",
          }}
        >
          <ArrowLeft size={20} color={colors.primary} />
        </TouchableOpacity>
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={{ fontSize: 20, fontWeight: "700", color: colors.primary }}>
            Create Event
          </Text>
          <Text style={{ fontSize: 13, color: colors.secondary, marginTop: 2 }}>
            Organize a running meetup
          </Text>
        </View>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: 20, paddingBottom: insets.bottom + 120 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Event Details Section */}
        <View style={{ marginBottom: 24 }}>
          <SectionHeader icon={FileText} title="Event Details" />

          <View
            style={{
              backgroundColor: colors.surface,
              borderRadius: 16,
              padding: 16,
              borderWidth: 1,
              borderColor: isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.04)",
            }}
          >
            <StyledInput
              label="Event Title"
              value={title}
              onChangeText={setTitle}
              placeholder="Friday Morning Run"
              maxLength={100}
              required
              colors={colors}
              isDark={isDark}
            />

            <StyledInput
              label="Description"
              value={description}
              onChangeText={setDescription}
              placeholder="Tell runners about this event..."
              multiline
              numberOfLines={3}
              maxLength={500}
              helperText="Optional - max 500 characters"
              style={{ marginBottom: 0 }}
              colors={colors}
              isDark={isDark}
            />
          </View>
        </View>

        {/* Event Image Section */}
        <View style={{ marginBottom: 24 }}>
          <SectionHeader icon={ImageIcon} title="Event Image" />

          <View
            style={{
              backgroundColor: colors.surface,
              borderRadius: 16,
              padding: 16,
              borderWidth: 1,
              borderColor: isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.04)",
            }}
          >
            {image ? (
              // Image Preview
              <View>
                <View style={{ borderRadius: 12, overflow: "hidden" }}>
                  <Image
                    source={{ uri: image.uri }}
                    style={{
                      width: "100%",
                      height: 180,
                      borderRadius: 12,
                    }}
                    contentFit="cover"
                  />
                </View>
                <View style={{ flexDirection: "row", gap: 12, marginTop: 12 }}>
                  <TouchableOpacity
                    onPress={pickImage}
                    style={{
                      flex: 1,
                      flexDirection: "row",
                      alignItems: "center",
                      justifyContent: "center",
                      backgroundColor: isDark ? "rgba(255,255,255,0.08)" : "#F5F5F7",
                      borderRadius: 10,
                      paddingVertical: 12,
                      borderWidth: 1,
                      borderColor: isDark ? "rgba(255,255,255,0.12)" : "#E5E5E7",
                    }}
                  >
                    <ImageIcon size={18} color={colors.primary} />
                    <Text style={{ marginLeft: 8, fontSize: 14, fontWeight: "500", color: colors.primary }}>
                      Change
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => setImage(null)}
                    style={{
                      flex: 1,
                      flexDirection: "row",
                      alignItems: "center",
                      justifyContent: "center",
                      backgroundColor: isDark ? "rgba(239,68,68,0.15)" : "#FEE2E2",
                      borderRadius: 10,
                      paddingVertical: 12,
                      borderWidth: 1,
                      borderColor: isDark ? "rgba(239,68,68,0.3)" : "#FECACA",
                    }}
                  >
                    <Trash2 size={18} color="#EF4444" />
                    <Text style={{ marginLeft: 8, fontSize: 14, fontWeight: "500", color: "#EF4444" }}>
                      Remove
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : (
              // Image Picker Buttons
              <View>
                <TouchableOpacity
                  onPress={pickImage}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "center",
                    backgroundColor: accentBgColor,
                    borderRadius: 12,
                    paddingVertical: 40,
                    borderWidth: 2,
                    borderColor: accentColor,
                    borderStyle: "dashed",
                  }}
                >
                  <ImageIcon size={24} color={accentColor} />
                  <Text style={{ marginLeft: 10, fontSize: 16, fontWeight: "600", color: accentColor }}>
                    Choose from Library
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={takePhoto}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "center",
                    backgroundColor: isDark ? "rgba(255,255,255,0.08)" : "#F5F5F7",
                    borderRadius: 12,
                    paddingVertical: 14,
                    marginTop: 12,
                    borderWidth: 1,
                    borderColor: isDark ? "rgba(255,255,255,0.12)" : "#E5E5E7",
                  }}
                >
                  <Camera size={18} color={colors.primary} />
                  <Text style={{ marginLeft: 8, fontSize: 14, fontWeight: "500", color: colors.primary }}>
                    Take Photo
                  </Text>
                </TouchableOpacity>

                <Text style={{ fontSize: 12, color: colors.tertiary, marginTop: 10, textAlign: "center" }}>
                  Optional - Max 10 MB
                </Text>
              </View>
            )}
          </View>
        </View>

        {/* Location Section */}
        <View style={{ marginBottom: 24 }}>
          <SectionHeader icon={MapPin} title="Meeting Point" />

          <View
            style={{
              backgroundColor: colors.surface,
              borderRadius: 16,
              padding: 16,
              borderWidth: 1,
              borderColor: isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.04)",
            }}
          >
            {/* Current Location Button */}
            <TouchableOpacity
              onPress={getCurrentLocation}
              disabled={isGettingCurrentLocation}
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: accentBgColor,
                borderRadius: 12,
                padding: 14,
                marginBottom: 16,
                borderWidth: 1,
                borderColor: isDark ? "rgba(59, 130, 246, 0.3)" : "rgba(59, 130, 246, 0.2)",
              }}
            >
              {isGettingCurrentLocation ? (
                <ActivityIndicator size="small" color={accentColor} />
              ) : (
                <>
                  <Navigation size={18} color={accentColor} />
                  <Text style={{ marginLeft: 8, fontSize: 14, fontWeight: "600", color: accentColor }}>
                    Use Current Location
                  </Text>
                </>
              )}
            </TouchableOpacity>

            <StyledInput
              label="Search Address"
              value={locationQuery}
              onChangeText={(text) => {
                setLocationQuery(text);
                if (!text) clearLocation();
              }}
              placeholder="Search for a location..."
              required
              rightElement={
                isSearchingLocation && (
                  <ActivityIndicator
                    size="small"
                    color={accentColor}
                    style={{ position: "absolute", right: 16, top: 14 }}
                  />
                )
              }
              style={{ marginBottom: 0 }}
              colors={colors}
              isDark={isDark}
            />

            {/* Location Suggestions */}
            {showSuggestions && locationSuggestions.length > 0 && (
              <View
                style={{
                  marginTop: 8,
                  backgroundColor: isDark ? "rgba(255,255,255,0.06)" : "#F0F0F2",
                  borderRadius: 12,
                  overflow: "hidden",
                  borderWidth: 1,
                  borderColor: isDark ? "rgba(255,255,255,0.08)" : "#E5E5E7",
                }}
              >
                {locationSuggestions.map((suggestion, index) => (
                  <TouchableOpacity
                    key={suggestion.id}
                    onPress={() => selectLocation(suggestion)}
                    style={{
                      padding: 14,
                      borderBottomWidth: index < locationSuggestions.length - 1 ? 1 : 0,
                      borderBottomColor: isDark ? "rgba(255,255,255,0.08)" : "#E5E5E7",
                    }}
                  >
                    <Text style={{ fontSize: 14, fontWeight: "500", color: colors.primary }}>
                      {suggestion.name}
                    </Text>
                    {suggestion.address && (
                      <Text style={{ fontSize: 12, color: colors.secondary, marginTop: 2 }}>
                        {suggestion.address}
                      </Text>
                    )}
                  </TouchableOpacity>
                ))}
              </View>
            )}

            {/* Selected Location */}
            {locationName && latitude !== null && (
              <View
                style={{
                  marginTop: 12,
                  flexDirection: "row",
                  alignItems: "center",
                  backgroundColor: accentBgColor,
                  borderRadius: 10,
                  padding: 12,
                  borderWidth: 1,
                  borderColor: isDark ? "rgba(59, 130, 246, 0.3)" : "rgba(59, 130, 246, 0.2)",
                }}
              >
                <MapPin size={16} color={accentColor} />
                <Text
                  style={{ flex: 1, marginLeft: 8, fontSize: 13, color: accentColor }}
                  numberOfLines={2}
                >
                  {locationName}
                </Text>
                <TouchableOpacity onPress={clearLocation}>
                  <X size={18} color={accentColor} />
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>

        {/* Distance Section */}
        <View style={{ marginBottom: 24 }}>
          <SectionHeader icon={Route} title="Run Distance" />

          <View
            style={{
              backgroundColor: colors.surface,
              borderRadius: 16,
              padding: 16,
              borderWidth: 1,
              borderColor: isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.04)",
            }}
          >
            <StyledInput
              label="Distance (km)"
              value={distance}
              onChangeText={setDistance}
              placeholder="5"
              keyboardType="decimal-pad"
              style={{ marginBottom: 0 }}
              colors={colors}
              isDark={isDark}
            />

            {/* Quick Distance Options */}
            <View style={{ flexDirection: "row", marginTop: 12, gap: 8 }}>
              {["3", "5", "10", "15"].map((d) => (
                <TouchableOpacity
                  key={d}
                  onPress={() => setDistance(d)}
                  style={{
                    flex: 1,
                    paddingVertical: 10,
                    borderRadius: 8,
                    backgroundColor: distance === d ? accentColor : (isDark ? "rgba(255,255,255,0.08)" : "#F0F0F2"),
                    alignItems: "center",
                    borderWidth: 1,
                    borderColor: distance === d ? accentColor : (isDark ? "rgba(255,255,255,0.12)" : "#E5E5E7"),
                  }}
                >
                  <Text
                    style={{
                      fontSize: 13,
                      fontWeight: "600",
                      color: distance === d ? "#FFFFFF" : colors.primary,
                    }}
                  >
                    {d} km
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>

        {/* Date & Time Section */}
        <View style={{ marginBottom: 32 }}>
          <SectionHeader icon={CalendarIcon} title="Date & Time" />

          <View
            style={{
              backgroundColor: colors.surface,
              borderRadius: 16,
              padding: 16,
              borderWidth: 1,
              borderColor: isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.04)",
            }}
          >
            <View style={{ flexDirection: "row", gap: 12 }}>
              {/* Date Picker Button */}
              <View style={{ flex: 1 }}>
                <Text style={{
                  fontSize: 14,
                  fontWeight: "500",
                  color: colors.primary,
                  marginBottom: 8
                }}>
                  Date <Text style={{ color: colors.blue }}>*</Text>
                </Text>
                <TouchableOpacity
                  onPress={() => setShowDatePicker(true)}
                  style={{
                    backgroundColor: isDark ? "rgba(255,255,255,0.08)" : "#F5F5F7",
                    borderRadius: 12,
                    paddingHorizontal: 16,
                    paddingVertical: 14,
                    borderWidth: 1,
                    borderColor: isDark ? "rgba(255,255,255,0.12)" : "#E5E5E7",
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "space-between",
                  }}
                >
                  <Text style={{
                    fontSize: 16,
                    color: date ? colors.primary : colors.tertiary,
                  }}>
                    {date || "Select date"}
                  </Text>
                  <CalendarIcon size={18} color={colors.tertiary} />
                </TouchableOpacity>
              </View>

              {/* Time Picker Button */}
              <View style={{ flex: 1 }}>
                <Text style={{
                  fontSize: 14,
                  fontWeight: "500",
                  color: colors.primary,
                  marginBottom: 8
                }}>
                  Time <Text style={{ color: colors.blue }}>*</Text>
                </Text>
                <TouchableOpacity
                  onPress={() => setShowTimePicker(true)}
                  style={{
                    backgroundColor: isDark ? "rgba(255,255,255,0.08)" : "#F5F5F7",
                    borderRadius: 12,
                    paddingHorizontal: 16,
                    paddingVertical: 14,
                    borderWidth: 1,
                    borderColor: isDark ? "rgba(255,255,255,0.12)" : "#E5E5E7",
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "space-between",
                  }}
                >
                  <Text style={{
                    fontSize: 16,
                    color: time ? colors.primary : colors.tertiary,
                  }}>
                    {time || "Select time"}
                  </Text>
                  <Clock size={18} color={colors.tertiary} />
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </View>

        {/* Create Button */}
        <TouchableOpacity
          onPress={handleCreate}
          disabled={isLoading || isUploadingImage}
          activeOpacity={0.8}
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: accentColor,
            borderRadius: 14,
            paddingVertical: 16,
            paddingHorizontal: 24,
            opacity: (isLoading || isUploadingImage) ? 0.7 : 1,
          }}
        >
          {isLoading || isUploadingImage ? (
            <>
              <ActivityIndicator size="small" color="#FFFFFF" />
              <Text style={{ marginLeft: 8, fontSize: 16, fontWeight: "600", color: "#FFFFFF" }}>
                {isUploadingImage ? "Uploading Image..." : "Creating..."}
              </Text>
            </>
          ) : (
            <>
              <Plus size={20} color="#FFFFFF" strokeWidth={2.5} />
              <Text style={{ marginLeft: 8, fontSize: 16, fontWeight: "600", color: "#FFFFFF" }}>
                Create Event
              </Text>
            </>
          )}
        </TouchableOpacity>
      </ScrollView>

      {/* Date Picker Modal */}
      <Modal
        visible={showDatePicker}
        transparent
        animationType="fade"
        onRequestClose={() => setShowDatePicker(false)}
      >
        <TouchableOpacity
          activeOpacity={1}
          onPress={() => setShowDatePicker(false)}
          style={{
            flex: 1,
            backgroundColor: "rgba(0,0,0,0.5)",
            justifyContent: "center",
            alignItems: "center",
            padding: 20,
          }}
        >
          <TouchableOpacity activeOpacity={1} onPress={(e) => e.stopPropagation()}>
            <View
              style={{
                backgroundColor: colors.surface,
                borderRadius: 20,
                overflow: "hidden",
                width: Dimensions.get("window").width - 40,
              }}
            >
              {/* Modal Header */}
              <View style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                paddingHorizontal: 16,
                paddingVertical: 14,
                borderBottomWidth: 1,
                borderBottomColor: isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)",
              }}>
                <Text style={{ fontSize: 18, fontWeight: "600", color: colors.primary }}>
                  Select Date
                </Text>
                <TouchableOpacity onPress={() => setShowDatePicker(false)}>
                  <X size={24} color={colors.secondary} />
                </TouchableOpacity>
              </View>

              {/* Calendar */}
              <Calendar
                onDayPress={(day) => {
                  setDate(day.dateString);
                  setShowDatePicker(false);
                }}
                markedDates={{
                  [date]: { selected: true, selectedColor: accentColor },
                }}
                minDate={today}
                theme={{
                  backgroundColor: colors.surface,
                  calendarBackground: colors.surface,
                  textSectionTitleColor: colors.secondary,
                  selectedDayBackgroundColor: accentColor,
                  selectedDayTextColor: "#FFFFFF",
                  todayTextColor: accentColor,
                  dayTextColor: colors.primary,
                  textDisabledColor: colors.tertiary,
                  monthTextColor: colors.primary,
                  arrowColor: accentColor,
                  textDayFontWeight: "500",
                  textMonthFontWeight: "600",
                  textDayHeaderFontWeight: "500",
                }}
                renderArrow={(direction) => (
                  direction === "left"
                    ? <ChevronLeft size={20} color={accentColor} />
                    : <ChevronRight size={20} color={accentColor} />
                )}
              />
            </View>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>

      {/* Time Picker Modal */}
      <Modal
        visible={showTimePicker}
        transparent
        animationType="fade"
        onRequestClose={() => setShowTimePicker(false)}
      >
        <TouchableOpacity
          activeOpacity={1}
          onPress={() => setShowTimePicker(false)}
          style={{
            flex: 1,
            backgroundColor: "rgba(0,0,0,0.5)",
            justifyContent: "flex-end",
          }}
        >
          <TouchableOpacity activeOpacity={1} onPress={(e) => e.stopPropagation()}>
            <View
              style={{
                backgroundColor: colors.surface,
                borderTopLeftRadius: 20,
                borderTopRightRadius: 20,
                maxHeight: Dimensions.get("window").height * 0.5,
                paddingBottom: insets.bottom,
              }}
            >
              {/* Modal Header */}
              <View style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                paddingHorizontal: 20,
                paddingVertical: 16,
                borderBottomWidth: 1,
                borderBottomColor: isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)",
              }}>
                <Text style={{ fontSize: 18, fontWeight: "600", color: colors.primary }}>
                  Select Time
                </Text>
                <TouchableOpacity onPress={() => setShowTimePicker(false)}>
                  <X size={24} color={colors.secondary} />
                </TouchableOpacity>
              </View>

              {/* Time List */}
              <FlatList
                ref={timeListRef}
                data={TIME_SLOTS}
                keyExtractor={(item) => item.value}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ paddingVertical: 8 }}
                initialScrollIndex={TIME_SLOTS.findIndex(t => t.value === time) > -1
                  ? TIME_SLOTS.findIndex(t => t.value === time)
                  : 18} // Default to 09:00
                getItemLayout={(data, index) => ({
                  length: 52,
                  offset: 52 * index,
                  index,
                })}
                renderItem={({ item }) => {
                  const isSelected = item.value === time;
                  return (
                    <TouchableOpacity
                      onPress={() => {
                        setTime(item.value);
                        setShowTimePicker(false);
                      }}
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        justifyContent: "space-between",
                        paddingHorizontal: 20,
                        paddingVertical: 14,
                        marginHorizontal: 12,
                        marginVertical: 2,
                        borderRadius: 12,
                        backgroundColor: isSelected
                          ? accentBgColor
                          : "transparent",
                      }}
                    >
                      <Text style={{
                        fontSize: 18,
                        fontWeight: isSelected ? "600" : "400",
                        color: isSelected ? accentColor : colors.primary,
                      }}>
                        {item.label}
                      </Text>
                      {isSelected && (
                        <Check size={20} color={accentColor} />
                      )}
                    </TouchableOpacity>
                  );
                }}
              />
            </View>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}
