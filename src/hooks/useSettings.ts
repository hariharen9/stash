import { useCallback, useEffect, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { convexApi } from "../lib/convexApi";
import {
  ACCENT_PALETTE,
  DEFAULT_SETTINGS,
  type StashSettings,
} from "../lib/types";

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

  const settings: StashSettings = {
    ...DEFAULT_SETTINGS,
    ...(remoteSettings ?? {}),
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
      ACCENT_PALETTE[settings.accent] ?? ACCENT_PALETTE[0];
    root.style.setProperty("--ac", accentColor);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute("content", accentColor);
    }
  }, [settings.theme, settings.accent]);

  const updateSettings = useCallback(
    async (patch: Partial<StashSettings>) => {
      setOptimisticPatch((prev) => ({ ...prev, ...patch }));
      if (!isAuthenticated) return;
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
