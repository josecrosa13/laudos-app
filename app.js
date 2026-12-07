// ===== Laudos v2 — Dr. José Rosa =====
const $ = (id) => document.getElementById(id);
const LS_KEY = 'laudos_v2';
const PIN_KEY = 'laudos_pin_v2';
const PIN_KEY_V1 = 'laudos_pin_v1';

// ---------- PIN (LGPD) ----------
async function sha256(str) {
  if (window.crypto && crypto.subtle) {
    const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('laudos:' + str));
    return Array.from(new Uint8Array(b)).map((x) => x.toString(16).padStart(2, '0')).join('');
  }
  let h = 0; for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) | 0; return 'w' + h;
}
function hashV1(str) { let h = 0; for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) | 0; return '' + h; }

function initLock() {
  const saved = localStorage.getItem(PIN_KEY);
  const antigo = localStorage.getItem(PIN_KEY_V1); // PIN da versão 1, se existir
  $('lock').classList.remove('hidden');
  const temPin = !!(saved || antigo);
  $('lockmsg').textContent = temPin ? 'Digite seu PIN' : 'Crie um PIN (4 a 8 dígitos)';
  $('pinbtn').textContent = temPin ? 'Entrar' : 'Criar PIN';
  $('pin').focus();
  $('pinbtn').onclick = async () => {
    const v = $('pin').value.trim();
    if (v.length < 4) { $('lockmsg').textContent = 'Mínimo 4 dígitos'; return; }
    if (!temPin) { localStorage.setItem(PIN_KEY, await sha256(v)); return unlock(); }
    if (saved && (await sha256(v)) === saved) return unlock();
    if (!saved && antigo && hashV1(v) === antigo) { localStorage.setItem(PIN_KEY, await sha256(v)); return unlock(); }
    $('lockmsg').textContent = 'PIN incorreto'; $('pin').value = '';
  };
  $('pin').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('pinbtn').click(); });
}
function unlock() { $('lock').classList.add('hidden'); $('app').classList.remove('hidden'); $('pin').value = ''; }

// ---------- estado ----------
function novoLaudo() {
  return {
    id: null, paciente: '', data: new Date().toISOString().slice(0, 10), idade: '',
    raw: { D: '', E: '' }, final: { D: '', E: '' }, rawUsado: { D: null, E: null },
    crossa: { D: { c: '', j: '', p: '' }, E: { c: '', j: '', p: '' } }, obs: '',
  };
}
let cur = novoLaudo();
let ladoAtivo = 'D';

const getAll = () => { try { return JSON.parse(localStorage.getItem(LS_KEY)) || []; } catch (e) { return []; } };
const setAll = (a) => localStorage.setItem(LS_KEY, JSON.stringify(a));

// ---------- navegação ----------
document.querySelectorAll('.tab').forEach((t) => {
  t.onclick = () => {
    document.querySelectorAll('.tab').forEach((x) => x.classList.remove('active'));
    t.classList.add('active');
    $('view-novo').classList.toggle('hidden', t.dataset.view !== 'novo');
    $('view-arquivo').classList.toggle('hidden', t.dataset.view !== 'arquivo');
    if (t.dataset.view === 'arquivo') renderLista();
  };
});

function irPasso(n) {
  [1, 2, 3].forEach((i) => {
    $('step' + i).classList.toggle('hidden', i !== n);
    const li = document.querySelector(`#steps li[data-step="${i}"]`);
    li.classList.toggle('on', i === n); li.classList.toggle('done', i < n);
  });
  window.scrollTo(0, 0);
  if (n === 2) { atualizarDitado(); }
  if (n === 3) { prepararConferencia(); }
}

// ---------- passo 1 ----------
function lerPasso1() {
  cur.paciente = $('f_paciente').value.trim();
  cur.data = $('f_data').value;
  cur.idade = $('f_idade').value.trim();
}
function preencherPasso1() {
  $('f_paciente').value = cur.paciente; $('f_data').value = cur.data; $('f_idade').value = cur.idade;
}
$('go2').onclick = () => {
  lerPasso1();
  if (!cur.paciente) { $('f_paciente').focus(); $('f_paciente').style.borderColor = '#d90429'; return; }
  irPasso(2);
};

// ---------- passo 2: ditado ----------
function escolherLado(l) {
  ladoAtivo = l;
  document.querySelectorAll('#ladoSeg button').forEach((b) => b.classList.toggle('on', b.dataset.lado === l));
  $('ditadoD').classList.toggle('hidden', l !== 'D');
  $('ditadoE').classList.toggle('hidden', l !== 'E');
  $('nextLado').textContent = l === 'D' ? 'Terminei o lado direito' : 'Terminei o lado esquerdo';
  atualizarDitado();
}
document.querySelectorAll('#ladoSeg button').forEach((b) => { b.onclick = () => escolherLado(b.dataset.lado); });

