/* =========================================================
   Pão Fraterno — Comportamento da Home
   Depende de data.js (carregado antes deste arquivo).
   ========================================================= */

(function () {
  'use strict';

  /* ---------- Menu mobile (hambúrguer) ---------- */
  function initMenuMobile() {
    const toggle = document.querySelector('.nav-toggle');
    const menu = document.getElementById('nav-menu');
    if (!toggle || !menu) return;

    const fechar = () => {
      menu.classList.remove('is-aberto');
      toggle.setAttribute('aria-expanded', 'false');
      toggle.setAttribute('aria-label', 'Abrir menu');
    };

    toggle.addEventListener('click', () => {
      const aberto = menu.classList.toggle('is-aberto');
      toggle.setAttribute('aria-expanded', String(aberto));
      toggle.setAttribute('aria-label', aberto ? 'Fechar menu' : 'Abrir menu');
    });

    // Fecha ao clicar num link do menu.
    menu.querySelectorAll('a').forEach((link) =>
      link.addEventListener('click', fechar)
    );

    // Fecha com Esc.
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && menu.classList.contains('is-aberto')) {
        fechar();
        toggle.focus();
      }
    });

    // Fecha ao voltar para desktop.
    window.addEventListener('resize', () => {
      if (window.innerWidth > 900) fechar();
    });
  }

  /* ---------- Carrossel ---------- */
  function initCarrossel() {
    const carrossel = document.querySelector('[data-carrossel]');
    if (!carrossel) return;

    const trilho = carrossel.querySelector('.carrossel__trilho');
    const slides = Array.from(carrossel.querySelectorAll('.carrossel__slide'));
    const pontos = Array.from(carrossel.querySelectorAll('.carrossel__ponto'));
    const btnAnterior = carrossel.querySelector('.carrossel__seta--anterior');
    const btnProximo = carrossel.querySelector('.carrossel__seta--proximo');
    const btnPausa = carrossel.querySelector('.carrossel__pausa');
    const iconePausa = carrossel.querySelector('.carrossel__pausa-icone');
    const textoPausa = carrossel.querySelector('.carrossel__pausa-texto');
    const prefereReduzido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let atual = 0;
    let timer = null;
    let timerToque = null;
    let pausadoManual = false;
    let pausadoFoco = false;
    let pausadoMouse = false;
    let pausadoToque = false;

    function ir(indice) {
      atual = (indice + slides.length) % slides.length;
      trilho.style.transform = `translateX(-${atual * 100}%)`;
      pontos.forEach((p, i) => p.classList.toggle('is-ativo', i === atual));
      slides.forEach((s, i) => s.setAttribute('aria-hidden', String(i !== atual)));
    }

    function proximo() { ir(atual + 1); }
    function anterior() { ir(atual - 1); }

    function podeRodar() {
      return !prefereReduzido && !pausadoManual && !pausadoFoco && !pausadoMouse && !pausadoToque;
    }

    function iniciarAuto() {
      pararAuto();
      timer = setInterval(proximo, 5000);
    }
    function pararAuto() {
      if (timer) clearInterval(timer);
      timer = null;
    }
    function atualizarAuto() {
      if (podeRodar()) iniciarAuto();
      else pararAuto();
    }

    function atualizarBotaoPausa() {
      if (!btnPausa) return;
      btnPausa.setAttribute('aria-pressed', String(pausadoManual));
      if (iconePausa) iconePausa.textContent = pausadoManual ? '▶' : '❚❚';
      if (textoPausa) textoPausa.textContent = pausadoManual ? 'Retomar rotação' : 'Pausar rotação';
    }

    btnProximo && btnProximo.addEventListener('click', () => { proximo(); atualizarAuto(); });
    btnAnterior && btnAnterior.addEventListener('click', () => { anterior(); atualizarAuto(); });
    pontos.forEach((p, i) =>
      p.addEventListener('click', () => { ir(i); atualizarAuto(); })
    );

    btnPausa && btnPausa.addEventListener('click', () => {
      pausadoManual = !pausadoManual;
      atualizarBotaoPausa();
      atualizarAuto();
    });

    carrossel.addEventListener('mouseenter', () => { pausadoMouse = true; atualizarAuto(); });
    carrossel.addEventListener('mouseleave', () => { pausadoMouse = false; atualizarAuto(); });

    carrossel.addEventListener('focusin', () => { pausadoFoco = true; atualizarAuto(); });
    carrossel.addEventListener('focusout', (e) => {
      if (!carrossel.contains(e.relatedTarget)) {
        pausadoFoco = false;
        atualizarAuto();
      }
    });

    carrossel.addEventListener('touchstart', () => {
      pausadoToque = true;
      if (timerToque) clearTimeout(timerToque);
      atualizarAuto();
    }, { passive: true });
    carrossel.addEventListener('touchend', () => {
      if (timerToque) clearTimeout(timerToque);
      timerToque = setTimeout(() => {
        pausadoToque = false;
        atualizarAuto();
      }, 3000);
    }, { passive: true });

    atualizarBotaoPausa();
    ir(0);
    atualizarAuto();
  }

  /* ---------- Avisos (render + expandir) ---------- */
  function initAvisos() {
    const lista = document.getElementById('lista-avisos');
    if (!lista || typeof AVISOS_MOCK === 'undefined') return;

    lista.innerHTML = AVISOS_MOCK.map((aviso, i) => `
      <article class="aviso${i === 0 ? ' is-aberto' : ''}">
        <button class="aviso__cabecalho" type="button"
                aria-expanded="${i === 0}" aria-controls="aviso-corpo-${aviso.id}">
          <span class="aviso__data">${aviso.data}</span>
          <span class="aviso__titulo">${aviso.titulo}</span>
          <span class="aviso__seta" aria-hidden="true">${i === 0 ? '▲' : '▼'}</span>
        </button>
        <div class="aviso__corpo" id="aviso-corpo-${aviso.id}">
          <div class="aviso__corpo-interno">
            <p class="aviso__texto">${aviso.conteudo}</p>
          </div>
        </div>
      </article>
    `).join('');

    lista.querySelectorAll('.aviso__cabecalho').forEach((botao) => {
      botao.addEventListener('click', () => {
        const aviso = botao.closest('.aviso');
        const aberto = aviso.classList.toggle('is-aberto');
        botao.setAttribute('aria-expanded', String(aberto));
        const seta = botao.querySelector('.aviso__seta');
        if (seta) seta.textContent = aberto ? '▲' : '▼';
      });
    });
  }

  /* ---------- Lista de itens (render + filtros) ---------- */
  function initItens() {
    const lista = document.getElementById('lista-itens');
    const filtros = document.querySelector('[data-filtros]');
    if (!lista || typeof ITENS_MOCK === 'undefined') return;

    let categoriaAtiva = 'Todos';

    function ordenados() {
      return [...ITENS_MOCK].sort(
        (a, b) => URGENCIA_INFO[a.urgencia].ordem - URGENCIA_INFO[b.urgencia].ordem
      );
    }

    function render() {
      const itens = ordenados().filter(
        (item) => categoriaAtiva === 'Todos' || item.categoria === categoriaAtiva
      );

      if (itens.length === 0) {
        lista.innerHTML = '<p class="lista-vazia">Nenhum item nesta categoria no momento.</p>';
        return;
      }

      lista.innerHTML = itens.map((item) => {
        const u = URGENCIA_INFO[item.urgencia];
        return `
          <article class="item-doacao">
            <div>
              <p class="item-doacao__nome">${item.nome}</p>
              <p class="item-doacao__categoria">${item.categoria}</p>
            </div>
            <span class="badge-urgencia badge-urgencia--${item.urgencia}">${u.rotulo}</span>
          </article>
        `;
      }).join('');
    }

    if (filtros) {
      filtros.querySelectorAll('.filtro').forEach((botao) => {
        botao.addEventListener('click', () => {
          filtros.querySelectorAll('.filtro').forEach((b) => {
            b.classList.remove('is-ativo');
            b.setAttribute('aria-pressed', 'false');
          });
          botao.classList.add('is-ativo');
          botao.setAttribute('aria-pressed', 'true');
          categoriaAtiva = botao.dataset.categoria;
          render();
        });
      });
    }

    render();
  }

  /* ---------- Copiar chave PIX ---------- */
  function initPix() {
    const botoes = document.querySelectorAll('[data-copiar-pix]');
    if (!botoes.length) return;

    async function copiar(texto) {
      try {
        if (navigator.clipboard && window.isSecureContext) {
          await navigator.clipboard.writeText(texto);
          return true;
        }
      } catch (e) {
        /* cai no fallback abaixo */
      }
      // Fallback para contextos não seguros (ex.: file://).
      try {
        const area = document.createElement('textarea');
        area.value = texto;
        area.style.position = 'fixed';
        area.style.opacity = '0';
        document.body.appendChild(area);
        area.select();
        const ok = document.execCommand('copy');
        document.body.removeChild(area);
        return ok;
      } catch (e) {
        return false;
      }
    }

    botoes.forEach((botao) => {
      const textoOriginal = botao.textContent;
      botao.addEventListener('click', async () => {
        const chave = botao.dataset.copiarPix || (typeof CHAVE_PIX !== 'undefined' ? CHAVE_PIX : '');
        const ok = await copiar(chave);
        mostrarToast(ok ? '✓ Chave Pix copiada!' : 'Não foi possível copiar. Copie manualmente.');
        if (ok) {
          botao.textContent = 'Copiado!';
          setTimeout(() => { botao.textContent = textoOriginal; }, 2000);
        }
      });
    });
  }

  /* ---------- Toast ---------- */
  let toastTimer = null;
  function mostrarToast(mensagem) {
    let toast = document.querySelector('.toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.className = 'toast';
      toast.setAttribute('role', 'status');
      toast.setAttribute('aria-live', 'polite');
      document.body.appendChild(toast);
    }
    toast.textContent = mensagem;
    toast.classList.add('is-visivel');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('is-visivel'), 2800);
  }

  /* ---------- Formulário de voluntário (mock) ---------- */
  function initFormVoluntario() {
    const form = document.getElementById('form-voluntario');
    if (!form) return;

    const nome = document.getElementById('vol-nome');
    const whats = document.getElementById('vol-whats');
    const email = document.getElementById('vol-email');
    const sucesso = document.getElementById('vol-sucesso');
    const erroNome = document.getElementById('vol-nome-erro');
    const erroWhats = document.getElementById('vol-whats-erro');
    const erroEmail = document.getElementById('vol-email-erro');
    const erroHorarios = document.getElementById('vol-horarios-erro');
    const grupoHorarios = form.querySelector('.horarios');

    function mostrarErro(input, elemento, mensagem) {
      elemento.textContent = mensagem;
      elemento.hidden = false;
      if (input) input.setAttribute('aria-invalid', 'true');
    }

    function limparErro(input, elemento) {
      elemento.textContent = '';
      elemento.hidden = true;
      if (input) input.removeAttribute('aria-invalid');
    }

    function apenasDigitos(valor) {
      return valor.replace(/\D/g, '').slice(0, 11);
    }

    function mascararWhatsApp(valor) {
      const digitos = apenasDigitos(valor);
      if (!digitos) return '';
      const ddd = digitos.slice(0, 2);
      const resto = digitos.slice(2);
      if (digitos.length <= 2) return `(${ddd}`;
      if (resto.length <= 4) return `(${ddd}) ${resto}`;
      const corte = digitos.length > 10 ? 5 : 4;
      return `(${ddd}) ${resto.slice(0, corte)}-${resto.slice(corte)}`;
    }

    function emailValido(valor) {
      return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(valor);
    }

    function limparTodosOsErros() {
      limparErro(nome, erroNome);
      limparErro(whats, erroWhats);
      limparErro(email, erroEmail);
      erroHorarios.textContent = '';
      erroHorarios.hidden = true;
      grupoHorarios.classList.remove('is-invalido');
    }

    function lerHorariosSelecionados() {
      return Array.from(form.querySelectorAll('input[name="horario"]:checked'));
    }

    function validar() {
      let primeiroInvalido = null;

      if (!nome.value.trim()) {
        mostrarErro(nome, erroNome, 'Informe seu nome.');
        primeiroInvalido = primeiroInvalido || nome;
      } else {
        limparErro(nome, erroNome);
      }

      const digitos = apenasDigitos(whats.value);
      if (digitos.length === 0) {
        mostrarErro(whats, erroWhats, 'Informe seu WhatsApp para a equipe chamar você.');
        primeiroInvalido = primeiroInvalido || whats;
      } else if (digitos.length !== 10 && digitos.length !== 11) {
        mostrarErro(whats, erroWhats, 'Confira o número: use DDD + número.');
        primeiroInvalido = primeiroInvalido || whats;
      } else {
        limparErro(whats, erroWhats);
      }

      const valorEmail = email.value.trim();
      if (valorEmail && !emailValido(valorEmail)) {
        mostrarErro(email, erroEmail, 'Confira o e-mail.');
        primeiroInvalido = primeiroInvalido || email;
      } else {
        limparErro(email, erroEmail);
      }

      if (lerHorariosSelecionados().length === 0) {
        erroHorarios.textContent = 'Escolha ao menos um horário.';
        erroHorarios.hidden = false;
        grupoHorarios.classList.add('is-invalido');
        const primeiroHorario = form.querySelector('input[name="horario"]');
        primeiroInvalido = primeiroInvalido || primeiroHorario;
      } else {
        erroHorarios.textContent = '';
        erroHorarios.hidden = true;
        grupoHorarios.classList.remove('is-invalido');
      }

      return primeiroInvalido;
    }

    whats.addEventListener('input', () => {
      whats.value = mascararWhatsApp(whats.value);
      limparErro(whats, erroWhats);
      if (sucesso) sucesso.hidden = true;
    });

    nome.addEventListener('input', () => {
      limparErro(nome, erroNome);
      if (sucesso) sucesso.hidden = true;
    });

    email.addEventListener('input', () => {
      limparErro(email, erroEmail);
      if (sucesso) sucesso.hidden = true;
    });

    form.querySelectorAll('input[name="horario"]').forEach((checkbox) => {
      checkbox.addEventListener('change', () => {
        erroHorarios.textContent = '';
        erroHorarios.hidden = true;
        grupoHorarios.classList.remove('is-invalido');
        if (sucesso) sucesso.hidden = true;
      });
    });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (sucesso) sucesso.hidden = true;

      const primeiroInvalido = validar();
      if (primeiroInvalido) {
        primeiroInvalido.focus();
        return;
      }

      form.reset();
      limparTodosOsErros();
      if (sucesso) sucesso.hidden = false;
    });
  }

  /* ---------- Data da lista ---------- */
  function initDataLista() {
    const elemento = document.querySelector('.itens-cabecalho__atualizado');
    if (!elemento || typeof LISTA_ATUALIZADA_EM === 'undefined') return;
    elemento.textContent = `Atualizado em ${LISTA_ATUALIZADA_EM}`;
  }

  /* ---------- Destaque do item de menu durante a rolagem ---------- */
  function initScrollSpy() {
    const links = Array.from(document.querySelectorAll('.nav-menu__link[href^="#"]'));
    if (!links.length) return;

    const navbar = document.querySelector('.navbar');
    const alvos = links
      .map((link) => ({
        link,
        elemento: document.querySelector(link.getAttribute('href')),
      }))
      .filter((alvo) => alvo.elemento);

    if (!alvos.length) return;

    let agendado = false;

    function atualizar() {
      agendado = false;
      const alturaCabecalho = navbar ? navbar.offsetHeight : 0;
      const posicao = window.scrollY + alturaCabecalho + 24;
      let ativo = alvos[0];

      alvos.forEach((alvo) => {
        const topo = alvo.elemento.getBoundingClientRect().top + window.scrollY;
        if (topo <= posicao) ativo = alvo;
      });

      links.forEach((link) => link.removeAttribute('aria-current'));
      ativo.link.setAttribute('aria-current', 'page');
    }

    function agendar() {
      if (agendado) return;
      agendado = true;
      window.requestAnimationFrame(atualizar);
    }

    window.addEventListener('scroll', agendar, { passive: true });
    window.addEventListener('resize', agendar);
    atualizar();
  }

  /* ---------- Init ---------- */
  document.addEventListener('DOMContentLoaded', () => {
    initMenuMobile();
    initCarrossel();
    initAvisos();
    initItens();
    initDataLista();
    initPix();
    initFormVoluntario();
    initScrollSpy();
  });
})();
