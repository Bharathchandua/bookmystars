/**
 * Cloudflare Pages Edge Proxy Worker (bmsUserUI)
 * Routes /bmsuser/*, /bmsadmin/*, /bmsclient/*, /bmspartner/*, /api/*, and /uploads/*
 * through Cloudflare's edge network to CloudJiffy, eliminating client ISP blocks
 * and direct TLS renegotiation timeouts.
 */
const CLOUD_ORIGIN = "https://bookmystarsproduct.cloudjiffy.net";
const DEFAULT_API_SERVICE = "bmsuser";
const SERVICE_PREFIXES = ["/bmsuser/", "/bmsadmin/", "/bmsclient/", "/bmspartner/"];

function isServicePath(pathname) {
  return (
    SERVICE_PREFIXES.some((prefix) => pathname.startsWith(prefix)) ||
    pathname === "/bmsuser" ||
    pathname === "/bmsadmin" ||
    pathname === "/bmsclient" ||
    pathname === "/bmspartner"
  );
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
        ...(reqOrigin ? { "Access-Control-Allow-Origin": reqOrigin } : {}),
        "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS, HEAD",
        "Access-Control-Allow-Headers":
          request.headers.get("access-control-request-headers") || "*",
        "Access-Control-Allow-Credentials": "true",
        "Access-Control-Max-Age": "3600",
      },
    });
  }

  // Strip browser Origin/Referer so upstream Spring Boot treats this as an edge-proxied request
  // regardless of preview subdomain or custom domain.
  const headers = new Headers(request.headers);
  headers.delete("origin");
  headers.delete("referer");

  const init = {
    method: request.method,
    headers,
    redirect: "manual",
  };
  if (request.body !== null && request.method !== "GET" && request.method !== "HEAD") {
    init.body = request.body;
    init.duplex = "half";
  }

  try {
    const upstreamRes = await fetch(targetUrl.toString(), init);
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
    return new Response(
      JSON.stringify({
        message: "Upstream backend server unreachable from edge proxy",
        error: err?.message || "Bad Gateway",
      }),
      {
        status: 502,
        headers: { "Content-Type": "application/json" },
      }
    );
  }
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
