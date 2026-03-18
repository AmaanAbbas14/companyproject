"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export function useAuthGuard(role) {
  const router = useRouter();
  const [user, setUser] = useState(null);

  useEffect(() => {
    const token = localStorage.getItem("token");
    const rawUser = localStorage.getItem("user");
    let parsed = null;
    try {
      parsed = rawUser ? JSON.parse(rawUser) : null;
    } catch {
      localStorage.removeItem("user");
    }

    if (!token || !parsed) {
      router.push(role === "admin" ? "/admin/login" : "/login");
      return;
    }

    if (role && parsed.role !== role) {
      router.push(role === "admin" ? "/admin/login" : "/login");
      return;
    }

    setUser(parsed);
  }, [role, router]);

  return user;
}
