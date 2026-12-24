import { describe, expect, it } from "vitest";
import {
  getCleanUrlAfterPwaLaunch,
  shouldShowLaunchSplash,
} from "../launch-splash";

describe("shouldShowLaunchSplash", () => {
  it("always shows on justInstalled event regardless of pathname or alreadyPlayed", () => {
    expect(
      shouldShowLaunchSplash({
        pathname: "/",
        search: "",
        isStandalone: false,
        alreadyPlayed: true,
        justInstalled: true,
      })
    ).toEqual({ shouldShow: true, reason: "installed" });

    expect(
      shouldShowLaunchSplash({
        pathname: "/share",
        search: "?url=https://example.com",
        isStandalone: false,
        alreadyPlayed: true,
        justInstalled: true,
      })
    ).toEqual({ shouldShow: true, reason: "installed" });
  });

  it("shows on standalone cold launch when not yet played in session", () => {
    expect(
      shouldShowLaunchSplash({
        pathname: "/",
        search: "",
        isStandalone: true,
        alreadyPlayed: false,
        justInstalled: false,
      })
    ).toEqual({ shouldShow: true, reason: "pwa-launch" });
  });

  it("shows on ?source=pwa cold launch even before standalone media query matches", () => {
    expect(
      shouldShowLaunchSplash({
        pathname: "/",
        search: "?source=pwa",
        isStandalone: false,
        alreadyPlayed: false,
        justInstalled: false,
      })
    ).toEqual({ shouldShow: true, reason: "pwa-launch" });
  });

  it("suppresses pwa-launch when alreadyPlayed is true in the current session", () => {
    expect(
      shouldShowLaunchSplash({
        pathname: "/",
        search: "?source=pwa",
        isStandalone: true,
        alreadyPlayed: true,
        justInstalled: false,
      })
    ).toEqual({ shouldShow: false, reason: null });
  });

  it("never blocks /share intake route on standalone or ?splash=1", () => {
    expect(
      shouldShowLaunchSplash({
        pathname: "/share",
        search: "?url=https://amazon.in/dp/123&splash=1",
        isStandalone: true,
        alreadyPlayed: false,
        justInstalled: false,
      })
    ).toEqual({ shouldShow: false, reason: null });
  });

  it("skips normal browser visits on /", () => {
    expect(
      shouldShowLaunchSplash({
        pathname: "/",
        search: "",
        isStandalone: false,
        alreadyPlayed: false,
        justInstalled: false,
      })
    ).toEqual({ shouldShow: false, reason: null });
  });

  it("allows ?splash=1 preview override on / even in normal browser or after alreadyPlayed", () => {
    expect(
      shouldShowLaunchSplash({
        pathname: "/",
        search: "?splash=1",
        isStandalone: false,
        alreadyPlayed: true,
        justInstalled: false,
      })
    ).toEqual({ shouldShow: true, reason: "preview" });
  });
});

describe("getCleanUrlAfterPwaLaunch", () => {
  it("strips source=pwa while preserving other query parameters and hash", () => {
    expect(getCleanUrlAfterPwaLaunch("/", "?source=pwa", "")).toBe("/");
    expect(
      getCleanUrlAfterPwaLaunch("/", "?source=pwa&filter=in_cart", "#cart")
    ).toBe("/?filter=in_cart#cart");
  });

  it("returns null when source=pwa is not present", () => {
    expect(getCleanUrlAfterPwaLaunch("/", "?splash=1", "")).toBeNull();
    expect(getCleanUrlAfterPwaLaunch("/", "", "")).toBeNull();
  });
});
