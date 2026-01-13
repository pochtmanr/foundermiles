import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  Pressable,
  Linking,
  Platform,
  ActionSheetIOS,
  Alert,
  TouchableOpacity,
  useWindowDimensions,
} from "react-native";
import { Image } from "expo-image";
import { StatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  useFonts,
  Montserrat_400Regular,
  Montserrat_500Medium,
  Montserrat_600SemiBold,
} from "@expo-google-fonts/montserrat";
import {
  MapPin,
  Plus,
  Calendar as CalendarIcon,
  Navigation,
  UserPlus,
  Check,
} from "lucide-react-native";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { ScrollShadow } from "heroui-native";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { useAppTheme } from "../../utils/theme";
import EmptyStateCard from "../../components/EmptyStateCard";
import { supabase } from "../../lib/supabase";

export default function EventsScreen() {
  const { colors, isDark } = useAppTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [refreshing, setRefreshing] = useState(false);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);

  // iPad layout: 2 columns when width > 600
  const isTablet = width > 600;
  const cardGap = 12;

  const [fontsLoaded] = useFonts({
    Montserrat_400Regular,
    Montserrat_500Medium,
    Montserrat_600SemiBold,
  });

  useEffect(() => {
    checkAuthAndFetch();
  }, []);

  const checkAuthAndFetch = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();

      if (session) {
        const { data: profile } = await supabase
          .from("profiles")
          .select("role")
          .eq("id", session.user.id)
          .single();
        setIsAdmin(profile?.role === "admin");
      }

      await fetchEvents();
    } catch (error) {
      console.error("Error checking auth:", error);
      setLoading(false);
    }
  };

  const fetchEvents = async () => {
    try {
      // Get current user
      const { data: { user } } = await supabase.auth.getUser();

      const { data, error } = await supabase
        .from("events")
        .select(`
          *,
          creator:profiles!creator_id(username, avatar_url),
          participants:event_participants(count)
        `)
        .eq("status", "upcoming")
        .gte("start_time", new Date().toISOString())
        .order("start_time", { ascending: true });

      if (error) {
        console.error("Supabase query error:", error);
        setEvents([]);
        return;
      }

      // Fetch participants for each event (first 5) and check if user is joined
      const eventsWithParticipants = await Promise.all(
        (data || []).map(async (event) => {
          const { data: participantsData } = await supabase
            .from("event_participants")
            .select("user_id, profiles:user_id(username, avatar_url)")
            .eq("event_id", event.id)
            .limit(5);

          // Check if current user has joined this event
          let isJoined = false;
          if (user) {
            const userParticipant = participantsData?.find(p => p.user_id === user.id);
            isJoined = !!userParticipant;
          }

          let participantCount = 0;
          if (event.participants) {
            if (Array.isArray(event.participants)) {
              participantCount = event.participants[0]?.count ?? 0;
            } else if (typeof event.participants === 'object') {
              participantCount = event.participants.count ?? 0;
            }
          }

          return {
            id: event.id,
            title: event.title,
            description: event.description,
            date_time: event.start_time,
            location_name: event.location_name,
            location_lat: event.location_lat,
            location_lng: event.location_lng,
            distance_km: event.distance_km ?? 5,
            participant_count: participantCount,
            admin_name: event.creator?.username || "Anonymous",
            admin_avatar: event.creator?.avatar_url,
            image_url: event.image_url,
            is_joined: isJoined,
            participants_preview: (participantsData || []).map(p => ({
              username: p.profiles?.username,
              avatar_url: p.profiles?.avatar_url,
            })),
          };
        })
      );

      setEvents(eventsWithParticipants);
    } catch (error) {
      console.error("Error fetching events:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    checkAuthAndFetch();
  };

  // Glass button style
  const glassButtonStyle = {
    backgroundColor: isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.05)',
    borderColor: isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.08)',
  };

  // Glass card style
  const glassCardStyle = {
    backgroundColor: isDark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(255, 255, 255, 0.8)',
    borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.05)',
  };

  // Open maps handler
  const handleOpenMaps = (event) => {
    if (!event.location_lat || !event.location_lng) return;

    const openInAppleMaps = () => {
      Linking.openURL(`maps://maps.apple.com/?daddr=${event.location_lat},${event.location_lng}&dirflg=w`);
    };

    const openInGoogleMaps = () => {
      Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${event.location_lat},${event.location_lng}&travelmode=walking`);
    };

    const openInWaze = () => {
      Linking.openURL(`https://waze.com/ul?ll=${event.location_lat},${event.location_lng}&navigate=yes`);
    };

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

  if (!fontsLoaded) {
    return null;
  }

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const options = {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    };
    return date.toLocaleDateString("en-US", options);
  };

  const EventCard = ({ event }) => (
    <Pressable
      onPress={() => router.push(`/event/${event.id}`)}
      style={({ pressed }) => [
        {
          marginBottom: 16,
          borderRadius: 24,
          overflow: "hidden",
          borderWidth: 1,
          opacity: pressed ? 0.8 : 1,
          ...glassCardStyle,
        },
      ]}
    >
        {/* Event Image with Badges */}
        {event.image_url && (
          <View style={{ position: "relative" }}>
            <Image
              source={{ uri: event.image_url }}
              style={{
                width: "100%",
                height: 160,
              }}
              contentFit="cover"
            />
            {/* Distance Badge with Runner Icon */}
            <View
              style={{
                position: "absolute",
                top: 12,
                right: 12,
                backgroundColor: colors.surface,
                paddingHorizontal: 12,
                paddingVertical: 6,
                borderRadius: 20,
                flexDirection: "row",
                alignItems: "center",
              }}
            >
              <MaterialCommunityIcons name="run-fast" size={16} color={colors.primary} style={{ marginRight: 4 }} />
              <Text
                style={{
                  fontFamily: "Montserrat_600SemiBold",
                  fontSize: 13,
                  color: colors.primary,
                }}
              >
                {event.distance_km} km
              </Text>
            </View>
            {/* Participants Avatars */}
            {event.participant_count > 0 && (
              <View
                style={{
                  position: "absolute",
                  bottom: 12,
                  left: 12,
                  flexDirection: "row",
                  alignItems: "center",
                }}
              >
                {event.participants_preview?.slice(0, 5).map((participant, index) => (
                  <View
                    key={index}
                    style={{
                      marginLeft: index > 0 ? -12 : 0,
                      borderWidth: 2,
                      borderColor: colors.surface,
                      borderRadius: 14,
                    }}
                  >
                    {participant.avatar_url ? (
                      <Image
                        source={{ uri: participant.avatar_url }}
                        style={{
                          width: 24,
                          height: 24,
                          borderRadius: 12,
                        }}
                        contentFit="cover"
                      />
                    ) : (
                      <View
                        style={{
                          width: 24,
                          height: 24,
                          borderRadius: 12,
                          backgroundColor: colors.surfaceVariant,
                          justifyContent: "center",
                          alignItems: "center",
                        }}
                      >
                        <Text
                          style={{
                            fontFamily: "Montserrat_600SemiBold",
                            fontSize: 10,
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
                      marginLeft: -12,
                      width: 28,
                      height: 28,
                      borderRadius: 14,
                      backgroundColor: colors.primary,
                      borderWidth: 2,
                      borderColor: colors.surface,
                      justifyContent: "center",
                      alignItems: "center",
                    }}
                  >
                    <Text
                      style={{
                        fontFamily: "Montserrat_600SemiBold",
                        fontSize: 9,
                        color: colors.surface,
                      }}
                    >
                      +{event.participant_count - 5}
                    </Text>
                  </View>
                )}
              </View>
            )}
          </View>
        )}

        {/* Content */}
        <View style={{ padding: 16 }}>
          <Text
            style={{
              fontFamily: "Montserrat_600SemiBold",
              fontSize: 17,
              color: colors.primary,
              marginBottom: 12,
            }}
          >
            {event.title}
          </Text>

          <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 8 }}>
            <CalendarIcon size={15} color={colors.icon} />
            <Text
              style={{
                fontFamily: "Montserrat_500Medium",
                fontSize: 13,
                color: colors.secondary,
                marginLeft: 8,
              }}
            >
              {formatDate(event.date_time)}
            </Text>
          </View>

          <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 12 }}>
            <MapPin size={15} color={colors.icon} />
            <Text
              style={{
                fontFamily: "Montserrat_500Medium",
                fontSize: 13,
                color: colors.secondary,
                marginLeft: 8,
                flex: 1,
              }}
              numberOfLines={1}
            >
              {event.location_name}
            </Text>
          </View>

          {/* Action Buttons Row */}
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 10,
              paddingTop: 12,
              borderTopWidth: 1,
              borderTopColor: isDark ? 'rgba(255, 255, 255, 0.06)' : 'rgba(0, 0, 0, 0.04)',
            }}
          >
            <TouchableOpacity
              onPress={(e) => {
                e.stopPropagation();
                router.push(`/event/${event.id}`);
              }}
              activeOpacity={0.7}
              style={{
                flex: 1,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: event.is_joined ? colors.green : colors.accent,
                paddingVertical: 10,
                borderRadius: 12,
                gap: 6,
              }}
            >
              {event.is_joined ? (
                <Check size={16} color="#FFFFFF" />
              ) : (
                <UserPlus size={16} color={colors.accentForeground} />
              )}
              <Text
                style={{
                  fontFamily: "Montserrat_600SemiBold",
                  fontSize: 13,
                  color: event.is_joined ? "#FFFFFF" : colors.accentForeground,
                }}
              >
                {event.is_joined ? "Joined" : "Join"}
              </Text>
            </TouchableOpacity>

            {event.location_lat && event.location_lng && (
              <TouchableOpacity
                onPress={(e) => {
                  e.stopPropagation();
                  handleOpenMaps(event);
                }}
                activeOpacity={0.7}
                style={{
                  flex: 1,
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor: isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.05)',
                  paddingVertical: 10,
                  borderRadius: 12,
                  gap: 6,
                }}
              >
                <Navigation size={16} color={colors.primary} />
                <Text
                  style={{
                    fontFamily: "Montserrat_600SemiBold",
                    fontSize: 13,
                    color: colors.primary,
                  }}
                >
                  Maps
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
    </Pressable>
  );

  const renderContent = () => {
    if (loading) {
      return (
        <View
          style={{
            flex: 1,
            justifyContent: "center",
            alignItems: "center",
            marginTop: 100,
          }}
        >
          <Text
            style={{
              fontFamily: "Montserrat_500Medium",
              fontSize: 14,
              color: colors.secondary,
            }}
          >
            Loading events...
          </Text>
        </View>
      );
    }

    if (events.length === 0) {
      return (
        <View style={{ paddingHorizontal: 20, marginTop: 40 }}>
          <EmptyStateCard
            icon={CalendarIcon}
            title="No upcoming events"
            description={
              isAdmin
                ? "Be the first to organize a running event in your tech community"
                : "Check back soon for upcoming running events"
            }
            primaryButtonText={isAdmin ? "Create Event" : undefined}
            primaryButtonIcon={isAdmin ? Plus : undefined}
            onPrimaryPress={isAdmin ? () => router.push("/create-event") : undefined}
          />
        </View>
      );
    }

    return (
      <View style={{ paddingHorizontal: 20 }}>
        {isTablet ? (
          // iPad: 2-column grid layout
          <View style={{ flexDirection: "row", flexWrap: "wrap", marginHorizontal: -cardGap / 2 }}>
            {events.map((event) => (
              <View key={event.id} style={{ width: "50%", paddingHorizontal: cardGap / 2 }}>
                <EventCard event={event} />
              </View>
            ))}
          </View>
        ) : (
          // iPhone: Single column
          events.map((event) => (
            <EventCard key={event.id} event={event} />
          ))
        )}
      </View>
    );
  };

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
            paddingBottom: insets.bottom + 100,
          }}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
          }
        >
          {/* Header - Inside scroll for shadow at top */}
          <View
            style={{
              paddingHorizontal: 20,
              paddingBottom: 20,
              marginBottom: 8,
            }}
          >
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <View>
                <Text
                  style={{
                    fontFamily: "Montserrat_600SemiBold",
                    fontSize: 28,
                    color: colors.primary,
                  }}
                >
                  RunClub
                </Text>
                <Text
                  style={{
                    fontFamily: "Montserrat_500Medium",
                    fontSize: 14,
                    color: colors.secondary,
                    marginTop: 4,
                  }}
                >
                  Tech community running events
                </Text>
              </View>
              {isAdmin && (
                <Pressable
                  onPress={() => router.push("/create-event")}
                  style={({ pressed }) => [
                    {
                      width: 40,
                      height: 40,
                      borderRadius: 20,
                      borderWidth: 1,
                      justifyContent: "center",
                      alignItems: "center",
                      opacity: pressed ? 0.7 : 1,
                      ...glassButtonStyle,
                    },
                  ]}
                >
                  <Plus size={20} color={colors.primary} />
                </Pressable>
              )}
            </View>
          </View>

          {renderContent()}
        </ScrollView>
      </ScrollShadow>
    </View>
  );
}
