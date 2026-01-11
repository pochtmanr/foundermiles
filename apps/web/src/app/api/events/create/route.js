import sql from "@/app/api/utils/sql";

export async function POST(request) {
  try {
    const body = await request.json();
    const {
      title,
      description,
      locationName,
      latitude,
      longitude,
      distanceKm,
      dateTime,
      adminId,
    } = body;

    if (
      !title ||
      !locationName ||
      !latitude ||
      !longitude ||
      !distanceKm ||
      !dateTime ||
      !adminId
    ) {
      return Response.json(
        { error: "Missing required fields" },
        { status: 400 },
      );
    }

    const result = await sql`
      INSERT INTO events (title, description, location_name, latitude, longitude, distance_km, date_time, admin_id)
      VALUES (${title}, ${description}, ${locationName}, ${latitude}, ${longitude}, ${distanceKm}, ${dateTime}, ${adminId})
      RETURNING *
    `;

    // Auto-join the creator
    await sql`
      INSERT INTO event_participants (event_id, user_id, status)
      VALUES (${result[0].id}, ${adminId}, 'joined')
    `;

    return Response.json({ event: result[0] });
  } catch (error) {
    console.error("Error creating event:", error);
    return Response.json({ error: "Failed to create event" }, { status: 500 });
  }
}
