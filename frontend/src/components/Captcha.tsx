"use client";

import type {} from "altcha/types/react";
import type { WidgetMethods } from "altcha/types";
import { forwardRef, useEffect } from "react";
import { useLocale } from "next-intl";
import { CONTACT_CHALLENGE_URL } from "@/lib/api-client";

export type CaptchaElement = HTMLElement & WidgetMethods;

/**
 * ALTCHA proof-of-work captcha. Place it inside a <form>: it starts solving as
 * soon as the visitor focuses a field, blocks submission until it is done, and
 * exposes the solution as the "altcha" form field.
 */
const Captcha = forwardRef<CaptchaElement>(function Captcha(_props, ref) {
  const locale = useLocale();

  // Load after hydration: the widget renders its own children, which React
  // would otherwise report as a server/client mismatch.
  useEffect(() => {
    import("@/lib/altcha");
  }, []);

  return (
    <altcha-widget
      ref={ref}
      className="block text-sm"
      challenge={CONTACT_CHALLENGE_URL}
      auto="onfocus"
      type="checkbox"
      language={locale}
      style={{
        "--altcha-max-width": "100%",
        "--altcha-border-color": "hsl(var(--input))",
        "--altcha-border-radius": "var(--radius)",
        "--altcha-color-base": "hsl(var(--background))",
        "--altcha-color-base-content": "hsl(var(--foreground))",
        "--altcha-color-primary": "hsl(var(--primary))",
        "--altcha-color-primary-content": "hsl(var(--primary-foreground))",
        "--altcha-color-error": "hsl(var(--destructive))",
        "--altcha-color-error-content": "hsl(var(--destructive-foreground))",
      }}
    />
  );
});

export default Captcha;
