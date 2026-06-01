document.addEventListener("DOMContentLoaded", () => {
  initNavigation();
  initBackToTop();
  initGame();
  initHoneyUseCards();
  initEconomicSimulator();
  initQuiz();
});

function initNavigation() {
  const navToggle = document.getElementById("navToggle");
  const mainNav = document.getElementById("mainNav");
  const navLinks = Array.from(document.querySelectorAll(".main-nav a"));
  const sectionIds = navLinks.map((link) => link.getAttribute("href")).filter((href) => href && href.startsWith("#"));

  navToggle.addEventListener("click", () => {
    mainNav.classList.toggle("open");
  });

  navLinks.forEach((link) => {
    link.addEventListener("click", () => {
      mainNav.classList.remove("open");
    });
  });

  // Destaca automaticamente o item do menu conforme a seção visível na tela.
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) {
          return;
        }

        const currentId = `#${entry.target.id}`;
        navLinks.forEach((link) => {
          const isCurrent = link.getAttribute("href") === currentId;
          link.classList.toggle("active", isCurrent);
        });
      });
    },
    {
      root: null,
      rootMargin: "-35% 0px -55% 0px",
      threshold: 0.1,
    }
  );

  sectionIds.forEach((id) => {
    const section = document.querySelector(id);
    if (section) {
      observer.observe(section);
    }
  });
}

function initBackToTop() {
  const backToTop = document.getElementById("backToTop");

  window.addEventListener("scroll", () => {
    if (window.scrollY > 500) {
      backToTop.classList.add("visible");
    } else {
      backToTop.classList.remove("visible");
    }
  });

  backToTop.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
}

