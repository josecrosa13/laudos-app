// ===== Desenho do mapeamento venoso =====
// A imagem base (img/mapa.jpg) tem 1580x1400 e 4 vistas: [Dir. frente] [Dir. costas] [Esq. frente] [Esq. costas]
// Régua do Dr. José: altura em cm ASP (acima da superfície plantar), planta=0 cm, joelho=40 cm, virilha=100 cm
// (abaixo do joelho 40%, acima do joelho 60%).
(function (root) {
  const W = 1580, H = 1400;
  // ---- CALIBRAÇÃO (ajustar aqui se o desenho não bater com o que o médico faria à mão) ----
  const RULER = [ // [cm, y na imagem]
    [0, 1330],
    [40, 800],
    [100, 270],
  ];
  const OFFSET = { D: { front: 0, back: 0 }, E: { front: 785, back: 775 } };
  const BACK_X = 0; // ajuste fino das vistas de costas, se precisar

  // traçados (de cima para baixo), na vista da DIREITA; a esquerda usa o deslocamento
  const GSV = [[240, 265], [255, 330], [260, 420], [252, 520], [245, 620], [238, 700], [232, 770], [205, 830], [188, 900], [185, 990], [192, 1090], [200, 1180], [205, 1260]];
  const SSV = [[555, 710], [572, 790], [578, 880], [572, 980], [574, 1080], [580, 1180], [582, 1250]];
  const sh = (p, dx, dy = 0) => p.map(([x, y]) => [x + dx, y + dy]);
  const VEINS = {
    gsv: { view: 'front', pts: GSV },
    acm: { view: 'front', pts: sh(GSV.filter((p) => p[1] <= 800), 18) },        // acessória medial (coxa)
    gsva: { view: 'front', pts: sh(GSV.filter((p) => p[1] <= 800), -28) },      // safena magna anterior (coxa)
    colat: { view: 'front', pts: sh(GSV, -16) },
    perin: { view: 'front', pts: [[262, 285], [235, 330], [205, 360], [185, 400]] },
    ssv: { view: 'back', pts: SSV },
    perf: { view: 'front', pts: sh(GSV, 20) },                                   // só serve de guia para o marcador
  };

  function yDeCm(cm) {
    const c = Math.max(0, Math.min(100, cm));
    for (let i = 0; i < RULER.length - 1; i++) {
      const [c0, y0] = RULER[i], [c1, y1] = RULER[i + 1];
      if (c <= c1) return y0 + ((c - c0) / (c1 - c0)) * (y1 - y0);
    }
    return RULER[RULER.length - 1][1];
  }

  // ponto do traçado na altura y (interpolando)
  function pontoEmY(pts, y) {
    if (y <= pts[0][1]) return pts[0];
    for (let i = 0; i < pts.length - 1; i++) {
      const [x0, y0] = pts[i], [x1, y1] = pts[i + 1];
      if (y <= y1) { const t = (y - y0) / (y1 - y0 || 1); return [x0 + t * (x1 - x0), y]; }
    }
    return pts[pts.length - 1];
  }
  // trecho do traçado entre duas alturas y (yTop < yBot)
  function trecho(pts, yTop, yBot) {
    yTop = Math.max(yTop, pts[0][1]); yBot = Math.min(yBot, pts[pts.length - 1][1]);
    if (yBot <= yTop) return [];
    const out = [pontoEmY(pts, yTop)];
    pts.forEach((p) => { if (p[1] > yTop && p[1] < yBot) out.push(p); });
    out.push(pontoEmY(pts, yBot));
    return out;
  }

  const COR = { refluxo: '#d90429', competente: '#1565d8', naoVis: '#6b6b6b', troc: '#111' };

  function linha(ctx, pts, dx, cor, larg, tracejado) {
    if (pts.length < 2) return;
    ctx.save();
    ctx.strokeStyle = cor; ctx.lineWidth = larg; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (tracejado) ctx.setLineDash([14, 12]);
    ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x + dx, y) : ctx.moveTo(x + dx, y))); ctx.stroke();
    ctx.restore();
  }
  function triangulo(ctx, x, y, cor) {
    ctx.save(); ctx.fillStyle = cor; ctx.strokeStyle = '#fff'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x, y - 16); ctx.lineTo(x + 15, y + 12); ctx.lineTo(x - 15, y + 12); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
  }
  function ondulada(ctx, x0, y0, x1, y1, dx, cor) {
    ctx.save(); ctx.strokeStyle = cor; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); const n = 8;
    for (let i = 0; i <= n; i++) {
      const t = i / n, x = x0 + (x1 - x0) * t + (i % 2 ? 9 : -9), y = y0 + (y1 - y0) * t;
      i ? ctx.lineTo(x + dx, y) : ctx.moveTo(x + dx, y);
    }
    ctx.stroke(); ctx.restore();
  }

  // desenha os itens de UM lado
  function desenharLado(ctx, lado, itens) {
    itens.forEach((it) => {
      const cor = COR[it.estado] || COR.refluxo;
      if (it.tipo === 'seg' || it.tipo === 'naoVis') {
        const v = VEINS[it.vein] || VEINS.gsv;
        const dx = OFFSET[lado][v.view] + (v.view === 'back' ? BACK_X : 0);
        let yTop, yBot;
        if (it.full || it.de == null) { yTop = v.pts[0][1]; yBot = v.pts[v.pts.length - 1][1]; }
        else { yTop = yDeCm(it.ate); yBot = yDeCm(it.de); }
        const seg = trecho(v.pts, yTop, yBot);
        if (it.tipo === 'naoVis') linha(ctx, seg, dx, COR.naoVis, 6, true);
        else linha(ctx, seg, dx, cor, 8);
      } else if (it.tipo === 'perf') {
        const v = VEINS.perf, dx = OFFSET[lado].front;
        const [x, y] = pontoEmY(v.pts, yDeCm(it.de));
        triangulo(ctx, x + dx, y, COR.refluxo);
      } else if (it.tipo === 'junc') {
        const v = VEINS[it.vein] || VEINS.gsv, dx = OFFSET[lado][v.view];
        const [x, y] = v.pts[0];
        ctx.save(); ctx.fillStyle = cor; ctx.beginPath(); ctx.arc(x + dx, y + 4, 14, 0, 7); ctx.fill(); ctx.restore();
      } else if (it.tipo === 'extra') {
        const dx = OFFSET[lado];
        if (it.extra === 'dermicaLat') ondulada(ctx, 120, 420, 130, 700, dx.front, COR.refluxo);
        if (it.extra === 'reticularPop') ondulada(ctx, 600, 740, 640, 800, dx.back, COR.refluxo);
      }
    });
  }

  let baseImg = null;
  function carregarBase() {
    if (baseImg) return Promise.resolve(baseImg);
    return new Promise((res, rej) => {
      const im = new Image(); im.onload = () => { baseImg = im; res(im); }; im.onerror = rej; im.src = 'img/mapa.jpg';
    });
  }

  // canvas: o elemento; porLado: { D:[itens], E:[itens] }
  async function renderizar(canvas, porLado) {
    const im = await carregarBase();
    canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(im, 0, 0, W, H);
    desenharLado(ctx, 'D', porLado.D || []);
    desenharLado(ctx, 'E', porLado.E || []);
    return canvas;
  }

  root.Figura = { renderizar, yDeCm, W, H, RULER };
})(typeof window !== 'undefined' ? window : globalThis);
