                                   

export const demoDatasetId = 'demo-svi-2026-09';
export const portfolioSampleName = 'AU_组合压力分析_演示样例.csv';
// Resolved against this module so the sample downloads from any mount point.
export const portfolioSampleUrl = new URL('../downloads/' + encodeURIComponent(portfolioSampleName), import.meta.url).href;

const latestTime = '20260930143000';
const reviewTimes = ['20260930143000', '20260929105800', '20260925132500', '20260918104300', '20260909141000', '20260908105500'];
const riskValues = [0.82, 0.74, 0.69, 0.88, 0.77, 0.66];
const levelNames = ['正式预警', '正式预警', '关注', '高级预警', '正式预警', '关注'];
const demoFeedback        = [
  { request_id: 'demo-feedback-01', product: 'sc', timestamp: reviewTimes[1], status: '已核查', operator_role: '风险管理人员', note: '核对期限结构与行情覆盖，记录作为原型示例。', recorded_at_utc: '2026-09-29T08:15:00Z' },
];
const demoCases        = [
  { case_id: 'DEMO-CASE-024', product: 'sc', timestamp: reviewTimes[0], owner_role: '风险管理人员', event_count: 3, graph_sha256: 'prototype-evidence-graph-v1', state: '核查中' },
  { case_id: 'DEMO-CASE-023', product: 'sc', timestamp: reviewTimes[1], owner_role: '做市业务负责人', event_count: 2, graph_sha256: 'prototype-evidence-graph-v1', state: '待复核' },
];
const defaultFiles                                                 = {
  options_au: { file: '01_AU期权行情_演示样例.csv', rows: 12 },
  futures_au: { file: '02_AU标的期货行情_演示样例.csv', rows: 4 },
  params_au: { file: '03_AU_SVI参数快照_演示样例.csv', rows: 4 },
  holdings: { file: '04_AU做市持仓_演示样例.csv', rows: 4 },
};
const demoDatasetFiles                        = {
  [demoDatasetId]: Object.entries(defaultFiles).map(([role, definition]) => ({
    ...definition,
    role,
    stored: 'demo-' + role,
  })),
};
const jobs = new Map                                                           ();
let batchSequence = 1;
let caseSequence = 25;
let jobSequence = 1;

export function seedDemoBatch() {
  if (!Object.hasOwn(demoDatasetFiles, sessionStorage.getItem('gt-svi-dataset') ?? '')) {
    sessionStorage.setItem('gt-svi-dataset', demoDatasetId);
  }
  if (!jobs.has(sessionStorage.getItem('gt-svi-job') ?? '')) sessionStorage.removeItem('gt-svi-job');
}

function makeAlerts(product        )        {
  return reviewTimes.map((timestamp, index) => ({
    timestamp,
    datetime: timestamp,
    trading_day: timestamp.slice(0, 8),
    session_name: index % 2 ? '上午盘' : '下午盘',
    risk_level: index === 3 ? 3 : index === 2 || index === 5 ? 1 : 2,
    risk_level_name: levelNames[index],
    alert_path: ['LITEFORMER_BACKSTOP', 'NORMAL', 'DEEP_RESCUE', 'DEEP_RESCUE_REALERT', 'NORMAL', 'LITEFORMER_BACKSTOP'][index],
    effective_risk_score: riskValues[index],
    effective_formal_threshold: 0.64,
    risk_probability: riskValues[index],
    data_quality: index === 4 ? '需核验' : '正常',
    product,
    lead_minutes: [42, 36, 28, 51, 31, 24][index],
    event_id: 'DEMO-EVENT-' + String(9 - index).padStart(2, '0'),
    event_start: timestamp,
    business_contribution: '为人工核查留出观察窗口',
  }));
}

function makeTimeline(timestamp        , product        )        {
  const day = timestamp.replace(/\D/g, '').slice(0, 8) || latestTime.slice(0, 8);
  return Array.from({ length: 24 }, (_, index) => {
    const minutes = 9 * 60 + index * 15;
    const hour = String(Math.floor(minutes / 60)).padStart(2, '0');
    const minute = String(minutes % 60).padStart(2, '0');
    const score = Math.max(0.18, Math.min(0.93, 0.32 + 0.11 * Math.sin(index * 0.72) + 0.39 * Math.exp(-Math.pow((index - 19) / 3.4, 2))));
    const baseIv = product === 'au' ? 0.275 : product === 'ag' ? 0.31 : 0.294;
    return {
      timestamp: day + hour + minute + '00',
      datetime: day + hour + minute + '00',
      effective_risk_score: Number(score.toFixed(4)),
      effective_formal_threshold: 0.64,
      atm_iv_surface_final: Number((baseIv + 0.012 * Math.sin(index / 4) + 0.027 * Math.exp(-Math.pow((index - 19) / 3.2, 2))).toFixed(4)),
      q95_atm_past20td: baseIv + 0.035,
      convexity_surface_final: Number((0.13 + 0.07 * Math.sin(index / 3) + 0.12 * Math.exp(-Math.pow((index - 19) / 4, 2))).toFixed(4)),
      q95_convex_past20td: 0.26,
      data_quality: index === 9 ? '需核验' : '正常',
      session_name: '日盘',
    };
  });
}