function initGame() {
  const ui = {
    areaJogo: document.getElementById("areaJogo"),
    camadaEfeitos: document.getElementById("camadaEfeitos"),
    overlayFinal: document.getElementById("overlayFinal"),
    mensagemNarrativa: document.getElementById("mensagemNarrativa"),
    btnIniciarJogo: document.getElementById("btnIniciarJogo"),
    btnPausarJogo: document.getElementById("btnPausarJogo"),
    btnReiniciarJogo: document.getElementById("btnReiniciarJogo"),
    btnInstrucoesJogo: document.getElementById("btnInstrucoesJogo"),
    instrucoesJogo: document.getElementById("instrucoesJogo"),
    tempoRestante: document.getElementById("tempoRestante"),
    pontuacaoTotal: document.getElementById("pontuacaoTotal"),
    nectarAtual: document.getElementById("nectarAtual"),
    melProduzido: document.getElementById("melProduzido"),
    energiaValor: document.getElementById("energiaValor"),
    bioValor: document.getElementById("bioValor"),
    sustValor: document.getElementById("sustValor"),
    barraEnergia: document.getElementById("barraEnergia"),
    barraBiodiversidade: document.getElementById("barraBiodiversidade"),
    barraSustentabilidade: document.getElementById("barraSustentabilidade"),
    elementoAbelha: document.getElementById("elementoAbelha"),
    elementoFlorComum: document.getElementById("elementoFlorComum"),
    elementoFlorNativa: document.getElementById("elementoFlorNativa"),
    elementoPesticida: document.getElementById("elementoPesticida"),
    elementoPesticida2: document.getElementById("elementoPesticida2"),
    elementoPraga: document.getElementById("elementoPraga"),
    elementoAgua: document.getElementById("elementoAgua"),
    elementoColmeia: document.getElementById("elementoColmeia"),
    controlesTouch: document.getElementById("controlesTouch"),
  };

  if (!ui.areaJogo) {
    return;
  }

  const DURACAO_JOGO = 40;
  const VELOCIDADE_ABELHA = 230;
  const VELOCIDADE_PRAGA_BASE = 96;
  const DRENO_ENERGIA_BASE = 1.9;
  const DRENO_SUSTENTABILIDADE_BASE = 0.8;

  const gameState = {
    rodando: false,
    pausado: false,
    tempo: DURACAO_JOGO,
    pontuacao: 0,
    nectar: 0,
    mel: 0,
    energia: 100,
    biodiversidade: 100,
    sustentabilidade: 100,
    teclas: { up: false, down: false, left: false, right: false },
    touch: { up: false, down: false, left: false, right: false },
    frameId: 0,
    ultimoFrame: 0,
    ultimaInteracaoColmeia: 0,
    ultimaMensagemColmeiaVazia: 0,
    ultimaColisaoPraga: 0,
    entidades: {
      abelha: { el: ui.elementoAbelha, x: 120, y: 120, size: 44 },
      florComum: { el: ui.elementoFlorComum, x: 180, y: 180, size: 36 },
      florNativa: { el: ui.elementoFlorNativa, x: 220, y: 220, size: 36 },
      pesticida: { el: ui.elementoPesticida, x: 260, y: 260, size: 36 },
      pesticida2: { el: ui.elementoPesticida2, x: 300, y: 240, size: 36 },
      praga: { el: ui.elementoPraga, x: 120, y: 260, size: 38 },
      agua: { el: ui.elementoAgua, x: 320, y: 220, size: 36 },
      colmeia: { el: ui.elementoColmeia, x: 420, y: 260, size: 54 },
    },
  };

  function obterDimensoesCampo() {
    return {
      largura: ui.areaJogo.clientWidth,
      altura: ui.areaJogo.clientHeight,
    };
  }

  function posicionarElemento(entidade) {
    entidade.el.style.left = `${entidade.x}px`;
    entidade.el.style.top = `${entidade.y}px`;
  }

  function limitarValor(valor, minimo, maximo) {
    return Math.min(maximo, Math.max(minimo, valor));
  }

  function posicaoAleatoria(size) {
    const { largura, altura } = obterDimensoesCampo();
    const margem = size / 2 + 8;
    return {
      x: margem + Math.random() * (largura - margem * 2),
      y: margem + Math.random() * (altura - margem * 2),
    };
  }

  function reposicionarEntidade(nome) {
    const alvo = gameState.entidades[nome];
    const referencias = Object.entries(gameState.entidades)
      .filter(([key]) => key !== nome)
      .map(([, entidade]) => entidade);

    let tentativa = 0;
    while (tentativa < 50) {
      const tentativaPos = posicaoAleatoria(alvo.size);
      const semSobreposicao = referencias.every((item) => {
        const dx = tentativaPos.x - item.x;
        const dy = tentativaPos.y - item.y;
        const distancia = Math.hypot(dx, dy);
        const minimo = (alvo.size + item.size) / 2 + 12;
        return distancia > minimo;
      });

      if (semSobreposicao) {
        alvo.x = tentativaPos.x;
        alvo.y = tentativaPos.y;
        posicionarElemento(alvo);
        return;
      }
      tentativa += 1;
    }
  }

  function mostrarMensagem(texto, tipo = "normal") {
    ui.mensagemNarrativa.textContent = texto;
    ui.mensagemNarrativa.classList.toggle("alert", tipo === "alert");
  }

  function efeitoFlutuante(texto, x, y, tipo = "good") {
    const efeito = document.createElement("span");
    efeito.className = `floating-text ${tipo}`;
    efeito.textContent = texto;
    efeito.style.left = `${x}px`;
    efeito.style.top = `${y}px`;
    ui.camadaEfeitos.appendChild(efeito);
    setTimeout(() => efeito.remove(), 900);
  }

  function alertaVisualPesticida() {
    ui.areaJogo.classList.remove("hit-alert");
    void ui.areaJogo.offsetWidth;
    ui.areaJogo.classList.add("hit-alert");
  }

  function direcaoAtual() {
    const movX = (gameState.teclas.right || gameState.touch.right ? 1 : 0) - (gameState.teclas.left || gameState.touch.left ? 1 : 0);
    const movY = (gameState.teclas.down || gameState.touch.down ? 1 : 0) - (gameState.teclas.up || gameState.touch.up ? 1 : 0);
    if (movX === 0 && movY === 0) {
      return { x: 0, y: 0 };
    }
    const normalizador = Math.hypot(movX, movY);
    return { x: movX / normalizador, y: movY / normalizador };
  }

  function colidiu(a, b) {
    const dx = a.x - b.x;
    const dy = a.y - b.y;
    const distancia = Math.hypot(dx, dy);
    return distancia <= (a.size + b.size) / 2;
  }

  function resetarEntidades() {
    const { largura, altura } = obterDimensoesCampo();
    gameState.entidades.abelha.x = largura * 0.22;
    gameState.entidades.abelha.y = altura * 0.65;
    gameState.entidades.colmeia.x = largura * 0.82;
    gameState.entidades.colmeia.y = altura * 0.75;
    posicionarElemento(gameState.entidades.abelha);
    posicionarElemento(gameState.entidades.colmeia);

    reposicionarEntidade("florComum");
    reposicionarEntidade("florNativa");
    reposicionarEntidade("pesticida");
    reposicionarEntidade("pesticida2");
    reposicionarEntidade("praga");
    reposicionarEntidade("agua");
  }

  // iniciarJogo: inicia ou retoma a partida com timer e loop de animação.
  function iniciarJogo() {
    if (gameState.rodando && !gameState.pausado) {
      return;
    }

    if (!gameState.rodando) {
      reiniciarJogo();
    }

    ui.overlayFinal.classList.add("hidden");
    gameState.rodando = true;
    gameState.pausado = false;
    gameState.ultimoFrame = performance.now();
    ui.btnPausarJogo.textContent = "Pausar";
    mostrarMensagem("A missão começou! Colete néctar, evite pesticidas e volte para a colmeia.");
    ui.areaJogo.focus();
    gameState.frameId = requestAnimationFrame(gameLoop);
  }

  function pausarOuRetomarJogo() {
    if (!gameState.rodando) {
      return;
    }

    gameState.pausado = !gameState.pausado;
    if (gameState.pausado) {
      cancelAnimationFrame(gameState.frameId);
      ui.btnPausarJogo.textContent = "Continuar";
      mostrarMensagem("Jogo pausado. Retome quando quiser continuar a missão.");
      return;
    }

    gameState.ultimoFrame = performance.now();
    ui.btnPausarJogo.textContent = "Pausar";
    gameState.frameId = requestAnimationFrame(gameLoop);
    mostrarMensagem("Missão retomada. Continue protegendo as abelhas.");
  }

  // gameLoop: executa atualização contínua do jogo (tempo, movimento, colisão e interface).
  function gameLoop(timestamp) {
    if (!gameState.rodando || gameState.pausado) {
      return;
    }

    const delta = (timestamp - gameState.ultimoFrame) / 1000;
    gameState.ultimoFrame = timestamp;

    gameState.tempo = Math.max(0, gameState.tempo - delta);
    aplicarPressaoTempo(delta);
    moverAbelha(delta);
    moverPraga(delta);
    detectarColisoes();
    atualizarInterface();

    if (gameState.tempo <= 0) {
      finalizarJogo("tempo");
      return;
    }
    if (gameState.energia <= 0) {
      finalizarJogo("energia");
      return;
    }
    if (gameState.biodiversidade <= 0) {
      finalizarJogo("biodiversidade");
      return;
    }

    gameState.frameId = requestAnimationFrame(gameLoop);
  }

  function aplicarPressaoTempo(delta) {
    const fatorPressao = gameState.tempo <= 20 ? 1.45 : 1;
    gameState.energia -= DRENO_ENERGIA_BASE * fatorPressao * delta;
    gameState.sustentabilidade -= DRENO_SUSTENTABILIDADE_BASE * fatorPressao * delta;
  }

  // moverAbelha: aplica controle por teclado/toque e mantém a abelha dentro da área de jogo.
  function moverAbelha(delta) {
    const direcao = direcaoAtual();
    if (direcao.x === 0 && direcao.y === 0) {
      return;
    }

    const abelha = gameState.entidades.abelha;
    const { largura, altura } = obterDimensoesCampo();
    const raio = abelha.size / 2;

    abelha.x += direcao.x * VELOCIDADE_ABELHA * delta;
    abelha.y += direcao.y * VELOCIDADE_ABELHA * delta;

    abelha.x = limitarValor(abelha.x, raio, largura - raio);
    abelha.y = limitarValor(abelha.y, raio, altura - raio);
    posicionarElemento(abelha);
  }

  function moverPraga(delta) {
    const praga = gameState.entidades.praga;
    const abelha = gameState.entidades.abelha;
    const { largura, altura } = obterDimensoesCampo();
    const raio = praga.size / 2;
    const velocidade = gameState.tempo <= 20 ? VELOCIDADE_PRAGA_BASE * 1.4 : VELOCIDADE_PRAGA_BASE;

    const dirX = abelha.x - praga.x;
    const dirY = abelha.y - praga.y;
    const distancia = Math.hypot(dirX, dirY) || 1;
    praga.x += (dirX / distancia) * velocidade * delta;
    praga.y += (dirY / distancia) * velocidade * delta;

    praga.x = limitarValor(praga.x, raio, largura - raio);
    praga.y = limitarValor(praga.y, raio, altura - raio);
    posicionarElemento(praga);
  }

  // detectarColisoes: identifica contato da abelha com objetos e aplica efeitos educativos.
  function detectarColisoes() {
    const { abelha, florComum, florNativa, pesticida, pesticida2, praga, agua, colmeia } = gameState.entidades;
    const agora = performance.now();

    if (colidiu(abelha, florComum)) {
      gameState.nectar += 3;
      gameState.pontuacao += 9;
      mostrarMensagem("Polinização em ação! Flores ajudam a manter a produção de alimentos.");
      efeitoFlutuante("+3 néctar", florComum.x, florComum.y, "good");
      efeitoFlutuante("+9 pontos", florComum.x, florComum.y + 16, "good");
      reposicionarEntidade("florComum");
    }

    if (colidiu(abelha, florNativa)) {
      gameState.nectar += 6;
      gameState.pontuacao += 15;
      gameState.biodiversidade += 5;
      gameState.sustentabilidade += 5;
      mostrarMensagem("Flores nativas fortalecem biodiversidade e alimentam as abelhas por mais tempo.");
      efeitoFlutuante("+6 néctar", florNativa.x, florNativa.y, "good");
      efeitoFlutuante("+bio +sust", florNativa.x, florNativa.y + 16, "good");
      reposicionarEntidade("florNativa");
    }

    if (colidiu(abelha, pesticida)) {
      gameState.energia -= 22;
      gameState.biodiversidade -= 16;
      gameState.sustentabilidade -= 14;
      mostrarMensagem("Alerta! Pesticidas prejudicam abelhas, polinização e equilíbrio ambiental.", "alert");
      efeitoFlutuante("-energia", pesticida.x, pesticida.y, "warning");
      efeitoFlutuante("-bio -sust", pesticida.x, pesticida.y + 16, "warning");
      alertaVisualPesticida();
      reposicionarEntidade("pesticida");
    }

    if (colidiu(abelha, pesticida2)) {
      gameState.energia -= 20;
      gameState.biodiversidade -= 14;
      gameState.sustentabilidade -= 13;
      gameState.pontuacao = Math.max(0, gameState.pontuacao - 8);
      mostrarMensagem("Veneno no campo! O excesso de químicos reduz a vida das abelhas.", "alert");
      efeitoFlutuante("-8 pontos", pesticida2.x, pesticida2.y, "warning");
      efeitoFlutuante("-equilíbrio", pesticida2.x, pesticida2.y + 16, "warning");
      alertaVisualPesticida();
      reposicionarEntidade("pesticida2");
    }

    if (colidiu(abelha, praga) && agora - gameState.ultimaColisaoPraga > 650) {
      gameState.ultimaColisaoPraga = agora;
      gameState.energia -= 12;
      gameState.biodiversidade -= 8;
      gameState.sustentabilidade -= 7;
      gameState.pontuacao = Math.max(0, gameState.pontuacao - 6);
      mostrarMensagem("Praga invasora! A colmeia perde força quando o ambiente fica desequilibrado.", "alert");
      efeitoFlutuante("-energia", praga.x, praga.y, "warning");
      efeitoFlutuante("-6 pontos", praga.x, praga.y + 16, "warning");
    }

    if (colidiu(abelha, agua)) {
      gameState.energia += 10;
      gameState.sustentabilidade += 5;
      gameState.pontuacao += 5;
      mostrarMensagem("Água limpa ajuda a manter a colmeia saudável e a missão sustentável.");
      efeitoFlutuante("+energia", agua.x, agua.y, "good");
      reposicionarEntidade("agua");
    }

    if (colidiu(abelha, colmeia) && agora - gameState.ultimaInteracaoColmeia > 700) {
      gameState.ultimaInteracaoColmeia = agora;
      if (gameState.nectar > 0) {
        const melGerado = Math.max(1, Math.floor(gameState.nectar / 6));
        gameState.mel += melGerado;
        gameState.pontuacao += melGerado * 22;
        gameState.nectar = 0;
        mostrarMensagem("Na colmeia, o néctar coletado é transformado em mel para a sociedade.");
        efeitoFlutuante(`+${melGerado} mel`, colmeia.x, colmeia.y, "good");
      } else if (agora - gameState.ultimaMensagemColmeiaVazia > 1500) {
        gameState.ultimaMensagemColmeiaVazia = agora;
        mostrarMensagem("A colmeia está pronta. Colete néctar no campo para produzir mel.");
      }
    }

    gameState.energia = limitarValor(gameState.energia, 0, 100);
    gameState.biodiversidade = limitarValor(gameState.biodiversidade, 0, 100);
    gameState.sustentabilidade = limitarValor(gameState.sustentabilidade, 0, 100);
  }

  function indiceFinal() {
    const notaPontos = Math.min(100, Math.round(gameState.pontuacao / 6));
    const notaMel = Math.min(20, gameState.mel * 4);
    const indice = Math.round(
      notaPontos * 0.35 +
      notaMel * 0.1 +
      gameState.biodiversidade * 0.2 +
      gameState.sustentabilidade * 0.2 +
      gameState.energia * 0.15
    );
    return limitarValor(indice, 0, 100);
  }

  function classificacaoPorIndice(indice) {
    if (indice >= 85) {
      return "Guardião das Abelhas";
    }
    if (indice >= 65) {
      return "Apicultor Sustentável";
    }
    if (indice >= 40) {
      return "Produção em Risco";
    }
    return "Colmeia Ameaçada";
  }

  // atualizarInterface: sincroniza HUD, barras e números com o estado atual da partida.
  function atualizarInterface() {
    ui.tempoRestante.textContent = String(Math.ceil(gameState.tempo));
    ui.pontuacaoTotal.textContent = String(gameState.pontuacao);
    ui.nectarAtual.textContent = String(gameState.nectar);
    ui.melProduzido.textContent = String(gameState.mel);
    ui.energiaValor.textContent = String(Math.round(gameState.energia));
    ui.bioValor.textContent = String(Math.round(gameState.biodiversidade));
    ui.sustValor.textContent = String(Math.round(gameState.sustentabilidade));

    ui.barraEnergia.style.width = `${gameState.energia}%`;
    ui.barraBiodiversidade.style.width = `${gameState.biodiversidade}%`;
    ui.barraSustentabilidade.style.width = `${gameState.sustentabilidade}%`;
  }

  function motivoFimTexto(motivo) {
    if (motivo === "tempo") {
      return "O tempo da missão terminou.";
    }
    if (motivo === "energia") {
      return "A energia da abelha chegou a zero.";
    }
    if (motivo === "biodiversidade") {
      return "A biodiversidade caiu a zero.";
    }
    return "A missão foi encerrada.";
  }

  // finalizarJogo: encerra o loop, calcula classificação e mostra resumo final do desempenho.
  function finalizarJogo(motivo) {
    gameState.rodando = false;
    gameState.pausado = false;
    cancelAnimationFrame(gameState.frameId);
    ui.btnPausarJogo.textContent = "Pausar";

    const indice = indiceFinal();
    const classificacao = classificacaoPorIndice(indice);
    const explicacao =
      indice >= 65
        ? "Você equilibrou produção de mel e preservação do meio ambiente."
        : "A produção sem cuidado ambiental ameaça as abelhas e o futuro do campo.";

    ui.overlayFinal.classList.remove("hidden");
    ui.overlayFinal.innerHTML = `
      <div class="overlay-box">
        <h4>Resultado da Missão</h4>
        <p>${motivoFimTexto(motivo)}</p>
        <p><strong>Pontuação:</strong> ${gameState.pontuacao}</p>
        <p><strong>Mel produzido:</strong> ${gameState.mel}</p>
        <p><strong>Biodiversidade final:</strong> ${Math.round(gameState.biodiversidade)}%</p>
        <p><strong>Sustentabilidade final:</strong> ${Math.round(gameState.sustentabilidade)}%</p>
        <p><strong>Energia final:</strong> ${Math.round(gameState.energia)}%</p>
        <p><strong>Índice final:</strong> ${indice}/100</p>
        <p><strong>Classificação:</strong> ${classificacao}</p>
        <p>${explicacao}</p>
      </div>
    `;

    mostrarMensagem("Missão encerrada. Reinicie e tente uma estratégia ainda mais sustentável.");
    atualizarInterface();
  }

  function limparControles() {
    gameState.teclas = { up: false, down: false, left: false, right: false };
    gameState.touch = { up: false, down: false, left: false, right: false };
  }

  // reiniciarJogo: restaura valores iniciais, reposiciona elementos e prepara nova partida.
  function reiniciarJogo() {
    cancelAnimationFrame(gameState.frameId);
    gameState.rodando = false;
    gameState.pausado = false;
    gameState.tempo = DURACAO_JOGO;
    gameState.pontuacao = 0;
    gameState.nectar = 0;
    gameState.mel = 0;
    gameState.energia = 100;
    gameState.biodiversidade = 100;
    gameState.sustentabilidade = 100;
    gameState.ultimaInteracaoColmeia = 0;
    gameState.ultimaMensagemColmeiaVazia = 0;
    gameState.ultimaColisaoPraga = 0;
    limparControles();

    ui.overlayFinal.classList.add("hidden");
    ui.overlayFinal.innerHTML = "";
    ui.camadaEfeitos.innerHTML = "";
    ui.btnPausarJogo.textContent = "Pausar";

    resetarEntidades();
    atualizarInterface();
  }

  function mapearTecla(evento, ativo) {
    const key = evento.key.toLowerCase();
    const mapa = {
      arrowup: "up",
      w: "up",
      arrowdown: "down",
      s: "down",
      arrowleft: "left",
      a: "left",
      arrowright: "right",
      d: "right",
    };

    const direcao = mapa[key];
    if (!direcao) {
      return;
    }

    evento.preventDefault();
    gameState.teclas[direcao] = ativo;
  }

  function configurarControlesTouch() {
    const botoes = ui.controlesTouch ? Array.from(ui.controlesTouch.querySelectorAll(".touch-btn")) : [];
    botoes.forEach((botao) => {
      const dir = botao.dataset.dir;
      if (!dir) {
        return;
      }

      const ativar = (event) => {
        event.preventDefault();
        gameState.touch[dir] = true;
      };

      const desativar = (event) => {
        event.preventDefault();
        gameState.touch[dir] = false;
      };

      botao.addEventListener("pointerdown", ativar);
      botao.addEventListener("pointerup", desativar);
      botao.addEventListener("pointerleave", desativar);
      botao.addEventListener("pointercancel", desativar);
    });
  }

  ui.btnIniciarJogo.addEventListener("click", () => {
    iniciarJogo();
  });

  ui.btnPausarJogo.addEventListener("click", () => {
    pausarOuRetomarJogo();
  });

  ui.btnReiniciarJogo.addEventListener("click", () => {
    reiniciarJogo();
  });

  ui.btnInstrucoesJogo.addEventListener("click", () => {
    const fechado = ui.instrucoesJogo.classList.toggle("hidden");
    ui.btnInstrucoesJogo.textContent = fechado ? "Ver instruções" : "Ocultar instruções";
  });

  window.addEventListener("keydown", (event) => mapearTecla(event, true));
  window.addEventListener("keyup", (event) => mapearTecla(event, false));
  window.addEventListener("blur", () => limparControles());
  window.addEventListener("resize", () => {
    const { largura, altura } = obterDimensoesCampo();
    const abelha = gameState.entidades.abelha;
    const colmeia = gameState.entidades.colmeia;
    abelha.x = limitarValor(abelha.x, abelha.size / 2, largura - abelha.size / 2);
    abelha.y = limitarValor(abelha.y, abelha.size / 2, altura - abelha.size / 2);
    colmeia.x = limitarValor(colmeia.x, colmeia.size / 2, largura - colmeia.size / 2);
    colmeia.y = limitarValor(colmeia.y, colmeia.size / 2, altura - colmeia.size / 2);
    posicionarElemento(abelha);
    posicionarElemento(colmeia);
  });

  configurarControlesTouch();
  reiniciarJogo();
  mostrarMensagem("A missão está pronta. Clique em iniciar jogo e ajude as abelhas.");
}

