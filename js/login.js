/* =========================================================
   Pão Fraterno — Login (admin.html)
   Autentica (mock) e redireciona para o painel protegido.

   Observações:
   - Não há backend. O login é apenas simulação de interface
     (admin / admin).
   - A sessão vive em sessionStorage; se indisponível (file://,
     modo privado), usamos uma variável de módulo como reserva,
     e ainda assim seguimos para o painel.
   ========================================================= */

(function () {
  'use strict';

  const USUARIO_MOCK = 'admin';
  const SENHA_MOCK = 'admin';

  function initLogin() {
    const form = document.getElementById('form-login');
    const erro = document.getElementById('login-erro');
    if (!form) return;

    // Se já estiver logado, vai direto ao painel.
    if (PaoFraternoAuth.estaLogado()) {
      window.location.replace('painel.html');
      return;
    }

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const usuario = document.getElementById('login-usuario').value.trim();
      const senha = document.getElementById('login-senha').value;

      if (usuario === USUARIO_MOCK && senha === SENHA_MOCK) {
        erro.classList.remove('is-visivel');
        PaoFraternoAuth.login();
        window.location.href = 'painel.html';
      } else {
        erro.classList.add('is-visivel');
      }
    });
  }

  function initSenha() {
    const senha = document.getElementById('login-senha');
    const botao = document.getElementById('btn-mostrar-senha');
    const caps = document.getElementById('caps-aviso');
    if (!senha || !botao) return;

    botao.addEventListener('click', () => {
      const visivel = senha.type === 'text';
      senha.type = visivel ? 'password' : 'text';
      botao.setAttribute('aria-pressed', String(!visivel));
      botao.setAttribute('aria-label', visivel ? 'Mostrar senha' : 'Ocultar senha');
      senha.focus();
    });

    function atualizarCaps(e) {
      if (!caps || typeof e.getModifierState !== 'function') return;
      caps.hidden = !e.getModifierState('CapsLock');
    }

    senha.addEventListener('keydown', atualizarCaps);
    senha.addEventListener('keyup', atualizarCaps);
    senha.addEventListener('blur', () => {
      if (caps) caps.hidden = true;
    });
  }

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
      if (e.key === 'Escape' && menu.classList.contains('is-aberto')) {
        fechar();
        toggle.focus();
      }
    });

    window.addEventListener('resize', () => {
      if (window.innerWidth > 900) fechar();
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    initLogin();
    initSenha();
    initMenuMobile();
  });
})();
