import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Linking,
  Platform,
  ActionSheetIOS,
  Dimensions,
  Pressable,
  Share,
} from "react-native";
import { Image } from "expo-image";
import { StatusBar } from "expo-status-bar";
import { router, useLocalSearchParams } from "expo-router";
import {
  useFonts,
  Montserrat_400Regular,
  Montserrat_500Medium,
  Montserrat_600SemiBold,
} from "@expo-google-fonts/montserrat";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  ArrowLeft,
  MapPin,
  Calendar as CalendarIcon,
  CalendarPlus,
  Clock,
  UserPlus,
  UserMinus,
  Navigation,
  Trash2,
  MoreVertical,
  Copy,
  ChevronRight,
  Check,
  AlertCircle,
  Share2,
  Linkedin,
  Globe,
} from "lucide-react-native";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { ScrollShadow, useToast, Toast } from "heroui-native";
import { LinearGradient } from "expo-linear-gradient";
import MapView, { Marker } from "react-native-maps";
import * as Calendar from "expo-calendar";
import * as Clipboard from "expo-clipboard";
import { useAppTheme } from "../../utils/theme";
import Avatar, { AvatarStack } from "../../components/Avatar";
import AddToWalletButton from "../../components/AddToWalletButton";
import { supabase } from "../../lib/supabase";

const { width: SCREEN_WIDTH } = Dimensions.get("window");