function makeSnapshot(timestamp        , product        ) {
  const alerts = makeAlerts(product);
  const alert = alerts.find(row => row.timestamp === timestamp) ?? alerts[0];
  const atm = product === 'au' ? 0.286 : product === 'ag' ? 0.318 : 0.302;
  const snapshot = {
    ...alert,
    datetime: timestamp,
    trading_day: timestamp.slice(0, 8),
    session_name: '日盘',
    risk_level: alert.risk_level,
    risk_level_name: alert.risk_level_name,
    alert_path: alert.alert_path,
    effective_risk_score: alert.effective_risk_score,
    effective_formal_threshold: 0.64,
    deep_gate_passed: true,
    data_quality: '正常',
    atm_iv_surface_final: atm,
    fixed30_atm_iv: atm - 0.012,
    fixed60_atm_iv: atm + 0.006,
    fixed_term_iv_60_30: 0.018,
    valid_node_ratio: 0.91,
    surface_fit_success_ratio: 0.93,
    surface_fallback_ratio: 0.04,
    iv_rmse: 0.008,
    iv_max_abs_error: 0.024,
    butterfly_g_min: 0.014,
    surface_count: 3,
    fit_status: '拟合通过',
    atm_w_slope: -0.016,
    atm_w_curvature: 0.022,
    gamma_hhi_normalized: 0.31,
    vega_hhi_normalized: 0.27,
  };
  const timeline = makeTimeline(timestamp, product);
  const curve = Array.from({ length: 21 }, (_, index) => {
    const logMoneyness = -0.5 + index * 0.05;
    return { log_moneyness: logMoneyness, iv: atm + 0.11 * Math.pow(logMoneyness + 0.06, 2) + 0.025 * Math.abs(logMoneyness), method: 'SVI 拟合' };
  });
  return { snapshot, timeline, curve, revision: 'prototype-demo-2026-09' };
}

function makeOverview(product        ) {
  const alerts = makeAlerts(product);
  const baseMetrics = product === 'au'
    ? { alerts: 18, covered_events: 7, events: 10, average_lead_minutes: 34.2, precision: 0.50, recall: 0.70, false_alerts: 9, true_alerts: 9, missed_events: 3 }
    : product === 'ag'
      ? { alerts: 39, covered_events: 11, events: 16, average_lead_minutes: 32.6, precision: 0.54, recall: 0.69, false_alerts: 18, true_alerts: 21, missed_events: 5 }
      : { alerts: 56, covered_events: 15, events: 22, average_lead_minutes: 38.5, precision: 0.55, recall: 0.68, false_alerts: 25, true_alerts: 31, missed_events: 7 };
  return {
    product,
    revision: 'prototype-demo-2026-09',
    evaluation_scope: { label: '项目展示样例 · 2026 年 9 月', rows: 2400, start: '20260901090000', end: latestTime },
    metrics: baseMetrics,
    fixed_metrics: { alerts: 48, covered_events: 13, events: baseMetrics.events, average_lead_minutes: 31.4, precision: 0.52, recall: 0.59, false_alerts: 23, true_alerts: 25 },
    latest: makeSnapshot(latestTime, product).snapshot,
    recent_alerts: alerts,
  };
}

function makePolicy(product        )      {
  const overview = makeOverview(product);
  const metrics = overview.metrics;
  const cases = makeAlerts(product).slice(0, 4).map((row, index) => ({
    ...row,
    event_start: reviewTimes[index],
    alert_timestamp: reviewTimes[index],
    lead_minutes: [42, 36, 28, 51][index],
    business_contribution: '样例回放：展示信号、预警路径与风险事件匹配关系。',
  }));
  return {
    historical_only: product === 'au',
    revision: 'prototype-demo-2026-09',
    result: {
      policy_id: 'LITEFORMER-SAC-DEMO-v1',
      adaptive_label: 'LiteFormer + SAC',
      fixed_label: '固定规则',
      research_candidate: product === 'au',
      adaptive_metrics: { ...metrics, all_formal_alerts: metrics.alerts },
      fixed_metrics: { ...overview.fixed_metrics, all_formal_alerts: overview.fixed_metrics?.alerts },
      evaluation_scope: { ...overview.evaluation_scope, label_boundary: '该页面为交互原型，数值为演示样例。', evaluation_is_blind: false, formal_decision_enabled: false },
      published_reference: { start: '20260701090000', end: '20260831150000', metrics: { events: 18, covered_events: 11 } },
    },
    cases,
    folds: [
      { rolling_interval: 'event_fold_1', events: 6, adaptive_policy_precision: 0.56, adaptive_policy_recall: 0.67, adaptive_policy_average_lead_minutes: 35.2, adaptive_policy_false_alerts: 8 },
      { rolling_interval: 'event_fold_2', events: 8, adaptive_policy_precision: 0.53, adaptive_policy_recall: 0.63, adaptive_policy_average_lead_minutes: 39.1, adaptive_policy_false_alerts: 10 },
      { rolling_interval: 'event_fold_3', events: 8, adaptive_policy_precision: 0.57, adaptive_policy_recall: 0.75, adaptive_policy_average_lead_minutes: 41.4, adaptive_policy_false_alerts: 7 },
    ],
    seeds: [
      { seed: 21, precision: 0.55, recall: 0.67, average_lead_minutes: 37.4, false_alerts: 24 },
      { seed: 42, precision: 0.56, recall: 0.68, average_lead_minutes: 38.5, false_alerts: 25 },
      { seed: 84, precision: 0.54, recall: 0.66, average_lead_minutes: 36.9, false_alerts: 26 },
    ],
  };
}

