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

    await sql`
      DELETE FROM event_participants 
      WHERE event_id = ${eventId} AND user_id = ${userId}
    `;

    return Response.json({ success: true });
  } catch (error) {
    console.error("Error leaving event:", error);
    return Response.json({ error: "Failed to leave event" }, { status: 500 });
  }
}
