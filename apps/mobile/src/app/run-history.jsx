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
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  useFonts,
  Montserrat_400Regular,
  Montserrat_500Medium,
  Montserrat_600SemiBold,
} from "@expo-google-fonts/montserrat";
import {
  ArrowLeft,
  Activity,
  MapPin,
  Timer,
  TrendingUp,
  Calendar,
  Clock,
} from "lucide-react-native";
import { useAppTheme } from "../utils/theme";
import StatCard from "../components/StatCard";
import EmptyStateCard from "../components/EmptyStateCard";
import { supabase } from "../lib/supabase";

export default function RunHistoryScreen() {
  const { colors, isDark } = useAppTheme();
  const insets = useSafeAreaInsets();
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [runs, setRuns] = useState([]);
  const [stats, setStats] = useState({
    totalRuns: 0,
    totalDistanceKm: 0,
    avgPaceMinPerKm: 0,
    totalDurationSeconds: 0,
  });

  const [fontsLoaded] = useFonts({
    Montserrat_400Regular,
    Montserrat_500Medium,
    Montserrat_600SemiBold,
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setLoading(false);
        return;
      }

      // Fetch all runs
      const { data: runsData } = await supabase
        .from("runs")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      // Calculate stats from actual runs data
      const runs = runsData || [];
      const totalRuns = runs.length;
      const totalDistance = runs.reduce((acc, r) => acc + (parseFloat(r.distance_km) || 0), 0);
      const totalDuration = runs.reduce((acc, r) => acc + (r.duration_seconds || 0), 0);
      const avgPace = totalDistance > 0 ? (totalDuration / 60) / totalDistance : 0;

      setStats({
        totalRuns,
        totalDistanceKm: totalDistance,
        avgPaceMinPerKm: avgPace,
        totalDurationSeconds: totalDuration,
      });

      setRuns(runs);
    } catch (error) {
      console.error("Error fetching run history:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchData();
  };

  const formatDuration = (seconds) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    }
    return `${minutes}m`;
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const formatTime = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const formatPace = (seconds, distanceKm) => {
    if (!distanceKm || distanceKm === 0) return "--";
    const paceMinutes = (seconds / 60) / distanceKm;
    const mins = Math.floor(paceMinutes);
    const secs = Math.round((paceMinutes - mins) * 60);
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  if (!fontsLoaded) {
    return null;
  }

  const RunCard = ({ run }) => (
    <View
      style={{
        backgroundColor: colors.surface,
        borderRadius: 16,
        padding: 16,
        marginBottom: 12,
        shadowColor: "#000000",
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
        elevation: 2,
      }}
    >
      {/* Header with date */}
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 12,
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center" }}>
          <Calendar size={14} color={colors.secondary} />
          <Text
            style={{
              fontFamily: "Montserrat_500Medium",
              fontSize: 13,
              color: colors.secondary,
              marginLeft: 6,
            }}
          >
            {formatDate(run.created_at)}
          </Text>
        </View>
        <View style={{ flexDirection: "row", alignItems: "center" }}>
          <Clock size={14} color={colors.secondary} />
          <Text
            style={{
              fontFamily: "Montserrat_500Medium",
              fontSize: 13,
              color: colors.secondary,
              marginLeft: 6,
            }}
          >
            {formatTime(run.created_at)}
          </Text>
        </View>
      </View>

      {/* Stats row */}
      <View style={{ flexDirection: "row", gap: 12 }}>
        <View
          style={{
            flex: 1,
            backgroundColor: colors.blueLight,
            borderRadius: 12,
            padding: 12,
            alignItems: "center",
          }}
        >
          <MapPin size={16} color={colors.blue} />
          <Text
            style={{
              fontFamily: "Montserrat_600SemiBold",
              fontSize: 16,
              color: colors.primary,
              marginTop: 4,
            }}
          >
            {(run.distance_km || 0).toFixed(2)}
          </Text>
          <Text
            style={{
              fontFamily: "Montserrat_500Medium",
              fontSize: 10,
              color: colors.secondary,
            }}
          >
            km
          </Text>
        </View>

        <View
          style={{
            flex: 1,
            backgroundColor: colors.orangeLight,
            borderRadius: 12,
            padding: 12,
            alignItems: "center",
          }}
        >
          <Timer size={16} color={colors.orange} />
          <Text
            style={{
              fontFamily: "Montserrat_600SemiBold",
              fontSize: 16,
              color: colors.primary,
              marginTop: 4,
            }}
          >
            {formatDuration(run.duration_seconds || 0)}
          </Text>
          <Text
            style={{
              fontFamily: "Montserrat_500Medium",
              fontSize: 10,
              color: colors.secondary,
            }}
          >
            duration
          </Text>
        </View>

        <View
          style={{
            flex: 1,
            backgroundColor: colors.purpleLight,
            borderRadius: 12,
            padding: 12,
            alignItems: "center",
          }}
        >
          <TrendingUp size={16} color={colors.purple} />
          <Text
            style={{
              fontFamily: "Montserrat_600SemiBold",
              fontSize: 16,
              color: colors.primary,
              marginTop: 4,
            }}
          >
            {formatPace(run.duration_seconds, run.distance_km)}
          </Text>
          <Text
            style={{
              fontFamily: "Montserrat_500Medium",
              fontSize: 10,
              color: colors.secondary,
            }}
          >
            /km pace
          </Text>
        </View>
      </View>
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <StatusBar style={isDark ? "light" : "dark"} />

      {/* Header */}
      <View
        style={{
          paddingTop: insets.top + 10,
          paddingHorizontal: 20,
          paddingBottom: 16,
          backgroundColor: colors.background,
          borderBottomWidth: 1,
          borderBottomColor: colors.border,
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center" }}>
          <TouchableOpacity
            onPress={() => router.back()}
            style={{
              width: 40,
              height: 40,
              borderRadius: 20,
              backgroundColor: colors.surface,
              justifyContent: "center",
              alignItems: "center",
              marginRight: 12,
            }}
          >
            <ArrowLeft size={20} color={colors.primary} />
          </TouchableOpacity>
          <Text
            style={{
              fontFamily: "Montserrat_600SemiBold",
              fontSize: 20,
              color: colors.primary,
            }}
          >
            Run History
          </Text>
        </View>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: 20,
          paddingBottom: insets.bottom + 40,
        }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Summary Stats */}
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
            Overall Stats
          </Text>

          <View style={{ flexDirection: "row", gap: 12, marginBottom: 12 }}>
            <View style={{ flex: 1 }}>
              <StatCard
                icon={Activity}
                title="Total Runs"
                value={stats.totalRuns.toString()}
                unit=""
                color={colors.green}
                backgroundColor={colors.greenLight}
              />
            </View>
            <View style={{ flex: 1 }}>
              <StatCard
                icon={MapPin}
                title="Distance"
                value={stats.totalDistanceKm.toFixed(1)}
                unit=" km"
                color={colors.blue}
                backgroundColor={colors.blueLight}
              />
            </View>
          </View>

          <View style={{ flexDirection: "row", gap: 12 }}>
            <View style={{ flex: 1 }}>
              <StatCard
                icon={Timer}
                title="Total Time"
                value={formatDuration(stats.totalDurationSeconds)}
                unit=""
                color={colors.orange}
                backgroundColor={colors.orangeLight}
              />
            </View>
            <View style={{ flex: 1 }}>
              <StatCard
                icon={TrendingUp}
                title="Avg Pace"
                value={stats.avgPaceMinPerKm.toFixed(1)}
                unit=" min/km"
                color={colors.purple}
                backgroundColor={colors.purpleLight}
              />
            </View>
          </View>
        </View>

        {/* Run History */}
        <View>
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
            Recent Runs
          </Text>

          {loading ? (
            <View style={{ padding: 40, alignItems: "center" }}>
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
            <EmptyStateCard
              icon={Activity}
              title="No runs yet"
              description="Start tracking your runs to see your history here"
            />
          ) : (
            runs.map((run) => <RunCard key={run.id} run={run} />)
          )}
        </View>
      </ScrollView>
    </View>
  );
}
