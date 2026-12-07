// ===== Espelho de Varizes + interpretador do ditado =====
// O médico fala o NÚMERO da frase do espelho (1 a 25). Frases com lacuna ("___")
// pegam os números ditados logo depois. Exemplo: "1 13 21 50 22 30 25"
//   -> "veia safena magna refluxo 50 cm ASP apresenta refluxo 30 cm ASP transfere refluxo no segmento visualizado."
(function (root) {
  // t: texto da frase. {0},{1}: valores numéricos. {t}: texto livre. nums = quantas lacunas numéricas.
  const FRAGS = {
    1: { t: 'veia safena magna', vein: 'gsv', curto: 'safena magna' },
    2: { t: 'veia safena parva', vein: 'ssv', curto: 'safena parva' },
    3: { t: 'veia perfurante', vein: 'perf', curto: 'perfurante' },
    4: { t: 'veia colateral', vein: 'colat', curto: 'colateral' },
    5: { t: 'veia safena magna acessória medial', vein: 'acm', curto: 'safena acessória medial' },
    6: { t: 'veia safena magna anterior', vein: 'gsva', curto: 'safena magna anterior' },
    7: { t: 'veia perineal', vein: 'perin', curto: 'perineal' },
    8: { t: 'abaixo da região inguinal', curto: 'abaixo da região inguinal' },
    9: { t: 'não é visualizada dentro do compartimento safênico de {0} a {1} ASP', nums: 2, naoVis: true, curto: 'não visualizada de __ a __' },
    10: { t: 'região anterior do joelho', curto: 'região anterior do joelho' },
    11: { t: 'presença de veias com refluxo com diâmetro menores que 3mm localizada em região lateral da coxa', extra: 'dermicaLat', curto: 'veias < 3mm lateral coxa' },
    12: { t: 'válvulas competentes', estado: 'competente', curto: 'válvulas competentes' },
    13: { t: 'refluxo', estado: 'refluxo', curto: 'refluxo' },
    14: { t: 'veia reticular de oco-poplíteo', extra: 'reticularPop', curto: 'reticular oco-poplíteo' },
    15: { t: 'extensão cranial', curto: 'extensão cranial' },
    16: { t: 'em todo seu trajeto', full: true, curto: 'em todo seu trajeto' },
    17: { t: 'A {0} cm ASP recebe refluxo de veia varicosa proveniente de veia perfurante localizada à {1} cm ASP em região anterior do joelho', nums: 2, perfIdx: 1, curto: 'A __ cm recebe refluxo de perfurante à __ cm' },
    18: { t: 'A {0} cm abaixo da região inguinal quando recebe refluxo de vv proveniente da região perineal', nums: 1, curto: 'A __ cm abaixo da inguinal (perineal)' },
    19: { t: 'veia perfurante localizada à {0} cm ASP em região anterior do joelho dá origem a veia varicosa da região {t}', nums: 1, txt: true, perfIdx: 0, curto: 'perfurante à __ cm origina varicosa da região __' },
    20: { t: 'veia dérmica menor que 3mm localizada em região lateral da coxa e perna apresentando refluxo', extra: 'dermicaLat', curto: 'dérmica < 3mm lateral' },
    21: { t: '{0} cm ASP apresenta refluxo', nums: 1, curto: '__ cm ASP apresenta refluxo' },
    22: { t: '{0} cm ASP transfere refluxo', nums: 1, curto: '__ cm ASP transfere refluxo' },
    23: { t: 'junção safeno-femoral', junc: 'sfj', curto: 'junção safeno-femoral' },
    24: { t: 'junção safeno-poplítea', junc: 'spj', curto: 'junção safeno-poplítea' },
    25: { t: 'no segmento visualizado', curto: 'no segmento visualizado' },
  };

  // ---------- números por extenso (pt-BR) ----------
  const UNITS = { zero: 0, um: 1, uma: 1, dois: 2, duas: 2, tres: 3, quatro: 4, cinco: 5, seis: 6, sete: 7, oito: 8, nove: 9,
    dez: 10, onze: 11, doze: 12, treze: 13, catorze: 14, quatorze: 14, quinze: 15, dezesseis: 16, dezeseis: 16,
    dezessete: 17, dezesete: 17, dezoito: 18, dezenove: 19, dezanove: 19 };
  const TENS = { vinte: 20, trinta: 30, quarenta: 40, cinquenta: 50, sessenta: 60, setenta: 70, oitenta: 80, noventa: 90 };
  const HUND = { cem: 100, cento: 100, duzentos: 200, trezentos: 300 };

  function norm(s) {
    return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  }

  // lê um número a partir do token i; devolve [valor, próximoIndice] ou null
  function lerNumero(tk, i) {
    const w = tk[i];
    if (/^\d+(#\d+)?$/.test(w)) return [parseFloat(w.replace('#', '.')), i + 1];
    if (w in HUND) {
      let v = HUND[w], j = i + 1;
      if (tk[j] === 'e' && j + 1 < tk.length) {
        const r = lerNumero(tk, j + 1);
        if (r && r[0] < 100) { v += r[0]; j = r[1]; }
      }
      return [v, j];
    }
    if (w in TENS) {
      let v = TENS[w], j = i + 1;
      if (tk[j] === 'e' && tk[j + 1] in UNITS && UNITS[tk[j + 1]] >= 1 && UNITS[tk[j + 1]] <= 9) { v += UNITS[tk[j + 1]]; j += 2; }
      return [v, j];
    }
    if (w in UNITS) return [UNITS[w], i + 1];
    return null;
  }

  // ---------- quebra o texto ditado em frases ----------
  function tokenizar(texto) {
    let s = (texto || '').toLowerCase();                  // mantém acentos (para o texto livre)
    s = s.replace(/(\d)[.,](\d)/g, '$1#$2');           // 12,5 -> 12#5
    s = s.replace(/(\d)([a-zà-ú])/g, '$1 $2').replace(/([a-zà-ú])(\d)/g, '$1 $2');
    s = s.replace(/\n+/g, ' | ');
    s = s.replace(/(ponto final|ponto|nova linha|pr[óo]xim[ao]( frase)?)/g, ' | ');
    s = s.replace(/[.;!?]+/g, ' | ');
    s = s.replace(/[,:()\-\/]+/g, ' ');
    const orig = s.split(/\s+/).filter(Boolean);
    return { orig, tn: orig.map(norm) };
  }

  function ladoDe(w) {
    if (w === 'direito' || w === 'direita') return 'D';
    if (w === 'esquerdo' || w === 'esquerda') return 'E';
    return null;
  }

  // Interpreta o texto ditado de um lado (ou de ambos, se a pessoa falar "lado esquerdo" no meio).
  // ladoInicial: 'D' ou 'E'. Devolve { frases: [...], avisos: [...] }
  function interpretar(texto, ladoInicial) {
    const { orig, tn: tk } = tokenizar(texto || '');
    const frases = [];
    const avisos = [];
    let lado = ladoInicial || 'D';
    let atual = null;
    let pend = null; // fragmento esperando valores

    const fecha = () => {
      if (pend && pend.faltam > 0) avisos.push(`Faltou valor na frase ${pend.frag.n} (${lado === 'D' ? 'direito' : 'esquerdo'}).`);
      if (atual && atual.frags.length) frases.push(finalizar(atual));
      atual = null; pend = null;
    };
    const novo = () => { if (!atual) atual = { lado, frags: [] }; return atual; };

    let i = 0;
    while (i < tk.length) {
      const w = tk[i];
      if (w === '|') { fecha(); i++; continue; }
      const l = ladoDe(w);
      if (l) { fecha(); lado = l; i++; continue; }
      const num = lerNumero(tk, i);
      if (num) {
        const [v, prox] = num;
        if (pend && pend.faltam > 0) {
          pend.frag.vals.push(v); pend.faltam--; i = prox; continue;
        }
        if (Number.isInteger(v) && v >= 1 && v <= 25) {
          const def = FRAGS[v];
          const f = { n: v, vals: [], txt: '' };
          novo().frags.push(f);
          pend = { frag: f, faltam: def.nums || 0 };
        } else {
          avisos.push(`Número solto "${String(v).replace('.', ',')}" sem frase do espelho antes.`);
        }
        i = prox; continue;
      }
      // palavra comum: só importa se a frase pede texto livre (19)
      if (atual && atual.frags.length) {
        const ult = atual.frags[atual.frags.length - 1];
        const def = FRAGS[ult.n];
        if (def.txt && (!pend || pend.faltam === 0)) {
          ult.txt = (ult.txt + ' ' + orig[i]).trim();
        }
      }
      i++;
    }
    fecha();
    return { frases, avisos };
  }

  function fmtNum(v) { return String(v).replace('.', ','); }

  // monta o texto da frase e o que será desenhado
  function finalizar(s) {
    const partes = [];
    const falta = [];
    s.frags.forEach((f) => {
      const def = FRAGS[f.n];
      let t = def.t;
      t = t.replace(/\{(\d)\}/g, (_, k) => (f.vals[k] != null ? fmtNum(f.vals[k]) : '___'));
      t = t.replace('{t}', f.txt || '____');
      if ((def.nums || 0) > f.vals.length) falta.push(f.n);
      partes.push(t);
    });
    let texto = partes.join(' ').replace(/\s+/g, ' ').trim();
    texto = texto.charAt(0).toUpperCase() + texto.slice(1);
    if (!/[.!?]$/.test(texto)) texto += '.';
    s.texto = texto;
    s.incompleta = falta.length > 0;
    s.desenho = derivarDesenho(s);
    return s;
  }

  // ---------- o que vai para o desenho ----------
  // item: { tipo:'seg'|'perf'|'naoVis'|'junc'|'extra', vein, estado, de, ate, full }
  function derivarDesenho(s) {
    const itens = [];
    let vein = null, estado = null, full = false;
    let alturas = [], naoVis = null, perfs = [];
    const extras = [], juncs = [];
    s.frags.forEach((f) => {
      const d = FRAGS[f.n];
      if (d.vein) vein = d.vein;
      if (d.estado) estado = d.estado;
      if (d.full) full = true;
      if (f.n === 21 || f.n === 22) { alturas.push(f.vals[0]); if (!estado) estado = 'refluxo'; }
      if (f.n === 17) { alturas.push(f.vals[0]); if (f.vals[1] != null) perfs.push(f.vals[1]); estado = estado || 'refluxo'; }
      if (f.n === 19 && f.vals[0] != null) perfs.push(f.vals[0]);
      if (d.naoVis && f.vals.length === 2) naoVis = [Math.min(...f.vals), Math.max(...f.vals)];
      if (d.extra) extras.push(d.extra);
      if (d.junc) juncs.push(d.junc);
    });
    alturas = alturas.filter((v) => v != null);
    if (naoVis) itens.push({ tipo: 'naoVis', vein: vein || 'gsv', de: naoVis[0], ate: naoVis[1] });
    perfs.forEach((v) => itens.push({ tipo: 'perf', vein: 'perf', estado: 'refluxo', de: v, ate: v }));
    if (vein === 'perf' && !perfs.length && alturas.length) {
      alturas.forEach((v) => itens.push({ tipo: 'perf', vein: 'perf', estado: estado || 'refluxo', de: v, ate: v }));
    } else if (vein && vein !== 'perf' && estado && !naoVis) {
      if (alturas.length >= 2) {
        itens.push({ tipo: 'seg', vein, estado, de: Math.min(...alturas), ate: Math.max(...alturas) });
      } else if (alturas.length === 1) {
        itens.push({ tipo: 'seg', vein, estado, de: alturas[0] - 1.5, ate: alturas[0] + 1.5, ponto: true });
      } else {
        itens.push({ tipo: 'seg', vein, estado, de: null, ate: null, full: true });
      }
    }
    juncs.forEach((j) => itens.push({ tipo: 'junc', vein: j === 'sfj' ? 'gsv' : 'ssv', estado: estado || 'refluxo', junc: j }));
    extras.forEach((e) => itens.push({ tipo: 'extra', extra: e, estado: 'refluxo' }));
    return itens;
  }

  const API = { FRAGS, interpretar, tokenizar, lerNumero };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.Espelho = API;
})(typeof window !== 'undefined' ? window : globalThis);