export default function EventDetailScreen() {
  const { colors, isDark } = useAppTheme();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams();
  const { toast } = useToast();
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isJoining, setIsJoining] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [currentUserId, setCurrentUserId] = useState(null);

  const [fontsLoaded] = useFonts({
    Montserrat_400Regular,
    Montserrat_500Medium,
    Montserrat_600SemiBold,
  });

  useEffect(() => {
    fetchEventDetails();
  }, [id]);

  const fetchEventDetails = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      setCurrentUserId(user?.id || null);

      const { data: eventData, error: eventError } = await supabase
        .from("events")
        .select(`
          *,
          creator:profiles!creator_id(id, username, avatar_url, linkedin_url, website_url),
          participants:event_participants(count)
        `)
        .eq("id", id)
        .single();

      if (eventError) throw eventError;

      let isJoined = false;
      if (user) {
        const { data: participantData } = await supabase
          .from("event_participants")
          .select("user_id")
          .eq("event_id", id)
          .eq("user_id", user.id)
          .single();
        isJoined = !!participantData;
      }

      let participantCount = 0;
      if (eventData.participants) {
        if (Array.isArray(eventData.participants)) {
          participantCount = eventData.participants[0]?.count ?? 0;
        } else if (typeof eventData.participants === 'object') {
          participantCount = eventData.participants.count ?? 0;
        }
      }

      // Fetch participant avatars (first 5)
      const { data: participantsData } = await supabase
        .from("event_participants")
        .select("user_id, profiles:user_id(username, avatar_url)")
        .eq("event_id", id)
        .limit(5);

      const participantsPreview = (participantsData || []).map(p => ({
        username: p.profiles?.username,
        avatar_url: p.profiles?.avatar_url,
      }));

      setEvent({
        ...eventData,
        date_time: eventData.start_time,
        admin_name: eventData.creator?.username || "Anonymous",
        admin_avatar: eventData.creator?.avatar_url,
        admin_linkedin: eventData.creator?.linkedin_url,
        admin_website: eventData.creator?.website_url,
        creator_id: eventData.creator?.id || eventData.creator_id,
        participant_count: participantCount,
        participants_preview: participantsPreview,
        image_url: eventData.image_url,
        is_joined: isJoined,
      });
    } catch (error) {
      console.error("Error fetching event:", error);
      Alert.alert("Error", "Could not load event details");
    } finally {
      setLoading(false);
    }
  };

  const handleJoinLeave = async () => {
    if (!event) return;

    setIsJoining(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        Alert.alert("Sign In Required", "Please sign in to join events");
        setIsJoining(false);
        return;
      }

      if (event.is_joined) {
        const { error } = await supabase
          .from("event_participants")
          .delete()
          .eq("event_id", id)
          .eq("user_id", user.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("event_participants")
          .insert({ event_id: id, user_id: user.id });
        if (error) throw error;
      }

      const wasJoined = event.is_joined;
      await fetchEventDetails();

      toast.show({
        component: (props) => (
          <Toast variant="success" {...props}>
            <Toast.Title>{wasJoined ? "Left Event" : "Joined Event"}</Toast.Title>
            <Toast.Description>
              {wasJoined ? "You've left the event" : "You've joined the event! See you there!"}
            </Toast.Description>
          </Toast>
        ),
      });
    } catch (error) {
      console.error("Error joining/leaving event:", error);
      toast.show({
        component: (props) => (
          <Toast variant="danger" {...props}>
            <Toast.Title>Error</Toast.Title>
            <Toast.Description>Could not process your request</Toast.Description>
          </Toast>
        ),
      });
    } finally {
      setIsJoining(false);
    }
  };

  const handleDeleteEvent = async () => {
    Alert.alert(
      "Delete Event",
      "Are you sure you want to delete this event? This action cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            setIsDeleting(true);
            try {
              await supabase
                .from("event_participants")
                .delete()
                .eq("event_id", id);

              const { error } = await supabase
                .from("events")
                .delete()
                .eq("id", id);

              if (error) throw error;

              toast.show({
                component: (props) => (
                  <Toast variant="success" {...props}>
                    <Toast.Title>Deleted</Toast.Title>
                    <Toast.Description>Event has been deleted</Toast.Description>
                  </Toast>
                ),
              });
              router.back();
            } catch (error) {
              console.error("Error deleting event:", error);
              toast.show({
                component: (props) => (
                  <Toast variant="danger" {...props}>
                    <Toast.Title>Error</Toast.Title>
                    <Toast.Description>Could not delete the event</Toast.Description>
                  </Toast>
                ),
              });
            } finally {
              setIsDeleting(false);
            }
          },
        },
      ]
    );
  };

  const showMoreOptions = () => {
    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        {
          options: ['Cancel', 'Delete Event'],
          cancelButtonIndex: 0,
          destructiveButtonIndex: 1,
        },
        (buttonIndex) => {
          if (buttonIndex === 1) handleDeleteEvent();
        }
      );
    } else {
      Alert.alert(
        'Event Options',
        '',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Delete Event', style: 'destructive', onPress: handleDeleteEvent },
        ]
      );
    }
  };

  // Add to Calendar
  const handleAddToCalendar = async () => {
    try {
      const { status } = await Calendar.requestCalendarPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert("Permission Required", "Please enable calendar access in settings");
        return;
      }

      const calendars = await Calendar.getCalendarsAsync(Calendar.EntityTypes.EVENT);
      const defaultCalendar = calendars.find(cal => cal.allowsModifications) || calendars[0];

      if (!defaultCalendar) {
        Alert.alert("Error", "No calendar found on this device");
        return;
      }

      const startDate = new Date(event.date_time);
      const endDate = new Date(startDate.getTime() + 2 * 60 * 60 * 1000); // 2 hours duration

      await Calendar.createEventAsync(defaultCalendar.id, {
        title: event.title,
        startDate,
        endDate,
        location: event.location_name,
        notes: event.description || `Running event at ${event.location_name}`,
        alarms: [{ relativeOffset: -60 }], // 1 hour before
      });

      toast.show({
        component: (props) => (
          <Toast variant="success" {...props}>
            <Toast.Title>Added to Calendar</Toast.Title>
            <Toast.Description>Event added with a 1-hour reminder</Toast.Description>
          </Toast>
        ),
      });
    } catch (error) {
      console.error("Error adding to calendar:", error);
      toast.show({
        component: (props) => (
          <Toast variant="danger" {...props}>
            <Toast.Title>Error</Toast.Title>
            <Toast.Description>Could not add event to calendar</Toast.Description>
          </Toast>
        ),
      });
    }
  };

  // Copy address
  const handleCopyAddress = async () => {
    if (!event?.location_name) return;
    await Clipboard.setStringAsync(event.location_name);
    toast.show({
      component: (props) => (
        <Toast variant="success" {...props}>
          <Toast.Title>Copied</Toast.Title>
          <Toast.Description>Address copied to clipboard</Toast.Description>
        </Toast>
      ),
    });
  };

  // Share event
  const handleShareEvent = async () => {
    if (!event) return;
    try {
      await Share.share({
        title: event.title,
        message: `Join me for "${event.title}" on FoundMiles!\n\n📍 ${event.location_name}\n📅 ${formatDate(event.date_time)} at ${formatTime(event.date_time)}\n🏃 ${event.distance_km || 5} km\n\nhttps://foundmiles.com/event/${event.id}`,
      });
    } catch (error) {
      console.error("Error sharing:", error);
    }
  };

  // Map deep-link functions
  const openInAppleMaps = () => {
    if (!event?.location_lat || !event?.location_lng) return;
    const url = `maps://maps.apple.com/?daddr=${event.location_lat},${event.location_lng}&dirflg=w`;
    Linking.openURL(url).catch(() => {
      Alert.alert("Error", "Could not open Apple Maps");
    });
  };

  const openInGoogleMaps = () => {
    if (!event?.location_lat || !event?.location_lng) return;
    const url = `https://www.google.com/maps/dir/?api=1&destination=${event.location_lat},${event.location_lng}&travelmode=walking`;
    Linking.openURL(url).catch(() => {
      Alert.alert("Error", "Could not open Google Maps");
    });
  };

  const openInWaze = () => {
    if (!event?.location_lat || !event?.location_lng) return;
    const url = `https://waze.com/ul?ll=${event.location_lat},${event.location_lng}&navigate=yes`;
    Linking.openURL(url).catch(() => {
      Alert.alert("Error", "Could not open Waze");
    });
  };

  const handleOpenInMaps = () => {
    if (!event?.location_lat || !event?.location_lng) {
      Alert.alert("Location Unavailable", "This event doesn't have coordinates set");
      return;
    }

    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        {
          options: ['Cancel', 'Apple Maps', 'Google Maps', 'Waze'],
          cancelButtonIndex: 0,
          title: 'Open in Maps',
          message: event.location_name,
        },
        (buttonIndex) => {
          if (buttonIndex === 1) openInAppleMaps();
          else if (buttonIndex === 2) openInGoogleMaps();
          else if (buttonIndex === 3) openInWaze();
        }
      );
    } else {
      Alert.alert(
        'Open in Maps',
        event.location_name,
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Google Maps', onPress: openInGoogleMaps },
          { text: 'Waze', onPress: openInWaze },
        ]
      );
    }
  };

  const isCreator = currentUserId && event?.creator_id === currentUserId;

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

  if (!fontsLoaded || loading) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background, justifyContent: "center", alignItems: "center" }}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (!event) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background, justifyContent: "center", alignItems: "center" }}>
        <Text style={{ fontFamily: "Montserrat_500Medium", fontSize: 16, color: colors.secondary }}>
          Event not found
        </Text>
        <TouchableOpacity
          onPress={() => router.back()}
          style={{ marginTop: 20, backgroundColor: colors.accent, paddingHorizontal: 24, paddingVertical: 12, borderRadius: 12 }}
        >
          <Text style={{ fontFamily: "Montserrat_600SemiBold", fontSize: 14, color: colors.accentForeground }}>
            Go Back
          </Text>
        </TouchableOpacity>
      </View>
    );
  }

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
  };

  const formatTime = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });
  };

  // Menu row component - compact
  const MenuRow = ({ icon: Icon, label, onPress, showChevron = true }) => (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: "row",
        alignItems: "center",
        paddingVertical: 14,
        paddingHorizontal: 16,
        opacity: pressed ? 0.7 : 1,
      })}
    >
      <View style={{ width: 32, height: 32, borderRadius: 8, justifyContent: "center", alignItems: "center", marginRight: 12, ...iconContainerStyle }}>
        <Icon size={16} color={iconColor} />
      </View>
      <Text style={{ flex: 1, fontFamily: "Montserrat_500Medium", fontSize: 15, color: colors.primary }}>{label}</Text>
      {showChevron && <ChevronRight size={16} color={colors.tertiary} />}
    </Pressable>
  );

  const Divider = () => (
    <View style={{ height: 1, backgroundColor: isDark ? 'rgba(255, 255, 255, 0.06)' : 'rgba(0, 0, 0, 0.04)', marginLeft: 60 }} />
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
          contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: insets.bottom + 20 }}
          showsVerticalScrollIndicator={false}
        >
          {/* Header */}
          <View style={{ paddingHorizontal: 16, paddingBottom: 12 }}>
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
              <TouchableOpacity
                onPress={() => router.back()}
                style={{ width: 40, height: 40, borderRadius: 20, borderWidth: 1, justifyContent: "center", alignItems: "center", ...glassButtonStyle }}
              >
                <ArrowLeft size={20} color={colors.primary} />
              </TouchableOpacity>

              <Text style={{ fontFamily: "Montserrat_600SemiBold", fontSize: 18, color: colors.primary, flex: 1, textAlign: "center" }}>
                Event Details
              </Text>

              <View style={{ flexDirection: "row", gap: 8 }}>
                <TouchableOpacity
                  onPress={handleShareEvent}
                  style={{ width: 40, height: 40, borderRadius: 20, borderWidth: 1, justifyContent: "center", alignItems: "center", ...glassButtonStyle }}
                >
                  <Share2 size={20} color={colors.primary} />
                </TouchableOpacity>
                {isCreator && (
                  <TouchableOpacity
                    onPress={showMoreOptions}
                    disabled={isDeleting}
                    style={{ width: 40, height: 40, borderRadius: 20, borderWidth: 1, justifyContent: "center", alignItems: "center", ...glassButtonStyle }}
                  >
                    {isDeleting ? <ActivityIndicator size="small" color={colors.primary} /> : <MoreVertical size={20} color={colors.primary} />}
                  </TouchableOpacity>
                )}
              </View>
            </View>
          </View>

          {/* Event Image with Distance Badge */}
          {event.image_url && (
            <View style={{ position: "relative" }}>
              <Image source={{ uri: event.image_url }} style={{ width: SCREEN_WIDTH, height: 200 }} contentFit="cover" />
              {/* Distance Badge */}
              {event.distance_km && (
                <View
                  style={{
                    position: "absolute",
                    top: 12,
                    right: 16,
                    backgroundColor: colors.surface,
                    paddingHorizontal: 12,
                    paddingVertical: 6,
                    borderRadius: 20,
                    flexDirection: "row",
                    alignItems: "center",
                  }}
                >
                  <MaterialCommunityIcons name="run-fast" size={16} color={colors.primary} style={{ marginRight: 4 }} />
                  <Text style={{ fontFamily: "Montserrat_600SemiBold", fontSize: 13, color: colors.primary }}>
                    {event.distance_km} km
                  </Text>
                </View>
              )}
            </View>
          )}

          <View style={{ paddingHorizontal: 16, paddingTop: 16 }}>
            {/* Title & Description */}
            <Text style={{ fontFamily: "Montserrat_600SemiBold", fontSize: 22, color: colors.primary, marginBottom: 8 }}>
              {event.title}
            </Text>
            {event.description && (
              <Text style={{ fontFamily: "Montserrat_400Regular", fontSize: 14, color: colors.secondary, lineHeight: 20, marginBottom: 16 }}>
                {event.description}
              </Text>
            )}

            {/* Participants Preview */}
            {event.participant_count > 0 && (
              <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 16 }}>
                <View style={{ flexDirection: "row", marginRight: 12 }}>
                  {event.participants_preview?.slice(0, 5).map((participant, index) => (
                    <View
                      key={index}
                      style={{
                        marginLeft: index > 0 ? -10 : 0,
                        borderWidth: 2,
                        borderColor: colors.background,
                        borderRadius: 16,
                      }}
                    >
                      {participant.avatar_url ? (
                        <Image
                          source={{ uri: participant.avatar_url }}
                          style={{ width: 28, height: 28, borderRadius: 14 }}
                          contentFit="cover"
                        />
                      ) : (
                        <View
                          style={{
                            width: 28,
                            height: 28,
                            borderRadius: 14,
                            backgroundColor: colors.surfaceVariant,
                            justifyContent: "center",
                            alignItems: "center",
                          }}
                        >
                          <Text
                            style={{
                              fontFamily: "Montserrat_600SemiBold",
                              fontSize: 11,
                              color: colors.primary,
                            }}
                          >
                            {participant.username?.charAt(0).toUpperCase() || "?"}
                          </Text>
                        </View>
                      )}
                    </View>
                  ))}
                  {event.participant_count > 5 && (
                    <View
                      style={{
                        marginLeft: -10,
                        width: 28,
                        height: 28,
                        borderRadius: 14,
                        backgroundColor: colors.accent,
                        borderWidth: 2,
                        borderColor: colors.background,
                        justifyContent: "center",
                        alignItems: "center",
                      }}
                    >
                      <Text
                        style={{
                          fontFamily: "Montserrat_600SemiBold",
                          fontSize: 10,
                          color: colors.accentForeground,
                        }}
                      >
                        +{event.participant_count - 5}
                      </Text>
                    </View>
                  )}
                </View>
                <Text style={{ fontFamily: "Montserrat_500Medium", fontSize: 14, color: colors.secondary }}>
                  {event.participant_count} {event.participant_count === 1 ? "runner" : "runners"} joined
                </Text>
              </View>
            )}

            {/* Date & Time + Location Card */}
            <View style={{ borderRadius: 16, borderWidth: 1, overflow: "hidden", marginBottom: 12, ...glassCardStyle }}>
              {/* Date & Time Row */}
              <Pressable
                onPress={handleAddToCalendar}
                style={({ pressed }) => ({
                  flexDirection: "row",
                  alignItems: "center",
                  paddingVertical: 14,
                  paddingHorizontal: 16,
                  opacity: pressed ? 0.7 : 1,
                })}
              >
                <View style={{ width: 32, height: 32, borderRadius: 8, justifyContent: "center", alignItems: "center", marginRight: 12, ...iconContainerStyle }}>
                  <CalendarIcon size={16} color={iconColor} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontFamily: "Montserrat_600SemiBold", fontSize: 15, color: colors.primary }}>
                    {formatDate(event.date_time)}
                  </Text>
                  <Text style={{ fontFamily: "Montserrat_500Medium", fontSize: 13, color: colors.secondary, marginTop: 2 }}>
                    {formatTime(event.date_time)}
                  </Text>
                </View>
                <CalendarPlus size={18} color={colors.tertiary} />
              </Pressable>

              <Divider />

              {/* Location Row */}
              <Pressable
                onPress={handleCopyAddress}
                style={({ pressed }) => ({
                  flexDirection: "row",
                  alignItems: "center",
                  paddingVertical: 14,
                  paddingHorizontal: 16,
                  opacity: pressed ? 0.7 : 1,
                })}
              >
                <View style={{ width: 32, height: 32, borderRadius: 8, justifyContent: "center", alignItems: "center", marginRight: 12, ...iconContainerStyle }}>
                  <MapPin size={16} color={iconColor} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontFamily: "Montserrat_600SemiBold", fontSize: 15, color: colors.primary }}>
                    Starting Point
                  </Text>
                  <Text style={{ fontFamily: "Montserrat_500Medium", fontSize: 13, color: colors.secondary, marginTop: 2 }} numberOfLines={1}>
                    {event.location_name}
                  </Text>
                </View>
                <Copy size={16} color={colors.tertiary} />
              </Pressable>
            </View>

            {/* Map Card */}
            {event.location_lat && event.location_lng && (
              <View style={{ borderRadius: 16, borderWidth: 1, overflow: "hidden", marginBottom: 16, ...glassCardStyle }}>
                <MapView
                  style={{ width: "100%", height: 140 }}
                  initialRegion={{
                    latitude: event.location_lat,
                    longitude: event.location_lng,
                    latitudeDelta: 0.008,
                    longitudeDelta: 0.008,
                  }}
                  scrollEnabled={false}
                  zoomEnabled={false}
                  pitchEnabled={false}
                  rotateEnabled={false}
                >
                  <Marker
                    coordinate={{ latitude: event.location_lat, longitude: event.location_lng }}
                    title={event.title}
                    description={event.location_name}
                  />
                </MapView>
                <TouchableOpacity
                  onPress={handleOpenInMaps}
                  activeOpacity={0.7}
                  style={{ paddingVertical: 12, flexDirection: "row", alignItems: "center", justifyContent: "center", borderTopWidth: 1, borderTopColor: isDark ? 'rgba(255, 255, 255, 0.06)' : 'rgba(0, 0, 0, 0.04)' }}
                >
                  <Navigation size={16} color={colors.primary} />
                  <Text style={{ fontFamily: "Montserrat_600SemiBold", fontSize: 14, color: colors.primary, marginLeft: 8 }}>
                    Open in Maps
                  </Text>
                </TouchableOpacity>
              </View>
            )}

            {/* Event Author Section */}
            <View
              style={{
                borderRadius: 16,
                padding: 16,
                marginBottom: 16,
                borderWidth: 1,
                ...glassCardStyle,
              }}
            >
              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                <View style={{ flexDirection: "row", alignItems: "center", flex: 1 }}>
                  <Avatar url={event.admin_avatar} name={event.admin_name} size={40} />
                  <View style={{ marginLeft: 12, flex: 1 }}>
                    <Text style={{ fontFamily: "Montserrat_500Medium", fontSize: 12, color: colors.secondary }}>
                      Organized by
                    </Text>
                    <Text
                      style={{ fontFamily: "Montserrat_600SemiBold", fontSize: 15, color: colors.primary }}
                      numberOfLines={1}
                    >
                      {event.admin_name}
                    </Text>
                  </View>
                </View>

                {/* Social Links */}
                <View style={{ flexDirection: "row", gap: 8 }}>
                  {event.admin_linkedin && (
                    <Pressable
                      onPress={() => Linking.openURL(event.admin_linkedin.startsWith('http') ? event.admin_linkedin : `https://${event.admin_linkedin}`)}
                      style={({ pressed }) => ({
                        width: 36,
                        height: 36,
                        borderRadius: 18,
                        justifyContent: "center",
                        alignItems: "center",
                        opacity: pressed ? 0.6 : 1,
                        ...iconContainerStyle,
                      })}
                    >
                      <Linkedin size={18} color={iconColor} />
                    </Pressable>
                  )}
                  {event.admin_website && (
                    <Pressable
                      onPress={() => Linking.openURL(event.admin_website.startsWith('http') ? event.admin_website : `https://${event.admin_website}`)}
                      style={({ pressed }) => ({
                        width: 36,
                        height: 36,
                        borderRadius: 18,
                        justifyContent: "center",
                        alignItems: "center",
                        opacity: pressed ? 0.6 : 1,
                        ...iconContainerStyle,
                      })}
                    >
                      <Globe size={18} color={iconColor} />
                    </Pressable>
                  )}
                </View>

                {isCreator && (
                  <Pressable
                    onPress={handleDeleteEvent}
                    disabled={isDeleting}
                    style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1, marginLeft: 8 })}
                  >
                    {isDeleting ? (
                      <ActivityIndicator size="small" color={colors.danger} />
                    ) : (
                      <Text style={{ fontFamily: "Montserrat_600SemiBold", fontSize: 14, color: colors.danger }}>
                        Delete
                      </Text>
                    )}
                  </Pressable>
                )}
              </View>
            </View>

            {/* Join/Leave Button */}
            <TouchableOpacity
              onPress={handleJoinLeave}
              disabled={isJoining}
              activeOpacity={0.8}
              style={{
                backgroundColor: event.is_joined ? colors.default : colors.accent,
                borderRadius: 14,
                paddingVertical: 16,
                alignItems: "center",
                flexDirection: "row",
                justifyContent: "center",
                borderWidth: 1,
                borderColor: event.is_joined ? colors.border : colors.accent,
              }}
            >
              {isJoining ? (
                <ActivityIndicator size="small" color={event.is_joined ? colors.primary : colors.accentForeground} />
              ) : (
                <>
                  {event.is_joined ? (
                    <UserMinus size={18} color={colors.primary} style={{ marginRight: 8 }} />
                  ) : (
                    <UserPlus size={18} color={colors.accentForeground} style={{ marginRight: 8 }} />
                  )}
                  <Text style={{ fontFamily: "Montserrat_600SemiBold", fontSize: 15, color: event.is_joined ? colors.primary : colors.accentForeground }}>
                    {event.is_joined ? "Leave Event" : "Join Event"}
                  </Text>
                </>
              )}
            </TouchableOpacity>

            {/* Apple Wallet Button - Only shown when user has joined */}
            {event.is_joined && Platform.OS === "ios" && (
              <AddToWalletButton
                event={event}
                style={{ marginTop: 12 }}
                onSuccess={() => {
                  toast.show({
                    component: (props) => (
                      <Toast variant="success" {...props}>
                        <Toast.Title>Added to Wallet</Toast.Title>
                        <Toast.Description>Your event pass is now in Apple Wallet</Toast.Description>
                      </Toast>
                    ),
                  });
                }}
                onError={(error) => {
                  toast.show({
                    component: (props) => (
                      <Toast variant="danger" {...props}>
                        <Toast.Title>Error</Toast.Title>
                        <Toast.Description>Could not add pass to wallet</Toast.Description>
                      </Toast>
                    ),
                  });
                }}
              />
            )}

          </View>
        </ScrollView>
      </ScrollShadow>
    </View>
  );
}
