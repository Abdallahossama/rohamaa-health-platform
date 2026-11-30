"use client";

import { useTheme } from "next-themes";
import { Toaster as SonnerToaster, ToasterProps } from "sonner";

export function Toaster(props: ToasterProps) {
  const { resolvedTheme } = useTheme();
  // Map next-themes theme to sonner theme
  const sonnerTheme =
    resolvedTheme === "dark"
      ? "dark"
      : resolvedTheme === "light"
      ? "light"
      : "system";

  return (
    <SonnerToaster
      {...props}
      theme={sonnerTheme}
      style={{
        fontFamily: "Tajawal",
        fontSize: "16px",
        fontWeight: "800",
        ...props.style,
      }}
      position="top-center"
      richColors
      closeButton
      duration={2000}
    />
  );
}
