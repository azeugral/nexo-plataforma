/* Nexo · criar conta e entrar (simulação: tudo fica no localStorage deste navegador) */
window.NXConta = (() => {
  const { ls, hash, esc } = NX;
  const K = { contas: 'nexo.contas', sessao: 'nexo.sessao' };
  const contas = () => ls.ler(K.contas, {});
  const salvarContas = c => ls.gravar(K.contas, c);
  const sessao = () => ls.ler(K.sessao);
  const emailOk = e => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e);
  const DEMO = { email: 'demo@nexo.app', senha: 'demo1234', nome: 'Conta de demonstração' };

  function abrirPainel(email, alvo = '') {
    ls.gravar(K.sessao, { email, desde: Date.now() });
    location.href = 'app.html' + alvo;
  }
  async function entrarDemo(alvo = '') {
    const c = contas();
    if (!c[DEMO.email]) { c[DEMO.email] = { nome: DEMO.nome, hash: await hash(DEMO.senha), criada: Date.now(), duasEtapas: false }; salvarContas(c); }
    abrirPainel(DEMO.email, alvo);
  }

  function iniciar() {
    const dlg = document.getElementById('auth');
    if (!dlg) return;
    const passos = [...dlg.querySelectorAll('[data-passo]')];
    const abas = [...dlg.querySelectorAll('.auth-abas button')];
    const st = { pendente: null, motivo: '', codigo: '', erros: 0, tentativas: 0, bloqueio: 0, reenviar: 0 };
    const $ = s => dlg.querySelector(s);

    function erro(campo, msg) {
      const vis = dlg.querySelector('[data-passo]:not([hidden])') || dlg; const e = vis.querySelector(`[data-erro="${campo}"]`); if (!e) return;
      e.textContent = msg || ''; e.hidden = !msg;
      const inp = vis.querySelector(`[name="${campo}"]`); if (inp) inp.setAttribute('aria-invalid', msg ? 'true' : 'false');
    }
    function limpar() { dlg.querySelectorAll('[data-erro]').forEach(e => { e.hidden = true; e.textContent = ''; }); dlg.querySelectorAll('[aria-invalid]').forEach(i => i.setAttribute('aria-invalid', 'false')); }
    function passo(p) {
      limpar();
      passos.forEach(el => el.hidden = el.dataset.passo !== p);
      const comAbas = p === 'cadastro' || p === 'login';
      $('.auth-abas').hidden = !comAbas;
      abas.forEach(a => a.setAttribute('aria-selected', a.dataset.modo === p));
      const alvo = dlg.querySelector(`[data-passo="${p}"] input:not([type=checkbox]):not([readonly]), [data-passo="${p}"] .btn`);
      setTimeout(() => alvo && alvo.focus({ preventScroll: true }), 30);
    }
    function abrir(p) {
      const s = sessao();
      if (s && contas()[s.email] && p !== 'forcar') { location.href = 'app.html'; return; }
      passo(p === 'login' ? 'login' : 'cadastro');
      if (!dlg.open) dlg.showModal();
    }
    abas.forEach(a => a.addEventListener('click', () => passo(a.dataset.modo)));
    dlg.querySelectorAll('[data-ir]').forEach(b => b.addEventListener('click', () => passo(b.dataset.ir)));
    $('.auth-x').addEventListener('click', () => dlg.close());
    dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
    dlg.querySelectorAll('[data-demo]').forEach(b => b.addEventListener('click', () => entrarDemo()));

    /* o erro some quando a pessoa corrige o campo */
    dlg.addEventListener('input', e => { const n = e.target.name; if (n && e.target.getAttribute('aria-invalid') === 'true') erro(n, ''); });
    dlg.addEventListener('change', e => { if (e.target.name === 'termos' && e.target.checked) erro('termos', ''); });

    /* mostrar/ocultar senha */
    dlg.querySelectorAll('.ver-senha').forEach(b => b.addEventListener('click', () => {
      const i = b.previousElementSibling, vis = i.type === 'password';
      i.type = vis ? 'text' : 'password'; b.textContent = vis ? 'Ocultar' : 'Mostrar'; b.setAttribute('aria-pressed', vis);
    }));

    /* força da senha */
    const regras = s => ({ tam: s.length >= 8, num: /\d/.test(s), mai: /[A-ZÀ-Ý]/.test(s), sim: /[^A-Za-z0-9À-ÿ]/.test(s) });
    function medir(inp, medidor) {
      const r = regras(inp.value), n = Object.values(r).filter(Boolean).length;
      medidor.dataset.n = inp.value ? n : 0;
      medidor.querySelector('.forca-txt').textContent = !inp.value ? '' : ['Muito fraca', 'Fraca', 'Razoável', 'Boa', 'Forte'][n];
      const lista = medidor.nextElementSibling;
      if (lista) Object.entries(r).forEach(([k, v]) => { const li = lista.querySelector(`[data-r="${k}"]`); if (li) li.classList.toggle('ok', v); });
      return r;
    }
    dlg.querySelectorAll('.forca').forEach(m => { const i = m.parentElement.querySelector('input[type=password]'); i.addEventListener('input', () => medir(i, m)); });

    /* código por e-mail (simulado) */
    function enviarCodigo(email, motivo) {
      st.codigo = String(100000 + Math.floor(Math.random() * 900000)); st.motivo = motivo; st.erros = 0;
      const titulo = { cadastro: 'Confirme o seu e-mail', login: 'Verificação em duas etapas', recuperar: 'Recuperar a senha' }[motivo];
      $('#codTit').textContent = titulo;
      $('#codTxt').innerHTML = `Enviamos um código de 6 dígitos para<br><b>${esc(email)}</b>`;
      $('#caixaPara').textContent = email;
      $('#caixaAssunto').textContent = motivo === 'recuperar' ? 'Código para trocar a senha' : motivo === 'login' ? 'Código de acesso' : 'Confirme o seu cadastro';
      $('#caixaCod').textContent = st.codigo.slice(0, 3) + ' ' + st.codigo.slice(3);
      $('#fCod').reset();
      contagem();
      passo('codigo');
    }
    function contagem() {
      const b = $('#reenviar'); st.reenviar = 30; b.disabled = true;
      clearInterval(st.rt);
      const tick = () => { b.textContent = st.reenviar > 0 ? `Reenviar em ${st.reenviar} s` : 'Reenviar código'; b.disabled = st.reenviar > 0; if (st.reenviar-- <= 0) clearInterval(st.rt); };
      tick(); st.rt = setInterval(tick, 1000);
    }
    $('#reenviar').addEventListener('click', () => { enviarCodigo(st.pendente.email, st.motivo); NX.aviso('Novo código enviado.'); });
    $('#usarCod').addEventListener('click', () => { $('#fCod [name=codigo]').value = st.codigo; $('#fCod [name=codigo]').focus(); });

    /* cadastro */
    $('#fCad').addEventListener('submit', async e => {
      e.preventDefault(); limpar();
      const f = e.target, nome = f.nome.value.trim(), email = f.email.value.trim().toLowerCase(), senha = f.senha.value;
      let ok = true;
      if (nome.length < 3 || !nome.includes(' ')) { erro('nome', 'Escreva nome e sobrenome.'); ok = false; }
      if (!emailOk(email)) { erro('email', 'Confira o e-mail: falta algo no endereço.'); ok = false; }
      else if (contas()[email]) { erro('email', 'Esse e-mail já tem conta. Use a aba Entrar.'); ok = false; }
      const r = regras(senha);
      if (!r.tam || !r.num || !r.mai) { erro('senha', 'A senha precisa de 8 caracteres, um número e uma letra maiúscula.'); ok = false; }
      if (!f.termos.checked) { erro('termos', 'Aceite os termos para criar a conta.'); ok = false; }
      if (!ok) { f.querySelector('[aria-invalid="true"]')?.focus(); return; }
      const b = f.querySelector('[type=submit]'); b.disabled = true; b.textContent = 'Criando…';
      st.pendente = { nome, email, hash: await hash(senha) };
      setTimeout(() => { b.disabled = false; b.textContent = 'Criar conta'; enviarCodigo(email, 'cadastro'); }, 650);
    });

    /* entrar */
    $('#fLogin').addEventListener('submit', async e => {
      e.preventDefault(); limpar();
      const f = e.target, email = f.email.value.trim().toLowerCase(), senha = f.senha.value;
      if (Date.now() < st.bloqueio) return;
      if (!emailOk(email)) { erro('email', 'Confira o e-mail: falta algo no endereço.'); f.email.focus(); return; }
      const c = contas()[email];
      if (!c) { erro('email', 'Não existe conta com esse e-mail. Crie uma na aba Criar conta.'); f.email.focus(); return; }
      const b = f.querySelector('[type=submit]'); b.disabled = true; b.textContent = 'Entrando…';
      const h = await hash(senha);
      await new Promise(r => setTimeout(r, 500));
      b.disabled = false; b.textContent = 'Entrar';
      if (h !== c.hash) {
        st.tentativas++;
        if (st.tentativas >= 5) {
          st.bloqueio = Date.now() + 30000; st.tentativas = 0; b.disabled = true;
          const tick = () => { const s = Math.ceil((st.bloqueio - Date.now()) / 1000); if (s > 0) { erro('senha', `Muitas tentativas. Tente de novo em ${s} s.`); setTimeout(tick, 1000); } else { erro('senha', ''); b.disabled = false; } };
          tick(); return;
        }
        erro('senha', `Senha incorreta. ${5 - st.tentativas} tentativa${5 - st.tentativas > 1 ? 's' : ''} antes de bloquear por 30 s.`);
        f.senha.select(); return;
      }
      st.tentativas = 0;
      st.pendente = { email, nome: c.nome };
      if (c.duasEtapas) enviarCodigo(email, 'login'); else concluir(c.nome, email);
    });

    /* código */
    $('#fCod').addEventListener('submit', e => {
      e.preventDefault(); limpar();
      const v = e.target.codigo.value.replace(/\D/g, '');
      if (v.length !== 6) { erro('codigo', 'O código tem 6 dígitos.'); return; }
      if (v !== st.codigo) {
        st.erros++;
        if (st.erros >= 3) { erro('codigo', 'Código errado 3 vezes. Enviamos um novo.'); setTimeout(() => enviarCodigo(st.pendente.email, st.motivo), 1400); }
        else erro('codigo', 'Código incorreto. Confira o e-mail e tente de novo.');
        return;
      }
      clearInterval(st.rt);
      const p = st.pendente;
      if (st.motivo === 'cadastro') {
        const c = contas(); c[p.email] = { nome: p.nome, hash: p.hash, criada: Date.now(), duasEtapas: true }; salvarContas(c);
        concluir(p.nome, p.email, true);
      } else if (st.motivo === 'login') concluir(p.nome, p.email);
      else passo('novasenha');
    });
    $('#fCod [name=codigo]').addEventListener('input', e => {
      const v = e.target.value.replace(/\D/g, '').slice(0, 6); e.target.value = v;
      if (v.length === 6) $('#fCod').requestSubmit();
    });

    /* recuperar senha */
    $('#fRec').addEventListener('submit', e => {
      e.preventDefault(); limpar();
      const email = e.target.email.value.trim().toLowerCase();
      if (!emailOk(email)) { erro('email', 'Confira o e-mail: falta algo no endereço.'); return; }
      if (!contas()[email]) { erro('email', 'Não existe conta com esse e-mail.'); return; }
      st.pendente = { email, nome: contas()[email].nome };
      enviarCodigo(email, 'recuperar');
    });
    $('#fNova').addEventListener('submit', async e => {
      e.preventDefault(); limpar();
      const s = e.target.senha.value, r = regras(s);
      if (!r.tam || !r.num || !r.mai) { erro('senha', 'A senha precisa de 8 caracteres, um número e uma letra maiúscula.'); return; }
      const c = contas(); c[st.pendente.email].hash = await hash(s); salvarContas(c);
      passo('login'); $('#fLogin').email.value = st.pendente.email; $('#fLogin').senha.focus();
      NX.aviso('Senha trocada. Entre com a nova senha.');
    });

    function concluir(nome, email, nova) {
      $('#prontoTit').textContent = nova ? `Conta criada, ${nome.split(' ')[0]}.` : `Bem-vindo de volta, ${nome.split(' ')[0]}.`;
      passo('pronto');
      setTimeout(() => abrirPainel(email, nova ? '#boas-vindas' : ''), 1300);
    }

    /* gatilhos na página */
    document.querySelectorAll('[data-auth]').forEach(b => b.addEventListener('click', e => { e.preventDefault(); abrir(b.dataset.auth); }));
    const s = sessao();
    if (s && contas()[s.email]) document.querySelectorAll('[data-auth="cadastro"].nav-cta').forEach(b => { b.textContent = 'Abrir painel'; });
    if (location.hash === '#entrar' || location.hash === '#criar') { abrir(location.hash === '#entrar' ? 'login' : 'cadastro'); history.replaceState(null, '', location.pathname); }
  }

  return { iniciar, entrarDemo, sessao, contas, salvarContas, K };
})();
