// Passenger/Plesk Node.js entry point.
//
// Phusion Passenger detects that a Node app is ready by patching the
// built-in http module and watching for a `.listen()` call inside *this*
// process. An earlier version of this file spawned `next start` as a child
// process — Passenger never saw that child's listen() call, so it just
// timed out and served its generic error page. Using Next.js's programmatic
// server API keeps everything in-process so Passenger's detection works.
//
// Requires `npm run build` to have already produced a `.next/` folder.

const { createServer } = require("http");
const next = require("next");

const port = process.env.PORT || 3000;
const dev = process.env.NODE_ENV !== "production";

const app = next({ dev, dir: __dirname });
const handle = app.getRequestHandler();

app
  .prepare()
  .then(() => {
    createServer((req, res) => {
      handle(req, res);
    }).listen(port, () => {
      console.log(`NextDigital ready on port ${port}`);
    });
  })
  .catch((err) => {
    console.error("Failed to start Next.js:", err);
    process.exit(1);
  });
