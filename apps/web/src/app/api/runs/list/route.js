import sql from "@/app/api/utils/sql";

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get("userId");

    if (!userId) {
      return Response.json({ error: "Missing userId" }, { status: 400 });
    }

    const runs = await sql`
      SELECT 
        r.*,
        e.title as event_title,
        COUNT(DISTINCT rp.user_id) as participant_count
      FROM runs r
      LEFT JOIN events e ON r.event_id = e.id
      LEFT JOIN run_participants rp ON r.id = rp.run_id
      WHERE r.user_id = ${userId}
      GROUP BY r.id, e.title
      ORDER BY r.started_at DESC
    `;

    return Response.json({ runs });
  } catch (error) {
    console.error("Error fetching runs:", error);
    return Response.json({ error: "Failed to fetch runs" }, { status: 500 });
  }
}
