"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE, safeAdminPath } from "@/lib/admin-session";

export type LoginState = { error?: string };

export async function login(_state: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (!email || !password) return { error: "Enter your email and password." };

  // TODO(T15): call POST /api/auth/login (T4) and let it set the httpOnly cookie.
  // Until the backend exists, development accepts any credentials so the admin UI
  // can be reviewed. Production refuses, so this can never ship as real auth.
  if (process.env.NODE_ENV === "production") {
    return { error: "Admin login is not available until the backend is connected." };
  }

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, "dev-preview", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
  });
  redirect(safeAdminPath(String(formData.get("next") ?? "")));
}

export async function logout() {
  // TODO(T15): also call POST /api/auth/logout once T4 exists.
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
  redirect("/admin/login");
}
