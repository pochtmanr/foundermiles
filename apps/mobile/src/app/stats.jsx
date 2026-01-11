import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { router } from "expo-router";
import {
  useFonts,
  Montserrat_400Regular,
  Montserrat_500Medium,
  Montserrat_600SemiBold,
} from "@expo-google-fonts/montserrat";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  ArrowLeft,
  Calendar,
  MapPin,
  Timer,
  TrendingUp,
  Activity,
} from "lucide-react-native";
import { useAppTheme } from "../utils/theme";
import EmptyStateCard from "../components/EmptyStateCard";

export default function StatsScreen() {
  const { colors, isDark } = useAppTheme();
  const insets = useSafeAreaInsets();
  const [refreshing, setRefreshing] = useState(false);
  const [runs, setRuns] = useState([]);
  const [loading, setLoading] = useState(true);

  const [fontsLoaded] = useFonts({
    Montserrat_400Regular,
    Montserrat_500Medium,
    Montserrat_600SemiBold,
  });

  useEffect(() => {
    fetchRuns();
  }, []);

  const fetchRuns = async () => {
    try {
      const response = await fetch("/api/runs/list");
      if (!response.ok) {
        throw new Error("Failed to fetch runs");
      }
      const data = await response.json();
      setRuns(data.runs || []);
    } catch (error) {
      console.error("Error fetching runs:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchRuns();
  };

  if (!fontsLoaded) {
    return null;
  }

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const options = {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    };
    return date.toLocaleDateString("en-US", options);
  };

  const formatDuration = (started, ended) => {
    if (!ended) return "In progress...";
    const duration = (new Date(ended) - new Date(started)) / 1000;
    const hours = Math.floor(duration / 3600);
    const minutes = Math.floor((duration % 3600) / 60);
    const seconds = Math.floor(duration % 60);

    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    }
    return `${minutes}m ${seconds}s`;
  };

  const RunCard = ({ run }) => (
    <View
      style={{
        backgroundColor: colors.surface,
        borderRadius: 20,
        padding: 16,
        marginBottom: 16,
        shadowColor: "#000000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
        elevation: 2,
      }}
    >
      {/* Header */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          marginBottom: 12,
        }}
      >
        <View
          style={{
            width: 40,
            height: 40,
            borderRadius: 20,
            backgroundColor: colors.greenLight,
            justifyContent: "center",
            alignItems: "center",
            marginRight: 12,
          }}
        >
          <Activity size={20} color={colors.green} />
        </View>

        <View style={{ flex: 1 }}>
          <Text
            style={{
              fontFamily: "Montserrat_600SemiBold",
              fontSize: 16,
              color: colors.primary,
            }}
          >
            {run.event_title || "Solo Run"}
          </Text>
          <Text
            style={{
              fontFamily: "Montserrat_500Medium",
              fontSize: 12,
              color: colors.secondary,
              marginTop: 2,
            }}
          >
            {formatDate(run.started_at)}
          </Text>
        </View>

        {run.ended_at && (
          <View
            style={{
              backgroundColor: colors.greenLight,
              paddingHorizontal: 10,
              paddingVertical: 4,
              borderRadius: 8,
            }}
          >
            <Text
              style={{
                fontFamily: "Montserrat_600SemiBold",
                fontSize: 11,
                color: colors.green,
              }}
            >
              Completed
            </Text>
          </View>
        )}
      </View>

      {/* Stats Grid */}
      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          gap: 8,
        }}
      >
        <View
          style={{
            flex: 1,
            minWidth: "45%",
            backgroundColor: colors.background,
            borderRadius: 12,
            padding: 12,
          }}
        >
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              marginBottom: 4,
            }}
          >
            <MapPin size={14} color={colors.blue} />
            <Text
              style={{
                fontFamily: "Montserrat_600SemiBold",
                fontSize: 11,
                color: colors.secondary,
                marginLeft: 4,
              }}
            >
              Distance
            </Text>
          </View>
          <Text
            style={{
              fontFamily: "Montserrat_600SemiBold",
              fontSize: 18,
              color: colors.primary,
            }}
          >
            {run.distance_m ? (run.distance_m / 1000).toFixed(2) : "0.00"}
            <Text
              style={{
                fontSize: 12,
                color: colors.secondary,
              }}
            >
              {" "}
              km
            </Text>
          </Text>
        </View>

        <View
          style={{
            flex: 1,
            minWidth: "45%",
            backgroundColor: colors.background,
            borderRadius: 12,
            padding: 12,
          }}
        >
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              marginBottom: 4,
            }}
          >
            <Timer size={14} color={colors.orange} />
            <Text
              style={{
                fontFamily: "Montserrat_600SemiBold",
                fontSize: 11,
                color: colors.secondary,
                marginLeft: 4,
              }}
            >
              Duration
            </Text>
          </View>
          <Text
            style={{
              fontFamily: "Montserrat_600SemiBold",
              fontSize: 18,
              color: colors.primary,
            }}
          >
            {formatDuration(run.started_at, run.ended_at)}
          </Text>
        </View>

        {run.avg_speed_kmh && (
          <View
            style={{
              flex: 1,
              minWidth: "45%",
              backgroundColor: colors.background,
              borderRadius: 12,
              padding: 12,
            }}
          >
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                marginBottom: 4,
              }}
            >
              <TrendingUp size={14} color={colors.green} />
              <Text
                style={{
                  fontFamily: "Montserrat_600SemiBold",
                  fontSize: 11,
                  color: colors.secondary,
                  marginLeft: 4,
                }}
              >
                Avg Speed
              </Text>
            </View>
            <Text
              style={{
                fontFamily: "Montserrat_600SemiBold",
                fontSize: 18,
                color: colors.primary,
              }}
            >
              {run.avg_speed_kmh.toFixed(1)}
              <Text
                style={{
                  fontSize: 12,
                  color: colors.secondary,
                }}
              >
                {" "}
                km/h
              </Text>
            </Text>
          </View>
        )}

        {run.participant_count > 1 && (
          <View
            style={{
              flex: 1,
              minWidth: "45%",
              backgroundColor: colors.background,
              borderRadius: 12,
              padding: 12,
            }}
          >
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                marginBottom: 4,
              }}
            >
              <Activity size={14} color={colors.purple} />
              <Text
                style={{
                  fontFamily: "Montserrat_600SemiBold",
                  fontSize: 11,
                  color: colors.secondary,
                  marginLeft: 4,
                }}
              >
                Runners
              </Text>
            </View>
            <Text
              style={{
                fontFamily: "Montserrat_600SemiBold",
                fontSize: 18,
                color: colors.primary,
              }}
            >
              {run.participant_count}
            </Text>
          </View>
        )}
      </View>
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <StatusBar style={isDark ? "light" : "dark"} />

      {/* Header */}
      <View
        style={{
          paddingTop: insets.top + 16,
          paddingHorizontal: 20,
          paddingBottom: 16,
          backgroundColor: colors.background,
          borderBottomWidth: 1,
          borderBottomColor: colors.borderLight,
        }}
      >
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
          }}
        >
          <TouchableOpacity
            onPress={() => router.back()}
            style={{
              width: 36,
              height: 36,
              borderRadius: 18,
              backgroundColor: colors.surfaceVariant,
              justifyContent: "center",
              alignItems: "center",
            }}
          >
            <ArrowLeft size={20} color={colors.primary} />
          </TouchableOpacity>

          <View style={{ flex: 1, marginLeft: 16 }}>
            <Text
              style={{
                fontFamily: "Montserrat_600SemiBold",
                fontSize: 20,
                color: colors.primary,
              }}
            >
              Running Stats
            </Text>
            <Text
              style={{
                fontFamily: "Montserrat_500Medium",
                fontSize: 13,
                color: colors.secondary,
                marginTop: 2,
              }}
            >
              Your complete run history
            </Text>
          </View>
        </View>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{
          padding: 20,
        }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {loading ? (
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
              Loading runs...
            </Text>
          </View>
        ) : runs.length === 0 ? (
          <View style={{ marginTop: 40 }}>
            <EmptyStateCard
              icon={Activity}
              title="No runs yet"
              description="Start tracking your runs to see your progress here"
              primaryButtonText="Start Running"
              primaryButtonIcon={Activity}
              onPrimaryPress={() => router.push("/(tabs)/run")}
            />
          </View>
        ) : (
          <>
            {runs.map((run) => (
              <RunCard key={run.id} run={run} />
            ))}
          </>
        )}
      </ScrollView>
    </View>
  );
}
