# Andamento — laudos-app (refazer o app)

Atualizado: 06/12/2026

## Onde estamos
- Dr. José saiu e pediu: "faça tudo o que for possível para adiantar este app de laudos" e deixar o plano completo (telas, fluxo, ordem de construção). Voltará depois para orientar.
- Passo atual: construindo a versão 2 (refeita do zero na mesma pasta; a v1 está guardada no ponto salvo `e847496`).
- A organização do projeto na empresa (skill auroq-novo-projeto) foi perguntada e NÃO respondida; ele passou direto para o pedido de refazer o app. Não organizar sem o "sim".
- Última pergunta aberta: nenhuma obrigatória. Pendente de resposta dele: ver "O que falta".

## O que a pessoa contou e decidiu
- Quer refazer o app de laudos; laudo final em PDF.
- Fala no celular, o app escreve o que ouve. Celular: iPhone. Aceita comprar app (citou Whisper) se precisar.
- Fluxo (folha de anotações, IMG_9693): fala o número da frase do espelho (gabarito); medidas em cm ASP (acima da superfície plantar) são ditadas como número, não são frases do gabarito; sempre diz lado D e lado E; ao acabar o lado, vai para o diagrama.
- Diagrama: vermelho = válvulas com refluxo; azul = válvulas competentes; triângulo = perfurante com refluxo; preto = segmento trombosado; "=" = não visualizada.
- Régua do desenho: acima do joelho 60%, abaixo do joelho 40% (altura da planta do pé até a virilha). Ex.: 50 cm ASP = terço distal da coxa; 30 cm ASP = terço proximal da perna.
- Modelos enviados: `ESPELHO DE VARIZES.pdf` (25 frases numeradas + nome/data + CROSSA C/J/P por lado) e `MAPEAMENTO DE VARIZES.pdf` (4 vistas: direita frente/costas, esquerda frente/costas) + foto de um mapeamento preenchido (Leônica, 22/10/26).
- IMG_9684 e IMG_9685 são sobre finanças (conta/cartão PF/PJ, Angioclin, Unimed): outro projeto, não usado aqui.

## O que já foi feito
- `parser.js`: espelho (25 frases) + interpretador do ditado (números por extenso e dígitos, lado direito/esquerdo, "ponto"/"nova linha" separam frases). Testado em node.
- `img/mapa.jpg`: figura base (4 vistas) extraída do PDF do mapeamento (1580x1400).
- `vendor/jspdf.umd.min.js`: biblioteca para gerar o PDF no celular.
- Calibração de altura (coordenadas na imagem 1580x1400): planta y=1330, joelho y=800, virilha y=270. cm 0→1330, 40→800, 100→270.
- Deslocamento da perna esquerda: frente +785 px, costas +775 px (mesma figura repetida).

- `figura.js` (traçados das veias + régua cm→altura), `index.html` (3 passos: Paciente, Ditar, Conferir + Arquivo), `styles.css` (design system da clínica: off-white, petróleo, laranja só acento, sem emoji).

- `pdf.js`, `app.js`, `sw.js` (cache v2), `manifest` (cores) e `docs/PLANO.md` prontos. Testado no Chrome do computador: ditado → frases → desenho → PDF gerado, sem erros.

## O que falta (em ordem)
1. Teste no iPhone real (ditado, PDF, tela inicial).
3. Dr. José testar com 2-3 laudos antigos e ajustar traçados das veias e a régua.
4. Perguntas abertas: significado de CROSSA C/J/P; se mantém os modelos antigos (Eco-Doppler, Microlaser, Espuma, Endolaser); onde o app é publicado.

## Entregue só na conversa
- Plano de voz no iPhone: ditado do teclado do iPhone (microfone do teclado, grátis, funciona nos campos de texto); dizer "nova linha" ou "ponto" entre frases; não precisa comprar Whisper agora. Whisper (API) só se o ditado do iPhone errar muito, exige chave paga e servidor.
- Gramática do ditado: "[lado direito|esquerdo] [nº da frase] [valores]". Frase com lacuna pega os números logo depois: `1 13 21 50 22 30 25` → "Veia safena magna refluxo 50 cm ASP apresenta refluxo 30 cm ASP transfere refluxo no segmento visualizado."