function makeBacktest()      {
  const days = Array.from({ length: 36 }, (_, index) => {
    const date = new Date(Date.UTC(2026, 7, index + 1)).toISOString().slice(0, 10).replaceAll('-', '');
    const baseline = (index - 18) * -0.0012 + 0.009 * Math.sin(index / 3);
    const strategy = baseline * 0.58 + 0.0025 * Math.sin(index / 2);
    return {
      data_complete: 1, trade_date: date,
      cumulative_baseline_long_return: Number(baseline.toFixed(4)),
      cumulative_strategy_long_return: Number(strategy.toFixed(4)),
      cumulative_baseline_short_return: Number((-baseline).toFixed(4)),
      cumulative_strategy_short_return: Number((-strategy).toFixed(4)),
    };
  });
  const windows                      = {};
  for (const duration of ['3', '5', '10']) {
    windows[duration] = {
      adaptive: { long_short_average_cvar_improvement: 0.47, reduced_after_open_sessions: Number(duration) },
      fixed_policy: { long_short_average_cvar_improvement: 0.43, reduced_after_open_sessions: Number(duration) },
      adaptive_vs_fixed: { average: 0.025, lower: -0.041, upper: 0.081 },
      adaptive_vs_fixed_uncertainty: { lower: -0.041, upper: 0.081, probability_positive: 0.71 },
      adaptive_timing_gain_vs_same_average_exposure: { average: 0.052 },
      fixed_timing_gain_vs_same_average_exposure: { average: 0.039 },
      incremental_timing_gain_vs_fixed_percentage_points: 0.013,
    };
  }
  return {
    available: true,
    rows: days,
    cvar: {
      primary: { action_date: '20260818', long: { baseline_cvar95: 0.051, strategy_cvar95: 0.028 }, short: { baseline_cvar95: 0.047, strategy_cvar95: 0.025 } },
      comparators: {
        fixed_policy: { action_date: '20260818', long: { strategy_cvar95: 0.029 }, short: { strategy_cvar95: 0.026 } },
        mechanical_second_day_half: { action_date: '20260819', long: { strategy_cvar95: 0.030 }, short: { strategy_cvar95: 0.027 } },
      },
      timing_sensitivity: { selected_duration_sessions: '5', windows },
      metric_methodology: { tail_observation_mass: 5.4 },
      scope: { scoreable_trading_days: 36, proxy_trading_days: 40, path_coverage: 0.90, evaluation_window: '2026-08-01 至 2026-09-30', product: 'SC' },
      market_data: { source: '原型样例数据', return_basis: '期权链标的价格代理', exposure_rule: '首次正式预警后减半' },
      interpretation: { caution: '此处展示的是静态演示值，不代表实盘账户损益、未来概率或正式回测结论。' },
    },
  };
}

function makeSurface(timestamp        , product        )      {
  const fitRows = ['2609', '2610', '2612'].map((month, index) => ({
    surface: product.toUpperCase() + month,
    label: product.toUpperCase() + month,
    surface_label: product.toUpperCase() + month,
    fit_status: 'fit',
    raw_nodes: 16 - index * 2,
    distinct_strikes: 9 - index,
    iv_rmse: 0.006 + index * 0.001,
    butterfly_g_min: 0.014 + index * 0.003,
    atm_iv_surface: 0.286 + index * 0.009,
  }));
  const fitted_grid = fitRows.flatMap((row, index) => Array.from({ length: 19 }, (_, step) => {
    const logMoneyness = -0.45 + step * 0.05;
    return { surface_label: row.surface_label, log_moneyness: logMoneyness, iv: Number((row.atm_iv_surface + 0.08 * Math.pow(logMoneyness + 0.04, 2) + 0.015 * Math.abs(logMoneyness) + index * 0.002).toFixed(4)) };
  }));
  const market_nodes = fitRows.flatMap(row => Array.from({ length: 9 }, (_, step) => ({
    surface_label: row.surface_label,
    contract: row.surface_label + (step % 2 ? '-C-' : '-P-') + String(520 + step * 20),
    option_type: step % 2 ? '看涨' : '看跌',
    strike: 520 + step * 20,
    log_moneyness: -0.4 + step * 0.1,
    market_iv: Number((row.atm_iv_surface + 0.078 * Math.pow(-0.4 + step * 0.1, 2) + 0.015 * Math.abs(-0.4 + step * 0.1) + (step % 3 - 1) * 0.003).toFixed(4)),
    volume: 18 + step * 7,
    open_interest: 120 + step * 23,
  })));
  const base = makeSnapshot(timestamp, product).snapshot;
  return { ...base, status: 'ready', raw_nodes: 48, valid_nodes: 43, surface_count: 3, valid_node_ratio: 0.896, source_partition_count: 3, skipped_partitions: 0, partial_coverage: false, fit_rows: fitRows, fitted_grid, market_nodes };
}