function initHoneyUseCards() {
  const cards = Array.from(document.querySelectorAll(".uso-card"));
  const detalheUso = document.getElementById("detalheUso");

  const useContent = {
    alimentacao: {
      title: "Alimentação",
      text: "O mel é usado em pães, bolos, chás, iogurtes, granolas e doces. Além do sabor, pode substituir parte do açúcar em receitas artesanais.",
    },
    saude: {
      title: "Saúde e bem-estar",
      text: "É comum em xaropes e preparos caseiros para garganta. Também é associado a energia natural em rotinas de estudo, esporte e trabalho.",
    },
    cosmeticos: {
      title: "Cosméticos",
      text: "Devido ao potencial hidratante, o mel aparece em sabonetes, shampoos, máscaras faciais e cremes para cuidados pessoais.",
    },
    culinaria: {
      title: "Culinária artesanal",
      text: "Na cozinha artesanal, o mel entra em molhos, marinadas, temperos, sobremesas e bebidas, ampliando sabores com identidade regional.",
    },
    naturais: {
      title: "Produtos naturais",
      text: "Também integra balas de mel, compostos com própolis, extratos e outras combinações valorizadas por consumidores de produtos naturais.",
    },
  };

  // Troca dinamicamente o conteúdo explicativo conforme o card selecionado.
  cards.forEach((card) => {
    card.addEventListener("click", () => {
      cards.forEach((item) => item.classList.remove("active"));
      card.classList.add("active");

      const key = card.dataset.uso;
      const selected = useContent[key];

      if (!selected) {
        return;
      }

      detalheUso.innerHTML = `
        <h3>${selected.title}</h3>
        <p>${selected.text}</p>
      `;
    });
  });
}

