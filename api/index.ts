import { handle } from "../src/app.js";

export default {
  async fetch(req: Request): Promise<Response> {
    const url = new URL(req.url);
    const path = url.searchParams.get("__path");
    if (path === null) return handle(req);
    url.pathname = `/${path}`;
    url.searchParams.delete("__path");
    return handle(new Request(url, req));
  },
};
