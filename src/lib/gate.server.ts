import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { getRequestIP, setResponseHeader, useSession } from "@tanstack/react-start/server";

export function passwordMatches(input: string, expected: string) {
  return timingSafeEqual(createHash("sha256").update(input).digest(), createHash("sha256").update(expected).digest());
}

export async function gateSession() {
  const secret = process.env["SESSION_SECRET"];
  if (!secret) throw new Error("Private workspace is not configured");
  setResponseHeader("Cache-Control", "no-store");
  return useSession<{ unlocked?: boolean; version?: string }>({
    password: secret,
    name: "mc-private-workspace",
    maxAge: 60 * 60 * 24,
    cookie: { httpOnly: true, secure: true, sameSite: "lax", path: "/" },
  });
}

export function passwordVersion() {
  const password = process.env["SITE_PASSWORD"];
  const secret = process.env["SESSION_SECRET"];
  if (!password || !secret) throw new Error("Private workspace is not configured");
  return createHmac("sha256", secret).update(password).digest("hex");
}

export async function isUnlocked() {
  const session = await gateSession();
  return session.data.unlocked === true && session.data.version === passwordVersion();
}

export async function requireUnlocked() {
  if (!(await isUnlocked())) throw new Error("Workspace locked");
}

export function attemptKey() {
  const secret = process.env["SESSION_SECRET"];
  if (!secret) throw new Error("Private workspace is not configured");
  return createHmac("sha256", secret).update(getRequestIP({ xForwardedFor: true }) || "unknown").digest("hex");
}