// interpreta os dois campos e agrupa as frases por lado
function interpretarTudo() {
  const rD = Espelho.interpretar($('ditadoD').value, 'D');
  const rE = Espelho.interpretar($('ditadoE').value, 'E');
  const porLado = { D: [], E: [] };
  [...rD.frases, ...rE.frases].forEach((f) => porLado[f.lado].push(f));
  return { rD, rE, porLado };
}
const itensDe = (frases) => frases.flatMap((f) => f.desenho);

function atualizarDitado() {
  cur.raw.D = $('ditadoD').value; cur.raw.E = $('ditadoE').value;
  const { rD, rE, porLado } = interpretarTudo();
  const r = ladoAtivo === 'D' ? rD : rE;

  $('ladoNome').textContent = ladoAtivo === 'D' ? 'direito' : 'esquerdo';
  const av = $('avisos');
  av.classList.toggle('hidden', !r.avisos.length);
  av.innerHTML = r.avisos.map((a) => `<div>${esc(a)}</div>`).join('');

  $('frases').innerHTML = r.frases.map((f) => {
    const tags = f.desenho.map(tagDe).join('');
    const nums = f.frags.map((g) => g.n + (g.vals.length ? ' (' + g.vals.map((v) => String(v).replace('.', ',')).join(', ') + ')' : '')).join(' · ');
    return `<div class="frase${f.incompleta ? ' inc' : ''}"><div class="nums">${f.lado === 'D' ? 'Direito' : 'Esquerdo'} · ${esc(nums)}</div>${tags}${esc(f.texto)}</div>`;
  }).join('');

  Figura.renderizar($('cvLive'), { D: itensDe(porLado.D), E: itensDe(porLado.E) });
}
function tagDe(it) {
  if (it.tipo === 'naoVis') return '<span class="tag naoVis">não visualizada</span>';
  if (it.tipo === 'perf') return '<span class="tag refluxo">perfurante</span>';
  if (it.estado === 'competente') return '<span class="tag competente">competente</span>';
  if (it.estado === 'refluxo') return '<span class="tag refluxo">refluxo</span>';
  return '';
}
function esc(s) { return String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }

let deb = null;
['ditadoD', 'ditadoE'].forEach((id) => $(id).addEventListener('input', () => { clearTimeout(deb); deb = setTimeout(atualizarDitado, 350); }));

$('btnLimpaLado').onclick = () => { $(ladoAtivo === 'D' ? 'ditadoD' : 'ditadoE').value = ''; atualizarDitado(); };

// teclado do espelho
(function montarTeclado() {
  const k = $('teclado');
  k.innerHTML = Object.keys(Espelho.FRAGS).map((n) => `<button data-n="${n}"><b>${n}</b>${esc(Espelho.FRAGS[n].curto)}</button>`).join('');
  k.querySelectorAll('button').forEach((b) => { b.onclick = () => inserir(' ' + b.dataset.n + ' '); });
  document.querySelectorAll('[data-ins]').forEach((b) => { b.onclick = () => inserir(b.dataset.ins); });
})();
function inserir(txt) {
  const ta = $(ladoAtivo === 'D' ? 'ditadoD' : 'ditadoE');
  const a = ta.selectionStart ?? ta.value.length, b = ta.selectionEnd ?? ta.value.length;
  ta.value = ta.value.slice(0, a) + txt + ta.value.slice(b);
  ta.selectionStart = ta.selectionEnd = a + txt.length;
  atualizarDitado();
}

$('back1').onclick = () => { irPasso(1); };
$('nextLado').onclick = () => {
  if (ladoAtivo === 'D') { escolherLado('E'); window.scrollTo(0, 0); } else irPasso(3);
};

// microfone do app (Web Speech) — no iPhone o mais seguro é o microfone do teclado
let rec = null, gravando = false;
$('btnMic').onclick = () => {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) { $('micstatus').textContent = 'Este aparelho não libera o microfone do app. Use o microfone do teclado do iPhone.'; return; }
  if (gravando) { rec.stop(); return; }
  rec = new SR(); rec.lang = 'pt-BR'; rec.continuous = true; rec.interimResults = false;
  rec.onresult = (e) => {
    for (let i = e.resultIndex; i < e.results.length; i++) if (e.results[i].isFinal) inserir(' ' + e.results[i][0].transcript.trim() + ' ');
  };
  rec.onend = () => { gravando = false; $('btnMic').textContent = 'Microfone do app (teste)'; $('micstatus').textContent = ''; };
  rec.onerror = (e) => { $('micstatus').textContent = 'Microfone indisponível (' + e.error + '). Use o microfone do teclado.'; };
  try { rec.start(); gravando = true; $('btnMic').textContent = 'Parar'; $('micstatus').textContent = 'Ouvindo...'; }
  catch (e) { $('micstatus').textContent = 'Não consegui ligar o microfone.'; }
};

