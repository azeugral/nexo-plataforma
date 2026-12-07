(() => {
  const reduz = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* hero: barra de comando que responde */
  const cenas = [
    { m: 'contas', q: 'criar usuário ana@empresa.com.br', r: `
      <div class="res-h"><span>contas · usuários</span><b>201 criado</b></div>
      <table class="tab"><tr><th>E-mail</th><th class="esc">Acesso</th><th class="r">Status</th></tr>
      <tr class="novo"><td>ana@empresa.com.br</td><td class="esc">cliente</td><td class="r">verificar e-mail</td></tr>
      <tr><td>joao@empresa.com.br</td><td class="esc">admin</td><td class="r">ativo</td></tr>
      <tr><td>bia@loja.com.br</td><td class="esc">cliente</td><td class="r">ativo</td></tr>
      <tr><td>rafa@loja.com.br</td><td class="esc">cliente</td><td class="r">ativo</td></tr></table>` },
    { m: 'api', q: 'GET /v1/pedidos?status=pago', r: `
      <div class="res-h"><span>api · resposta</span><b>200 · 38 ms</b></div>
<pre class="json">{
  <span class="s">"status"</span>: <span class="s">"pago"</span>,
  <span class="s">"total"</span>: <span class="n">2</span>,
  <span class="s">"pedidos"</span>: [
    { <span class="s">"id"</span>: <span class="s">"ped_1042"</span>, <span class="s">"valor"</span>: <span class="n">189.90</span> },
    { <span class="s">"id"</span>: <span class="s">"ped_1041"</span>, <span class="s">"valor"</span>: <span class="n">74.50</span> }
  ]
}</pre>` },
    { m: 'banco', q: 'select nome, total from clientes limit 4', r: `
      <div class="res-h"><span>banco de dados · clientes</span><b>4 linhas · 12 ms</b></div>
      <table class="tab"><tr><th>nome</th><th class="r">total</th></tr>
      <tr><td>Ana Ribeiro</td><td class="r">R$ 1.894,20</td></tr>
      <tr><td>Bia Moraes</td><td class="r">R$ 1.210,00</td></tr>
      <tr><td>João Lima</td><td class="r">R$ 986,40</td></tr>
      <tr><td>Rafa Souza</td><td class="r">R$ 742,90</td></tr></table>` },
    { m: 'arquivos', q: 'enviar nota-fiscal-0412.pdf', r: `
      <div class="res-h"><span>arquivos · /clientes/ana</span><b>enviado</b></div>
      <div class="prog"><i></i></div>
      <div class="linha-pq">248 KB de 248 KB</div>
      <div class="arq"><span>nota-fiscal-0412.pdf</span><span>248 KB · link seguro</span></div>
      <div class="arq"><span>contrato-assinado.pdf</span><span>1,2 MB · há 2 dias</span></div>
      <div class="arq"><span>logo-loja.png</span><span>86 KB · há 1 semana</span></div>` }
  ];
  const txt = document.getElementById('cmdTxt');
  const res = document.getElementById('cmdRes');
  const mods = [...document.querySelectorAll('#cmdMod span')];
  const tecla = document.querySelector('.cmd-tecla');
  const paineis = cenas.map(c => { const d = document.createElement('div'); d.className = 'res'; d.innerHTML = c.r; res.appendChild(d); return d; });
  let i = 0, timers = [];
  const t = (fn, ms) => timers.push(setTimeout(fn, ms));

  function cena() {
    const c = cenas[i];
    paineis.forEach(p => p.classList.remove('vis'));
    mods.forEach(m => m.classList.remove('on'));
    txt.textContent = '';
    if (reduz) { txt.textContent = c.q; mods.find(m => m.dataset.m === c.m).classList.add('on'); paineis[i].classList.add('vis'); }
    else {
      const passo = Math.min(28, 760 / c.q.length);       // texto inteiro em até ~0,8 s
      [...c.q].forEach((ch, k) => t(() => { txt.textContent += ch; }, 120 + k * passo));
      const fim = 120 + c.q.length * passo;
      t(() => tecla.classList.add('on'), fim + 60);
      t(() => { tecla.classList.remove('on'); mods.find(m => m.dataset.m === c.m).classList.add('on'); paineis[i].classList.add('vis'); }, fim + 200);
    }
    t(() => { i = (i + 1) % cenas.length; cena(); }, 5000);
  }
  cena();
  document.addEventListener('visibilitychange', () => {
    timers.forEach(clearTimeout); timers = [];
    if (!document.hidden) cena();
  });

  /* abas de código */
  const abas = document.querySelectorAll('.cod-abas [role=tab]');
  const pres = document.querySelectorAll('.codigo pre');
  abas.forEach(a => a.addEventListener('click', () => {
    abas.forEach(b => b.setAttribute('aria-selected', b === a));
    pres.forEach(p => p.hidden = p.dataset.l !== a.dataset.l);
  }));
  const copiar = document.getElementById('copiar');
  copiar.addEventListener('click', async () => {
    const vis = [...pres].find(p => !p.hidden);
    try { await navigator.clipboard.writeText(vis.innerText); copiar.textContent = 'Copiado'; }
    catch { copiar.textContent = 'Selecione e copie'; }
    setTimeout(() => copiar.textContent = 'Copiar', 1800);
  });

  /* gráfico da landing: métrica, período e dia clicáveis */
  const serie = NX.series(), lp = { m: 'req', p: 14, k: null };
  const lpGr = document.getElementById('lpGr'), lpDia = document.getElementById('lpDia');
  function lpDesenhar() {
    const fat = serie.slice(-lp.p), M = NX.metricas[lp.m];
    if (lp.k == null || lp.k >= fat.length) lp.k = fat.length - 1;
    NX.grafico(lpGr, { dados: fat.map(d => ({ rot: d.rot, v: d[lp.m] })), fmt: M.fmt, sel: lp.k, onSel: k => { lp.k = k; lpTexto(); } });
    lpTexto();
  }
  function lpTexto() {
    const d = serie.slice(-lp.p)[lp.k];
    lpDia.innerHTML = `<b>${NX.fDiaLongo(d.data)}</b> · ${NX.fNum(d.req)} requisições · ${NX.fNum(d.err)} erros · ${NX.fNum(d.nov)} novos usuários`;
  }
  const seg = (id, chave, fn) => document.querySelectorAll(`#${id} button`).forEach(b => b.addEventListener('click', () => {
    b.parentElement.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b));
    fn(b.dataset[chave]); lpDesenhar();
  }));
  seg('lpMet', 'm', v => lp.m = v);
  seg('lpPer', 'p', v => { lp.p = +v; lp.k = null; });
  lpDesenhar();

  NXConta.iniciar();
  document.querySelectorAll('[data-demo]').forEach(b => { if (!b.closest('#auth')) b.addEventListener('click', () => NXConta.entrarDemo(b.dataset.demo || '')); });

  /* entrada ao rolar */
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('vis'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
  document.querySelectorAll('.rev').forEach(el => io.observe(el));
})();
