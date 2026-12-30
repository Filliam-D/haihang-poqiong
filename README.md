# 海航破穹 · 项目展示站

「海航破穹」是面向商品期权波动率曲面的市场风险监测与预警工作台（第五届中国研究生金融科技创新大赛参赛项目）。本仓库是它的**公开展示原型**：工作台页面与真实系统一模一样，但完全在浏览器内运行，不启动后端、模型或任何数据服务。

- 线上展示：**https://filliam-d.github.io/haihang-poqiong/**
- 原 Cloudflare 镜像：https://haihang-poqiong.pages.dev/

## 展示了什么

| 入口 | 可体验内容 |
| --- | --- |
| `/` | 项目介绍与 SVI 合成曲面 |
| `/overview/` | 工作台总览，SC／AG／AU 品种切换与样例风险指标 |
| `/svi-workbench/` | AU 合成数据导入、预检、运行结果回放与日期切换 |
| `/risk-review/` | 样例风险报告、证据图谱与 Laya 第二意见 |
| `/adaptive-warning/` | LiteFormer + SAC 与固定规则的样例回测对照 |
| `/portfolio-stress/` | 载入合成持仓 CSV，回放组合压力情景 |

另有风险表现、补充案例、尾部风险、历史值守、历史曲面研究、处置记录等页面。全部任务进度、计算结果、回测指标与 Laya 回复均为**样例回放**；可下载的 ZIP 和 CSV 由合成数据构成；工作台中的文件导入只在当前浏览器内处理。

## 它是怎么做到「一模一样」的

`docs/assets/` 是真实工作台（本机安装版 `_internal/frontend/dist`）的构建产物，原样复制。`demo-src/` 提供浏览器内的适配层：拦截前端对 `/api/…` 的请求并返回合成样例，同时把界面上「本地服务 / 运行中」等文案替换为「公开演示 / 样例回放」。因此页面结构、样式与交互和真实系统一致，但没有任何后端依赖。

## 目录

```
docs/                 发布目录（纯静态）。GitHub Pages 从 main 分支的 docs/ 发布
  index.html          展示首页
  <route>/index.html  每条工作台路由的入口页，保证深链接与刷新可用
  404.html            未知路径跳回首页
  .nojekyll           让 Pages 原样发布文件，不经 Jekyll 处理
  assets/ demo/ downloads/   工作台前端资源、浏览器适配层、合成样例文件
demo-src/             适配层源码（demo-api.ts、demo-shell.js、demo-shell.css）
build-workbench.mjs   从本机工作台重新复制前端资源并生成 docs/
deploy-pages.ps1      （可选）把 docs/ 发布到 Cloudflare Pages
```

## 更新工作台前端

本机工作台升级后，在本目录运行：

```bash
node build-workbench.mjs   # 需要 Node.js 24
```

脚本只复制当前启用入口可达的前端资源，并对入口 bundle 做两处带断言的补丁：让 React Router 从运行时读取 `basename`，让 Vite 预加载使用相对路径。这样同一份 `docs/` 既能部署在根路径，也能部署在 GitHub Pages 的 `/<repo>/` 子路径下。提交并推送 `main` 后，GitHub Pages 会自动重新发布（仓库 Settings → Pages 可查看构建状态）。

## 关于数据

演示数据全部为合成样例，不包含真实行情、持仓或用户信息；仓库中不含任何密钥。
