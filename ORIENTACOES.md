# ORIENTAÇÕES — Guerra de Cores

Link do jogo: **https://edpbro1984.github.io/guerra-de-cores/** (abra no celular, em pé).

## 1. Como conectar à live
1. Abra o link. Aparece a tela de entrada (igual aos outros jogos).
2. Preencha **seu @ do TikTok** e a **chave da API do Euler Stream** → **🔗 Conectar à live e começar**.
   - O @ e a chave ficam salvos só neste aparelho.
3. Alternativa no PC: **🔌 Usar TikFinity** (o programa TikFinity precisa estar aberto, porta 21213).
4. **▶ Só testar (sem live)**: abre o modo teste com público falso (chat, curtidas e presentes simulados) e o painel 🧪.
5. Link que já conecta sozinho: ⚙️ → *Gerar link que já conecta sozinho* (não compartilhe, ele contém a sua chave).

Botões na lateral direita da tela: 🧪 teste · 🔊 som · ⚙️ ajustes · ⛶ tela cheia. No PC, a tecla **S** abre/fecha os ajustes.

## 2. Como o público joga (comandos do chat)
| Comentário | O que acontece |
|---|---|
| `vermelho`, `verde`, `azul` (ou `1`, `2`, `3`) | entra no time daquela cor |
| `amarelo` (4), `roxo` (5), `laranja` (6), `rosa` (7), `ciano` (8), `branco` (9), `preto` (10), `marrom` (11), `dourado` (12) | se o time não existe, **abre um time novo** no mapa (com animação) e a pessoa entra nele |
| emoji de cor 🔴🟢🔵🟡🟣🟠⚪⚫ | mesmo que digitar a cor |
| `entrar` | entra no time com menos gente |
| digitar outra cor depois | troca de time (mantém a evolução) |

- Começa com 3 times (Vermelho, Verde, Azul). Máximo de 8 times ao mesmo tempo (ajustável).
- Time que perde todas as peças é **eliminado** e libera a vaga; os jogadores digitam uma cor para voltar.
- Quem manda curtida ou presente sem ter entrado vai automaticamente para o time com menos gente.
- Mensagens compridas (mais de 3 palavras) não trocam de time, para "obrigado pela rosa" não abrir o time Rosa.

## 2b. Como o mapa funciona (v4: empurra-empurra)
- Cada time é **uma região só**, sem ilhas. Os jogadores ficam **sempre dentro da própria cor**, espalhados pela borda com o inimigo.
- Quem tem mais gente, curtidas e presentes **empurra a borda** para dentro do inimigo. Todo ataque (raios, rosas, meteoros, tempestade, terremoto) só toma peças **coladas na borda** de quem atacou.
- Antes de um ataque grande cair, as peças que o inimigo vai perder piscam na cor do atacante com o número (ex.: **-24**), e viram em cascata da borda para dentro.
- Se um pedaço de um time ficar cortado do resto, ele é absorvido por quem cercou. Time sem peças é eliminado.

## 3. Evolução por curtidas
| Etapa | Curtidas | Visual |
|---|---|---|
| 1. Bolinha | 0 | foto no círculo com aro do time |
| 2. Pezinhos | 20 | bolinha com perninhas andando |
| 3. Criaturinha | 60 | ganha orelhinhas e bracinhos |
| 4. Guerreiro | 150 | ombreiras de metal e espada, empurra mais rápido, dispara 1 raio de vez em quando |
| 5. Cavaleiro Alado | 300 | asas batendo, brilho, 2 estrelas, dispara 2 raios |
| 6. CAMPEÃO | 600 | coroa, anel dourado, capa, 3 estrelas, **rajadas de 3–5 raios grossos** que explodem e conquistam peças |

Curtidas também dão um turbo de velocidade por alguns segundos.

## 4. Presentes (o efeito depende do valor de UMA unidade do presente)
| Presente | Efeito |
|---|---|
| 🌹 **Rosa (1 moeda)** | a bolinha cresce, sobe 1 etapa, pétalas e empurra a borda na frente dela. **5 rosas = CAMPEÃO** (coroa + raios). Combo de 10+ = chuva de rosas |
| ⚡ **5–19 moedas** | vira no mínimo Guerreiro, turbo e uma **rajada de raios** |
| ☄️ **20–99 moedas** | **CHUVA DE METEOROS** colada na borda inimiga (cada meteoro empurra a borda, com prévia -8) |
| ❄️ **100–299 moedas** | **ERA DO GELO**: congela o time líder (não anda e não conquista) e o seu time empurra o gelo mais rápido |
| 🌪️ **300–999 moedas** | **TEMPESTADE** de raios caindo na borda do inimigo por vários segundos |
| 👑 **1000+ moedas** | **TERREMOTO DA COROA**: onda dourada gigante que empurra uma faixa enorme da borda |

Cada presente mostra um **anúncio grande com a foto e o nome** de quem mandou. Todo presente acima de rosa já transforma em Campeão (exceto ⚡, que dá Guerreiro). A legenda gira no canto de cima mostrando isso para o público.

## 5. Rodadas
- Vence o time que chegar primeiro à meta (padrão **60%** do mapa) ou o maior quando o tempo acabar (padrão **4 min**).
- Tela de vitória com o top 3 do time, depois começa a rodada seguinte sozinha.
- Placar: 👑 = rodadas vencidas por time; a foto à direita de cada barra é o maior apoiador do time.

## 6. Ajustes (⚙️)
Outros jogos · conexão (Euler / TikFinity / link) · som, música e volume · qualidade gráfica (Automática começa no máximo e só baixa se o FPS cair) · câmera passeando pelos times · bots · meta de % · tempo da rodada · máximo de times · nova rodada · zerar placar · histórico de presentes (planilha) · 🚪 Sair do jogo.

## 7. Atualizar no celular
Abra o link uma vez, feche e abra de novo para pegar a versão nova.
