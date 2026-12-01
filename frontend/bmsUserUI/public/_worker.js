/**
 * Cloudflare Pages Edge Proxy Worker (bmsUserUI)
 * Routes /bmsuser/*, /bmsadmin/*, /bmsclient/*, /bmspartner/*, /api/*, and /uploads/*
 * through Cloudflare's edge network to CloudJiffy, eliminating client ISP blocks
 * and direct TLS renegotiation timeouts, with automatic retry for transient upstream drops.
 */
const CLOUD_ORIGIN = "https://bookmystarsproduct.cloudjiffy.net";
const DEFAULT_API_SERVICE = "bmsuser";
const SERVICE_PREFIXES = ["/bmsuser/", "/bmsadmin/", "/bmsclient/", "/bmspartner/"];
const HOP_BY_HOP_HEADERS = [
  "origin",
  "referer",
  "host",
  "connection",
  "keep-alive",
  "transfer-encoding",
  "cf-connecting-ip",
  "cf-ray",
  "cf-visitor",
  "cf-ipcountry",
];

function isServicePath(pathname) {
  return (
    SERVICE_PREFIXES.some((prefix) => pathname.startsWith(prefix)) ||
    pathname === "/bmsuser" ||
    pathname === "/bmsadmin" ||
    pathname === "/bmsclient" ||
    pathname === "/bmspartner"
  );
}

function stripUpstreamStickyCookies(cookieHeader) {
  if (!cookieHeader) return "";
  return cookieHeader
    .split(";")
    .map((part) => part.trim())
    .filter((part) => part && !part.startsWith("UPSTREAMID=") && !part.startsWith("SRVGROUP="))
    .join("; ");
}

function buildCorsHeaders(reqOrigin) {
  if (!reqOrigin) return {};
  return {
    "Access-Control-Allow-Origin": reqOrigin,
    "Access-Control-Allow-Credentials": "true",
  };
}

async function proxyToBackend(request, targetUrl) {
  const isWebSocket =
    (request.headers.get("upgrade") || "").toLowerCase() === "websocket";
  if (isWebSocket) {
    return fetch(targetUrl.toString(), request);
  }

  const reqOrigin = request.headers.get("origin");
  if (request.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: {
        ...buildCorsHeaders(reqOrigin),
        "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS, HEAD",
        "Access-Control-Allow-Headers":
          request.headers.get("access-control-request-headers") || "*",
        "Access-Control-Max-Age": "3600",
      },
    });
  }

  const hasBody = request.body !== null && request.method !== "GET" && request.method !== "HEAD";
  const contentType = (request.headers.get("content-type") || "").toLowerCase();
  const isMultipart = contentType.includes("multipart/form-data");
  let bufferedBody = null;
  if (hasBody && !isMultipart) {
    try {
      bufferedBody = await request.arrayBuffer();
    } catch (_) {
      bufferedBody = null;
    }
  }

  const maxAttempts = !hasBody || bufferedBody !== null ? 3 : 1;
  let lastError = null;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const headers = new Headers(request.headers);
    for (const h of HOP_BY_HOP_HEADERS) headers.delete(h);

    // Strip sticky CloudJiffy cookies so stale worker cookies never pin to a recycled upstream
    const cleanedCookie = stripUpstreamStickyCookies(headers.get("cookie"));
    if (cleanedCookie) headers.set("cookie", cleanedCookie);
    else headers.delete("cookie");

    const init = {
      method: request.method,
      headers,
      redirect: "manual",
    };
    if (hasBody) {
      if (bufferedBody !== null) {
        init.body = bufferedBody.slice(0);
      } else {
        init.body = request.body;
        init.duplex = "half";
      }
    }

    try {
      const upstreamRes = await fetch(targetUrl.toString(), init);
      if (
        attempt < maxAttempts &&
        (upstreamRes.status === 502 || upstreamRes.status === 503 || upstreamRes.status === 504)
      ) {
        try {
          await upstreamRes.body?.cancel();
        } catch (_) {}
        await new Promise((r) => setTimeout(r, 200 * attempt));
        continue;
      }

      const resHeaders = new Headers(upstreamRes.headers);
      if (reqOrigin) {
        resHeaders.set("Access-Control-Allow-Origin", reqOrigin);
        resHeaders.set("Access-Control-Allow-Credentials", "true");
      }
      return new Response(upstreamRes.body, {
        status: upstreamRes.status,
        statusText: upstreamRes.statusText,
        headers: resHeaders,
      });
    } catch (err) {
      lastError = err;
      if (attempt < maxAttempts) {
        await new Promise((r) => setTimeout(r, 200 * attempt));
        continue;
      }
    }
  }

  return new Response(
    JSON.stringify({
      message: "Upstream backend server unreachable from edge proxy",
      error: lastError?.message || "Bad Gateway",
    }),
    {
      status: 502,
      headers: {
        "Content-Type": "application/json",
        ...buildCorsHeaders(reqOrigin),
      },
    }
  );
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const { pathname, search } = url;

    if (isServicePath(pathname)) {
      return proxyToBackend(request, new URL(`${CLOUD_ORIGIN}${pathname}${search}`));
    }

    if (pathname.startsWith("/api/")) {
      return proxyToBackend(
        request,
        new URL(`${CLOUD_ORIGIN}/${DEFAULT_API_SERVICE}${pathname}${search}`)
      );
    }

    if (pathname.startsWith("/uploads/")) {
      return proxyToBackend(request, new URL(`${CLOUD_ORIGIN}/bmsuser${pathname}${search}`));
    }

    const assetResponse = await env.ASSETS.fetch(request);
    if (assetResponse.status !== 404) {
      return assetResponse;
    }

    if (pathname.startsWith("/banners/")) {
      return proxyToBackend(request, new URL(`${CLOUD_ORIGIN}/bmsuser${pathname}${search}`));
    }

    const hasFileExtension = /\.[a-zA-Z0-9]{1,8}$/.test(pathname);
    if (request.method === "GET" && !hasFileExtension) {
      const indexUrl = new URL("/index.html", url.origin);
      return env.ASSETS.fetch(new Request(indexUrl.toString(), request));
    }

    return assetResponse;
  },
};
