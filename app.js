// Passenger/Plesk Node.js entry point.
//
// Plesk's Node.js support (Phusion Passenger) needs a single JS file to
// require and run — it can't invoke an npm script directly. This just spawns
// the real "next start" (same command `npm start` runs locally) on the port
// Passenger assigns, so it stays in lockstep with the actual Next.js CLI
// instead of duplicating its logic via the programmatic API.
//
// Requires `npm run build` to have already produced a `.next/` folder.

const { spawn } = require("child_process");
const path = require("path");

const port = process.env.PORT || 3000;
const nextBin = path.join(__dirname, "node_modules", ".bin", "next");

const child = spawn(process.execPath, [nextBin, "start", "-p", String(port)], {
  cwd: __dirname,
  stdio: "inherit",
  env: process.env,
});

child.on("exit", (code) => process.exit(code ?? 0));

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => child.kill(signal));
}
