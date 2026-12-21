"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

interface GoogleLoginButtonProps {
  onCredential: (credential: string) => void;
  disabled?: boolean;
}

const GOOGLE_SCRIPT_ID = "caresync-google-gsi";
const googleClientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

/**
 * Renders Google's official "Continue with Google" button using Google
 * Identity Services. The ID token it returns is sent to our backend, which
 * verifies it with Google before creating a session.
 */
export function GoogleLoginButton({
  onCredential,
  disabled = false,
}: GoogleLoginButtonProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const callbackRef = useRef(onCredential);
  const [scriptError, setScriptError] = useState(false);

  useEffect(() => {
    callbackRef.current = onCredential;
  }, [onCredential]);

  useEffect(() => {
    if (!googleClientId) return;
    let cancelled = false;
    const container = containerRef.current;

    const initialize = () => {
      if (cancelled || !container || !window.google?.accounts?.id) return;
      window.google.accounts.id.initialize({
        client_id: googleClientId,
        callback: (response) => {
          if (response.credential) callbackRef.current(response.credential);
        },
      });
      container.replaceChildren();
      window.google.accounts.id.renderButton(container, {
        theme: "outline",
        size: "large",
        text: "continue_with",
        shape: "rectangular",
        width: 300,
      });
    };

    const existingScript = document.getElementById(
      GOOGLE_SCRIPT_ID
    ) as HTMLScriptElement | null;

    if (existingScript) {
      if (window.google?.accounts?.id) {
        initialize();
      } else {
        existingScript.addEventListener("load", initialize);
      }
      return () => {
        cancelled = true;
        existingScript.removeEventListener("load", initialize);
      };
    }

    const script = document.createElement("script");
    script.id = GOOGLE_SCRIPT_ID;
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    script.addEventListener("load", initialize);
    script.addEventListener("error", () => {
      if (!cancelled) setScriptError(true);
    });
    document.head.appendChild(script);

    return () => {
      cancelled = true;
      script.removeEventListener("load", initialize);
    };
  }, []);

  if (!googleClientId) {
    return (
      <p className="rounded-lg border border-dashed border-border bg-muted/50 px-3 py-2.5 text-center text-xs text-muted-foreground">
        Google sign-in is not configured yet. Use email and password for now.
      </p>
    );
  }

  return (
    <div className="space-y-2">
      <div
        ref={containerRef}
        className={cn(
          "flex min-h-11 justify-center",
          disabled && "pointer-events-none opacity-60"
        )}
        aria-busy={disabled}
      />
      {scriptError ? (
        <p className="text-center text-xs text-destructive">
          Could not load Google sign-in. Check your connection and refresh the
          page.
        </p>
      ) : null}
    </div>
  );
}
