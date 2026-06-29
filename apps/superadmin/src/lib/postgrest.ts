import "server-only";
import { readFileSync } from "fs";
import { resolve } from "path";

function developmentServiceKey(): string {
  if (process.env.NODE_ENV === "production") return "";
  try {
    const env = readFileSync(resolve(process.cwd(), "../admin/.env"), "utf8");
    const line = env.split(/\r?\n/).find((item) => item.startsWith("INSFORGE_SERVICE_KEY="));
    return line?.slice("INSFORGE_SERVICE_KEY=".length).trim() ?? "";
  } catch {
    return "";
  }
}

const INSFORGE_SERVICE_KEY = developmentServiceKey() || process.env.INSFORGE_SERVICE_KEY || "";

export function serviceHeaders(prefer?: string): HeadersInit {
  return {
    "Content-Type": "application/json",
    ...(INSFORGE_SERVICE_KEY ? { Authorization: `Bearer ${INSFORGE_SERVICE_KEY}` } : {}),
    ...(prefer ? { Prefer: prefer } : {}),
  };
}
