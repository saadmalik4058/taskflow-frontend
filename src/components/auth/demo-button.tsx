"use client";

import { useState } from "react";
import { authApi } from "@/lib/api";
import { getErrorMessage } from "@/lib/api/errors";
import { Button, type ButtonProps } from "@/components/ui/button";

export function DemoButton({ className, variant }: Pick<ButtonProps, "className" | "variant">) {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const handleClick = async () => {
    setIsLoading(true);
    setError("");

    try {
      await authApi.demoLogin();
      // A full page load, so nothing cached from an earlier session survives.
      window.location.assign("/overview");
    } catch (err) {
      setError(getErrorMessage(err, "The demo is unavailable. Please try again."));
      setIsLoading(false);
    }
  };

  return (
    <div>
      <Button type="button" size="lg" variant={variant} className={className} loading={isLoading} onClick={handleClick}>
        {isLoading ? "Opening demo..." : "Try live demo"}
      </Button>
      {error ? (
        <p role="alert" className="mt-2 text-sm text-[hsl(var(--color-destructive))]">
          {error}
        </p>
      ) : null}
    </div>
  );
}
