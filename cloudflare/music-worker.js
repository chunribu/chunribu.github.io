const ORIGIN = "https://pccfree.space";

const FORWARDED_HEADERS = [
  "accept",
  "accept-language",
  "user-agent",
  "range",
  "if-range",
  "if-none-match",
  "if-modified-since",
];

const worker = {
  async fetch(request) {
    if (request.method !== "GET" && request.method !== "HEAD") {
      return new Response("Method Not Allowed", { status: 405 });
    }

    const url = new URL(request.url);
    let targetPath = url.pathname;

    if (
      targetPath === "/" ||
      targetPath === "/index.html" ||
      targetPath === "/music" ||
      targetPath === "/music/"
    ) {
      targetPath = "/music.html";
    } else if (
      !targetPath.startsWith("/_next/") &&
      !targetPath.startsWith("/music/") &&
      !targetPath.includes(".")
    ) {
      const clean = targetPath.replace(/^\/|\/$/g, "");
      targetPath = `/music/${clean}.html`;
    }

    const forwardHeaders = new Headers();
    for (const headerName of FORWARDED_HEADERS) {
      const value = request.headers.get(headerName);
      if (value) {
        forwardHeaders.set(headerName, value);
      }
    }

    const upstream = await fetch(`${ORIGIN}${targetPath}${url.search}`, {
      method: request.method,
      headers: forwardHeaders,
      redirect: "follow",
    });

    const headers = new Headers(upstream.headers);
    headers.delete("set-cookie");

    return new Response(upstream.body, {
      status: upstream.status,
      statusText: upstream.statusText,
      headers,
    });
  },
};

export default worker;
