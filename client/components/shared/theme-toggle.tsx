"use client";

import { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import { Classic } from "@theme-toggles/react";
import "@theme-toggles/react/styles/classic.css";

export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return <div className="h-9 w-9" />;
  }

  const isDark = resolvedTheme === "dark";

  return (
    <div className="flex h-9 w-9 items-center justify-center">
      <Classic
        onClick={() => setTheme(isDark ? "light" : "dark")}
        toggled={isDark}
        duration={400}
        aria-label="Toggle theme"
        className="scale-75"
      />
    </div>
  );
}
