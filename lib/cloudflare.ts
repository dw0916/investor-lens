const CF_BASE = `https://api.cloudflare.com/client/v4/accounts/${process.env.CF_ACCOUNT_ID}`;
const HEADERS = {
  "X-Auth-Email": process.env.CF_EMAIL!,
  "X-Auth-Key": process.env.CF_API_KEY!,
  "Content-Type": "application/json",
};

export async function d1Query<T = unknown>(
  sql: string,
  params: unknown[] = []
): Promise<T[]> {
  const res = await fetch(
    `${CF_BASE}/d1/database/${process.env.CF_D1_DATABASE_ID}/query`,
    {
      method: "POST",
      headers: HEADERS,
      body: JSON.stringify({ sql, params }),
    }
  );
  const data = await res.json();
  if (!data.success) throw new Error(data.errors?.[0]?.message || "D1 error");
  return (data.result?.[0]?.results ?? []) as T[];
}

export async function d1Exec(sql: string, params: unknown[] = []) {
  const res = await fetch(
    `${CF_BASE}/d1/database/${process.env.CF_D1_DATABASE_ID}/query`,
    {
      method: "POST",
      headers: HEADERS,
      body: JSON.stringify({ sql, params }),
    }
  );
  const data = await res.json();
  if (!data.success) throw new Error(data.errors?.[0]?.message || "D1 error");
  return data.result?.[0];
}

// R2 upload via presigned approach (server-side put)
export async function r2Put(key: string, body: ArrayBuffer, contentType: string) {
  const res = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${process.env.CF_ACCOUNT_ID}/r2/buckets/${process.env.CF_R2_BUCKET}/objects/${encodeURIComponent(key)}`,
    {
      method: "PUT",
      headers: {
        "X-Auth-Email": process.env.CF_EMAIL!,
        "X-Auth-Key": process.env.CF_API_KEY!,
        "Content-Type": contentType,
      },
      body,
    }
  );
  if (!res.ok) throw new Error(`R2 upload failed: ${res.status}`);
  return key;
}
