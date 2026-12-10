const ORIGIN = "https://pccfree.space";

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
      targetPath === "/charlie" ||
      targetPath === "/charlie/"
    ) {
      targetPath = "/charlie.html";
    } else if (
      !targetPath.startsWith("/_next/") &&
      !targetPath.startsWith("/charlie/") &&
      !targetPath.includes(".")
    ) {
      targetPath = `/charlie${targetPath.replace(/\/$/, "")}.html`;
    }

    const forwardHeaders = new Headers();
    for (const headerName of ["accept", "accept-language", "user-agent"]) {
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
