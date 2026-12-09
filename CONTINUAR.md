# CONTINUAR — como outra conta Hark assume o Guerra de Cores

Cole na nova conversa: **"Leia o CONTINUAR.md do repositório github.com/edpbro1984/guerra-de-cores e continue o projeto de onde parou."**

## 1. Onde está tudo
- Repositório: https://github.com/edpbro1984/guerra-de-cores (branch `main`, GitHub Pages pela raiz do `main`)
- Jogo no ar: https://edpbro1984.github.io/guerra-de-cores/
- A conta Hark precisa do GitHub **edpbro1984** conectado (Configurações → Contas conectadas → GitHub) e do app Hark GitHub instalado na conta (todos os repositórios). O app consegue fazer push, mas **não consegue criar repositório novo** (isso foi feito pelo navegador).
- Como usar na live: `ORIENTACOES.md`.

## 2. Como o código está organizado (sem build, é só editar e subir)
| Arquivo | O que tem |
|---|---|
| `index.html` | HTML + CSS: tela de entrada (`#intro`, botão `#demo` = Só testar), ajustes (`#cfg`), rodapé (`#bar`), painel de teste (`#tbar`) |
| `js/live.js` | conexão Euler Stream (`connect`) + TikFinity (`connectTF`) e leitura dos eventos (`onFrame` → `handleItem` → `onChat/onLike/onGift`). Copiado dos outros jogos; não mexer sem necessidade |
| `js/audio.js` | som WebAudio sintetizado: `sfx(nome)` e música em loop (`musicTick`) |
| `js/game.js` | o jogo todo, em seções marcadas `/* ==== NOME ==== */`: CONFIG (cores, etapas `STAGES`, presentes `GIFTS`), MAPA (`buildMap` ladrilho do Cairo), TIMES (`openTeam`, `partition`, `eliminate`), JOGADORES (`updPlayers`, `updStage`, `fireBeam`), EFEITOS, PRESENTES (`onGift`, `meteorShower`, `iceAge`, `storm`, `crownQuake`), RODADAS, CÂMERA (`updCam`), SPRITES, CAMADA DE PEÇAS (`drawTile`), DESENHO (`drawPlayer`), HUD (`drawHud`), INTERFACE (`bindUI`), TESTE (`TESTS`, `autoSim`), LAÇO |
| `sw.js` | cache offline. Prefixo **`gdc-`**. **Suba a versão (`gdc-v2`…) a cada push** e mantenha a regra de só apagar caches que começam com `gdc-` (todos os jogos dividem edpbro1984.github.io) |
| `tools/teste.py` | teste automático (Chromium headless): modo teste, digita "amarelo", confere se o time abriu, dispara presentes, tira print |

Renomear o jogo: `GAME_NAME` no topo do `game.js`, `<title>`/`#intro h1` no `index.html`, `manifest.json`.

## 3. Comandos exatos
```bash
# clonar (shell do Hark com credentials [{"provider":"github"}])
cd /workspace/work && git clone -c http.sslCAInfo="$SSL_CERT_FILE" https://github.com/edpbro1984/guerra-de-cores.git gdc && cd gdc
# conferir sintaxe
node -e "for(const f of ['js/game.js','js/live.js','js/audio.js'])new Function(require('fs').readFileSync(f,'utf8'))" && echo ok
# testar (instalar uma vez: pip install --user playwright && python3 -m playwright install chromium && python3 -m playwright install-deps chromium)
python3 tools/teste.py /workspace/work/gdc_shot.png 14
# subir (lembrar de trocar gdc-vN no sw.js e ?v=N nos <script> do index.html)
git add -A && git -c user.name=edpbro1984 -c user.email=360033136+edpbro1984@users.noreply.github.com commit -m "mensagem" && git push origin main
# conferir no ar
curl -s -o /dev/null -w "%{http_code}\n" https://edpbro1984.github.io/guerra-de-cores/
```
Teste manual no PC: `python3 -m http.server 8000` na pasta e abrir `http://localhost:8000/?teste` (o `?teste` já entra no modo teste). No modo teste as teclas do painel 🧪 funcionam: J entrar, P +10, N cor nova, L curtidas, 1 rosa, 2 cinco rosas, 3 rajada, 4 meteoros, 5 gelo, 6 tempestade, 7 terremoto, C combo, F fim da rodada, V passear câmera, A liga/desliga simulação.
Observação do teste headless: o Chromium com canvas na GPU (swiftshader) para de desenhar depois de alguns segundos; por isso `tools/teste.py` usa também `--disable-accelerated-2d-canvas`. No celular de verdade não acontece.

## 4. O que o dono pediu (resumo)
Mapa de pentágonos sem buracos, tela em pé 9:16; times = cores, cor nova digitada abre time novo (até 8); jogador = bolinha com foto que pinta o mapa; curtidas aceleram e fazem **evoluir** (bolinha → pezinhos → criaturinha → guerreiro → alado → campeão); **5 rosas já viram campeão** com coroa, estrelas e raios; presentes médios = meteoros/gelo/tempestade; grande = terremoto da coroa; legenda girando mostrando o que cada presente faz; HUD como o print de referência (barras com %, jogadores, coroas, foto do maior apoiador, faixa da rodada, barra TEMPESTADE/METEOROS/GELO, feed de presentes); câmera mostra o mapa todo e de vez em quando passeia suave por um time e volta; visual premium brilhante (nada de pixel/Minecraft), rodar liso no **Samsung Galaxy A17** (qualidade começa no máximo e só baixa se cair abaixo de ~45 fps); som completo; tela de entrada e ajustes **no mesmo padrão dos outros jogos** (Guerra pelo Trono). Regra dos outros jogos: não pedir presentes de forma insistente.