function initEconomicSimulator() {
  const kgMelInput = document.getElementById("kgMel");
  const precoMelInput = document.getElementById("precoMel");
  const qtdPropolisInput = document.getElementById("qtdPropolis");
  const precoPropolisInput = document.getElementById("precoPropolis");
  const calcularButton = document.getElementById("calcularReceita");
  const limparButton = document.getElementById("limparSimulador");
  const resultado = document.getElementById("resultadoSimulador");

  function toNumber(input) {
    return Number(input.value);
  }

  function formatCurrency(value) {
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
    }).format(value);
  }

  // Valida os campos e calcula receitas de mel e própolis com mensagem educativa.
  calcularButton.addEventListener("click", () => {
    const kgMel = toNumber(kgMelInput);
    const precoMel = toNumber(precoMelInput);
    const qtdPropolis = toNumber(qtdPropolisInput);
    const precoPropolis = toNumber(precoPropolisInput);

    const invalidValues = [kgMel, precoMel, qtdPropolis, precoPropolis].some(
      (value) => Number.isNaN(value) || value < 0
    );

    if (invalidValues) {
      resultado.innerHTML = "<p>Preencha todos os campos com números válidos e sem valores negativos.</p>";
      return;
    }

    if (kgMel === 0 && qtdPropolis === 0) {
      resultado.innerHTML = "<p>Informe pelo menos produção de mel ou de própolis para simular a receita.</p>";
      return;
    }

    const receitaMel = kgMel * precoMel;
    const receitaPropolis = qtdPropolis * precoPropolis;
    const receitaTotal = receitaMel + receitaPropolis;

    resultado.innerHTML = `
      <p><strong>Receita estimada com mel:</strong> ${formatCurrency(receitaMel)}</p>
      <p><strong>Receita estimada com própolis:</strong> ${formatCurrency(receitaPropolis)}</p>
      <p><strong>Receita total estimada:</strong> ${formatCurrency(receitaTotal)}</p>
      <p>
        A apicultura pode gerar renda e fortalecer o campo, mas resultados duradouros dependem
        de manejo sustentável, preservação ambiental e qualidade da produção.
      </p>
    `;
  });

  limparButton.addEventListener("click", () => {
    kgMelInput.value = "";
    precoMelInput.value = "";
    qtdPropolisInput.value = "";
    precoPropolisInput.value = "";
    resultado.innerHTML = "";
  });
}

