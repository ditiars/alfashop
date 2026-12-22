import crypto from "crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

export const SESSION_COOKIE_NAME = "alfashop_session";

export interface SessionUser {
  id: number;
  name: string;
  email: string;
  whatsapp: string | null;
  role: "admin" | "pelanggan";
  exp: number;
}

function getAuthSecret(): string {
  return (
    process.env.AUTH_SECRET ||
    process.env.SESSION_SECRET ||
    process.env.DB_PASS + "_alfashop_secret_v1" ||
    "alfashop_local_secret_key_v1"
  );
}

export function signSessionToken(
  user: Omit<SessionUser, "exp">,
  ttlSeconds = 60 * 60 * 24 * 7,
): string {
  const payload: SessionUser = {
    ...user,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto
    .createHmac("sha256", getAuthSecret())
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token: string): SessionUser | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 2) return null;
    const [encoded, sig] = parts;
    const expectedSig = crypto
      .createHmac("sha256", getAuthSecret())
      .update(encoded)
      .digest("base64url");

    const sigBuf = Buffer.from(sig);
    const expBuf = Buffer.from(expectedSig);
    if (
      sigBuf.length !== expBuf.length ||
      !crypto.timingSafeEqual(sigBuf, expBuf)
    ) {
      return null;
    }

    const decoded = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8"),
    ) as SessionUser;

    if (!decoded || !decoded.id || !decoded.role) return null;
    if (decoded.exp && decoded.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const raw = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!raw) return null;
  return verifySessionToken(raw);
}

export function attachSessionCookie(
  res: NextResponse,
  user: {
    id: number;
    name: string;
    email: string;
    whatsapp?: string | null;
    role?: string | null;
  },
): NextResponse {
  const token = signSessionToken({
    id: Number(user.id),
    name: user.name || "Pengguna",
    email: user.email || "",
    whatsapp: user.whatsapp || null,
    role: user.role === "admin" ? "admin" : "pelanggan",
  });

  res.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 7,
  });
  return res;
}

export function clearSessionCookie(res: NextResponse): NextResponse {
  res.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return res;
}

export async function requireAuth(): Promise<
  { user: SessionUser; error?: never } | { user?: never; error: NextResponse }
> {
  const user = await getSessionUser();
  if (!user) {
    return {
      error: NextResponse.json(
        { error: "Sesi login tidak valid atau telah berakhir. Silakan masuk kembali." },
        { status: 401 },
      ),
    };
  }
  return { user };
}

export async function requireAdmin(): Promise<
  { user: SessionUser; error?: never } | { user?: never; error: NextResponse }
> {
  const auth = await requireAuth();
  if (auth.error) return auth;
  if (auth.user.role !== "admin") {
    return {
      error: NextResponse.json(
        { error: "Akses ditolak. Hanya admin yang diizinkan." },
        { status: 403 },
      ),
    };
  }
  return auth;
}

/**
 * Normalisasi nomor WhatsApp ke format digit saja dengan awalan 62 (Indonesia).
 * Mengembalikan string kosong jika input tidak valid (mis. '-' atau < 8 digit).
 */
export function normalizeWhatsApp(raw: unknown): string {
  if (!raw) return "";
  const digits = String(raw).replace(/\D/g, "");
  if (digits.length < 8) return "";
  if (digits.startsWith("0")) {
    return `62${digits.slice(1)}`;
  }
  if (digits.startsWith("8")) {
    return `62${digits}`;
  }
  return digits;
}

export function isSameWhatsApp(a: unknown, b: unknown): boolean {
  const na = normalizeWhatsApp(a);
  const nb = normalizeWhatsApp(b);
  if (!na || !nb) return false;
  if (na === nb) return true;
  return na.slice(-9) === nb.slice(-9);
}

