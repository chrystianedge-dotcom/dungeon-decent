# Game Brief: Dungeon Decent

## In your words
quero criar um jogo estilo Rucoy so que roguelite, tem uma cidadde inicial e voce adentra um masmorra que que muda sempre que voce entra e a dificuldade aumenta confome voce conclui a masmaorra tem que ter um espaço para treinamento onde voce fortalece suas skill e da pra rodar a masmorra no estilo idle automatico onde voce so assiste o personagem concluido a masmorra camos começar com as classees dispniveis na pasata a C:\Users\chrys\Downloads\GAMECREATOR e tera o mesmo visual dos arquivos disponibilizados
1 sim 2 sim 3 perde parte do ouro e tem uma chance aleatoria de perder itens encontrados 4 com alternancia começasndo dos monstros mais fravos e ficnado mais forte, quero queo jogador tenha a posssivilidade de jogaar em niveis ja jogados e pra concluir a masmorra tem que encontrar a sala do boss e vencelo alem disso a sala do boss libera uma sala que sempre tem uma bau de recompesa esse bau tem chace de equipamentos unicos que começa com uma chance bem baixa e aumenta conforme vai almentando o nivel

**Pitch:** Um RPG roguelite estilo Rucoy Online em pixel art onde você treina suas skills na cidade, escolhe entre Guerreiro, Arqueiro ou Mago e explora masmorras procedurais — no controle manual ou assistindo no modo Idle Automático (1x/2x/3x) — até derrotar o Boss e abrir o baú de equipamentos únicos.

**Genre:** Action RPG + Action Roguelite + Idle Auto-Dungeon (mashup)

**Controls:** `WASD` ou Setas para mover · Clique/Espaço para atacar · `Shift`/Botão Direito para dash/esquiva · `Q`/`1-3` para trocar de classe (Guerreiro / Arqueiro / Mago) · `E` para usar poção · Botão de Modo Idle (Auto-Dungeon) com velocidade `1x / 2x / 3x` na HUD.

**Question:** A alternância entre treinar skills na cidade, jogar no manual e assistir o personagem evoluindo no modo Idle Automático através de masmorras que escalam de nível é divertida e recompensadora?

**Hooks:** Treino de skills estilo Rucoy na cidade + troca de 3 classes (Guerreiro, Arqueiro, Mago) + modo Idle Automático em tempo real para rodar masmorras procedurais com sala de Boss e baú de itens únicos.

## Look and references
- Look: Pixel art 2D top-down sombria de masmorra e cidade medieval aconchegante, usando diretamente os sprite sheets da pasta (`Human_Soldier_Sword_Shield` para o herói/classes, `Monster_Slime`, `Blood Monster_A`, `Demon_A` para inimigos e `items_sheet.png` para armas, armaduras, poções e baús). Cada figura desenhada com sprites animados, zero emojis.
- References: Rucoy Online (treino de skills, 3 classes com troca rápida, cidade segura + zonas de caça), Action Roguelite (masmorra procedural por salas, boss final e recompensas escaláveis), Idle RPGs (auto-battle com seletor de velocidade).
- View: 2D · Camera: `topdown` seguindo o personagem, com transição entre a Cidade Inicial e a Masmorra Procedural.

## First minute
Você nasce na Cidade Inicial com sua classe inicial (Guerreiro, Arqueiro ou Mago). Ao lado, na Área de Treinamento, você testa seus golpes nos bonecos de treino e vê suas skills (Melee, Distância, Magia e Defesa) subirem na hora. Em seguida, entra no portal da Masmorra Nível 1: enfrenta Slimes fracos na primeira sala, coleta ouro/itens e pode ativar o Modo Idle (1x/2x/3x) para assistir seu herói explorar salas, desviar e avançar até a Sala do Boss.

