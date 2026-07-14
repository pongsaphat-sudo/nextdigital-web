// Preview-only launcher: ensures Next runs with cwd = this directory so the
// next-intl relative config path resolves. Not used in production.
process.chdir(__dirname);
process.argv = [process.argv[0], "next", "dev", "-p", "3211"];
require("next/dist/bin/next");
