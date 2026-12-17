import { createHash } from "node:crypto";

const endpoint = "https://open-api.affiliate.shopee.co.id/graphql";
const probeBody = JSON.stringify({
  query:
    "query CheckConnection { productOfferV2(page: 1, limit: 1) { nodes { productName } } }",
});

export function shopeeConnectionState(sessions, env) {
  if (
    !/^\d{1,30}$/.test(env.SHOPEE_AFFILIATE_APP_ID || "") ||
    !env.SHOPEE_AFFILIATE_APP_SECRET?.trim()
  )
    return "unconfigured";
  if (!sessions.has(env.THALES_OWNER_THREADS_ID)) return "owner_required";
  return "ready";
}

export async function checkShopeeAffiliate(env) {
  const id = env.SHOPEE_AFFILIATE_APP_ID;
  const secret = env.SHOPEE_AFFILIATE_APP_SECRET;
  const timestamp = Math.floor(Date.now() / 1000);
  const signature = createHash("sha256")
    .update(id + timestamp + probeBody + secret)
    .digest("hex");
  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `SHA256 Credential=${id}, Timestamp=${timestamp}, Signature=${signature}`,
    },
    body: probeBody,
    redirect: "error",
    signal: AbortSignal.timeout(8000),
  });
  if (response.status === 401 || response.status === 403) return "rejected";
  if (!response.ok) return "unavailable";
  const body = await response.json();
  if (body.errors?.length) return "rejected";
  return Array.isArray(body.data?.productOfferV2?.nodes)
    ? "connected"
    : "unavailable";
}