function makeRiskReport(product        , timestamp        )      {
  const graphHash = 'prototype-evidence-graph-v1';
  return {
    product,
    as_of: timestamp,
    graph_sha256: graphHash,
    decision_source: '冻结策略 · 原型样例',
    status_summary: '样例证据展示：曲面偏斜、期限结构与 Greeks 集中度共同进入人工核查流程。',
    policy_id: 'LITEFORMER-SAC-DEMO-v1',
    risk_level: 2,
    decision_snapshot: { adjusted_probability: 0.78, threshold: 0.64, risk_level: 2, risk_level_name: '正式预警', alert_path: 'LITEFORMER_BACKSTOP' },
    data_confidence: { grade: 'medium', meaning: '报价覆盖与拟合质量达到展示阈值，样例仍需人工核对源行情。' },
    trigger_evidence: [
      { evidence_id: 'E-DEMO-01', title: 'ATM 隐含波动率上行', rule_judgment: '当前值高于近期演示基准，建议复核报价连续性。', observed_value: 0.302, observed_display: '30.2%', reference_value: 0.267, reference_display: '26.7%', source: 'atm_iv_surface_final' },
      { evidence_id: 'E-DEMO-02', title: '期限结构趋陡', rule_judgment: '短长端波动差变化，可能改变期限风险暴露。', observed_value: 0.018, observed_display: '1.8 pp', reference_value: 0.006, reference_display: '0.6 pp', source: 'fixed_term_iv_60_30' },
      { evidence_id: 'E-DEMO-03', title: '风险分越过确认门槛', rule_judgment: '预警分数高于冻结门槛，保留历史路径供复核。', observed_value: 0.78, observed_display: '78%', reference_value: 0.64, reference_display: '64%', source: 'effective_risk_score' },
    ],
    market_making_impacts: [
      { evidence_id: 'I-DEMO-01', title: '报价曲面偏斜可能影响对冲成本', description: '若风险集中在近月合约，做市报价与 Vega 敞口可能同时变化。', observed_display: '示意路径', reference_display: '待持仓核查', source: 'Greeks / SVI' },
      { evidence_id: 'I-DEMO-02', title: '流动性与报价覆盖需并行确认', description: '模型信号不能替代成交、持仓与报价宽度核查。', observed_display: '需要核查', reference_display: '人工流程', source: '数据质量' },
    ],
    verification_checklist: ['核对原始行情来源、报价覆盖与更新时间。', '定位风险贡献较大的到期日和执行价。', '将曲面信号与真实持仓、限额和成交记录对照。', '由授权人员确认后续业务处置。'],
    review_paths: [
      { verification_action_id: 'VA-DEMO-01', market_signal: '核对 ATM 与偏斜变化', pricing_and_greeks_mechanism: '隐波水平变化会影响 Vega 估值；偏斜变化可能改变不同执行价的风险分布。', possible_market_making_impact: '可能抬升近月对冲成本或改变报价宽度。', verification_action: '核对对应期限的有效报价节点与成交活跃度。', relation_semantics: '可能传导，需要业务资料复核。' },
      { verification_action_id: 'VA-DEMO-02', market_signal: '核对 Gamma / Vega 集中区间', pricing_and_greeks_mechanism: '高集中度下，标的价格或隐波的小幅变动会产生不均匀的敏感度变化。', possible_market_making_impact: '可能形成局部敞口或对冲需求。', verification_action: '按合约和期限聚合当前持仓并对照风险限额。', relation_semantics: '解释假设，不代表已观察到实际损益。' },
    ],
  };
}

