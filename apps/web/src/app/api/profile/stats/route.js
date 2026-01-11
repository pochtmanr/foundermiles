import sql from "@/app/api/utils/sql";

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get("userId");

    if (!userId) {
      return Response.json({ error: "Missing userId" }, { status: 400 });
    }

    const stats = await sql`
      SELECT 
        COUNT(*) as total_runs,
        COALESCE(SUM(distance_m), 0) as total_distance_m,
        COALESCE(AVG(avg_speed_kmh), 0) as avg_speed_kmh,
        COALESCE(SUM(EXTRACT(EPOCH FROM (ended_at - started_at))), 0) as total_duration_seconds
      FROM runs
      WHERE user_id = ${userId} AND ended_at IS NOT NULL
    `;

    const totalDistanceKm = (
      parseFloat(stats[0].total_distance_m) / 1000
    ).toFixed(2);
    const avgPace =
      stats[0].avg_speed_kmh > 0
        ? (60 / parseFloat(stats[0].avg_speed_kmh)).toFixed(2)
        : 0;

    return Response.json({
      totalRuns: parseInt(stats[0].total_runs),
      totalDistanceKm: parseFloat(totalDistanceKm),
      avgSpeedKmh: parseFloat(stats[0].avg_speed_kmh).toFixed(2),
      avgPaceMinPerKm: parseFloat(avgPace),
      totalDurationSeconds: parseInt(stats[0].total_duration_seconds),
    });
  } catch (error) {
    console.error("Error fetching stats:", error);
    return Response.json({ error: "Failed to fetch stats" }, { status: 500 });
  }
}
