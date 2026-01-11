import sql from "@/app/api/utils/sql";

export async function POST(request) {
  try {
    const body = await request.json();
    const { eventId, userId } = body;

    if (!eventId || !userId) {
      return Response.json(
        { error: "Missing eventId or userId" },
        { status: 400 },
      );
    }

    // Check if already joined
    const existing = await sql`
      SELECT * FROM event_participants 
      WHERE event_id = ${eventId} AND user_id = ${userId}
    `;

    if (existing.length > 0) {
      // Update status to joined
      await sql`
        UPDATE event_participants 
        SET status = 'joined', joined_at = NOW()
        WHERE event_id = ${eventId} AND user_id = ${userId}
      `;
    } else {
      // Insert new participant
      await sql`
        INSERT INTO event_participants (event_id, user_id, status)
        VALUES (${eventId}, ${userId}, 'joined')
      `;
    }

    return Response.json({ success: true });
  } catch (error) {
    console.error("Error joining event:", error);
    return Response.json({ error: "Failed to join event" }, { status: 500 });
  }
}
