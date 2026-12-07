# Plano — App de Laudos v2 (Mapeamento Venoso)

## Objetivo
O Dr. José fala no iPhone; o app escreve, monta o texto do laudo, desenha o mapeamento e gera o PDF (2 páginas: figura + texto).

## Telas
1. **Trava (PIN)** — protege os dados dos pacientes (LGPD). Aceita o PIN antigo da v1.
2. **Passo 1 – Paciente** — nome, data, idade (opcional).
3. **Passo 2 – Ditar** — alternador Lado direito / Lado esquerdo; campo de ditado; frases reconhecidas (cartões); desenho ao vivo; teclado das 25 frases (opcional).
4. **Passo 3 – Conferir** — figura final, texto de cada lado (editável), CROSSA (C, J, P), observações; Salvar e Gerar PDF.
5. **Arquivo** — busca por nome; abrir, gerar PDF de novo, excluir.

## Fluxo de ditado
`[lado] [nº da frase] [valores]`, "ponto" ou "nova linha" separa frases.
Exemplo: `1 13 21 50 22 30 25` → "Veia safena magna refluxo 50 cm ASP apresenta refluxo 30 cm ASP transfere refluxo no segmento visualizado."
- Números por extenso funcionam ("vinte e um").
- Frase com lacuna pega os números seguintes.
- "lado direito" / "lado esquerdo" trocam o lado.
Régua do desenho: 0 cm = planta, 40 cm = joelho, 100 cm = virilha (interpolação).

## Voz no iPhone
Principal: microfone do teclado do iPhone (grátis). Botão "Microfone do app" = teste (instável no app salvo na tela inicial). Whisper (API paga + servidor) só se o ditado errar muito.

## Ordem de construção
1. [feito] Espelho + interpretador (parser.js), testado.
2. [feito] Figura e régua (figura.js, img/mapa.jpg).
3. [feito] Telas (index.html, styles.css) no design system da clínica.
4. [feito] Lógica (app.js), PDF (pdf.js), offline (sw.js, manifest).
5. [feito] Teste no navegador do computador: ditado → frases → desenho → PDF gerado (sem erros).
6. [falta] Teste no iPhone real (ditado, PDF/compartilhar, instalar na tela inicial).
7. [falta] Conferir traçados com 2–3 laudos antigos e ajustar veias/régua.
8. [falta] Publicar (hospedagem a definir) e decidir sobre modelos antigos.

## Perguntas em aberto para o Dr. José
- O que significam C, J e P no CROSSA?
- Mantém os modelos antigos (Eco-Doppler, Microlaser, Espuma, Endolaser)?
- Onde publicar o app?
- Refluxo entre dois pontos (21 e 22) = o trecho entre eles?
- Quer organizar este projeto na empresa (grupo, README, cockpit)?
- Frase 18 (veia perineal) não desenha nada ainda; colateral/perineal/acessória/anterior têm traçado aproximado.
