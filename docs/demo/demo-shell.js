import { portfolioSampleName, portfolioSampleUrl, prototypeRequest, seedDemoBatch, sviResult } from './demo-api.js';

// The same build is served from "/" (Cloudflare Pages) and "/<repo>/" (GitHub
// Pages). The shell's <base href> carries the mount point; the workbench's
// router reads it from this global before the bundle loads. `route` is the
// location with the mount point and trailing slash removed, e.g. "/overview".
const basePath = new URL(document.baseURI).pathname.replace(/\/+$/, '');
const route = (location.pathname.slice(basePath.length) || '/').replace(/\/+$/, '') || '/';
globalThis.__hpqRouterBase = basePath || '/';

const siteFetch = globalThis.fetch.bind(globalThis);
const json = (body, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
});

function exportReport(report, format) {
  const pretty = JSON.stringify(report, null, 2);
  if (format === 'json') return new Response(pretty, { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
  if (format === 'markdown') {
    return new Response('# 海航破穹 · 合成风险报告\n\n' + report.status_summary + '\n\n```json\n' + pretty + '\n```\n', {
      headers: { 'Content-Type': 'text/markdown; charset=utf-8' },
    });
  }
  const escaped = pretty.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
  return new Response('<!doctype html><meta charset="utf-8"><title>海航破穹 · 合成风险报告</title><h1>海航破穹 · 合成风险报告</h1><pre>' + escaped + '</pre>', {
    headers: { 'Content-Type': 'text/html; charset=utf-8' },
  });
}

globalThis.fetch = async (input, init) => {
  const url = new URL(input instanceof Request ? input.url : input, location.origin);
  if (url.origin !== location.origin || (!url.pathname.startsWith('/api/') && !url.pathname.startsWith('/au/warnings/'))) {
    return siteFetch(input, init);
  }
  const request = new Request(input instanceof Request ? input : url, init);
  const hasBody = request.body !== null;
  const isJson = request.headers.get('Content-Type')?.includes('application/json');
  const body = hasBody ? (isJson ? await request.text() : await request.blob()) : null;
  try {
    const data = await prototypeRequest(url.href, { method: request.method, signal: request.signal, body });
    if (url.pathname === '/api/v3/risk-reports/export') {
      const { export_format: format } = JSON.parse(body ?? '{}');
      return exportReport(data, format);
    }
    return json(data);
  } catch (error) {
    if (error?.name === 'AbortError') throw error;
    return json({ detail: error?.message ?? '演示操作失败。' }, Number.isInteger(error?.status) ? error.status : 500);
  }
};

function text(selector, value) {
  const element = document.querySelector(selector);
  if (element && element.textContent !== value && element.childNodes.length === 1 && element.firstChild.nodeType === Node.TEXT_NODE) {
    element.firstChild.nodeValue = value;
  }
}

function changeCopy(selector, replacements) {
  for (const element of document.querySelectorAll(selector)) {
    for (const node of element.childNodes) {
      if (node.nodeType === Node.TEXT_NODE && replacements.has(node.nodeValue)) {
        node.nodeValue = replacements.get(node.nodeValue);
      }
    }
  }
}

const overviewCopy = new Map([
  ['本总览里的指标、风险窗口和近期事件来自项目历史评估；SVI 算法结果在独立批次中计算和查看。', '本总览用合成样例展示指标、风险窗口和近期事件。SVI 工作台可单独回放两个样例日期的算法结果。'],
  ['历史数据与冻结策略', '合成数据与策略回放'],
  ['基于项目历史数据，逐时展示风险状态、预警触发和策略动作，不与 SVI 九月导入批次合并。', '用合成记录展示风险状态、预警触发和策略动作。'],
  ['冻结报告记录 SAC 累计奖励由 -28.25 提升至 5.87，标注相对提升 120.78%；按评价口径展示指标。', '查看合成数据中的覆盖率、命中率和平均预警提前量。'],
  ['CVaR 对照按项目历史评价设定，展示首次预警后永久减半仓位；相对满敞口下降约 50%，相对固定规则的增量为 0，不能据此单独归因 SAC 择时价值。', 'CVaR 页面用合成数值对照满敞口与预警后减半仓位的尾部风险。'],
  ['用 2026 年 9 月原始批次演示曲面分析全流程', '用两个合成样例日期演示曲面分析流程'],
  ['在项目历史数据上回测告警响应与策略动作', '回放合成记录中的预警与策略动作'],
  ['AI 助手只在提交问题后调用；远程模型由用户逐次授权。', '演示助手根据问题返回样例回答。'],
]);
const portfolioCopy = new Map([
  ['上传本地 CSV 或 XLSX，使用服务端同日结算行情开展压力分析。', '选择合成持仓 CSV，回放压力情景、风险摘要和 Greeks。'],
  ['上传文件在内存中读取，不写入前端存储；分析结果按短时会话保存用于问答。', '样例文件仅在浏览器内读取，展示预设的压力分析结果。'],
  ['该工具使用本地冻结持仓与同日结算行情，计算组合风险摘要、情景压力与 Greeks。分析结果仅对应本次上传，不会修改正式风险决策。', '合成样例包含 4 条期权和 2 条期货持仓，可查看对应的组合压力结果。'],
]);
const sviCopy = new Map([
  ['解压演示包后，按文件名前缀与卡片编号对应：01 期权行情 → 02 标的期货 → 03 SVI 参数 → 04 逐日持仓。持仓文件可多选；系统会核对原始表头与工作表。', '首个批次已预装 4 类合成 CSV。新建批次后，可解压样例包并按卡片编号重新导入。'],
  ['沿用 SVI 独立工作台的参数重建与价格/密度诊断管线；默认不调用远程模型，也不生成交易指令。', '启动后会回放两日曲面与分级预警。配置输入用于交互展示，回放结果为预设样例。'],
]);
const riskReviewCopy = new Map([
  ['观察值、历史参照及规则判断来自服务端报告。', '本报告展示预设样例中的观察值、参照值和规则判断。'],
]);
const remoteCopy = new Map([
  ['允许本次请求调用远程模型', '远程模型调用未启用'],
  ['当前仅使用本地项目知识与冻结风险证据，不会发送远程请求。', '回答来自合成案例和预设说明。'],
  ['本地历史回放', '合成样例回放'],
  ['风险算法在本地 Python 服务端运行；前端负责导入交互与结果展示。', '公开演示在浏览器内回放合成样例。'],
]);
const sampleNames = ['01_AU期权行情_演示样例.csv', '02_AU标的期货行情_演示样例.csv', '03_AU_SVI参数快照_演示样例.csv', '04_AU做市持仓_演示样例.csv'];

async function selectPortfolioSample(button, input, status) {
  button.disabled = true;
  try {
    const response = await siteFetch(portfolioSampleUrl);
    if (!response.ok) throw new Error('样例读取失败');
    const data = new DataTransfer();
    data.items.add(new File([await response.blob()], portfolioSampleName, { type: 'text/csv' }));
    input.files = data.files;
    input.dispatchEvent(new Event('change', { bubbles: true }));
    status.textContent = '已选择合成持仓，可以开始压力分析回放。';
  } catch {
    status.textContent = '样例未能自动载入。请下载样例后手动选择文件。';
  } finally {
    button.disabled = false;
  }
}

function addPortfolioControls() {
  const zone = document.querySelector('.upload-zone');
  const file = zone?.querySelector('input[type=file]');
  if (!file || zone.parentElement.querySelector('[data-demo-portfolio-controls]')) return;
  const controls = document.createElement('div');
  controls.dataset.demoPortfolioControls = '';
  controls.className = 'demo-portfolio-controls';
  const button = document.createElement('button');
  button.className = 'button button-secondary';
  button.type = 'button';
  button.textContent = '选择演示样例';
  const download = document.createElement('a');
  download.className = 'button button-secondary';
  download.href = portfolioSampleUrl;
  download.download = portfolioSampleName;
  download.textContent = '下载样例 CSV';
  const status = document.createElement('span');
  status.setAttribute('role', 'status');
  status.textContent = '合成样例会在浏览器内返回预设的压力结果。';
  button.addEventListener('click', () => void selectPortfolioSample(button, file, status));
  controls.append(button, download, status);
  zone.after(controls);
}

function addDemoLabels() {
  text('.offline-status strong', '公开演示');
  text('.offline-status small', '合成数据 · 样例回放');
  text('.offline-status .status-live', 'DEMO');
  const topbar = document.querySelector('.topbar-left');
  if (topbar && !topbar.querySelector('.demo-site-label')) {
    const label = document.createElement('a');
    label.className = 'demo-site-label';
    label.href = basePath + '/';
    label.title = '返回项目介绍';
    label.setAttribute('aria-label', '合成样例演示，返回项目介绍');
    label.textContent = '演示';
    topbar.append(label);
  }
  if (route === '/overview') {
    changeCopy('.notice-blue span, .home-health strong, .competition-track-card p, .competition-evidence-note span, .workflow-list small, .assistant-hint span', overviewCopy);
  }
  const strip = document.querySelector('.svi-context-strip');
  if (strip && route === '/svi-workbench') {
    const mode = [...strip.querySelectorAll('span')].find(span => span.textContent === '本地导入与计算');
    if (mode) mode.textContent = '合成输入 · 预设结果回放';
    changeCopy('.svi-workbench .panel-heading p', sviCopy);
    [...document.querySelectorAll('.svi-required-roles .svi-role-example')].forEach((element, index) => {
      const name = sampleNames[index];
      if (name && element.childNodes.length === 2 && element.lastChild.nodeType === Node.TEXT_NODE) {
        element.lastChild.nodeValue = name;
      }
    });
  }
  if (route === '/portfolio-stress') {
    changeCopy('.page-heading p, .page-viewport .notice-blue, .page-viewport .body-copy', portfolioCopy);
    addPortfolioControls();
  }
  if (route === '/risk-review') changeCopy('.panel-heading p', riskReviewCopy);
  changeCopy('.assistant-panel .check-row, .assistant-panel p, .settings-grid strong, .app-footer, .app-footer span', remoteCopy);
  const remote = document.querySelector('.assistant-panel .check-row input[type=checkbox]');
  if (remote) remote.disabled = true;
}

document.addEventListener('click', event => {
  const link = event.target.closest?.('a[href^="/api/svi/jobs/"][href$="/download"]');
  if (!link) return;
  event.preventDefault();
  const jobId = new URL(link.href).pathname.split('/')[4];
  const result = sviResult(jobId);
  const blob = new Blob([JSON.stringify(result, null, 2)], { type: 'application/json' });
  const dataUrl = URL.createObjectURL(blob);
  const download = document.createElement('a');
  download.href = dataUrl;
  download.download = jobId + '.json';
  download.click();
  setTimeout(() => URL.revokeObjectURL(dataUrl), 1000);
}, true);

if (['/workbench', '/workbench.html'].includes(route)) {
  history.replaceState(history.state, '', basePath + '/overview' + location.search + location.hash);
}

seedDemoBatch();
const root = document.getElementById('root');
new MutationObserver(addDemoLabels).observe(root, { childList: true, subtree: true });
const entry = document.getElementById('demo-workbench-entry').dataset.workbenchEntry;
await import(new URL(entry, document.baseURI).href);