function layaOpinion(timestamp        )      {
  return {
    evidence_graph_sha256: 'prototype-evidence-graph-v1',
    opinion: {
      status: 'answered',
      model: '合成意见回放',
      question_version: 'prototype-v1',
      summary: '样例第二意见：先核对曲面拟合与报价覆盖，再检查期限集中度和对应持仓；冻结策略结论保持不变。',
      mechanism: { choice: 'surface_shape_convexity', probabilities: { surface_shape_convexity: 0.38, term_structure: 0.29, greek_concentration: 0.21, quote_fit_quality: 0.12 } },
      first_check: { choice: 'verify_surface_shape', probabilities: { verify_surface_shape: 0.42, verify_quote_and_fit: 0.33, verify_greek_concentration: 0.25 } },
      evidence_sufficient_probability: 0.68,
      human_review_probability: 0.94,
      usage: { input_tokens: 0, output_tokens: 0 },
      as_of: timestamp,
    },
  };
}

function portfolioReport()      {
  return {
    report: {
      portfolio_product: 'AU', as_of: '2026-09-30', position_count: 6, option_count: 4, future_count: 2,
      greeks: { delta_equivalent_contracts: 18.4, delta_pnl_per_1pct_underlying: -28400, vega_pnl_per_1vol_point: -17300 },
      context: { currency: 'CNY', margin: 580000, floating_pnl: -12600 },
      data_quality: { status: '合成样本 · 结果回放', warnings: ['压力结果为展示预设，不按上传文件重新定价。'], checks: ['6 条合成样本持仓已匹配。'], matched_positions: 6, input_position_rows: 6, exchange_delta_coverage: 4 },
      worst_scenario: { pnl: -186000, label: '标的下跌 8% · 隐波上升 5 点' },
      factor_scenarios: [
        { label: '标的下跌 8%', pnl: -186000 }, { label: '隐波上升 5 点', pnl: -86500 },
        { label: '期限结构趋陡', pnl: -42800 }, { label: '标的上涨 5%', pnl: 62400 },
      ],
      heatmap: { underlying_moves: [-0.08, -0.04, 0, 0.04, 0.08], volatility_shifts: [-0.05, 0, 0.05], pnl: [[-186000,-152000,-86500],[-122000,-64000,-32000],[-32000,0,21500],[21000,46000,81000],[62400,110000,158000]] },
      greek_attribution: [
        { bucket: 'AU 看涨期权', position_count: 3, delta_pnl_per_1pct: -14200, gamma_pnl_per_1pct: 2600, vega_pnl_per_1vol_point: -9800 },
        { bucket: 'AU 看跌期权', position_count: 1, delta_pnl_per_1pct: -9400, gamma_pnl_per_1pct: 2100, vega_pnl_per_1vol_point: -6400 },
        { bucket: 'AU 期货', position_count: 2, delta_pnl_per_1pct: -4800, gamma_pnl_per_1pct: 0, vega_pnl_per_1vol_point: 0 },
      ],
      findings: ['样例组合在标的下跌与隐波上升的联合冲击下损失最大。', '近月期权承担主要 Vega 敏感度，建议优先核对行情与持仓覆盖。', '压力结果是情景重估值，不代表损失概率或实际账户损益。'],
    },
  };
}

function makeSviDashboard(date        , jobId        ) {
  const dateOffset = date === '2026-09-24' ? -0.016 : 0;
  const atm = 0.286 + dateOffset;
  const curves = ['2026-10', '2026-12'].map((month, index) => ({
    id: month, month, t: [0.025, 0.082, 0.247][index], forward: 568.2 + index * 1.4, rmse: 0.007 + index * 0.002,
    min_g: 0.016 + index * 0.003, grid_pass: true, calendar_pass: true, eligible: index < 2,
    k: Array.from({ length: 31 }, (_, i) => -0.5 + i / 30),
    iv: Array.from({ length: 31 }, (_, i) => atm + index * 0.012 + 0.09 * Math.pow(-0.5 + i / 30 + 0.05, 2) + 0.01 * Math.abs(-0.5 + i / 30)),
  }));
  const alerts = ['2026-09-24', '2026-09-30'].map((day, index) => ({
    date: day,
    level: index ? 2 : 1,
    level_name: index ? '正式预警' : '需要关注',
    status: 'assessed',
    reasons: index ? ['预设案例中，ATM 波动率升高，需复核对应期限的曲线。', '较早日期的样本有限，不计算历史分位数。'] : ['预设案例中，曲面形状平稳，需核对行情覆盖。'],
    ruleset: 'svi-demo-rule-v1',
  }));
  const alert = alerts.find(row => row.date === date) ?? alerts.at(-1) ;
  return {
    job_id: jobId,
    mode: 'synthetic_replay',
    date: alert.date,
    product: 'AU',
    dates: alerts.map(row => row.date),
    summary: { processed_rows: 12, fitted_surfaces: 2, source_files: 4 },
    daily: [{ date: alert.date, coverage: 0.91, unresolved: 2 }],
    curves,
    risk_features: [{ max_fit_rmse: 0.009, atm_iv: atm, term_slope: 0.018, convexity: 0.21, gamma_hhi: 0.31, vega_hhi: 0.27 }],
    alert_timeline: alerts,
    greeks_cross_section: [
      { strike: 520, gamma_exposure: -1240, vega_cash_1volpoint: 18400, delta_cash: -420000, contracts: 14 },
      { strike: 540, gamma_exposure: 2180, vega_cash_1volpoint: 23100, delta_cash: 186000, contracts: 18 },
      { strike: 560, gamma_exposure: 3420, vega_cash_1volpoint: 28600, delta_cash: 74000, contracts: 22 },
      { strike: 580, gamma_exposure: -980, vega_cash_1volpoint: 15700, delta_cash: -126000, contracts: 11 },
      { strike: 600, gamma_exposure: -1460, vega_cash_1volpoint: 11200, delta_cash: -208000, contracts: 9 },
    ],
    warnings: ['当前为浏览器内回放的预设结果。切换日期可对比两个合成样例，调整计算配置不改变预设输出。', '无套利筛查只表示有限网格诊断通过，不构成完整市场一致性证明。'],
  };
}

