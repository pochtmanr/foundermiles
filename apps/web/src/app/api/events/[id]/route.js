import sql from "@/app/api/utils/sql";

export async function GET(request, { params }) {
  try {
    const { id } = params;

    const events = await sql`
      SELECT 
        e.*,
        p.name as admin_name,
        p.avatar_url as admin_avatar
      FROM events e
      LEFT JOIN profiles p ON e.admin_id = p.id
      WHERE e.id = ${id}
    `;

    if (events.length === 0) {
      return Response.json({ error: "Event not found" }, { status: 404 });
    }

    // Get participants
    const participants = await sql`
      SELECT 
        p.id,
        p.name,
        p.avatar_url,
        ep.status,
        ep.joined_at
      FROM event_participants ep
      JOIN profiles p ON ep.user_id = p.id
      WHERE ep.event_id = ${id} AND ep.status = 'joined'
      ORDER BY ep.joined_at ASC
    `;

    return Response.json({
      event: events[0],
      participants,
    });
  } catch (error) {
    console.error("Error fetching event:", error);
    return Response.json({ error: "Failed to fetch event" }, { status: 500 });
  }
}
