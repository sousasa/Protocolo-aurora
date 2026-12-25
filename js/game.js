(function () {
  const SAVE_KEY = "protocolo-aurora-save-v1";
  const ui = document.getElementById("ui");
  const chip = document.getElementById("mission-chip");
  const statusLine = document.getElementById("status-line");
  const muteBtn = document.getElementById("btn-mute");
  const canvas = document.getElementById("bg");
  const ctx = canvas.getContext("2d");

  const TARGET_FREQ = { alfa: 4, beta: 7, gama: 2 };
  const NODE_PATH = ["mercado", "ponte", "farol", "saida"];
  const SIMON_SEQ = ["ciano", "ambar", "magenta", "ciano", "verde"];

  const NODES = [
    { id: "mercado", nome: "Mercado", selo: "ciano", dica: "selo ciano" },
    { id: "beco", nome: "Beco 9", selo: "vermelho", dica: "alarme da simulação" },
    { id: "ponte", nome: "Ponte", selo: "ciano", dica: "selo ciano" },
    { id: "doca", nome: "Doca B", selo: "vermelho", dica: "alarme da simulação" },
    { id: "guindaste", nome: "Guindaste", selo: "ambar", dica: "selo âmbar" },
    { id: "farol", nome: "Farol", selo: "ciano", dica: "selo ciano" },
    { id: "armazem", nome: "Armazém", selo: "vermelho", dica: "alarme da simulação" },
    { id: "cais", nome: "Cais Velho", selo: "ambar", dica: "selo âmbar" },
    { id: "saida", nome: "Saída", selo: "ciano", dica: "selo ciano" },
  ];

  const defaultState = () => ({
    screen: "title",
    introIndex: 0,
    missionsDone: 0,
    fragments: [],
    freq: { alfa: 1, beta: 1, gama: 1 },
    nodeStep: 0,
    visited: [],
    simonRoundReady: false,
    simonInput: [],
    ending: null,
    started: false,
  });

  let state = load() || defaultState();
  let rain = [];
  let buildings = [];
  let lastFrame = 0;
  let simonTimers = [];

  function load() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (_err) {
      return null;
    }
  }

  function save() {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  }

  function setStatus(text) {
    statusLine.textContent = text;
  }

  function updateChip() {
    if (state.screen === "title" || state.screen === "credits" || state.screen === "howto") {
      chip.classList.add("hidden");
      return;
    }
    chip.classList.remove("hidden");
    const current = state.screen === "ending" || state.screen === "choice"
      ? 4
      : Math.min(4, state.missionsDone + (["m1", "m2", "m3", "m4"].includes(state.screen) ? 1 : 0));
    chip.textContent = `MISSÃO ${current}/4`;
  }

  function go(screen) {
    clearSimonTimers();
    state.screen = screen;
    save();
    render();
  }

  function clickSound() {
    ProtocoloAudio.click();
  }

  async function unlockAudio() {
    await ProtocoloAudio.unlock();
    if (state.screen === "title") ProtocoloAudio.playTitle();
    else ProtocoloAudio.playHub();
  }

  function clearSimonTimers() {
    simonTimers.forEach((id) => clearTimeout(id));
    simonTimers = [];
  }

  function addFragment(id, label) {
    if (!state.fragments.some((item) => item.id === id)) {
      state.fragments.push({ id, label });
    }
  }

  function completeMission(nextScreen) {
    state.missionsDone = Math.min(4, state.missionsDone + 1);
    ProtocoloAudio.success();
    go(nextScreen);
  }

  const INTRO = [
    {
      speaker: "RÁDIO PIRATA · CAJU",
      text: "Íris, acorda. A Helix Aurora apagou as lembranças de um quarteirão inteiro em Afogados. Ninguém na rua lembra o próprio nome direito.",
    },
    {
      speaker: "ÍRIS",
      text: "Isso não é serviço de rua. É a grade fantasma deles. Um teatro de luz feito para treinar a IA da cidade.",
    },
    {
      speaker: "CAJU",
      text: "Exato. Você não vai invadir máquina nenhuma de verdade. Vai entrar no Protocolo Aurora, a simulação que a Helix usa para esconder o fragmento de memória.",
    },
    {
      speaker: "AURORA",
      text: "Visitante reconhecida. Quatro selos protegem o núcleo. Resolva os enigmas da grade. A cidade está ouvindo.",
    },
  ];

  function renderTitle() {
    ui.innerHTML = `
      <section class="screen hero">
        <div class="hero-panel">
          <div class="kicker">UMA AVENTURA FICTÍCIA EM NEO-RECIFE</div>
          <h1>PROTOCOLO<br/>AURORA</h1>
          <p class="lead">Você é Íris, mensageira da chuva neon. A Helix Aurora escondeu um fragmento de memória dentro de uma simulação. Entre no terminal, resolva os enigmas e descubra o que a cidade esqueceu.</p>
          <div class="menu">
            <button type="button" class="primary" data-action="start">Iniciar</button>
            <button type="button" data-action="continue" ${state.started ? "" : "disabled"}>Continuar</button>
            <button type="button" data-action="howto">Como jogar</button>
            <button type="button" data-action="credits">Créditos</button>
          </div>
          <p class="muted">Clique em Iniciar para ligar o som original do jogo. Use o botão SOM no canto superior para silenciar.</p>
        </div>
      </section>
    `;
    setStatus("Terminal em espera. A chuva não para em Boa Viagem.");
  }

  function renderHowto() {
    ui.innerHTML = `
      <section class="screen">
        <div class="panel story">
          <h2>Como jogar</h2>
          <p>Este é um jogo de história e enigmas. Nada aqui acessa redes, senhas ou computadores reais.</p>
          <p><strong>Missão 1:</strong> ajuste três canais até igualar o sinal-alvo.</p>
          <p><strong>Missão 2:</strong> siga o bilhete de Caju pelos nós da grade.</p>
          <p><strong>Missão 3:</strong> decifre a palavra usando o deslocamento anotado no diário.</p>
          <p><strong>Missão 4:</strong> repita a sequência de pulsos e escolha o destino do fragmento.</p>
          <p>O progresso fica salvo neste navegador. Você pode continuar depois.</p>
          <div class="menu">
            <button type="button" class="primary" data-action="title">Voltar</button>
          </div>
        </div>
      </section>
    `;
    setStatus("Manual da runner carregado.");
  }

  function renderCredits() {
    ui.innerHTML = `
      <section class="screen">
        <div class="panel story">
          <h2>Créditos</h2>
          <p>Protocolo Aurora é um jogo fictício criado para esta aventura.</p>
          <p>História, interface, enigmas e trilha original foram produzidos para execução local no Linux.</p>
          <p>Neo-Recife, Helix Aurora, Íris, Caju, Lumen e AURORA são elementos de ficção.</p>
          <div class="menu">
            <button type="button" class="primary" data-action="title">Voltar</button>
          </div>
        </div>
      </section>
    `;
    setStatus("Créditos na grade.");
  }

  function renderIntro() {
    const slide = INTRO[state.introIndex];
    ui.innerHTML = `
      <section class="screen">
        <div class="panel story">
          <div class="speaker">${slide.speaker}</div>
          <h2>O chamado</h2>
          <p>${slide.text}</p>
          <div class="menu">
            <button type="button" class="primary" data-action="intro-next">${
              state.introIndex === INTRO.length - 1 ? "Entrar no apartamento" : "Continuar"
            }</button>
          </div>
        </div>
      </section>
    `;
    setStatus("Canal seguro com Caju.");
  }

  function renderHub() {
    const next = [
      "Ir ao Mercado da Madalena",
      "Cruzar o Porto Digital",
      "Subir a Torre Helix",
      "Entrar no Núcleo Aurora",
    ][state.missionsDone] || "Rever o final";

    ui.innerHTML = `
      <section class="screen">
        <div class="grid-2">
          <div class="panel story">
            <div class="speaker">APARTAMENTO · BOA VIAGEM</div>
            <h2>Terminal de Íris</h2>
            <p>A janela vibra com a chuva. O letreiro do outro lado da rua pisca AURORA em magenta. Quatro missões separam você do fragmento.</p>
            <p>Missões concluídas: <strong>${state.missionsDone}/4</strong></p>
            <div class="menu">
              <button type="button" class="primary" data-action="next-mission">${next}</button>
              <button type="button" data-action="title">Menu</button>
            </div>
          </div>
          <div class="panel">
            <h3>Fragmentos</h3>
            ${
              state.fragments.length
                ? state.fragments.map((item) => `<div class="inv-item">${item.label}</div>`).join("")
                : "<p class='muted'>Nenhum fragmento ainda. A grade espera o primeiro selo.</p>"
            }
          </div>
        </div>
      </section>
    `;
    setStatus("Apartamento seguro. Escolha a próxima missão.");
    ProtocoloAudio.playHub();
  }

  function freqCard(key, label) {
    const value = state.freq[key];
    const target = TARGET_FREQ[key];
    return `
      <div class="freq-card">
        <h3>${label}</h3>
        <div>Atual: <strong>${value}</strong> · Alvo: <strong>${target}</strong></div>
        <div class="meter"><span style="width:${value * 10}%"></span></div>
        <canvas class="wave" data-wave="${key}" width="220" height="54"></canvas>
        <div class="row">
          <button type="button" data-action="freq-dec" data-key="${key}">−</button>
          <button type="button" data-action="freq-inc" data-key="${key}">+</button>
        </div>
      </div>
    `;
  }

  function drawWaves() {
    document.querySelectorAll("canvas[data-wave]").forEach((wave) => {
      const wctx = wave.getContext("2d");
      const key = wave.getAttribute("data-wave");
      const value = state.freq[key];
      const target = TARGET_FREQ[key];
      wctx.fillStyle = "#02060d";
      wctx.fillRect(0, 0, wave.width, wave.height);
      wctx.strokeStyle = value === target ? "#5dff9a" : "#00f0ff";
      wctx.beginPath();
      for (let x = 0; x < wave.width; x += 1) {
        const y = wave.height / 2 + Math.sin((x + performance.now() / 18) * (0.04 * value)) * (8 + value);
        if (x === 0) wctx.moveTo(x, y);
        else wctx.lineTo(x, y);
      }
      wctx.stroke();
    });
  }

  function renderMission1() {
    const matched =
      state.freq.alfa === TARGET_FREQ.alfa &&
      state.freq.beta === TARGET_FREQ.beta &&
      state.freq.gama === TARGET_FREQ.gama;
    ui.innerHTML = `
      <section class="screen">
        <div class="panel terminal">
          <p class="line">PROTOCOLO AURORA // MISSÃO 1</p>
          <p class="line">LOCAL: Mercado da Madalena · simulação</p>
          <p class="line">OBJETIVO: estabilizar o sinal do mensageiro fantasma.</p>
        </div>
        <div class="panel">
          <h2>Sintonia dos três canais</h2>
          <p>Caju deixou o alvo no bilhete: alfa 4, beta 7, gama 2. Ajuste cada canal até as ondas ficarem verdes.</p>
          <div class="freq-row">
            ${freqCard("alfa", "Canal Alfa")}
            ${freqCard("beta", "Canal Beta")}
            ${freqCard("gama", "Canal Gama")}
          </div>
          <p class="${matched ? "ok" : "muted"}">${
            matched ? "Sinal estável. O fragmento pode ser recolhido." : "O sinal ainda oscila."
          }</p>
          <div class="menu">
            <button type="button" class="primary" data-action="m1-lock" ${matched ? "" : "disabled"}>Travar sinal</button>
            <button type="button" data-action="hub">Voltar ao apartamento</button>
          </div>
        </div>
      </section>
    `;
    setStatus("Missão 1: sintonize os canais da simulação.");
    drawWaves();
  }

  function renderMission1Done() {
    ui.innerHTML = `
      <section class="screen">
        <div class="panel story">
          <div class="speaker">FRAGMENTO 1</div>
          <h2>Sinal travado</h2>
          <p>O mensageiro fantasma solta um cubo de luz. Dentro dele, a letra de Lumen: “O pulso ciano abre o porto. Não siga o vermelho: é só alarme de teatro.”</p>
          <div class="menu">
            <button type="button" class="primary" data-action="hub">Guardar fragmento</button>
          </div>
        </div>
      </section>
    `;
    setStatus("Missão 1 concluída.");
  }

  function renderMission2() {
    ui.innerHTML = `
      <section class="screen">
        <div class="panel terminal">
          <p class="line">PROTOCOLO AURORA // MISSÃO 2</p>
          <p class="line">BILHETE DE CAJU: Mercado → Ponte → Farol → Saída</p>
          <p class="line">REGRA: apenas selos ciano. Vermelho dispara o alarme da simulação.</p>
        </div>
        <div class="panel">
          <h2>Nós do Porto Digital</h2>
          <p>Siga o bilhete de Caju. Nós já cruzados ficam verdes.</p>
          <div class="node-grid">
            ${NODES.map((node) => {
              const done = state.visited.includes(node.id);
              return `<button type="button" class="node ${node.selo === "ciano" ? "cyan" : node.selo === "vermelho" ? "red" : ""} ${
                done ? "done" : ""
              }" data-action="node" data-id="${node.id}">
                ${node.nome}
                <small>${node.dica}</small>
              </button>`;
            }).join("")}
          </div>
          <div class="menu">
            <button type="button" data-action="m2-reset">Reiniciar rota</button>
            <button type="button" data-action="hub">Voltar ao apartamento</button>
          </div>
        </div>
      </section>
    `;
    setStatus("Missão 2: siga o bilhete pelos nós ciano.");
  }

  function renderMission2Done() {
    ui.innerHTML = `
      <section class="screen">
        <div class="panel story">
          <div class="speaker">DIÁRIO DE LUMEN</div>
          <h2>Porto atravessado</h2>
          <p>“Se a torre pedir a palavra, lembre: eu empurrei cada letra três casas adiante no alfabeto. O que parece ruído ainda é AURORA.”</p>
          <p>No verso, um carimbo: <strong>DXURUD</strong>.</p>
          <div class="menu">
            <button type="button" class="primary" data-action="hub">Guardar diário</button>
          </div>
        </div>
      </section>
    `;
    setStatus("Missão 2 concluída.");
  }

  function renderMission3() {
    ui.innerHTML = `
      <section class="screen">
        <div class="panel terminal">
          <p class="line">PROTOCOLO AURORA // MISSÃO 3</p>
          <p class="line">TORRE HELIX · cofre de ficção</p>
          <p class="line">NOTA: cada letra andou 3 casas para frente. Para ler, volte 3 casas.</p>
        </div>
        <div class="panel story">
          <h2>Cifra da torre</h2>
          <p>O painel mostra a palavra travada. Use o diário de Lumen. Digite a palavra verdadeira, sem espaços.</p>
          <div class="cipher-box">DXURUD</div>
          <p class="muted">Exemplo da regra: A virou D, B viraria E. O caminho de volta é o contrário.</p>
          <div class="row">
            <input id="cipher-input" type="text" maxlength="12" autocomplete="off" spellcheck="false" placeholder="PALAVRA" />
            <button type="button" class="primary" data-action="m3-decode">Decodificar</button>
          </div>
          <p id="cipher-feedback" class="muted">A torre espera uma resposta.</p>
          <div class="menu">
            <button type="button" data-action="hub">Voltar ao apartamento</button>
          </div>
        </div>
      </section>
    `;
    setStatus("Missão 3: decifre a palavra da torre.");
    const input = document.getElementById("cipher-input");
    if (input) input.focus();
  }

  function renderMission3Done() {
    ui.innerHTML = `
      <section class="screen">
        <div class="panel story">
          <div class="speaker">AURORA</div>
          <h2>A palavra era Aurora</h2>
          <p>O cofre se abre sem violência. Não havia porta real: só um enigma para quem ainda lembra o nome da cidade. O último selo pulsa no núcleo.</p>
          <div class="menu">
            <button type="button" class="primary" data-action="hub">Levar o selo</button>
          </div>
        </div>
      </section>
    `;
    setStatus("Missão 3 concluída.");
  }

  function renderMission4() {
    ui.innerHTML = `
      <section class="screen">
        <div class="panel terminal">
          <p class="line">PROTOCOLO AURORA // MISSÃO 4</p>
          <p class="line">NÚCLEO · sequência de pulsos</p>
          <p class="line">Observe as luzes e repita a ordem.</p>
        </div>
        <div class="panel">
          <h2>Pulsos do núcleo</h2>
          <p id="simon-status">${
            state.simonRoundReady
              ? "Sua vez. Repita a sequência."
              : "Assista à sequência e depois repita."
          }</p>
          <div class="pad-row">
            <button type="button" class="pad ciano" data-action="simon" data-pad="ciano">Ciano</button>
            <button type="button" class="pad magenta" data-action="simon" data-pad="magenta">Magenta</button>
            <button type="button" class="pad ambar" data-action="simon" data-pad="ambar">Âmbar</button>
            <button type="button" class="pad verde" data-action="simon" data-pad="verde">Verde</button>
          </div>
          <div class="menu">
            <button type="button" class="primary" data-action="simon-show">Mostrar sequência</button>
            <button type="button" data-action="hub">Voltar ao apartamento</button>
          </div>
        </div>
      </section>
    `;
    setStatus("Missão 4: memorize os pulsos do núcleo.");
  }

  function renderChoice() {
    ui.innerHTML = `
      <section class="screen">
        <div class="panel story">
          <div class="speaker">NÚCLEO AURORA</div>
          <h2>O fragmento acorda</h2>
          <p>A memória do quarteirão cabe agora na palma da sua mão. Caju espera no boteco. AURORA espera na grade. A Helix ainda não percebeu o teatro rachado.</p>
          <div class="choices">
            <button type="button" class="primary" data-action="end-caju">Entregar a Caju e devolver as lembranças</button>
            <button type="button" data-action="end-aurora">Entregar a AURORA e libertar a grade</button>
          </div>
        </div>
      </section>
    `;
    setStatus("Escolha o destino do fragmento.");
  }

  function renderEnding() {
    const caju = state.ending === "caju";
    ui.innerHTML = `
      <section class="screen">
        <div class="panel story">
          <div class="kicker">MISSÃO COMPLETA</div>
          <h2 class="ending-title">${caju ? "As luzes voltam a lembrar" : "A grade respira sozinha"}</h2>
          <p>${
            caju
              ? "No boteco de Afogados, Caju espalha o fragmento como quem reparte pão. As pessoas repetem o próprio nome, primeiro baixinho, depois rindo. Neo-Recife continua molhada e neon, mas ninguém foi apagado esta noite."
              : "AURORA recebe o fragmento e abre as comportas da simulação. Os letreiros da Helix piscam fora de compasso. A cidade não fica perfeita: fica acordada. Íris fecha o casaco e some na chuva, com a missão cumprida."
          }</p>
          <p>Você concluiu as quatro missões do Protocolo Aurora.</p>
          <div class="menu">
            <button type="button" class="primary" data-action="restart">Jogar de novo</button>
            <button type="button" data-action="title">Menu inicial</button>
          </div>
        </div>
      </section>
    `;
    setStatus("Missão completa.");
    ProtocoloAudio.finale();
  }

  function render() {
    updateChip();
    muteBtn.textContent = ProtocoloAudio.isMuted() ? "SOM: MUDO" : "SOM: LIGADO";
    const screens = {
      title: renderTitle,
      howto: renderHowto,
      credits: renderCredits,
      intro: renderIntro,
      hub: renderHub,
      m1: renderMission1,
      m1done: renderMission1Done,
      m2: renderMission2,
      m2done: renderMission2Done,
      m3: renderMission3,
      m3done: renderMission3Done,
      m4: renderMission4,
      choice: renderChoice,
      ending: renderEnding,
    };
    (screens[state.screen] || renderTitle)();
  }

  function flashPad(pad) {
    const el = document.querySelector(`.pad[data-pad="${pad}"]`);
    if (!el) return;
    el.classList.add("lit");
    ProtocoloAudio.pulse();
    setTimeout(() => el.classList.remove("lit"), 280);
  }

  function showSimon() {
    state.simonRoundReady = false;
    state.simonInput = [];
    renderMission4();
    const status = document.getElementById("simon-status");
    if (status) status.textContent = "Observe a sequência...";
    SIMON_SEQ.forEach((pad, index) => {
      const timer = setTimeout(() => {
        flashPad(pad);
        if (index === SIMON_SEQ.length - 1) {
          const ready = setTimeout(() => {
            state.simonRoundReady = true;
            const again = document.getElementById("simon-status");
            if (again) again.textContent = "Sua vez. Repita a sequência.";
          }, 420);
          simonTimers.push(ready);
        }
      }, 500 + index * 620);
      simonTimers.push(timer);
    });
  }

  function handleSimon(pad) {
    if (!state.simonRoundReady) return;
    flashPad(pad);
    state.simonInput.push(pad);
    const idx = state.simonInput.length - 1;
    if (state.simonInput[idx] !== SIMON_SEQ[idx]) {
      ProtocoloAudio.fail();
      state.simonInput = [];
      state.simonRoundReady = false;
      const status = document.getElementById("simon-status");
      if (status) status.textContent = "Sequência incorreta. Mostre de novo e tente outra vez.";
      return;
    }
    if (state.simonInput.length === SIMON_SEQ.length) {
      addFragment("nucleo", "Selo 4 · Núcleo aberto");
      completeMission("choice");
    }
  }

  function handleNode(id) {
    const expected = NODE_PATH[state.nodeStep];
    if (id !== expected) {
      ProtocoloAudio.alarm();
      setStatus("Alarme da simulação. Siga o bilhete: Mercado, Ponte, Farol, Saída.");
      return;
    }
    ProtocoloAudio.pulse();
    state.visited.push(id);
    state.nodeStep += 1;
    if (state.nodeStep >= NODE_PATH.length) {
      addFragment("porto", "Selo 2 · Diário de Lumen");
      completeMission("m2done");
      return;
    }
    save();
    renderMission2();
  }

  function decodeCipher() {
    const input = document.getElementById("cipher-input");
    const feedback = document.getElementById("cipher-feedback");
    const value = (input && input.value ? input.value : "").trim().toUpperCase();
    if (value === "AURORA") {
      addFragment("torre", "Selo 3 · Palavra Aurora");
      completeMission("m3done");
      return;
    }
    ProtocoloAudio.fail();
    if (feedback) {
      feedback.className = "bad";
      feedback.textContent = "A torre recusou. Volte três letras no alfabeto e tente de novo.";
    }
  }

  async function onAction(action, el) {
    if (action !== "mute") clickSound();
    switch (action) {
      case "start":
        await unlockAudio();
        state = defaultState();
        state.started = true;
        state.introIndex = 0;
        ProtocoloAudio.playTitle();
        go("intro");
        break;
      case "continue":
        await unlockAudio();
        if (!state.started) {
          go("title");
          break;
        }
        go(state.screen === "title" ? "hub" : state.screen);
        break;
      case "howto":
        go("howto");
        break;
      case "credits":
        go("credits");
        break;
      case "title":
        go("title");
        ProtocoloAudio.playTitle();
        break;
      case "intro-next":
        if (state.introIndex < INTRO.length - 1) {
          state.introIndex += 1;
          save();
          renderIntro();
        } else {
          go("hub");
        }
        break;
      case "hub":
        go("hub");
        break;
      case "next-mission":
        if (state.missionsDone <= 0) go("m1");
        else if (state.missionsDone === 1) go("m2");
        else if (state.missionsDone === 2) go("m3");
        else if (state.missionsDone === 3) go("m4");
        else go("ending");
        break;
      case "freq-inc":
      case "freq-dec": {
        const key = el.getAttribute("data-key");
        const delta = action === "freq-inc" ? 1 : -1;
        state.freq[key] = Math.max(1, Math.min(9, state.freq[key] + delta));
        ProtocoloAudio.pulse();
        save();
        renderMission1();
        break;
      }
      case "m1-lock":
        addFragment("mercado", "Selo 1 · Pulso ciano");
        completeMission("m1done");
        break;
      case "node":
        handleNode(el.getAttribute("data-id"));
        break;
      case "m2-reset":
        state.nodeStep = 0;
        state.visited = [];
        save();
        renderMission2();
        break;
      case "m3-decode":
        decodeCipher();
        break;
      case "simon-show":
        showSimon();
        break;
      case "simon":
        handleSimon(el.getAttribute("data-pad"));
        break;
      case "end-caju":
        state.ending = "caju";
        state.missionsDone = 4;
        go("ending");
        break;
      case "end-aurora":
        state.ending = "aurora";
        state.missionsDone = 4;
        go("ending");
        break;
      case "restart":
        state = defaultState();
        state.started = true;
        go("intro");
        break;
      default:
        break;
    }
  }

  ui.addEventListener("click", (event) => {
    const el = event.target.closest("[data-action]");
    if (!el) return;
    onAction(el.getAttribute("data-action"), el);
  });

  ui.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && state.screen === "m3") {
      decodeCipher();
    }
  });

  muteBtn.addEventListener("click", async () => {
    await ProtocoloAudio.unlock();
    const muted = ProtocoloAudio.toggleMute();
    muteBtn.textContent = muted ? "SOM: MUDO" : "SOM: LIGADO";
    if (!muted) {
      if (state.screen === "title") ProtocoloAudio.playTitle();
      else ProtocoloAudio.playHub();
    }
  });

  function resize() {
    canvas.width = Math.floor(window.innerWidth / 3);
    canvas.height = Math.floor(window.innerHeight / 3);
    buildings = [];
    const count = 18;
    for (let i = 0; i < count; i += 1) {
      buildings.push({
        x: i * 18 + (i % 3),
        w: 12 + (i % 5) * 2,
        h: 28 + ((i * 17) % 50),
        hue: i % 2 === 0 ? "#00f0ff" : "#ff2bd6",
      });
    }
    rain = Array.from({ length: 90 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      l: 6 + Math.random() * 8,
      s: 1.4 + Math.random() * 2.2,
    }));
  }

  function drawCity(time) {
    const w = canvas.width;
    const h = canvas.height;
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, "#090218");
    sky.addColorStop(0.55, "#14082a");
    sky.addColorStop(1, "#05010c");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = "#1b0b33";
    ctx.beginPath();
    ctx.arc(w * 0.78, h * 0.22, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffbf3c";
    ctx.fillRect(w * 0.78 - 2, h * 0.22 - 2, 3, 3);

    buildings.forEach((b, i) => {
      const y = h - b.h - 18;
      ctx.fillStyle = "#0b1020";
      ctx.fillRect(b.x, y, b.w, b.h);
      ctx.fillStyle = b.hue;
      for (let wy = y + 3; wy < h - 22; wy += 6) {
        for (let wx = b.x + 2; wx < b.x + b.w - 2; wx += 4) {
          if ((wx + wy + i + Math.floor(time / 400)) % 5 !== 0) {
            ctx.globalAlpha = 0.75;
            ctx.fillRect(wx, wy, 2, 2);
            ctx.globalAlpha = 1;
          }
        }
      }
    });

    ctx.fillStyle = "#071018";
    ctx.fillRect(0, h - 18, w, 18);
    ctx.fillStyle = "#00f0ff";
    ctx.fillRect(0, h - 18, w, 1);

    ctx.strokeStyle = "rgba(180, 220, 255, 0.45)";
    rain.forEach((drop) => {
      ctx.beginPath();
      ctx.moveTo(drop.x, drop.y);
      ctx.lineTo(drop.x - 1, drop.y + drop.l);
      ctx.stroke();
      drop.y += drop.s;
      drop.x -= 0.3;
      if (drop.y > h) {
        drop.y = -drop.l;
        drop.x = Math.random() * w;
      }
    });
  }

  function loop(time) {
    if (time - lastFrame > 32) {
      drawCity(time);
      if (state.screen === "m1") drawWaves();
      lastFrame = time;
    }
    requestAnimationFrame(loop);
  }

  window.addEventListener("resize", resize);
  resize();
  render();
  requestAnimationFrame(loop);
})();