function sviSnapshot(dataset        )      {
  if (!Object.hasOwn(demoDatasetFiles, dataset)) fail('演示批次已结束，请重新打开页面或新建导入批次。', 404);
  const files = demoDatasetFiles[dataset];
  const complete = Object.keys(defaultFiles).every(role => files.some(file => file.role === role));
  return {
    dataset,
    files,
    preflight: complete ? { file_count: files.length, row_count: files.reduce((sum, file) => sum + Number(file.rows ?? 0), 0), message: '合成样例已就绪，可以运行结果回放。' } : null,
  };
}

function fail(message        , status = 400)        {
  throw Object.assign(new Error(message), { status });
}

const sviWorkflow = [
  { id: 'clean', title: '字段清洗与日期覆盖', detail: '合成样本的 4 类文件预检' },
  { id: 'fit', title: 'SVI 参数重建与曲面拟合', detail: '回放 2 个期限切片' },
  { id: 'arbitrage', title: '有限网格无套利诊断', detail: '回放蝶式与日历诊断' },
  { id: 'risk', title: 'Greeks 特征与分级预警', detail: '回放两日风险提示' },
];

function sviJobState(id        ) {
  const job = jobs.get(id);
  if (!job) fail('找不到演示任务。', 404);
  const complete = Date.now() - job.started >= 900;
  return {
    id,
    status: complete ? 'complete' : 'running',
    progress: complete ? 100 : 35,
    message: complete ? '样例回放完成，展示预设算法结果。' : '正在准备两日合成样例的预设结果。',
    workflow: sviWorkflow.map((step, index) => ({ ...step, status: complete || index === 0 ? 'completed' : index === 1 ? 'running' : 'pending' })),
  };
}

export function sviResult(id        ) {
  const job = jobs.get(id);
  if (!job) fail('找不到演示任务。', 404);
  return {
    note: '浏览器合成演示。结果为预设回放，计算参数不影响返回数值。',
    input: job.fields,
    dashboard: ['2026-09-24', '2026-09-30'].map(date => makeSviDashboard(date, id)),
  };
}

async function csvSampleFrom(init                         )                  {
  const body = init?.body;
  const raw = typeof body === 'string' ? new Blob([body]) : body instanceof Blob ? body : body instanceof ArrayBuffer ? new Blob([body]) : null;
  if (!raw || raw.size > 32_768) fail('请选择网站附带的合成 CSV 演示样例。');
  return raw.text();
}

