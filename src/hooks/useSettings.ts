import { useCallback, useEffect, useRef, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { convexApi } from "../lib/convexApi";
import {
  ACCENT_PALETTE,
  DEFAULT_SETTINGS,
  type StashSettings,
} from "../lib/types";

const CUSTOM_ACCENT_KEY = "stash-custom-accent";

function readLocalCustomAccent(): string {
  try {
    const val = localStorage.getItem(CUSTOM_ACCENT_KEY) ?? "";
    return /^#[0-9a-f]{6}$/i.test(val) ? val : "";
  } catch {
    return "";
  }
}

function writeLocalCustomAccent(val: string) {
  try {
    if (val) localStorage.setItem(CUSTOM_ACCENT_KEY, val);
    else localStorage.removeItem(CUSTOM_ACCENT_KEY);
  } catch {
    // Ignore storage errors
  }
}

function isLightHex(hex: string): boolean {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return true;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.55;
}

/** Sync Convex settings with DOM theme/accent tokens and expose update helper. */
export function useSettings(isAuthenticated: boolean) {
  const remoteSettings = useQuery(
    convexApi.settings.get,
    isAuthenticated ? {} : "skip",
  );
  const updateRemote = useMutation(convexApi.settings.update);
  const [optimisticPatch, setOptimisticPatch] = useState<
    Partial<StashSettings>
  >({});
  const [localCustomAccent, setLocalCustomAccent] = useState<string>(() =>
    readLocalCustomAccent(),
  );
  const remoteTimerRef = useRef<number | null>(null);

  const settings: StashSettings = {
    ...DEFAULT_SETTINGS,
    ...(remoteSettings ?? {}),
    customAccent:
      optimisticPatch.customAccent !== undefined
        ? optimisticPatch.customAccent
        : (remoteSettings?.customAccent || localCustomAccent),
    ...optimisticPatch,
  };

  useEffect(() => {
    if (remoteSettings) {
      setOptimisticPatch({});
    }
  }, [remoteSettings]);

  // Apply theme and accent CSS variables to :root
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === "auto") {
      root.removeAttribute("data-theme");
    } else {
      root.dataset.theme = settings.theme;
    }
    const accentColor =
      settings.customAccent && /^#[0-9a-f]{6}$/i.test(settings.customAccent)
        ? settings.customAccent
        : (ACCENT_PALETTE[settings.accent] ?? ACCENT_PALETTE[0]);
    root.style.setProperty("--ac", accentColor);
    root.style.setProperty("--on", isLightHex(accentColor) ? "#161616" : "#ffffff");
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute("content", accentColor);
    }
  }, [settings.theme, settings.accent, settings.customAccent]);

  const updateSettings = useCallback(
    async (patch: Partial<StashSettings>) => {
      setOptimisticPatch((prev) => ({ ...prev, ...patch }));
      if (patch.customAccent !== undefined) {
        setLocalCustomAccent(patch.customAccent);
        writeLocalCustomAccent(patch.customAccent);
      }
      if (!isAuthenticated) return;

      if (patch.customAccent !== undefined && Object.keys(patch).length === 1) {
        if (remoteTimerRef.current) window.clearTimeout(remoteTimerRef.current);
        remoteTimerRef.current = window.setTimeout(() => {
          void updateRemote(patch).catch(() => {
            // Keep localStorage customAccent fallback if backend schema isn't deployed yet
          });
        }, 220);
        return;
      }

      try {
        await updateRemote(patch);
      } catch {
        setOptimisticPatch({});
      }
    },
    [isAuthenticated, updateRemote],
  );

  return {
    settings,
    settingsLoaded: remoteSettings !== undefined,
    updateSettings,
  };
}
