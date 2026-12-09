import { afterEach, describe, expect, it, vi } from "vitest";
import { getBackendBaseUrl } from "../backend-url";

function openPageAt(hostname: string) {
  vi.spyOn(window, "location", "get").mockReturnValue({
    ...window.location,
    hostname,
  } as Location);
}

describe("getBackendBaseUrl", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("keeps a localhost backend when the page is on localhost", () => {
    vi.stubEnv("NEXT_PUBLIC_BACKEND_URL", "http://localhost:3005");
    openPageAt("localhost");
    expect(getBackendBaseUrl()).toBe("http://localhost:3005");
  });

  it("follows the page host for a localhost backend (Tailscale / LAN)", () => {
    vi.stubEnv("NEXT_PUBLIC_BACKEND_URL", "http://localhost:3005/");
    openPageAt("100.125.125.119");
    expect(getBackendBaseUrl()).toBe("http://100.125.125.119:3005");
  });

  it("never rewrites a public backend URL", () => {
    vi.stubEnv("NEXT_PUBLIC_BACKEND_URL", "https://api.boxmag.eu");
    openPageAt("boxmag.eu");
    expect(getBackendBaseUrl()).toBe("https://api.boxmag.eu");
  });
});
