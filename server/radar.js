const numeric = (id) => typeof id === "string" && /^\d{1,30}$/.test(id);

export async function searchThreads(session, { query, sort }, sign) {
  if (!session?.radar || !session.generation) throw new Error("session");
  if (typeof query !== "string" || !query.trim() || query.length > 80 ||
      !["TOP", "RECENT"].includes(sort)) throw new Error("invalid");
  const params = new URLSearchParams({
    q: query.trim(), search_type: sort, limit: "25",
    fields: "id,username,text,permalink,timestamp,has_replies",
  });
  const r = await fetch("https://graph.threads.net/v1.0/keyword_search?" + params, {
    headers: { Authorization: "Bearer " + session.token },
    signal: AbortSignal.timeout(10000), redirect: "error",
  });
  if (!r.ok) {
    const error = (await r.json().catch(() => ({}))).error;
    if (r.status === 429 || [4, 17, 32, 613].includes(error?.code)) throw new Error("quota");
    if (r.status === 401 || error?.code === 190) throw new Error("session");
    throw new Error(r.status === 403 || [10,200].includes(error?.code) ? "permission" : "search");
  }
  const { data } = await r.json();
  if (!Array.isArray(data)) throw new Error("search");
  const seen = new Set();
  const hits = [];
  for (const item of data.slice(0,25)) {
    const { id, username, text, permalink, timestamp } = item || {};
    if (!numeric(id) || seen.has(id) || typeof username !== "string" ||
        !username || username.toLowerCase() === session.username ||
        typeof text !== "string" || !text.trim() || !Number.isFinite(Date.parse(timestamp)) ||
        !/^https:\/\/(www\.)?threads\.(net|com)\//i.test(permalink)) continue;
    seen.add(id);
    hits.push({ id, username, text, permalink, timestamp, hasReplies: item.has_replies === true,
      ticket: sign({ target: id, author: username, account: session.id, generation: session.generation }) });
  }
  return hits;
}

export function verifyTarget(session, body, ticket) {
  if (!session?.radar || !session.generation || !ticket || ticket.account !== session.id ||
      ticket.generation !== session.generation || !numeric(ticket.target) ||
      ticket.target !== body.target || ticket.author !== body.author) throw new Error("target");
  return ticket.target;
}