## Challenge
Os primeiros andares começam com `Slime` (fracos), passando para `Blood Monster_A` (médios/rápidos) e `Demon_A` (fortes/Boss). Ao concluir o nível vencendo o Boss, você libera o Baú de Recompensa (chance inicial baixa de equipamento Único, crescendo a cada nível da masmorra) e desbloqueia o próximo nível — podendo rejogar qualquer nível já concluído. Se morrer na masmorra, volta para a Cidade mantendo suas skills treinadas, mas perde parte do ouro e tem chance aleatória de perder itens encontrados na run.

## Core loop
- Treinar skills na Cidade Inicial (Melee / Distância / Magia / Defesa) e escolher o nível da masmorra (entre os já desbloqueados).
- Explorar a masmorra procedural (Manual ou Idle Automático `1x/2x/3x`), derrotando monstros do mais fraco ao mais forte até encontrar e vencer a Sala do Boss.
- Entrar na Sala do Baú liberada pelo Boss para tentar dropar equipamentos Únicos (chance cresce com o nível) e voltar à cidade mais forte para o próximo nível.

## Goal & fail state
- **Goal:** Encontrar e derrotar o Boss da masmorra no nível escolhido para liberar a Sala do Baú de Recompensa (com chance crescente de itens Únicos) e desbloqueiar o nível seguinte.
- **Fail state:** HP chegar a zero na masmorra — retorna à Cidade Inicial perdendo parte do ouro carregado e com chance aleatória de perder itens encontrados na run (skills treinadas são mantidas).

## Features
- [x] Cidade Inicial + Área de Treinamento: mapa seguro com portal da masmorra, seletor de nível (níveis já jogados/desbloqueados), inventário e bonecos de treino para upar skills de classe e defesa.
- [x] 3 Classes Estilo Rucoy (Guerreiro, Arqueiro, Mago): troca rápida de classe, armas e ataques distintos usando os sprites da pasta (`Human_Soldier_Sword_Shield` + `items_sheet.png`).
- [x] Masmorra Procedural por Salas + Sala do Boss: layout muda a cada entrada, dificuldade e monstros (`Slime` -> `Blood Monster` -> `Demon`) escalam por nível; concluir exige achar e vencer o Boss.
- [x] Sala do Baú Pós-Boss com Itens Únicos: aberta sempre ao derrotar o Boss; chance de equipamento Único começa bem baixa e sobe a cada nível concluído.
- [x] Modo Idle Automático (1x / 2x / 3x): alternância livre entre controle Manual e IA autônoma que navega pelas salas, combate, usa poções e busca o Boss.
- [x] Penalidade de Morte: retorno à cidade mantendo skills, com perda parcial de ouro e chance aleatória de perda de itens encontrados na run.

## Your systems
- Cidade inicial com área de treinamento de skills · in the slice
- 3 classes estilo Rucoy com troca rápida · in the slice
- Masmorra procedural com seletor de níveis já jogados · in the slice
- Sala do Boss + Sala do Baú com chance crescente de Únicos · in the slice
- Modo Idle Automático (1x / 2x / 3x) · in the slice
- Penalidade de morte (parte do ouro + chance de perder itens da run) · in the slice
- Persistência local de progresso (save no navegador) · thin stand-in *(guessed)*

## Avoid
- Nada de emojis ou círculos simples no lugar dos sprites — usar os arquivos pixel art de `C:\Users\chrys\Downloads\GAMECREATOR`.
- Não travar o jogador em um único nível: permitir rejogar níveis já desbloqueados.

## Out of scope
- Multiplayer online / PvP em tempo real -> `needs a server: not built yet`
- Múltiplos biomas e dezenas de classes avançadas -> `grow it`
- Crafting complexo de itens e mercado entre jogadores -> `add it as a feature`

## Build order
1. Fatia jogável completa no navegador (`prototypes/rucoy-descent/`): integrar sprite sheets, Cidade + Treino, Masmorra procedural (salas + Boss + Baú), 3 classes, progressão de monstros/níveis, penalidade de morte e Modo Idle `1x/2x/3x`.