// ---------- passo 3: conferir ----------
function prepararConferencia() {
  cur.raw.D = $('ditadoD').value; cur.raw.E = $('ditadoE').value;
  const { porLado } = interpretarTudo();
  ['D', 'E'].forEach((l) => {
    const assinatura = cur.raw.D + '|' + cur.raw.E;
    // só reescreve o texto se o ditado mudou desde a última vez (preserva edições feitas à mão)
    if (cur.rawUsado[l] !== assinatura) {
      cur.final[l] = porLado[l].map((f) => f.texto).join('\n');
      cur.rawUsado[l] = assinatura;
    }
    $('texto' + l).value = cur.final[l];
    $('c' + l).value = cur.crossa[l].c; $('j' + l).value = cur.crossa[l].j; $('p' + l).value = cur.crossa[l].p;
  });
  $('f_obs').value = cur.obs;
  Figura.renderizar($('cvFinal'), { D: itensDe(porLado.D), E: itensDe(porLado.E) });
}
function lerPasso3() {
  ['D', 'E'].forEach((l) => {
    cur.final[l] = $('texto' + l).value;
    cur.crossa[l] = { c: $('c' + l).value.trim(), j: $('j' + l).value.trim(), p: $('p' + l).value.trim() };
  });
  cur.obs = $('f_obs').value;
}
$('back2').onclick = () => { lerPasso3(); irPasso(2); };

function salvar() {
  lerPasso1(); lerPasso3();
  const all = getAll();
  if (!cur.id) cur.id = Date.now() + '';
  cur.atualizadoEm = new Date().toISOString();
  const i = all.findIndex((x) => x.id === cur.id);
  if (i >= 0) all[i] = cur; else all.unshift(cur);
  setAll(all);
}
$('btnSalvar').onclick = () => { salvar(); $('pdfstatus').textContent = 'Salvo no arquivo.'; };

async function baixarOuCompartilhar(blob, nome) {
  const file = new File([blob], nome, { type: 'application/pdf' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: nome }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = nome; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => window.open(url, '_blank'), 300);
}

async function gerarPdfDe(laudo) {
  const ra = Espelho.interpretar(laudo.raw.D, 'D'), rb = Espelho.interpretar(laudo.raw.E, 'E');
  const porLado = { D: [], E: [] };
  [...ra.frases, ...rb.frases].forEach((f) => porLado[f.lado].push(f));
  const cv = document.createElement('canvas');
  await Figura.renderizar(cv, { D: itensDe(porLado.D), E: itensDe(porLado.E) });
  const blob = await PDFLaudo.gerar(laudo, cv);
  const nome = 'Mapeamento - ' + (laudo.paciente || 'paciente').replace(/[\\/:*?"<>|]/g, '') + ' - ' + (laudo.data || '') + '.pdf';
  await baixarOuCompartilhar(blob, nome);
}
$('btnPdf').onclick = async () => {
  lerPasso1(); lerPasso3(); salvar();
  $('pdfstatus').textContent = 'Gerando o PDF...';
  try { await gerarPdfDe(cur); $('pdfstatus').textContent = 'PDF pronto. Laudo salvo no arquivo.'; }
  catch (e) { $('pdfstatus').textContent = 'Não consegui gerar o PDF: ' + e.message; }
};

// ---------- arquivo ----------
function renderLista() {
  const q = $('busca').value.trim().toLowerCase();
  const all = getAll().filter((x) => !q || (x.paciente || '').toLowerCase().includes(q));
  $('vazio').classList.toggle('hidden', all.length > 0);
  $('lista').innerHTML = all.map((x) => `
    <div class="item" data-id="${x.id}">
      <div class="nome">${esc(x.paciente || 'Sem nome')}</div>
      <div class="meta">${esc((x.data || '').split('-').reverse().join('/'))}</div>
      <div class="acoes">
        <button class="btn small" data-a="abrir">Abrir</button>
        <button class="btn small primary" data-a="pdf">PDF</button>
        <button class="btn small text" data-a="del">Excluir</button>
      </div>
    </div>`).join('');
  $('lista').querySelectorAll('.item').forEach((el) => {
    const id = el.dataset.id;
    el.querySelectorAll('button').forEach((b) => {
      b.onclick = async () => {
        const l = getAll().find((x) => x.id === id); if (!l) return;
        if (b.dataset.a === 'abrir') {
          cur = Object.assign(novoLaudo(), l);
          document.querySelector('.tab[data-view="novo"]').click();
          preencherPasso1(); $('ditadoD').value = cur.raw.D; $('ditadoE').value = cur.raw.E; escolherLado('D'); irPasso(3);
        } else if (b.dataset.a === 'pdf') { await gerarPdfDe(l); }
        else if (b.dataset.a === 'del') {
          if (confirm('Excluir o laudo de ' + (l.paciente || 'sem nome') + '? Não dá para desfazer.')) { setAll(getAll().filter((x) => x.id !== id)); renderLista(); }
        }
      };
    });
  });
}
$('busca').addEventListener('input', renderLista);

// ---------- início ----------
preencherPasso1();
initLock();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
