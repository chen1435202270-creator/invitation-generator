import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import svgr from "vite-plugin-svgr";
import path from "path";

// ============================================================
//  多平台统一部署配置
// ============================================================
//
//  环境变量:
//    VITE_BASE    — 资源路径前缀 (默认 "/")
//    VITE_OUT_DIR — 构建输出目录 (默认 "dist")
//
//  构建命令示例:
//    npm run build                          →  dist/,  base="/"
//    npm run build:gh-pages                 →  docs/,  base="/<repo>/"
//    VITE_BASE=/my-app/ vite build          →  dist/,  base="/my-app/"
//
//  平台适配:
//    GitHub Pages → VITE_OUT_DIR=docs VITE_BASE=/<repo>/ npm run build
//    Vercel       → npm run build  (自动检测 dist/)
//    Netlify      → npm run build  (自动检测 dist/)
//    Render       → npm run build  (指定 publishDir=dist)
//    Railway      → npm run build  (指定 publishDir=dist)
//    Cloudflare   → npm run build  (指定 publishDir=dist)
// ============================================================

const isGitHubPages = process.env.VITE_OUT_DIR === "docs";
const repoName = process.env.REPO_NAME || "invitation-generator";

export default defineConfig({
  plugins: [
    react(),
    svgr({
      svgrOptions: {
        icon: true,
        exportType: "named",
        namedExport: "ReactComponent",
      },
    }),
  ],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  // base: "/" for custom-domain / root-path deploys (Vercel, Netlify, Render, etc.)
  // base: "/<repo>/" for GitHub Pages project-site deploys
  base: process.env.VITE_BASE || "/",
  build: {
    // GitHub Pages → 输出到 docs/ 目录 (main 分支部署)
    // 其他平台 → 默认 dist/ 目录
    outDir: process.env.VITE_OUT_DIR || "dist",
    assetsDir: "assets",
  },
});
