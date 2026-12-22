// Runs only for /demo/* (wrangler.json, run_worker_first). Cloudflare's static assets answer a Range request with the
// whole file, and a browser can't jump around in a video then. This sends the part that was asked for.
// The files are a few MB, so reading one into memory is fine.

interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };
}

/** The first and last byte asked for, null when none of them exists, undefined for a range this doesn't read. */
function parseRange(header: string | null, size: number): [number, number] | null | undefined {
  const match = /^bytes=(\d*)-(\d*)$/.exec(header ?? "");
  if (!match || (!match[1] && !match[2])) return undefined;
  if (!match[1]) {
    const length = Math.min(Number(match[2]), size);
    return length > 0 ? [size - length, size - 1] : null;
  }
  const first = Number(match[1]);
  const last = match[2] ? Number(match[2]) : size - 1;
  if (match[2] && last < first) return undefined;
  return first < size ? [first, Math.min(last, size - 1)] : null;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const asset = await env.ASSETS.fetch(request);
    if (asset.status !== 200) return asset;
    const headers = new Headers(asset.headers);
    headers.set("accept-ranges", "bytes");

    const range = request.headers.get("range");
    const version = request.headers.get("if-range");
    if (request.method !== "GET" || !range || (version && version !== asset.headers.get("etag"))) {
      return new Response(asset.body, { status: 200, headers });
    }

    const file = await asset.arrayBuffer();
    const part = parseRange(range, file.byteLength);
    if (part === undefined) return new Response(file, { status: 200, headers });
    if (part === null) {
      headers.set("content-range", `bytes */${file.byteLength}`);
      headers.set("content-length", "0");
      return new Response(null, { status: 416, headers });
    }
    const [first, last] = part;
    headers.set("content-range", `bytes ${first}-${last}/${file.byteLength}`);
    headers.set("content-length", String(last - first + 1));
    return new Response(file.slice(first, last + 1), { status: 206, headers });
  },
};