## 5. Estado — checklist
_Atualizado em 09/12/2026 (v3: jogadores espalhados, campeões atirando rajadas, presentes grandes com anúncio, cache gdc-v3)._

### v3 — feito (pedido do Edson depois do teste no Galaxy A17)
- [x] **Espaçamento**: bolinhas menores no começo (`radiusOf`: 15 + 4,6 por etapa), separação suave com grade espacial (`separate`, colegas do mesmo time se afastam mais), nascimento espalhado pelo território (`spawnPoint` escolhe a peça mais longe dos colegas), cada jogador mira um ponto DIFERENTE da fronteira (`borders` + `pickTarget` com ângulo próprio `p.ang`)
- [x] **Campeões atiram muito mais**: `volley` = rajada de 3–5 raios grossos a cada ~1,5–2 s com clarão na boca (`muzzle`) e explosão no impacto (`beamHit` captura peças). Cavaleiro Alado 2 raios a cada ~3 s, Guerreiro 1 raio a cada ~5 s (menores). Limite de raios na tela por qualidade (`Q.beams`)
- [x] **Presentes grandes**: anúncio com foto + nome + emoji de quem mandou (`giftBanner`/`drawGiftBanner`, fila por importância); rosa = pulso no avatar + brilhos + pétalas; ⚡ = anel de 9–18 raios (`beamNova`); ☄️ = 12–40 meteoros grandes com rastro de fogo, mira no chão, onda de choque, cratera e tremor; ❄️ = onda de gelo pelo mapa, peças congelando em cascata com cristais, neve e moldura de gelo; 🌪️ = nuvens escuras, chuva e raios ramificados (às vezes duplos); 👑 = 4 anéis dourados, raios de luz girando, cascata de peças, tremor forte
- [x] Partículas em pool fixo (`part`, sem criar objetos por quadro), brilho por sprites somados (`glowSpr`, `SPARK4`, `PETAL`, `SHARD`, `CRATER`, `CLOUD`, `RAYS`, `FROST`), qualidade automática mantida (Ultra 900 partículas → Leve 240)
- [x] Sons novos/mais fortes: `beamBig`, `zap`, `meteorStart`, `meteorHit`, `giftIn` (toca no anúncio), `thaw`; rosa, gelo, raio, tempestade e terremoto mais altos
- [x] `G.pause=true` congela a imagem (usado para tirar print no teste)
- [x] Repositório criado, Pages ligado
- [x] Ladrilho do Cairo (≈640 pentágonos), peças com brilho de vidro, borda brilhante na fronteira entre times, piscada ao capturar, brilho que passa pelo mapa
- [x] Times dinâmicos: 3 iniciais, cor nova abre time (área livre ou pedaço do maior time, com animação), limite configurável, eliminação
- [x] Chat: cores em PT/EN, números, emojis, `entrar`; troca de time
- [x] Jogadores: foto do TikTok (ou carinha gerada), 6 etapas de evolução desenhadas, nome, estrelas, coroa, anel dourado, capa, asas, aura; bots por time (desligáveis)
- [x] Presentes: rosa / rajada / meteoros / gelo / tempestade / terremoto, combos, feed de presentes, destaque na faixa da rodada
- [x] HUD: legenda girando, rodada + tempo, jogadores, faixa da rodada, barra de habilidades, ranking com %, 👤, 👑, foto do maior apoiador
- [x] Rodadas com meta de % e tempo, tela de vitória com top 3, rodada seguinte automática
- [x] Câmera: visão geral + passeio suave pelos times + aproximação em eventos grandes
- [x] Som: música em loop + efeitos (entrar, captura, evolução, campeão, rosa, raio, meteoro, gelo, trovão, terremoto, time novo, eliminação, vitória, contagem final)
- [x] Tela de entrada, ajustes, rodapé, histórico de presentes, sair — padrão Guerra pelo Trono
- [x] Qualidade automática (Ultra/Alta/Média/Leve)
- [x] Modo teste com simulação + painel de teste com todos os presentes
- [ ] Testar num Galaxy A17 de verdade numa live (fps, tamanho das letras, se a legenda fica atrás da interface do TikTok)
- [ ] Ajustar força dos presentes / velocidade de captura depois da primeira live
- [ ] Ideia: sons com arquivos de verdade (hoje é tudo sintetizado)

## 6. Próximo passo exato
Edson testar a v3 no Galaxy A17 (fechar e abrir o link para pegar a versão nova): conferir se os jogadores ficaram espalhados, se os campeões/presentes estão fortes o bastante e o fps em ⚙️ → TELA. Se os campeões estiverem fortes DEMAIS (rodada acabando rápido), em `js/game.js`: `fireBeam` (`R:18+pow*16` = raio de captura) e `updPlayers` (intervalo `p.beamT=rnd(1.5,2.1)` do campeão). Espaçamento: `separate` (`+54`/`+26` = espaço pessoal). Depois, fazer uma live de teste (ou `?teste` no celular), olhar o fps em ⚙️ → TELA, e ajustar em `js/game.js`: `STAGES` (curtidas por etapa), `GIFTS` (faixas de moedas), `updPlayers` (velocidade `sp` e taxa de captura `rate`), `SET.win`/`SET.time` padrão.
