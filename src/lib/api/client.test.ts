import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api, apiBaseUrl, apiUrl, ApiError, assetUrl, DEFAULT_API_URL, isApiError } from "./client";

const fetchMock = vi.fn<typeof fetch>();

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
}

function lastCall() {
  const [url, init] = fetchMock.mock.calls.at(-1)!;
  return { url: String(url), init: init!, headers: new Headers(init!.headers) };
}

async function rejection(promise: Promise<unknown>): Promise<ApiError> {
  try {
    await promise;
  } catch (error) {
    if (isApiError(error)) return error;
    throw error;
  }
  throw new Error("Expected the request to fail");
}

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
  vi.stubEnv("NEXT_PUBLIC_API_URL", "https://apvid.test/api/v1/");
});

afterEach(() => {
  fetchMock.mockReset();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("apiBaseUrl / apiUrl", () => {
  it("uses NEXT_PUBLIC_API_URL without its trailing slash", () => {
    expect(apiBaseUrl()).toBe("https://apvid.test/api/v1");
  });

  it("falls back to the local API when the variable is unset or blank", () => {
    vi.stubEnv("NEXT_PUBLIC_API_URL", "  ");
    expect(apiBaseUrl()).toBe(DEFAULT_API_URL);
  });

  it("drops empty query values and encodes the rest", () => {
    expect(apiUrl("/boxes", { page: 2, q: "a&b", pageSize: undefined, status: "" })).toBe(
      "https://apvid.test/api/v1/boxes?page=2&q=a%26b",
    );
  });

  it("builds the click-tracking href for a box", () => {
    expect(api.boxHref("abc/1")).toBe("https://apvid.test/api/v1/go/abc%2F1");
  });
});

describe("assetUrl", () => {
  it("prefixes a root-relative upload path with the API origin, not the /api/v1 prefix", () => {
    expect(assetUrl("/uploads/banner.webp")).toBe("https://apvid.test/uploads/banner.webp");
    expect(assetUrl("uploads/banner.webp")).toBe("https://apvid.test/uploads/banner.webp");
  });

  it("leaves absolute URLs unchanged", () => {
    expect(assetUrl("https://cdn.test/a.webp")).toBe("https://cdn.test/a.webp");
  });
});

describe("public endpoints", () => {
  it("lists boxes with paging and search, and passes fetch options through", async () => {
    const page = { page: 1, pageSize: 24, total: 0, items: [] };
    fetchMock.mockResolvedValue(jsonResponse(page));

    await expect(
      api.listBoxes({ page: 1, q: "sora" }, { next: { revalidate: 60 } }),
    ).resolves.toEqual(page);

    const { url, init, headers } = lastCall();
    expect(url).toBe("https://apvid.test/api/v1/boxes?page=1&q=sora");
    expect(init.next).toEqual({ revalidate: 60 });
    expect(init.credentials).toBeUndefined();
    expect(headers.get("Accept")).toBe("application/json");
  });

  it("submits a box as multipart with an empty honeypot by default", async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 201 }));
    const banner = new Blob(["img"], { type: "image/png" });

    await expect(
      api.submitBox({ name: "Frameforge", websiteUrl: "https://frameforge.ai", banner }),
    ).resolves.toBeUndefined();

    const { url, init, headers } = lastCall();
    // Same-origin path (rewritten by next.config.ts), so it works when opened by LAN IP.
    expect(url).toBe("/api/v1/boxes");
    expect(init.method).toBe("POST");
    expect(headers.has("Content-Type")).toBe(false);
    const form = init.body as FormData;
    expect(form.get("name")).toBe("Frameforge");
    expect(form.get("websiteUrl")).toBe("https://frameforge.ai");
    expect(form.get("banner")).toBeInstanceOf(Blob);
    expect(form.get("website")).toBe("");
  });

  it("gets an article by encoded slug", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ id: "1", slug: "a b" }));
    await api.getArticle("a b");
    expect(lastCall().url).toBe("https://apvid.test/api/v1/articles/a%20b");
  });
});

