// Preloaded with NODE_OPTIONS (see the Dockerfile). Next.js keeps any
// X-Forwarded-For the client sends, and the API throttles logins by that IP,
// so it is replaced with the connection's address before Next.js reads the
// request. Behind a reverse proxy, keep the address the proxy adds instead.
import { subscribe } from "node:diagnostics_channel";

subscribe("http.server.request.start", ({ request, socket }) => {
  if (socket.remoteAddress) {
    request.headers["x-forwarded-for"] = socket.remoteAddress;
  } else {
    delete request.headers["x-forwarded-for"];
  }
});
