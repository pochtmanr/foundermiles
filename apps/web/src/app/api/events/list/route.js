import sql from "@/app/api/utils/sql";

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get("userId");
    const upcoming = searchParams.get("upcoming") === "true";

    let query = `
      SELECT 
        e.*,
        p.name as admin_name,
        p.avatar_url as admin_avatar,
        COUNT(DISTINCT ep.user_id) as participant_count,
        ${userId ? `BOOL_OR(ep.user_id = '${userId}' AND ep.status = 'joined') as is_joined` : "false as is_joined"}
      FROM events e
      LEFT JOIN profiles p ON e.admin_id = p.id
      LEFT JOIN event_participants ep ON e.id = ep.event_id AND ep.status = 'joined'
    `;

    if (upcoming) {
      query += ` WHERE e.date_time >= NOW()`;
    }

    query += `
      GROUP BY e.id, p.name, p.avatar_url
      ORDER BY e.date_time ${upcoming ? "ASC" : "DESC"}
    `;

    const events = await sql(query);

    return Response.json({ events });
  } catch (error) {
    console.error("Error fetching events:", error);
    return Response.json({ error: "Failed to fetch events" }, { status: 500 });
  }
}
