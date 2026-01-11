import sql from "@/app/api/utils/sql";

export async function POST(request) {
  try {
    const body = await request.json();
    const {
      userId,
      eventId,
      startedAt,
      endedAt,
      distanceM,
      avgSpeedKmh,
      routePolyline,
    } = body;

    if (!userId || !startedAt) {
      return Response.json(
        { error: "Missing required fields" },
        { status: 400 },
      );
    }

    const result = await sql`
      INSERT INTO runs (user_id, event_id, started_at, ended_at, distance_m, avg_speed_kmh, route_polyline)
      VALUES (${userId}, ${eventId || null}, ${startedAt}, ${endedAt}, ${distanceM || 0}, ${avgSpeedKmh}, ${routePolyline})
      RETURNING *
    `;

    return Response.json({ run: result[0] });
  } catch (error) {
    console.error("Error creating run:", error);
    return Response.json({ error: "Failed to create run" }, { status: 500 });
  }
}