export async function prototypeRequest   (request        , init              )             {
  if (init?.signal?.aborted) throw new DOMException('Aborted', 'AbortError');
  const url = new URL(request, window.location.origin);
  const method = (init?.method ?? 'GET').toUpperCase();
  const path = url.pathname;
  const body = typeof init?.body === 'string' ? (() => { try { return JSON.parse(init.body          )       ; } catch { return {}; } })() : {};
  let result         ;

  if (path === '/api/ui/v1/bootstrap') {
    const product = url.searchParams.get('product') ?? 'sc';
    result = { product, revision: 'prototype-demo-2026-09', decision_enabled: false, mode: 'prototype', data_source: 'synthetic' };
  } else if (path === '/api/ui/v1/overview') {
    result = makeOverview(url.searchParams.get('product') ?? 'sc');
  } else if (path.startsWith('/api/ui/v1/snapshot/')) {
    result = makeSnapshot(decodeURIComponent(path.split('/').pop() ?? latestTime), url.searchParams.get('product') ?? 'sc');
  } else if (path === '/api/ui/v1/history') {
    const product = url.searchParams.get('product') ?? 'sc';
    let items = makeAlerts(product);
    const tradingDays = [...new Set(items.map(row => Number(row.trading_day)))];
    const tradingDay = url.searchParams.get('trading_day');
    const status = url.searchParams.get('status');
    if (tradingDay) items = items.filter(row => row.trading_day === tradingDay);
    if (status === 'supplement') items = items.filter(row => /BACKSTOP|RESCUE/.test(String(row.alert_path)));
    if (status === 'normal') items = items.filter(row => Number(row.risk_level) < 2);
    if (status === 'warning') items = items.filter(row => Number(row.risk_level) >= 2);
    const page = Math.max(1, Number(url.searchParams.get('page')) || 1);
    const pageSize = Math.max(1, Math.min(60, Number(url.searchParams.get('page_size')) || 40));
    result = { total: items.length, page, page_size: pageSize, trading_days: tradingDays, items: items.slice((page - 1) * pageSize, page * pageSize) };
  } else if (path === '/api/ui/v1/policy') {
    result = makePolicy(url.searchParams.get('product') ?? 'sc');
  } else if (path === '/api/ui/v1/backtest') {
    result = makeBacktest();
  } else if (path.startsWith('/api/ui/v1/surface/')) {
    result = makeSurface(decodeURIComponent(path.split('/').pop() ?? latestTime), url.searchParams.get('product') ?? 'sc');
  } else if (path === '/api/ui/v1/records') {
    result = { cases: demoCases, feedback: demoFeedback, prototype: true };
  } else if (path === '/api/ui/v1/readiness') {
    result = { status: '仅原型演示', products: ['SC', 'AG', 'AU'] };
  } else if (path === '/api/v3/assistant/capabilities') {
    result = { local_capabilities: ['项目知识样例', '冻结证据解释样例'], remote_ai: false };
  } else if (path === '/api/v3/assistant/backend') {
    result = { available: false, mode: 'prototype', message: '原型站点未配置远程模型。' };
  } else if (path === '/api/v3/assistant/probe' || path === '/api/v1/laya/probe') {
    result = { status: 'disabled', message: '原型站点不连接远程模型。' };
  } else if (path === '/api/v1/laya/status') {
    result = { configured: true, available: true, model: '合成意见回放', mode: 'prototype' };
  } else if (path === '/api/v3/knowledge-graph/neo4j/status') {
    result = { ready: false, mode: 'prototype' };
  } else if (path === '/api/v2/risk-reports' || path === '/api/v3/risk-reports/export') {
    result = makeRiskReport(String(body.product ?? 'sc'), String(body.timestamp ?? latestTime));
  } else if (path === '/api/v1/laya/decision') {
    result = layaOpinion(String(body.timestamp ?? latestTime));
  } else if (path === '/api/v3/knowledge-graph/neo4j/snapshots') {
    result = { snapshot_key: 'DEMO-GRAPH-001', nodes: 8, edges: 12, mode: 'prototype' };
  } else if (path === '/api/v3/assistant/questions') {
    const question = String(body.question ?? '');
    const answer = /质量|覆盖|核查/.test(question)
      ? '原型建议先核对有效报价节点比例、缺失行情和拟合误差，再把高 Gamma / Vega 集中区与持仓逐项对照。当前站点展示的是样例数据，不能据此确认真实市场状态。'
      : '原型样例显示风险分高于演示门槛，且 ATM 波动率与期限结构同时变化。可先复核对应期限的报价覆盖和曲面拟合，再核对真实持仓；最终风险判断与处置仍需人工确认。';
    result = { answer, answer_source: '原型样例回答', remote_ai_called: false, cache_hit: false, citations: [{ citation_id: 'demo-risk-note', title: '项目演示说明', excerpt: '风险分与波动率曲面用于辅助核查，不是收益信号或交易指令。' }], context_id: 'prototype-chat-v1' };
  } else if (path === '/api/v3/assistant/tools/portfolio-stress') {
    const csv = (await csvSampleFrom(init)).trim().split(/\r?\n/);
    if (csv.length !== 7 || !csv[0]?.startsWith('数据来源,业务日期,组合名称,合约代码,') || !csv.slice(1).every(row => row.startsWith('演示样例,2026-09-30,模拟组合,DEMO-AU-'))) {
      fail('本公开演示仅回放网站附带的合成持仓样例，请点击「选择演示样例」。');
    }
    result = portfolioReport();
  } else if (path === '/api/v2/risk-feedback') {
    demoFeedback.unshift({ ...body, recorded_at_utc: new Date().toISOString(), request_id: String(body.request_id ?? 'demo-feedback-' + Date.now()) });
    result = { status: 'saved_in_browser_session', mode: 'prototype' };
  } else if (path === '/api/v3/risk-cases' && method === 'POST') {
    const record = { case_id: 'DEMO-CASE-' + String(caseSequence++).padStart(3, '0'), product: body.product, timestamp: body.timestamp, owner_role: body.owner_role, event_count: 2, graph_sha256: 'prototype-evidence-graph-v1', state: '待分派' };
    demoCases.unshift(record);
    result = record;
  } else if (path.startsWith('/api/v3/risk-cases/') && path.endsWith('/transitions')) {
    const id = path.split('/')[4];
    const item = demoCases.find(row => row.case_id === id);
    if (item) item.state = String(body.target_state ?? item.state);
    result = { case_id: id, state: item?.state ?? body.target_state, mode: 'prototype' };
  } else if (path === '/api/svi/catalog') {
    result = {
      dataset_period: { start: '2026-09-24', end: '2026-09-30' },
      privacy: '浏览器内回放附带的合成样例，文件不会发送到后台。',
      roles: [
        { id: 'options_au', label: 'AU 期权行情', required: true, source_fields: ['trade_date', 'contract_code', 'strike', 'cp', 'impliedvol_exch', 'volume'] },
        { id: 'futures_au', label: 'AU 标的期货行情', required: true, source_fields: ['trade_date', 'futures_code', 'settle', 'close'] },
        { id: 'params_au', label: 'AU SVI 参数快照', required: true, source_fields: ['trade_date', 'expiry_date', 'a', 'b', 'rho', 'm', 'sigma'] },
        { id: 'holdings', label: '做市持仓', required: true, source_fields: ['trade_date', 'contract_code', 'cp', 'net_position'] },
      ],
    };
  } else if (path === '/api/svi/imports/start' && method === 'POST') {
    const dataset = 'demo-svi-batch-' + String(batchSequence++).padStart(2, '0');
    demoDatasetFiles[dataset] = [];
    result = { dataset };
  } else if (path.match(/^\/api\/svi\/imports\/[^/]+\/upload$/) && method === 'POST') {
    const dataset = path.split('/')[4];
    sviSnapshot(dataset);
    const role = url.searchParams.get('role') ?? '';
    const file = url.searchParams.get('name') ?? '';
    const sample = Object.hasOwn(defaultFiles, role) ? defaultFiles[role] : null;
    if (file !== sample?.file) fail('请选择已下载的合成 CSV 样例，文件编号需与左侧卡片一致。');
    const csv = (await csvSampleFrom(init)).trim().split(/\r?\n/);
    const rows = csv.length - 1;
    if (!sample || rows !== sample.rows || !csv[0]?.startsWith('trade_date,') || !csv.slice(1).every(row => /^2026-09-(24|30),/.test(row) && row.includes('DEMO-AU-'))) {
      fail('文件未通过合成样例检查。请解压网站提供的样例包后重试。');
    }
    const stored = dataset + '-' + role;
    const audit = { dataset, role, stored, file, rows, header_status: '通过' };
    demoDatasetFiles[dataset] = demoDatasetFiles[dataset].filter(item => item.role !== role);
    demoDatasetFiles[dataset].push(audit);
    result = audit;
  } else if (path.match(/^\/api\/svi\/imports\/[^/]+\/inspect$/) && method === 'POST') {
    const dataset = path.split('/')[4];
    const snapshot = sviSnapshot(dataset);
    result = snapshot.preflight ?? { file_count: demoDatasetFiles[dataset].length, message: '请补齐 4 类合成样例后运行回放。' };
  } else if (path.match(/^\/api\/svi\/imports\/[^/]+\/remove$/) && method === 'POST') {
    const dataset = path.split('/')[4];
    sviSnapshot(dataset);
    demoDatasetFiles[dataset] = demoDatasetFiles[dataset].filter(file => file.stored !== body.stored);
    result = { removed: body.stored };
  } else if (path.match(/^\/api\/svi\/imports\/[^/]+$/)) {
    result = sviSnapshot(path.split('/')[4]);
  } else if (path === '/api/svi/jobs' && method === 'POST') {
    const dataset = String(body.dataset ?? '');
    if (!sviSnapshot(dataset).preflight) fail('请使用附带样例完成四类输入。');
    const id = 'demo-svi-job-' + String(jobSequence++).padStart(3, '0');
    jobs.set(id, { dataset, started: Date.now(), fields: body });
    result = sviJobState(id);
  } else if (path.match(/^\/api\/svi\/jobs\/[^/]+\/dashboard$/)) {
    const id = path.split('/')[4];
    if (sviJobState(id).status !== 'complete') fail('任务还在回放中。', 409);
    result = makeSviDashboard(url.searchParams.get('date') ?? '2026-09-30', id);
  } else if (path.match(/^\/api\/svi\/jobs\/[^/]+$/)) {
    result = sviJobState(path.split('/')[4]);
  } else if (path.startsWith('/au/warnings/release')) {
    result = { status: 'published', product: 'AU', release_id: 'prototype-au-release', message: '历史研究演示样例。' };
  } else if (path.startsWith('/au/warnings/workbench-candidate')) {
    result = { status: 'candidate', product: 'AU', metrics: makeOverview('au').metrics, message: '独立研究样例，仅供原型演示。' };
  } else {
    fail('公开演示暂未提供此接口。', 404);
  }

  await new Promise      ((resolve, reject) => {
    const timer = window.setTimeout(resolve, 90);
    init?.signal?.addEventListener('abort', () => {
      window.clearTimeout(timer);
      reject(new DOMException('Aborted', 'AbortError'));
    }, { once: true });
  });
  return result     ;
}
