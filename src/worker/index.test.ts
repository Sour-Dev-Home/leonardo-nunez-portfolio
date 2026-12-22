// @vitest-environment node
import { describe, it, expect } from "vitest";
import worker from "./index";

const FILE = Uint8Array.from({ length: 100 }, (_, i) => i);

function ask(headers: Record<string, string> = {}, init: { method?: string; status?: number } = {}) {
  const status = init.status ?? 200;
  const ASSETS = {
    fetch: async (request: Request) =>
      new Response(request.method === "HEAD" || status === 304 ? null : FILE.slice(), {
        status,
        headers: { "content-type": "video/mp4", "content-length": "100", etag: '"v1"', "cache-control": "public, max-age=86400" },
      }),
  };
  return worker.fetch(new Request("https://example.test/demo/clip.mp4", { method: init.method, headers }), { ASSETS });
}

describe("the worker in front of /demo", () => {
  it.each([
    ["bytes=0-9", 0, 9],
    ["bytes=90-", 90, 99],
    ["bytes=-10", 90, 99],
    ["bytes=95-500", 95, 99],
    ["bytes=-500", 0, 99],
  ])("sends only the part asked for: %s", async (range, first, last) => {
    const response = await ask({ range });
    expect(response.status).toBe(206);
    expect(response.headers.get("content-range")).toBe(`bytes ${first}-${last}/100`);
    expect(response.headers.get("content-length")).toBe(String(last - first + 1));
    expect(response.headers.get("content-type")).toBe("video/mp4");
    expect(response.headers.get("cache-control")).toBe("public, max-age=86400");
    expect([...new Uint8Array(await response.arrayBuffer())]).toEqual([...FILE.slice(first, last + 1)]);
  });

  it.each(["bytes=100-", "bytes=-0"])("refuses a part outside the file: %s", async (range) => {
    const response = await ask({ range });
    expect(response.status).toBe(416);
    expect(response.headers.get("content-range")).toBe("bytes */100");
    expect((await response.arrayBuffer()).byteLength).toBe(0);
  });

  it.each(["", "bytes=", "bytes=-", "bytes=9-3", "bytes=0-1,5-6", "lines=0-9", "bytes=a-b"])(
    "sends the whole file for a range it doesn't read: %j",
    async (range) => {
      const response = await ask(range ? { range } : {});
      expect(response.status).toBe(200);
      expect(response.headers.get("accept-ranges")).toBe("bytes");
      expect((await response.arrayBuffer()).byteLength).toBe(100);
    },
  );

  it("sends the whole file when the browser's copy is of another version", async () => {
    expect((await ask({ range: "bytes=0-9", "if-range": '"v0"' })).status).toBe(200);
    expect((await ask({ range: "bytes=0-9", "if-range": '"v1"' })).status).toBe(206);
  });

  it("leaves other methods and answers alone", async () => {
    expect((await ask({ range: "bytes=0-9" }, { method: "HEAD" })).status).toBe(200);
    expect((await ask({ range: "bytes=0-9" }, { status: 404 })).status).toBe(404);
    expect((await ask({ range: "bytes=0-9" }, { status: 304 })).status).toBe(304);
  });
});