function initQuiz() {
  const quizAtual = document.getElementById("quizAtual");
  const quizTotal = document.getElementById("quizTotal");
  const quizPergunta = document.getElementById("quizPergunta");
  const quizOpcoes = document.getElementById("quizOpcoes");
  const proximaPergunta = document.getElementById("proximaPergunta");
  const reiniciarQuiz = document.getElementById("reiniciarQuiz");
  const resultadoQuiz = document.getElementById("resultadoQuiz");

  const perguntas = [
    {
      pergunta: "1. Qual é o papel das abelhas na agricultura?",
      opcoes: [
        "Apenas produzir cera para colmeias.",
        "Fazer polinização e ajudar na produção de alimentos.",
        "Consumir sementes para acelerar colheitas.",
      ],
      correta: 1,
    },
    {
      pergunta: "2. O que as abelhas coletam nas flores para produzir mel?",
      opcoes: ["Néctar e pólen.", "Somente água.", "Apenas folhas secas."],
      correta: 0,
    },
    {
      pergunta: "3. Por que preservar flores nativas ajuda as abelhas?",
      opcoes: [
        "Porque reduz alimento disponível.",
        "Porque oferece alimento diversificado por mais tempo.",
        "Porque impede a polinização.",
      ],
      correta: 1,
    },
    {
      pergunta: "4. O uso exagerado de pesticidas pode prejudicar as abelhas?",
      opcoes: ["Não, nunca prejudica.", "Sim, afeta a saúde das abelhas e a biodiversidade.", "Só prejudica o mel."],
      correta: 1,
    },
    {
      pergunta: "5. O que é própolis?",
      opcoes: [
        "Um tipo de areia usada na colmeia.",
        "Uma resina processada pelas abelhas para proteção da colmeia.",
        "Apenas mel cristalizado.",
      ],
      correta: 1,
    },
    {
      pergunta: "6. Como a apicultura sustentável ajuda o meio ambiente?",
      opcoes: [
        "Aumenta biodiversidade e preserva polinizadores.",
        "Elimina todas as plantas nativas.",
        "Depende só de produção rápida, sem cuidados ambientais.",
      ],
      correta: 0,
    },
  ];

  let indiceAtual = 0;
  let respostas = new Array(perguntas.length).fill(null);
  let finalizado = false;

  quizTotal.textContent = String(perguntas.length);

  function renderQuiz() {
    const item = perguntas[indiceAtual];

    quizAtual.textContent = String(indiceAtual + 1);
    quizPergunta.textContent = item.pergunta;
    quizOpcoes.innerHTML = "";

    item.opcoes.forEach((opcao, index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "quiz-option";
      button.textContent = opcao;
      button.dataset.option = String(index);

      if (respostas[indiceAtual] === index) {
        button.classList.add("selected");
      }

      button.addEventListener("click", () => {
        respostas[indiceAtual] = index;
        renderQuiz();
      });

      quizOpcoes.appendChild(button);
    });

    if (indiceAtual === perguntas.length - 1) {
      proximaPergunta.textContent = "Ver resultado";
    } else {
      proximaPergunta.textContent = "Próxima";
    }
  }

  // Calcula pontuação final e exibe feedback personalizado conforme desempenho.
  function showQuizResult() {
    let pontos = 0;

    respostas.forEach((resposta, i) => {
      if (resposta === perguntas[i].correta) {
        pontos += 1;
      }
    });

    const percentual = Math.round((pontos / perguntas.length) * 100);
    let mensagem = "";

    if (pontos >= 5) {
      mensagem = "Excelente! Você entende a importância das abelhas.";
    } else if (pontos >= 3) {
      mensagem = "Bom resultado! Continue aprendendo sobre sustentabilidade.";
    } else {
      mensagem = "Você pode melhorar. As abelhas precisam de mais guardiões!";
    }

    resultadoQuiz.classList.remove("hidden");
    resultadoQuiz.innerHTML = `
      <p><strong>Pontuação:</strong> ${pontos} de ${perguntas.length} (${percentual}%)</p>
      <p>${mensagem}</p>
    `;

    finalizado = true;
  }

  proximaPergunta.addEventListener("click", () => {
    if (finalizado) {
      return;
    }

    if (respostas[indiceAtual] === null) {
      resultadoQuiz.classList.remove("hidden");
      resultadoQuiz.innerHTML = "<p>Selecione uma alternativa antes de continuar.</p>";
      return;
    }

    resultadoQuiz.classList.add("hidden");
    resultadoQuiz.innerHTML = "";

    if (indiceAtual < perguntas.length - 1) {
      indiceAtual += 1;
      renderQuiz();
      return;
    }

    showQuizResult();
  });

  reiniciarQuiz.addEventListener("click", () => {
    indiceAtual = 0;
    respostas = new Array(perguntas.length).fill(null);
    finalizado = false;
    resultadoQuiz.classList.add("hidden");
    resultadoQuiz.innerHTML = "";
    proximaPergunta.textContent = "Próxima";
    renderQuiz();
  });

  renderQuiz();
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}