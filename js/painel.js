/* =========================================================
   Pão Fraterno — Painel administrativo (painel.html)
   Página protegida: exige sessão (mock) feita no login.
   Depende de auth.js e data.js (carregados antes).

   CRUD em memória (sem backend): os dados vivem apenas
   durante a sessão da página.
   ========================================================= */

(function () {
  'use strict';

  /* ---------- Guarda de rota ----------
     Se não houver sessão, volta para o login antes de montar. */
  if (!PaoFraternoAuth.estaLogado()) {
    window.location.replace('admin.html');
    return;
  }

  // Cópias de trabalho dos dados mockados (não altera o original).
  let avisos = typeof AVISOS_MOCK !== 'undefined' ? AVISOS_MOCK.map((a) => ({ ...a })) : [];
  let itens = typeof ITENS_MOCK !== 'undefined' ? ITENS_MOCK.map((i) => ({ ...i })) : [];
  let proximoIdAviso = Math.max(0, ...avisos.map((a) => a.id)) + 1;
  let proximoIdItem = Math.max(0, ...itens.map((i) => i.id)) + 1;

  // Estado do modal em edição.
  let modalContexto = null; // { tipo: 'aviso'|'item', id: number|null, snapshot: string }

  const modalAviso = document.getElementById('modal-aviso');
  const formAviso = document.getElementById('form-aviso');
  const modalItem = document.getElementById('modal-item');
  const formItem = document.getElementById('form-item');
  const modalExcluir = document.getElementById('modal-excluir');
  const modalDescartar = document.getElementById('modal-descartar');

  // Pilha de modais abertos e foco para retorno.
  const pilhaModais = [];
  let modalAtual = null;
  let acaoExcluir = null;
  let modalParaDescartar = null;

  const AJUDA_URGENCIA = {
    urgente: 'Está faltando agora. Ex.: acabou o arroz.',
    necessario: 'Vamos precisar nas próximas semanas. Ex.: o estoque de legumes está baixo.',
    suficiente: 'Não precisa doar por enquanto. Ex.: já temos o suficiente de macarrão.',
  };

  /* ---------- Abas ---------- */
  function initAbas() {
    const abas = document.querySelectorAll('.aba');
    const secoes = document.querySelectorAll('.painel-secao');
    abas.forEach((aba) => {
      aba.addEventListener('click', () => {
        abas.forEach((a) => {
          a.classList.remove('is-ativa');
          a.setAttribute('aria-selected', 'false');
        });
        aba.classList.add('is-ativa');
        aba.setAttribute('aria-selected', 'true');
        const alvo = aba.dataset.aba;
        secoes.forEach((s) => s.classList.toggle('is-ativa', s.id === alvo));
      });
    });
  }

  /* ---------- Render: avisos ---------- */
  function renderAvisos() {
    const tbody = document.getElementById('tbody-avisos');
    if (!tbody) return;

    if (avisos.length === 0) {
      tbody.innerHTML = '<tr><td colspan="3">Nenhum aviso publicado.</td></tr>';
      return;
    }

    tbody.innerHTML = avisos.map((aviso) => `
      <tr>
        <td class="tabela__nome" data-rotulo="Título">${escapar(aviso.titulo)}</td>
        <td class="tabela__data" data-rotulo="Data">${escapar(aviso.data)}</td>
        <td class="col-acoes">
          <div class="tabela__acoes">
            <button class="btn-icone" type="button" data-editar-aviso="${aviso.id}">Editar</button>
            <button class="btn-icone btn-icone--perigo" type="button" data-excluir-aviso="${aviso.id}">Excluir</button>
          </div>
        </td>
      </tr>
    `).join('');
  }

  /* ---------- Render: itens ---------- */
  function renderItens() {
    const tbody = document.getElementById('tbody-itens');
    if (!tbody) return;

    const ordenados = [...itens].sort(
      (a, b) => URGENCIA_INFO[a.urgencia].ordem - URGENCIA_INFO[b.urgencia].ordem
    );

    if (ordenados.length === 0) {
      tbody.innerHTML = '<tr><td colspan="4">Nenhum item cadastrado.</td></tr>';
      return;
    }

    tbody.innerHTML = ordenados.map((item) => {
      const u = URGENCIA_INFO[item.urgencia];
      return `
        <tr>
          <td class="tabela__nome" data-rotulo="Item">${escapar(item.nome)}</td>
          <td data-rotulo="Categoria">${escapar(item.categoria)}</td>
          <td data-rotulo="Urgência">
            <span class="badge-urgencia badge-urgencia--${item.urgencia}">${u.rotulo}</span>
          </td>
          <td class="col-acoes">
            <div class="tabela__acoes">
              <button class="btn-icone" type="button" data-editar-item="${item.id}">Editar</button>
              <button class="btn-icone btn-icone--perigo" type="button" data-excluir-item="${item.id}">Excluir</button>
            </div>
          </td>
        </tr>
      `;
    }).join('');
  }

  /* ---------- Datas e ajuda de urgência ---------- */
  function dataDeHoje() {
    return typeof formatarDataBR === 'function'
      ? formatarDataBR(new Date())
      : new Date().toLocaleDateString('pt-BR');
  }

  function marcarListaAtualizada() {
    if (typeof LISTA_ATUALIZADA_EM !== 'undefined') {
      LISTA_ATUALIZADA_EM = dataDeHoje();
    }
  }

  function atualizarAjudaUrgencia() {
    const select = document.getElementById('item-urgencia');
    const ajuda = document.getElementById('item-urgencia-ajuda');
    if (!select || !ajuda) return;
    ajuda.textContent = AJUDA_URGENCIA[select.value] || '';
  }

  /* ---------- Validação dos campos ---------- */
  function mostrarErroCampo(input, erro, mensagem) {
    if (!input || !erro) return;
    erro.textContent = mensagem;
    erro.hidden = false;
    input.setAttribute('aria-invalid', 'true');
  }

  function limparErroCampo(input, erro) {
    if (!input || !erro) return;
    erro.textContent = '';
    erro.hidden = true;
    input.removeAttribute('aria-invalid');
  }

  function camposAviso() {
    return [
      {
        input: document.getElementById('aviso-titulo'),
        erro: document.getElementById('aviso-titulo-erro'),
        mensagem: 'Preencha o título.',
      },
      {
        input: document.getElementById('aviso-conteudo'),
        erro: document.getElementById('aviso-conteudo-erro'),
        mensagem: 'Preencha o conteúdo do aviso.',
      },
    ];
  }

  function camposItem() {
    return [
      {
        input: document.getElementById('item-nome'),
        erro: document.getElementById('item-nome-erro'),
        mensagem: 'Informe o nome do item.',
      },
    ];
  }

  function validarCampos(campos) {
    let primeiroInvalido = null;
    campos.forEach(({ input, erro, mensagem }) => {
      if (!input) return;
      if (!input.value.trim()) {
        mostrarErroCampo(input, erro, mensagem);
        primeiroInvalido = primeiroInvalido || input;
      } else {
        limparErroCampo(input, erro);
      }
    });
    return primeiroInvalido;
  }

  function limparCampos(campos) {
    campos.forEach(({ input, erro }) => limparErroCampo(input, erro));
  }

  /* ---------- Modal: aviso ---------- */
  function abrirModalAviso(id) {
    modalContexto = { tipo: 'aviso', id: id ?? null, snapshot: '' };
    const titulo = document.getElementById('modal-aviso-titulo');
    const inputTitulo = document.getElementById('aviso-titulo');
    const inputData = document.getElementById('aviso-data');
    const inputConteudo = document.getElementById('aviso-conteudo');

    limparCampos(camposAviso());

    if (id != null) {
      const aviso = avisos.find((a) => a.id === id);
      titulo.textContent = 'Editar aviso';
      inputTitulo.value = aviso.titulo;
      inputData.value = aviso.data;
      inputConteudo.value = aviso.conteudo;
    } else {
      titulo.textContent = 'Novo aviso';
      formAviso.reset();
      inputData.value = dataDeHoje();
    }

    modalContexto.snapshot = serializar(formAviso);
    abrirModal(modalAviso);
  }

  function salvarAviso(e) {
    e.preventDefault();
    const inputData = document.getElementById('aviso-data');
    const primeiroInvalido = validarCampos(camposAviso());
    if (primeiroInvalido) {
      primeiroInvalido.focus();
      return;
    }

    const dados = {
      titulo: document.getElementById('aviso-titulo').value.trim(),
      data: inputData.value.trim() || dataDeHoje(),
      conteudo: document.getElementById('aviso-conteudo').value.trim(),
    };

    if (modalContexto.id != null) {
      const aviso = avisos.find((a) => a.id === modalContexto.id);
      Object.assign(aviso, dados);
    } else {
      avisos.unshift({ id: proximoIdAviso++, ...dados });
    }
    renderAvisos();
    fecharModal(modalAviso);
  }

  /* ---------- Modal: item ---------- */
  function abrirModalItem(id) {
    modalContexto = { tipo: 'item', id: id ?? null, snapshot: '' };
    const titulo = document.getElementById('modal-item-titulo');
    const inputNome = document.getElementById('item-nome');
    const inputCategoria = document.getElementById('item-categoria');
    const inputUrgencia = document.getElementById('item-urgencia');

    limparCampos(camposItem());

    if (id != null) {
      const item = itens.find((i) => i.id === id);
      titulo.textContent = 'Editar item';
      inputNome.value = item.nome;
      inputCategoria.value = item.categoria;
      inputUrgencia.value = item.urgencia;
    } else {
      titulo.textContent = 'Novo item';
      formItem.reset();
    }

    atualizarAjudaUrgencia();
    modalContexto.snapshot = serializar(formItem);
    abrirModal(modalItem);
  }

  function salvarItem(e) {
    e.preventDefault();
    const primeiroInvalido = validarCampos(camposItem());
    if (primeiroInvalido) {
      primeiroInvalido.focus();
      return;
    }

    const dados = {
      nome: document.getElementById('item-nome').value.trim(),
      categoria: document.getElementById('item-categoria').value,
      urgencia: document.getElementById('item-urgencia').value,
    };

    if (modalContexto.id != null) {
      const item = itens.find((i) => i.id === modalContexto.id);
      Object.assign(item, dados);
    } else {
      itens.push({ id: proximoIdItem++, ...dados });
    }
    marcarListaAtualizada();
    renderItens();
    fecharModal(modalItem);
  }

  /* ---------- Confirmação de exclusão ---------- */
  function abrirConfirmacaoExclusao(tipo, id) {
    const titulo = document.getElementById('modal-excluir-titulo');
    const texto = document.getElementById('modal-excluir-texto');
    if (!titulo || !texto) return;

    if (tipo === 'aviso') {
      const aviso = avisos.find((a) => a.id === id);
      if (!aviso) return;
      titulo.textContent = 'Excluir aviso?';
      texto.textContent = `“${aviso.titulo}” será removido do site.`;
      acaoExcluir = () => {
        avisos = avisos.filter((a) => a.id !== id);
        renderAvisos();
      };
    } else {
      const item = itens.find((i) => i.id === id);
      if (!item) return;
      titulo.textContent = 'Excluir item?';
      texto.textContent = `“${item.nome}” será removido do site.`;
      acaoExcluir = () => {
        itens = itens.filter((i) => i.id !== id);
        marcarListaAtualizada();
        renderItens();
      };
    }

    abrirModal(modalExcluir, '#modal-excluir-cancelar');
  }

  function confirmarExclusao() {
    if (!acaoExcluir) return;
    const acao = acaoExcluir;
    acaoExcluir = null;
    acao();
    fecharModal(modalExcluir);
  }

  /* ---------- Modal: utilitários ---------- */
  function serializar(form) {
    return Array.from(form.querySelectorAll('input, textarea, select'))
      .map((el) => `${el.id || el.name}=${el.type === 'checkbox' ? el.checked : el.value}`)
      .join('|');
  }

  function temAlteracoes(form) {
    return Boolean(modalContexto) && modalContexto.snapshot !== serializar(form);
  }

  function focaveisDoModal(modal) {
    return Array.from(
      modal.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')
    ).filter((el) => !el.disabled && el.offsetParent !== null);
  }

  function definirFundoInerte(ativo) {
    document.querySelectorAll('main, header').forEach((el) => {
      if (ativo) el.setAttribute('inert', '');
      else el.removeAttribute('inert');
    });
  }

  function abrirModal(modal, seletorFoco) {
    const anterior = pilhaModais[pilhaModais.length - 1];
    if (anterior) anterior.modal.setAttribute('inert', '');
    else definirFundoInerte(true);

    pilhaModais.push({ modal, foco: document.activeElement });
    modalAtual = modal;
    modal.classList.add('is-aberto');
    modal.setAttribute('aria-hidden', 'false');
    modal.removeAttribute('inert');

    const alvo =
      (seletorFoco && modal.querySelector(seletorFoco)) ||
      modal.querySelector('input, textarea, select') ||
      focaveisDoModal(modal)[0];

    if (alvo) alvo.focus();
  }

  function fecharModal(modal) {
    const indice = pilhaModais.findIndex((item) => item.modal === modal);
    if (indice === -1) return;

    const item = pilhaModais.pop();
    item.modal.classList.remove('is-aberto');
    item.modal.setAttribute('aria-hidden', 'true');
    item.modal.removeAttribute('inert');

    const anterior = pilhaModais[pilhaModais.length - 1];
    if (anterior) {
      anterior.modal.removeAttribute('inert');
      modalAtual = anterior.modal;
    } else {
      definirFundoInerte(false);
      modalAtual = null;
    }

    if (item.foco && item.foco.isConnected) item.foco.focus();
  }

  function solicitarFechamento(modal) {
    if (!modal) return;

    if (modal === modalDescartar) {
      modalParaDescartar = null;
      fecharModal(modalDescartar);
      return;
    }

    if (modal === modalExcluir) {
      acaoExcluir = null;
      fecharModal(modalExcluir);
      return;
    }

    const form = modal === modalAviso ? formAviso : modal === modalItem ? formItem : null;
    if (form && temAlteracoes(form)) {
      modalParaDescartar = modal;
      abrirModal(modalDescartar, '#modal-descartar-continuar');
      return;
    }

    fecharModal(modal);
  }

  function confirmarDescarte() {
    const pendente = modalParaDescartar;
    modalParaDescartar = null;
    fecharModal(modalDescartar);
    if (pendente) fecharModal(pendente);
  }

  function aoPressionarTecla(e) {
    if (!modalAtual) return;

    if (e.key === 'Escape') {
      e.preventDefault();
      solicitarFechamento(modalAtual);
      return;
    }

    if (e.key !== 'Tab') return;

    const focaveis = focaveisDoModal(modalAtual);
    if (!focaveis.length) {
      e.preventDefault();
      return;
    }

    const primeiro = focaveis[0];
    const ultimo = focaveis[focaveis.length - 1];

    if (!modalAtual.contains(document.activeElement)) {
      e.preventDefault();
      primeiro.focus();
      return;
    }

    if (e.shiftKey && document.activeElement === primeiro) {
      e.preventDefault();
      ultimo.focus();
    } else if (!e.shiftKey && document.activeElement === ultimo) {
      e.preventDefault();
      primeiro.focus();
    }
  }

  /* ---------- Sair ---------- */
  function initSair() {
    document.querySelectorAll('[data-sair]').forEach((btnSair) => {
      btnSair.addEventListener('click', (e) => {
        e.preventDefault();
        PaoFraternoAuth.logout();
        window.location.replace('admin.html');
      });
    });
  }

  /* ---------- Delegação de eventos ---------- */
  function initEventos() {
    const btnNovoAviso = document.getElementById('btn-novo-aviso');
    const btnNovoItem = document.getElementById('btn-novo-item');
    btnNovoAviso && btnNovoAviso.addEventListener('click', () => abrirModalAviso(null));
    btnNovoItem && btnNovoItem.addEventListener('click', () => abrirModalItem(null));

    document.addEventListener('click', (e) => {
      const alvo = e.target;
      if (alvo.dataset.editarAviso) abrirModalAviso(Number(alvo.dataset.editarAviso));
      if (alvo.dataset.excluirAviso) abrirConfirmacaoExclusao('aviso', Number(alvo.dataset.excluirAviso));
      if (alvo.dataset.editarItem) abrirModalItem(Number(alvo.dataset.editarItem));
      if (alvo.dataset.excluirItem) abrirConfirmacaoExclusao('item', Number(alvo.dataset.excluirItem));
    });

    formAviso && formAviso.addEventListener('submit', salvarAviso);
    formItem && formItem.addEventListener('submit', salvarItem);

    document.querySelectorAll('[data-fechar-modal]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const modal = btn.closest('.modal');
        if (modal) solicitarFechamento(modal);
      });
    });

    document.querySelectorAll('[data-descartar-continuar]').forEach((btn) => {
      btn.addEventListener('click', () => {
        modalParaDescartar = null;
        fecharModal(modalDescartar);
      });
    });

    const btnConfirmarExclusao = document.getElementById('modal-excluir-confirmar');
    btnConfirmarExclusao && btnConfirmarExclusao.addEventListener('click', confirmarExclusao);

    const btnConfirmarDescarte = document.getElementById('modal-descartar-confirmar');
    btnConfirmarDescarte && btnConfirmarDescarte.addEventListener('click', confirmarDescarte);

    [
      ...camposAviso(),
      ...camposItem(),
    ].forEach(({ input, erro }) => {
      if (!input) return;
      input.addEventListener('input', () => limparErroCampo(input, erro));
    });

    const selectUrgencia = document.getElementById('item-urgencia');
    selectUrgencia && selectUrgencia.addEventListener('change', atualizarAjudaUrgencia);

    document.addEventListener('keydown', aoPressionarTecla);
  }

  /* ---------- Helper: escapar HTML ---------- */
  function escapar(texto) {
    const div = document.createElement('div');
    div.textContent = texto;
    return div.innerHTML;
  }

  /* ---------- Menu mobile ---------- */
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

    menu.querySelectorAll('a').forEach((link) =>
      link.addEventListener('click', fechar)
    );

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && menu.classList.contains('is-aberto') && !modalAtual) {
        fechar();
        toggle.focus();
      }
    });

    window.addEventListener('resize', () => {
      if (window.innerWidth > 900) fechar();
    });
  }

  /* ---------- Init ---------- */
  document.addEventListener('DOMContentLoaded', () => {
    initAbas();
    initEventos();
    initSair();
    initMenuMobile();
    atualizarAjudaUrgencia();
    renderAvisos();
    renderItens();
  });
})();
