# 🚀 邀请函生成器 — 多平台部署指南

---

## 目录
1. [GitHub Pages](#1-github-pages)
2. [Vercel](#2-vercel)
3. [Netlify](#3-netlify)
4. [Render](#4-render)
5. [Cloudflare Pages](#5-cloudflare-pages)
6. [Railway](#6-railway)
7. [平台对比速查表](#平台对比速查表)

---

## 1. GitHub Pages

### 📂 发布目录：选择 `docs/` 还是 `root`？

| 方式 | 发布目录 | 优点 | 缺点 |
|------|---------|------|------|
| **GitHub Actions (推荐)** | `dist/` (自动上传) | 自动构建，无需提交构建产物 | 首次需配置 Workflow 权限 |
| **docs/ 文件夹** | `docs/` | 手动控制，简单直接 | 每次部署需手动运行 build:gh-pages |

**✅ 推荐：GitHub Actions 方式**（无需提交构建产物到仓库，维护 git 历史干净）

> GitHub Pages 的 "Deploy from a branch" 只有 `/ (root)` 和 `/docs` 两个选项，**不能直接选择 `dist/`**。
> 因此若走分支部署路线，必须用 `docs/` 文件夹。

---

### 方式 A：GitHub Actions（推荐，一键部署）

**步骤：**

1. **Settings → Actions → General → Workflow permissions**
   - 勾选 `Read and write permissions`
   - 勾选 `Allow GitHub Actions to create and approve pull requests`

2. **Settings → Pages → Build and deployment**
   - Source：选择 `GitHub Actions`

3. **Push 代码到 main 分支**
   - 自动触发 `.github/workflows/deploy.yml`
   - 部署完成后 URL 显示在 Settings → Pages 页面

4. **（可选）设置自定义域名**
   - Settings → Pages → Custom domain
   - 输入域名后，将 `vite.config.ts` 中 `VITE_BASE` 改为 `/`

> `.github/workflows/deploy.yml` 已在项目中，无需额外配置。

---

### 方式 B：docs/ 文件夹 + 分支部署

```
npm run build:gh-pages    # 输出到 docs/ 目录
git add docs/
git commit -m "Deploy to GitHub Pages"
git push
```

然后在 **Settings → Pages → Build and deployment**：
- Source：`Deploy from a branch`
- Branch：`main` / `(root)` 或 `/docs`
- 选择：`/docs`

---

## 2. Vercel

### 一键部署步骤

1. 访问 [vercel.com](https://vercel.com) → **New Project**
2. 导入 GitHub 仓库
3. Vercel **自动检测** Vite 项目，无需手动配置
4. Framework Preset 选择 `Vite`（自动识别）
5. 点击 **Deploy**

| 配置项 | 值 |
|--------|---|
| Build Command | `npm run build` |
| Output Directory | `dist` |
| Install Command | `npm install` |

### 自定义域名
- Project Settings → Domains → 添加域名
- 按指引添加 DNS 记录（CNAME 指向 `cname.vercel-dns.com`）

### SPA 路由重写
项目根目录的 `vercel.json` 已配置 SPA rewrite 规则。

---

## 3. Netlify

### 方式 A：Web UI 一键部署

1. 访问 [netlify.com](https://netlify.com) → **Add new site → Import an existing project**
2. 连接 GitHub，选择仓库
3. 默认配置即可（Netlify 读取 `netlify.toml`）
4. 点击 **Deploy site**

### 方式 B：CLI 部署

```bash
npm install -g netlify-cli
netlify login
netlify init          # 选择 "Create & configure a new site"
netlify deploy --prod
```

### 配置文件 (`netlify.toml`)
已在项目根目录，内容：
```toml
[build]
  command = "npm run build"
  publish = "dist"

[[redirects]]
  from = "/*"
  to = "/index.html"
  status = 200
```

---

## 4. Render

### Blueprint 一键部署（推荐）

1. 访问 [render.com](https://render.com) → **New → Blueprint**
2. 连接 GitHub 仓库
3. Render 自动读取 `render.yaml`，创建 Static Site
4. 点击 **Apply**

### 手动创建 Static Site

| 配置项 | 值 |
|--------|---|
| Build Command | `npm install && npm run build` |
| Publish Directory | `dist` |
| Rewrite Rules | `/* → /index.html` |

Render 免费套餐：100GB 带宽/月，自动休眠（首次访问需等待 ~30s 冷启动）。

---

## 5. Cloudflare Pages

1. 访问 [Cloudflare Dashboard](https://dash.cloudflare.com) → **Workers & Pages → Pages**
2. **Connect to Git** → 选择 GitHub 仓库
3. 构建设置：

| 配置项 | 值 |
|--------|---|
| Build command | `npm install && npm run build` |
| Build output directory | `dist` |

4. 点击 **Save and Deploy**

### 自定义域名
- Pages 项目 → Custom domains → 设置域名
- DNS 自动配置（需域名在 Cloudflare 管理）

---

## 6. Railway

1. 访问 [railway.app](https://railway.app) → **New Project → Deploy from GitHub repo**
2. 选择仓库 → Railway 自动检测 Node.js / Vite 项目
3. Settings → 确认构建命令和环境变量：

| 配置项 | 值 |
|--------|---|
| Build Command | `npm install && npm run build` |
| Environment | `VITE_AUTH_PROVIDER=none` |

4. Railway 使用 Nixpacks 处理静态站点，自动配置 SPA 路由

---

## 平台对比速查表

| 平台 | 免费额度 | 配置方式 | SPA 路由 | 自定义域名 | 部署速度 |
|------|---------|---------|---------|-----------|---------|
| **GitHub Pages** | 无限 | Actions / 分支 | `.github/workflows` | ✅ | 快 |
| **Vercel** | 100GB/月 | 自动检测 | `vercel.json` | ✅ | 最快 |
| **Netlify** | 100GB/月 | `netlify.toml` | 自动 | ✅ | 快 |
| **Render** | 100GB/月 | `render.yaml` | 手动配置 | ✅ | 中等 (冷启动) |
| **Cloudflare** | 无限 | Web UI | 自动 | ✅ | 最快 |
| **Railway** | $5 试用金 | 自动检测 | 自动 | ✅ | 快 |

---

## 环境变量说明

| 变量 | 默认值 | 说明 |
|------|--------|------|
| `VITE_AUTH_PROVIDER` | `none` | 认证方式: `none` / `supabase` |
| `VITE_BASE` | `/` | 资源路径前缀 (GitHub Pages 需设为 `/<repo>/`) |
| `VITE_OUT_DIR` | `dist` | 构建输出目录 (GitHub Pages 需设为 `docs`) |
| `REPO_NAME` | `invitation-generator` | GitHub 仓库名 (用于 build:gh-pages) |

---

## 项目文件说明

```
├── .github/workflows/deploy.yml  ← GitHub Pages Actions 自动部署
├── vercel.json                   ← Vercel 配置
├── netlify.toml                  ← Netlify 配置
├── render.yaml                   ← Render Blueprint 配置
├── cloudflare.json               ← Cloudflare Pages 参考配置
├── railway.txt                   ← Railway 部署说明
├── .env.example                  ← 环境变量模板
├── vite.config.ts                ← Vite 多平台构建配置
└── DEPLOY.md                     ← 本文档
```
