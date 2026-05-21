"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { clearAuthCookies, getAuthToken, getAuthUser } from "./cookies";

const ADMIN_ROLES = new Set(["accountant", "manager", "admin", "super_admin"]);

export function useAuthGuard(role) {
  const router = useRouter();
  const [user, setUser] = useState(null);

  useEffect(() => {
    const token = getAuthToken();
    const parsed = getAuthUser();

    if (!token || !parsed) {
      clearAuthCookies();
      router.push(role === "admin" ? "/admin/login" : "/login");
      return;
    }

    const hasRoleAccess = !role
      ? true
      : role === "admin"
        ? ADMIN_ROLES.has(parsed.role)
        : parsed.role === role;

    if (!hasRoleAccess) {
      router.push(role === "admin" ? "/admin/login" : "/login");
      return;
    }

    setUser(parsed);
  }, [role, router]);

  return user;
}
