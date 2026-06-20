const { getDefaultConfig } = require("expo/metro-config");
const path = require("path");

const projectRoot = __dirname;
const workspaceRoot = path.resolve(projectRoot, "../..");

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(projectRoot);

// pnpm monorepo: watch workspace root and resolve node_modules from both locations
config.watchFolders = [workspaceRoot];
config.resolver.nodeModulesPaths = [
  path.resolve(projectRoot, "node_modules"),
  path.resolve(workspaceRoot, "node_modules"),
];

const srcDir = path.resolve(projectRoot, "src");

// Path alias mapping for Metro bundler (mirrors tsconfig.json paths)
config.resolver.alias = {
  "@": srcDir,
  "@features": path.join(srcDir, "features"),
  "@theme": path.join(srcDir, "theme"),
  "@components": path.join(srcDir, "components"),
  "@services": path.join(srcDir, "services"),
  "@api": path.join(srcDir, "api"),
  "@hooks": path.join(srcDir, "hooks"),
  "@store": path.join(srcDir, "store"),
  "@context": path.join(srcDir, "context"),
  "@app-types": path.join(srcDir, "types"),
  "@constants": path.join(srcDir, "constants"),
  "@utils": path.join(srcDir, "utils"),
  "@lib": path.join(srcDir, "lib"),
  "@security": path.join(srcDir, "security"),
};

// Inject dark background CSS into the HTML shell so web shows #080810 before JS loads
config.server = config.server || {};
const originalEnhance = config.server.enhanceMiddleware;
config.server.enhanceMiddleware = (metroMiddleware, server) => {
  const upstream = originalEnhance
    ? originalEnhance(metroMiddleware, server)
    : metroMiddleware;

  return (req, res, next) => {
    const isHtml =
      req.url === "/" ||
      req.url === "/index.html" ||
      (req.headers && req.headers.accept && req.headers.accept.includes("text/html") && !req.url.includes("."));

    if (isHtml) {
      const originalSend = res.send.bind(res);
      res.send = function (body) {
        if (typeof body === "string" && body.includes("expo-reset")) {
          body = body.replace(
            '<style id="expo-reset">',
            '<style id="expo-reset">\n      html, body { background-color: #080810 !important; }\n      #root { background-color: #080810; }'
          );
          // Also add a non-defer inline bootstrap to set body bg immediately
          body = body.replace(
            "</head>",
            `  <style>html,body,#root{background:#080810}</style>\n</head>`
          );
        }
        return originalSend(body);
      };
    }
    return upstream(req, res, next);
  };
};

module.exports = config;
