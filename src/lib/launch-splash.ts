export const SPLASH_SESSION_KEY = "onecart:splash-played";

export type LaunchSplashReason = "installed" | "pwa-launch" | "preview" | null;

export interface LaunchSplashInput {
  pathname: string;
  search: string;
  isStandalone: boolean;
  alreadyPlayed: boolean;
  justInstalled: boolean;
}

export interface LaunchSplashDecision {
  shouldShow: boolean;
  reason: LaunchSplashReason;
}

export function shouldShowLaunchSplash(
  input: LaunchSplashInput
): LaunchSplashDecision {
  if (input.justInstalled) {
    return { shouldShow: true, reason: "installed" };
  }

  if (input.pathname !== "/") {
    return { shouldShow: false, reason: null };
  }

  const params = new URLSearchParams(input.search);

  if (params.get("splash") === "1") {
    return { shouldShow: true, reason: "preview" };
  }

  const isPwaSource = params.get("source") === "pwa";
  if ((input.isStandalone || isPwaSource) && !input.alreadyPlayed) {
    return { shouldShow: true, reason: "pwa-launch" };
  }

  return { shouldShow: false, reason: null };
}

export function getCleanUrlAfterPwaLaunch(
  pathname: string,
  search: string,
  hash: string
): string | null {
  const params = new URLSearchParams(search);
  if (params.get("source") !== "pwa") {
    return null;
  }

  params.delete("source");
  const remaining = params.toString();
  const nextSearch = remaining ? `?${remaining}` : "";
  return `${pathname}${nextSearch}${hash}`;
}