describe("admin endpoints", () => {
  it("keeps server requests on the backend URL and forwards the session cookie", async () => {
    vi.stubGlobal("window", undefined);
    fetchMock.mockResolvedValue(jsonResponse({ id: "a1" }));
    await api.me({ headers: { cookie: "apvid_token=test-token" } });
    expect(lastCall().url).toBe("https://apvid.test/api/v1/auth/me");
    expect(lastCall().headers.get("cookie")).toBe("apvid_token=test-token");
  });

  it("sends the auth cookie and a JSON body on login", async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 200 }));

    await api.login({ email: "admin@apvid.test", password: "secret" });

    expect(lastCall().url).toBe("/api/v1/auth/login");

    const { init, headers } = lastCall();
    expect(init.method).toBe("POST");
    expect(init.credentials).toBe("include");
    expect(headers.get("Content-Type")).toBe("application/json");
    expect(JSON.parse(init.body as string)).toEqual({
      email: "admin@apvid.test",
      password: "secret",
    });
  });

  it.each([
    ["forgotPassword", () => api.forgotPassword({ email: "a@b.co" }), "/api/v1/auth/forgot-password", { email: "a@b.co" }],
    [
      "resetPassword",
      () => api.resetPassword({ token: "t1", password: "long-enough-pass" }),
      "/api/v1/auth/reset-password",
      { token: "t1", password: "long-enough-pass" },
    ],
    [
      "changePassword",
      () => api.changePassword({ currentPassword: "old", newPassword: "long-enough-pass" }),
      "/api/v1/auth/change-password",
      { currentPassword: "old", newPassword: "long-enough-pass" },
    ],
  ])("posts %s through the frontend host with credentials", async (_name, call, url, body) => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));

    await call();

    const { init } = lastCall();
    expect(lastCall().url).toBe(url);
    expect(init.method).toBe("POST");
    expect(init.credentials).toBe("include");
    expect(JSON.parse(init.body as string)).toEqual(body);
  });

  it("filters admin boxes by status with credentials", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ page: 1, pageSize: 24, total: 0, items: [] }));
    await api.admin.listBoxes({ status: "PENDING" });
    const { url, init } = lastCall();
    expect(url).toBe("/api/v1/admin/boxes?status=PENDING");
    expect(init.credentials).toBe("include");
  });

  it("approves a box with PATCH and returns the updated box", async () => {
    const box = { id: "b1", status: "APPROVED" };
    fetchMock.mockResolvedValue(jsonResponse(box));
    await expect(api.admin.updateBox("b1", { status: "APPROVED" })).resolves.toEqual(box);
    const { url, init } = lastCall();
    expect(url).toBe("/api/v1/admin/boxes/b1");
    expect(init.method).toBe("PATCH");
    expect(JSON.parse(init.body as string)).toEqual({ status: "APPROVED" });
  });

  it("resolves to undefined on 204 No Content", async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));
    await expect(api.admin.deleteArticle("a1")).resolves.toBeUndefined();
    expect(lastCall().init.method).toBe("DELETE");
  });
});

describe("errors", () => {
  it("turns a 400 into an ApiError with field errors", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(
        {
          message: "Validation failed",
          errors: { formErrors: [], fieldErrors: { websiteUrl: ["Invalid url"] } },
        },
        400,
      ),
    );

    const error = await rejection(
      api.submitBox({ name: "x", websiteUrl: "nope", banner: new Blob([]) }),
    );
    expect(error.status).toBe(400);
    expect(error.message).toBe("Validation failed");
    expect(error.fieldErrors).toEqual({ websiteUrl: ["Invalid url"] });
  });

  it.each([
    [401, "isUnauthorized", () => api.me()],
    [404, "isNotFound", () => api.getArticle("missing")],
    [429, "isRateLimited", () => api.login({ email: "a@b.co", password: "x" })],
  ] as const)("flags a %i response", async (status, flag, call) => {
    fetchMock.mockResolvedValue(jsonResponse({ message: "Nope" }, status));
    const error = await rejection(call());
    expect(error.status).toBe(status);
    expect(error[flag]).toBe(true);
    expect(error.fieldErrors).toEqual({});
  });

  it("uses a generic message when the error body is not JSON", async () => {
    fetchMock.mockResolvedValue(
      new Response("<html>Bad gateway</html>", {
        status: 502,
        headers: { "Content-Type": "text/html" },
      }),
    );
    const error = await rejection(api.listBoxes());
    expect(error.status).toBe(502);
    expect(error.message).toBe("Request failed with status 502");
  });

  it("reports malformed JSON in a successful response", async () => {
    fetchMock.mockResolvedValue(
      new Response("{oops", { status: 200, headers: { "Content-Type": "application/json" } }),
    );
    const error = await rejection(api.listArticles());
    expect(error.status).toBe(200);
    expect(error.message).toBe("The server sent an invalid response.");
  });

  it("maps a network failure to status 0", async () => {
    fetchMock.mockRejectedValue(new TypeError("fetch failed"));
    const error = await rejection(api.health());
    expect(error.status).toBe(0);
    expect(error.message).toMatch(/could not reach the server/i);
  });
});
