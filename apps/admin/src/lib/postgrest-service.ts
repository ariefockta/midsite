import "server-only";

function getServiceKey(): string {
  const serviceKey = process.env.INSFORGE_SERVICE_KEY ?? "";
  if (process.env.NODE_ENV === "production" && !serviceKey) {
    throw new Error("INSFORGE_SERVICE_KEY wajib dikonfigurasi di production");
  }
  return serviceKey;
}

export function serviceHeaders(
  extra: Record<string, string> = {},
): Record<string, string> {
  const serviceKey = getServiceKey();
  return {
    ...(serviceKey ? { Authorization: `Bearer ${serviceKey}` } : {}),
    ...extra,
  };
}
