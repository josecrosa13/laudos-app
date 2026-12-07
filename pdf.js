// ===== Geração do PDF (A4) com jsPDF =====
// Página 1: mapeamento (figura). Página 2: texto do laudo por lado + CROSSA + assinatura.
(function (root) {
  const MEDICO = 'Dr. José de Carvalho Rosa';
  const CRED = 'CRM-RO 1330 · Cirurgião Vascular (RQE 658) · Ultrassonografista Vascular (RQE 659)';
  const CONTATO1 = 'Medical Center · 7º Andar · Sala 701 · Tel.: (69) 3223-5555';
  const CONTATO2 = 'drjoserosa.varizes · www.clinicadrjoserosa.com.br · 98133-8988';
  const PETROL = [23, 56, 60], ORANGE = [217, 102, 42], GRAY = [74, 85, 88];

  function dataBR(iso) {
    if (!iso) return '';
    const [y, m, d] = iso.split('-'); return d && m && y ? `${d}/${m}/${y}` : iso;
  }

  function imgParaDataURL(src) {
    return new Promise((res, rej) => {
      const im = new Image();
      im.onload = () => {
        const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight;
        c.getContext('2d').drawImage(im, 0, 0); res({ url: c.toDataURL('image/jpeg', 0.92), w: c.width, h: c.height });
      };
      im.onerror = rej; im.src = src;
    });
  }

  function rodape(doc) {
    doc.setDrawColor(...ORANGE); doc.setLineWidth(0.5); doc.line(15, 280, 195, 280);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5); doc.setTextColor(...GRAY);
    doc.text(CONTATO1, 105, 285, { align: 'center' });
    doc.text(CONTATO2, 105, 289.5, { align: 'center' });
  }

  function legenda(doc, y) {
    doc.setFontSize(8.5); doc.setTextColor(...GRAY); doc.setFont('helvetica', 'normal');
    const itens = [
      ['rect', [217, 4, 41], 'Válvulas com refluxo'],
      ['rect', [17, 17, 17], 'Segmento venoso trombosado'],
      ['tri', [217, 4, 41], 'Veia perfurante com refluxo'],
      ['rect', [21, 101, 216], 'Válvulas competentes'],
      ['eq', [107, 107, 107], 'Não visualizada'],
    ];
    let x = 15; const gap = 3;
    itens.forEach(([tipo, cor, txt]) => {
      doc.setFillColor(...cor); doc.setDrawColor(...cor);
      if (tipo === 'rect') doc.rect(x, y - 2.2, 4, 2, 'F');
      if (tipo === 'tri') doc.triangle(x + 2, y - 3, x + 4, y, x, y, 'F');
      if (tipo === 'eq') { doc.setLineWidth(0.5); doc.line(x, y - 2.4, x + 4, y - 2.4); doc.line(x, y - 0.8, x + 4, y - 0.8); }
      doc.text(txt, x + 5, y);
      x += 5 + doc.getTextWidth(txt) + gap + 2;
    });
  }

  // laudo: { paciente, data, idade, final:{D,E}, crossa:{D:{c,j,p},E:{...}}, obs }
  // canvasFigura: canvas já desenhado
  async function gerar(laudo, canvasFigura) {
    const { jsPDF } = root.jspdf;
    const doc = new jsPDF({ unit: 'mm', format: 'a4' });
    const logo = await imgParaDataURL('logo.jpg');

    // ----- Página 1: mapeamento -----
    const lw = 56, lh = lw * (logo.h / logo.w);
    doc.addImage(logo.url, 'JPEG', 105 - lw / 2, 12, lw, lh);
    doc.setFont('times', 'italic'); doc.setFontSize(17); doc.setTextColor(...PETROL);
    doc.text('Mapeamento Venoso', 105, 12 + lh + 9, { align: 'center' });
    doc.setFontSize(13); doc.text('Sistema Superficial', 105, 12 + lh + 15, { align: 'center' });

    doc.setFont('helvetica', 'normal'); doc.setFontSize(11); doc.setTextColor(30, 30, 30);
    const yId = 12 + lh + 25;
    doc.setFont('helvetica', 'bold'); doc.text('Paciente:', 15, yId);
    doc.setFont('helvetica', 'normal'); doc.text(laudo.paciente || '', 33, yId);
    doc.setFont('helvetica', 'bold'); doc.text('Data:', 150, yId);
    doc.setFont('helvetica', 'normal'); doc.text(dataBR(laudo.data), 161, yId);

    const figW = 180, figH = figW * (canvasFigura.height / canvasFigura.width);
    const yFig = yId + 5;
    doc.addImage(canvasFigura.toDataURL('image/jpeg', 0.92), 'JPEG', 15, yFig, figW, figH);

    const yLab = yFig + figH + 9;
    doc.setFont('times', 'italic'); doc.setFontSize(18); doc.setTextColor(...PETROL);
    doc.text('Direita', 15 + figW * 0.25, yLab, { align: 'center' });
    doc.text('Esquerda', 15 + figW * 0.75, yLab, { align: 'center' });
    legenda(doc, yLab + 9);
    doc.setFont('helvetica', 'italic'); doc.setFontSize(8); doc.setTextColor(...GRAY);
    doc.text('Esquema meramente ilustrativo para melhor compreensão do texto em anexo, não apresenta-se em escala métrica 1:1', 105, yLab + 15, { align: 'center' });
    rodape(doc);

    // ----- Página 2: texto -----
    doc.addPage();
    let y = 20;
    doc.addImage(logo.url, 'JPEG', 15, 10, 34, 34 * (logo.h / logo.w));
    doc.setFont('times', 'normal'); doc.setFontSize(18); doc.setTextColor(...PETROL);
    doc.text('Laudo do Mapeamento Venoso', 195, 20, { align: 'right' });
    doc.setFont('helvetica', 'normal'); doc.setFontSize(10); doc.setTextColor(...GRAY);
    doc.text('Sistema Superficial · anexo ao esquema', 195, 26, { align: 'right' });
    y = 40;
    doc.setDrawColor(...ORANGE); doc.setLineWidth(0.4); doc.line(15, y, 195, y); y += 8;
    doc.setFontSize(11); doc.setTextColor(30, 30, 30);
    doc.setFont('helvetica', 'bold'); doc.text('Paciente:', 15, y);
    doc.setFont('helvetica', 'normal'); doc.text(laudo.paciente || '', 33, y);
    doc.setFont('helvetica', 'bold'); doc.text('Data:', 150, y);
    doc.setFont('helvetica', 'normal'); doc.text(dataBR(laudo.data), 161, y);
    if (laudo.idade) { y += 6; doc.setFont('helvetica', 'bold'); doc.text('Idade:', 15, y); doc.setFont('helvetica', 'normal'); doc.text(laudo.idade, 28, y); }
    y += 10;

    const secao = (titulo, texto, cr) => {
      doc.setFont('helvetica', 'bold'); doc.setFontSize(12); doc.setTextColor(...PETROL);
      doc.text(titulo, 15, y); y += 6;
      doc.setFont('helvetica', 'normal'); doc.setFontSize(11); doc.setTextColor(30, 30, 30);
      const linhas = doc.splitTextToSize((texto || '').trim() || 'Sem alterações descritas.', 180);
      linhas.forEach((ln) => { if (y > 262) { doc.addPage(); y = 20; } doc.text(ln, 15, y); y += 5.6; });
      y += 2;
      if (cr && (cr.c || cr.j || cr.p)) {
        doc.setFont('helvetica', 'bold'); doc.text('CROSSA:', 15, y);
        doc.setFont('helvetica', 'normal');
        doc.text(`C: ${cr.c || '-'}      J: ${cr.j || '-'}      P: ${cr.p || '-'}`, 36, y); y += 8;
      }
      y += 4;
    };
    secao('Membro inferior direito', laudo.final && laudo.final.D, laudo.crossa && laudo.crossa.D);
    secao('Membro inferior esquerdo', laudo.final && laudo.final.E, laudo.crossa && laudo.crossa.E);
    if (laudo.obs && laudo.obs.trim()) secao('Observações', laudo.obs, null);

    if (y > 240) { doc.addPage(); y = 30; }
    y = Math.max(y + 14, 240);
    doc.setDrawColor(60, 60, 60); doc.setLineWidth(0.3); doc.line(60, y, 150, y);
    doc.setFont('helvetica', 'bold'); doc.setFontSize(11); doc.setTextColor(30, 30, 30);
    doc.text(MEDICO, 105, y + 5.5, { align: 'center' });
    doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5); doc.setTextColor(...GRAY);
    doc.text(CRED, 105, y + 10.5, { align: 'center' });
    rodape(doc);

    return doc.output('blob');
  }

  root.PDFLaudo = { gerar };
})(typeof window !== 'undefined' ? window : globalThis);
