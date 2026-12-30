const canvas = document.getElementById('surface-plot');
const context = canvas.getContext('2d');

// Synthetic SVI total variance parameters, smoothly varying with maturity.
function impliedVolatility(logMoneyness, years) {
  const offset = logMoneyness + 0.025;
  const level = 0.040 + 0.029 * years;
  const slope = 0.36 - 0.15 * years;
  const skew = -0.23;
  const curvature = 0.11 + 0.025 * years;
  const totalVariance = years * (level + slope * (skew * offset + Math.hypot(offset, curvature)));
  return Math.sqrt(totalVariance / years);
}

function renderSurface() {
  const { width, height } = canvas.getBoundingClientRect();
  if (!width || !height || !context) return;
  const density = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(width * density);
  canvas.height = Math.round(height * density);
  context.setTransform(density, 0, 0, density, 0, 0);

  const project = (strikePosition, maturityPosition, volatilityHeight) => [
    width * (0.205 + 0.72 * strikePosition - 0.145 * maturityPosition),
    height * (0.75 + 0.13 * strikePosition - 0.25 * maturityPosition - volatilityHeight * 1.48),
  ];
  const point = (strikePosition, maturityPosition) => project(
    strikePosition,
    maturityPosition,
    impliedVolatility(-0.36 + 0.72 * strikePosition, 0.10 + 0.78 * maturityPosition) - 0.19,
  );

  function trace(points, stroke, lineWidth = 1) {
    context.beginPath();
    context.moveTo(...points[0]);
    for (const coordinate of points.slice(1)) context.lineTo(...coordinate);
    context.strokeStyle = stroke;
    context.lineWidth = lineWidth;
    context.stroke();
  }

  for (let step = 0; step <= 8; step += 1) {
    const position = step / 8;
    trace([project(position, 0, 0), project(position, 1, 0)], '#9cbed731');
    trace([project(0, position, 0), project(1, position, 0)], '#9cbed731');
  }
  trace([project(0, 1, 0), project(0, 1, 0.25)], '#b2d4e487');
  trace([project(0, 1, 0), project(0, 0, 0), project(1, 0, 0)], '#b2d4e487');

  const stops = 28;
  const strikes = Array.from({ length: stops + 1 }, (_, step) => step / stops);
  for (let step = 12; step >= 1; step -= 1) {
    const back = step / 12;
    const front = (step - 1) / 12;
    const polygon = [...strikes.map(strike => point(strike, back)), ...strikes.slice().reverse().map(strike => point(strike, front))];
    context.beginPath();
    context.moveTo(...polygon[0]);
    for (const coordinate of polygon.slice(1)) context.lineTo(...coordinate);
    context.closePath();
    context.fillStyle = 'rgba(44, 175, 182, .13)';
    context.fill();
  }
  for (let step = 0; step <= 14; step += 1) {
    const strike = step / 14;
    trace(strikes.map(maturity => point(strike, maturity)), 'rgba(112, 204, 230, .53)');
  }
  for (let step = 12; step >= 0; step -= 1) {
    const maturity = step / 12;
    trace(strikes.map(strike => point(strike, maturity)), step === 0 ? '#8bece1' : 'rgba(81, 218, 204, .7)', step === 0 ? 1.5 : 1);
  }

  context.font = '10px system-ui, sans-serif';
  context.fillStyle = '#a9cfda';
  context.textAlign = 'center';
  for (const [position, label] of [[0, '−0.36'], [0.5, '0.00'], [1, '+0.36']]) {
    const [x, y] = project(position, 0, 0);
    context.fillText(label, x, y + 16);
  }
  if (width > 315) {
    context.textAlign = 'left';
    for (const [level, label] of [[0.04, '23%'], [0.12, '31%'], [0.2, '39%']]) {
      const [x, y] = project(0, 1, level);
      context.fillText(label, Math.max(1, x - 24), y + 3);
    }
  }
  if (width > 460) {
    context.textAlign = 'right';
    for (const [maturity, label] of [[0.05, '1 个月'], [0.88, '10 个月']]) {
      const [x, y] = project(0, maturity, 0);
      context.fillText(label, Math.max(50, x - 6), y + 10);
    }
  }
}

new ResizeObserver(renderSurface).observe(canvas);
renderSurface();
