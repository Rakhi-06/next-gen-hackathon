"use client";

import { useEffect } from "react";
import { MotionConfig } from "framer-motion";
import { useWorkspaceStore } from "@/store/useWorkspaceStore";
import { ShiftAIChatbot } from "@/components/chat/ShiftAIChatbot";

export function Providers({ children }: { children: React.ReactNode }) {
  const setTheme = useWorkspaceStore((s) => s.setTheme);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("api-guardian-theme");
      if (saved === "light" || saved === "dark") {
        setTheme(saved);
      } else {
        setTheme("dark");
      }
    } catch {
      setTheme("dark");
    }
  }, [setTheme]);

  return (
    <MotionConfig reducedMotion="user">
      {children}
      <ShiftAIChatbot />
    </MotionConfig>
  );
}
