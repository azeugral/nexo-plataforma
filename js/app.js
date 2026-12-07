/* Nexo · painel de demonstração (dados no localStorage) */
(() => {
  const { ls, prng, dia, fData, fDiaLongo, fNum, fBRL, fBytes, esc, metricas, grafico, aviso, copiar, confirmar } = NX;
  const ses = ls.ler('nexo.sessao');
  const contas = ls.ler('nexo.contas', {});
  if (!ses || !contas[ses.email]) { ls.apagar('nexo.sessao'); location.replace('index.html#entrar'); return; }
  const eu = contas[ses.email];
  const $ = s => document.querySelector(s);
  const iso = d => d.toISOString().slice(0, 10);
  const fIso = s => s.split('-').reverse().join('/');
  const id = (p, n = 6) => p + '_' + Math.random().toString(36).slice(2, 2 + n);
  const tAgo = t => { const s = Math.round((Date.now() - t) / 1000); return s < 60 ? 'agora' : s < 3600 ? `há ${Math.floor(s / 60)} min` : s < 86400 ? `há ${Math.floor(s / 3600)} h` : `há ${Math.floor(s / 86400)} d`; };
  const semAcento = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '');

  /* ---------- dados ---------- */
  function semente() {
    const r = prng(7);
    const nomes = ['Ana Ribeiro', 'Bia Moraes', 'João Lima', 'Rafa Souza', 'Carla Nunes', 'Diego Prado', 'Elisa Campos', 'Fábio Teixeira', 'Gabi Rocha', 'Hugo Matos', 'Íris Duarte', 'Júlia Freitas', 'Lucas Pires', 'Marina Alves', 'Nina Couto', 'Otávio Reis', 'Paula Viana', 'Renato Brito'];
    const cidades = ['São Paulo', 'Campinas', 'Curitiba', 'Belo Horizonte', 'Porto Alegre', 'Recife', 'Santos', 'Goiânia'];
    const usuarios = nomes.map((n, i) => ({
      id: id('usr'), nome: n, email: semAcento(n.toLowerCase()).replace(' ', '.') + (i % 2 ? '@loja.com.br' : '@empresa.com.br'),
      acesso: i < 2 ? 'admin' : i % 5 === 2 ? 'editor' : 'cliente', status: i % 7 === 3 ? 'verificar' : i % 11 === 5 ? 'bloqueado' : 'ativo',
      criado: iso(dia(i * 3 + 1)), ultimo: Date.now() - Math.floor(r() * 9 * 86400000)
    }));
    usuarios.unshift({ id: id('usr'), nome: eu.nome, email: ses.email, acesso: 'admin', status: 'ativo', criado: iso(dia(0)), ultimo: Date.now() });
    const clientes = nomes.slice(0, 14).map((n, i) => ({ id: 'cli_' + (201 + i), nome: n, cidade: cidades[i % cidades.length], total: Math.round((180 + r() * 2200) * 100) / 100, desde: iso(dia(40 + i * 23)) }));
    const st = ['pago', 'pago', 'pago', 'pendente', 'cancelado'];
    const pedidos = Array.from({ length: 36 }, (_, i) => ({ id: 'ped_' + (1042 - i), cliente: nomes[Math.floor(r() * 14)], valor: Math.round((29 + r() * 420) * 100) / 100, status: st[Math.floor(r() * st.length)], data: iso(dia(Math.floor(i / 2))) }));
    const prods = ['Camiseta básica', 'Caneca 300 ml', 'Ecobag', 'Boné aba reta', 'Moletom', 'Adesivos (kit)', 'Garrafa térmica', 'Caderno A5', 'Chaveiro', 'Meia (par)', 'Pôster A3', 'Mousepad'];
    const produtos = prods.map((n, i) => ({ sku: 'SKU-' + (300 + i * 7), nome: n, preco: Math.round((12 + r() * 180) * 100) / 100, estoque: Math.floor(r() * 140) }));
    const agora = Date.now();
    return {
      v: 1, usuarios, tabelas: { clientes, pedidos, produtos },
      chaves: [
        { id: id('key'), nome: 'app web', chave: 'nx_live_' + Math.random().toString(36).slice(2, 14) + Math.random().toString(36).slice(2, 14), perm: { ler: true, escrever: true, excluir: false }, criada: iso(dia(64)), ativa: true, usos: 18234 },
        { id: id('key'), nome: 'integração ERP', chave: 'nx_live_' + Math.random().toString(36).slice(2, 14) + Math.random().toString(36).slice(2, 14), perm: { ler: true, escrever: false, excluir: false }, criada: iso(dia(21)), ativa: true, usos: 4120 }
      ],
      arquivos: [
        { id: id('arq'), nome: 'contrato-assinado.pdf', tam: 1258291, tipo: 'PDF', t: agora - 2 * 86400000 },
        { id: id('arq'), nome: 'logo-loja.png', tam: 88064, tipo: 'PNG', t: agora - 7 * 86400000 },
        { id: id('arq'), nome: 'tabela-precos.xlsx', tam: 41230, tipo: 'XLSX', t: agora - 12 * 86400000 }
      ],
      webhooks: [{ id: id('wh'), url: 'https://erp.loja.com.br/hooks/nexo', eventos: ['conta.criada', 'pedido.pago'], ativo: true, entregas: [{ t: agora - 3600000, evento: 'pedido.pago', status: 200, ms: 142 }] }],
      eventos: [
        { t: agora - 120000, status: 201, texto: 'conta criada · bia@loja.com.br' },
        { t: agora - 180000, status: 200, texto: 'GET /v1/pedidos · app web' },
        { t: agora - 660000, status: 429, texto: 'limite da chave · integração ERP' },
        { t: agora - 840000, status: 200, texto: 'arquivo enviado · contrato-assinado.pdf' }
      ]
    };
  }
  let D = ls.ler('nexo.dados');
  if (!D || D.v !== 1) D = semente();
  if (!D.usuarios.some(u => u.email === ses.email)) D.usuarios.unshift({ id: id('usr'), nome: eu.nome, email: ses.email, acesso: 'admin', status: 'ativo', criado: iso(dia(0)), ultimo: Date.now() });
  const salvar = () => ls.gravar('nexo.dados', D);
  salvar();
  const serie = NX.series();

  const EVENTOS_WH = ['conta.criada', 'conta.excluida', 'pedido.pago', 'arquivo.enviado'];
  function registrar(status, texto, evento) {
    D.eventos.unshift({ t: Date.now(), status, texto });
    D.eventos = D.eventos.slice(0, 30);
    if (evento) D.webhooks.filter(w => w.ativo && w.eventos.includes(evento)).forEach(w => {
      w.entregas.unshift({ t: Date.now(), evento, status: 200, ms: 90 + Math.floor(Math.random() * 160) });
      w.entregas = w.entregas.slice(0, 8);
    });
    salvar();
  }

  /* ---------- topo e navegação ---------- */
  $('#uNome').textContent = eu.nome;
  const sair = () => { ls.apagar('nexo.sessao'); location.href = 'index.html'; };
  $('#sair').addEventListener('click', sair);
  $('#pSair').addEventListener('click', sair);

  const views = { geral: vGeral, contas: vContas, api: vApi, banco: vBanco, arquivos: vArquivos, webhooks: vWebhooks, config: vConfig };
  let primeira = true;
  function rota() {
    let h = location.hash.slice(1);
    if (h === 'boas-vindas') { $('#boasVindas').hidden = false; h = 'geral'; history.replaceState(null, '', '#geral'); }
    if (!views[h]) h = 'geral';
    document.querySelectorAll('.a-view').forEach(v => v.hidden = v.dataset.view !== h);
    document.querySelectorAll('.a-lado a').forEach(a => a.toggleAttribute('aria-current', a.dataset.v === h));
    const at = document.querySelector(`.a-lado a[data-v="${h}"]`);
    if (at && at.scrollIntoView) { const n = at.parentElement; n.scrollLeft = at.offsetLeft - (n.clientWidth - at.clientWidth) / 2; }
    views[h]();
    if (!primeira) { scrollTo(0, 0); document.querySelector(`[data-view="${h}"] h1`).focus({ preventScroll: true }); }
    primeira = false;
  }
  addEventListener('hashchange', rota);
  $('#bvFechar').addEventListener('click', () => $('#boasVindas').hidden = true);

  /* ---------- visão geral ---------- */
  const G = { p: 7, m: 'req', k: null };
  document.querySelectorAll('#gPer button').forEach(b => b.addEventListener('click', () => {
    document.querySelectorAll('#gPer button').forEach(x => x.setAttribute('aria-pressed', x === b));
    G.p = +b.dataset.p; G.k = null; vGeral();
  }));
  function soma(arr, m) { return arr.reduce((a, d) => a + d[m], 0); }
  function vGeral() {
    const at = serie.slice(-G.p), ant = serie.slice(-G.p * 2, -G.p);
    const val = {
      req: [soma(at, 'req'), soma(ant, 'req')],
      err: [soma(at, 'err') / soma(at, 'req') * 100, soma(ant, 'err') / soma(ant, 'req') * 100],
      nov: [soma(at, 'nov'), soma(ant, 'nov')],
      lat: [soma(at, 'lat') / at.length, soma(ant, 'lat') / ant.length]
    };
    const fmtK = { req: v => fNum(v), err: v => v.toLocaleString('pt-BR', { maximumFractionDigits: 2 }) + '%', nov: v => fNum(v), lat: v => fNum(v) + ' ms' };
    const nomeK = { req: 'Requisições', err: 'Taxa de erro', nov: 'Novos usuários', lat: 'Tempo médio' };
    const bomSobe = { req: true, err: false, nov: true, lat: false };
    $('#kpis').innerHTML = Object.keys(val).map(m => {
      const [a, b] = val[m], vr = (a - b) / b * 100, bom = (vr >= 0) === bomSobe[m];
      return `<button type="button" class="a-kpi" data-m="${m}" aria-pressed="${G.m === m}"><span>${nomeK[m]}</span><b>${fmtK[m](a)}</b>
        <em class="${bom ? 'bom' : 'ruim'}">${vr >= 0 ? '+' : '−'}${Math.abs(vr).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}% <span>vs. ${G.p} dias antes</span></em></button>`;
    }).join('');
    document.querySelectorAll('.a-kpi').forEach(b => b.addEventListener('click', () => { G.m = b.dataset.m; vGeral(); }));
    const M = metricas[G.m];
    $('#gTit').textContent = M.nome + ' por dia';
    $('#gLeg').textContent = `últimos ${G.p} dias`;
    if (G.k == null || G.k >= at.length) G.k = at.length - 1;
    grafico($('#grGeral'), { dados: at.map(d => ({ rot: d.rot, v: d[G.m] })), fmt: M.fmt, linha: M.linha, sel: G.k, eixo: G.m === 'lat' ? v => fNum(v) : undefined, onSel: k => { G.k = k; dDia(at); } });
    dDia(at);

    /* por endpoint */
    const tot = val.req[0], eps = [['GET /v1/pedidos', .34], ['GET /v1/produtos', .22], ['POST /v1/contas', .15], ['GET /v1/clientes', .13], ['GET /v1/contas', .1], ['GET /v1/arquivos', .06]];
    $('#gEnd').innerHTML = eps.map(([e, p]) => `<button type="button" data-e="${e}"><span class="a-hb-t"><code>${e}</code><b>${fNum(tot * p)}</b></span><span class="a-hb-b"><i style="--w:${p / eps[0][1] * 100}%"></i></span></button>`).join('');
    requestAnimationFrame(() => requestAnimationFrame(() => $('#gEnd').classList.add('in')));
    document.querySelectorAll('#gEnd button').forEach(b => b.addEventListener('click', () => { pendenteEnd = b.dataset.e; location.hash = 'api'; }));

    $('#gAtiv').innerHTML = D.eventos.slice(0, 6).map(e => `<li><em class="${e.status < 400 ? 'ok' : 'er'}">${e.status}</em><span>${esc(e.texto)}</span><time>${tAgo(e.t)}</time></li>`).join('');
    $('#gAtivN').textContent = D.eventos.length + ' eventos';
  }
  function dDia(at) {
    const d = at[G.k], p = serie[serie.indexOf(d) - 1], M = metricas[G.m];
    const vr = p ? (d[G.m] - p[G.m]) / p[G.m] * 100 : 0;
    $('#gDia').innerHTML = `<div class="a-dia-t"><b>${fDiaLongo(d.data)}</b><span>${M.fmt(d[G.m])} · ${vr >= 0 ? '+' : '−'}${Math.abs(vr).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}% sobre o dia anterior</span></div>
      <dl><div><dt>Requisições</dt><dd>${fNum(d.req)}</dd></div><div><dt>Erros</dt><dd>${fNum(d.err)}</dd></div><div><dt>Novos usuários</dt><dd>${fNum(d.nov)}</dd></div><div><dt>Tempo médio</dt><dd>${d.lat} ms</dd></div></dl>`;
  }

  /* ---------- contas ---------- */
  const C = { lim: 10 };
  const rotStatus = { ativo: 'ativo', verificar: 'aguardando e-mail', bloqueado: 'bloqueado' };
  function vContas() {
    const q = semAcento($('#cBusca').value.trim().toLowerCase()), f = $('#cStatus').value;
    const lista = D.usuarios.filter(u => (!f || u.status === f) && (!q || semAcento((u.nome + ' ' + u.email).toLowerCase()).includes(q)));
    const n = { ativo: 0, verificar: 0, bloqueado: 0 }; D.usuarios.forEach(u => n[u.status]++);
    $('#cResumo').textContent = `${D.usuarios.length} usuários · ${n.ativo} ativos · ${n.verificar} aguardando e-mail · ${n.bloqueado} bloqueados`;
    const linhas = lista.slice(0, C.lim).map(u => `<tr data-id="${u.id}" class="${u.novo ? 'novo' : ''}">
      <td><b>${esc(u.nome)}</b><span class="a-sub">${esc(u.email)}</span></td><td>${u.acesso}</td>
      <td><span class="st st-${u.status}">${rotStatus[u.status]}</span></td><td class="a-mut">${fIso(u.criado)}</td>
      <td class="a-acoes">${u.email === ses.email ? '<span class="a-mut">você</span>' : `${u.status === 'verificar' ? '<button class="link" data-a="reenviar">Reenviar e-mail</button>' : `<button class="link" data-a="bloq">${u.status === 'bloqueado' ? 'Desbloquear' : 'Bloquear'}</button>`}<button class="link link-er" data-a="exc">Excluir</button>`}</td></tr>`).join('');
    $('#cTab').innerHTML = `<thead><tr><th>Usuário</th><th>Acesso</th><th>Status</th><th>Criado em</th><th><span class="sr">Ações</span></th></tr></thead><tbody>${linhas || '<tr><td colspan="5" class="a-vazio">Nenhum usuário encontrado.</td></tr>'}</tbody>`;
    $('#cMais').hidden = lista.length <= C.lim;
    $('#cMais').textContent = `Ver mais (${lista.length - C.lim})`;
    D.usuarios.forEach(u => delete u.novo);
  }
  $('#cBusca').addEventListener('input', () => { C.lim = 10; vContas(); });
  $('#cStatus').addEventListener('change', () => { C.lim = 10; vContas(); });
  $('#cMais').addEventListener('click', () => { C.lim += 10; vContas(); });
  $('#cTab').addEventListener('click', e => {
    const b = e.target.closest('button[data-a]'); if (!b) return;
    const u = D.usuarios.find(x => x.id === b.closest('tr').dataset.id);
    if (b.dataset.a === 'reenviar') { aviso(`E-mail de confirmação reenviado para ${u.email}.`); registrar(200, 'e-mail de confirmação · ' + u.email); }
    if (b.dataset.a === 'bloq') { u.status = u.status === 'bloqueado' ? 'ativo' : 'bloqueado'; registrar(200, `conta ${u.status === 'bloqueado' ? 'bloqueada' : 'desbloqueada'} · ${u.email}`); aviso(`${u.nome} ${u.status === 'bloqueado' ? 'não consegue mais entrar' : 'pode entrar de novo'}.`); vContas(); }
    if (b.dataset.a === 'exc') confirmar(b, () => { D.usuarios = D.usuarios.filter(x => x !== u); registrar(204, 'conta excluída · ' + u.email, 'conta.excluida'); aviso(`${u.nome} foi excluído.`); vContas(); }, 'Confirmar exclusão');
  });
  const abreForm = (btn, form, ok) => { $(btn).addEventListener('click', () => { $(form).hidden = !$(form).hidden; if (!$(form).hidden) $(form).querySelector('input').focus(); }); $(ok).addEventListener('click', () => { $(form).hidden = true; $(form).reset(); }); };
  abreForm('#cNovoBtn', '#cNovo', '#cCancelar');
  const emailOk = e => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e);
  $('#cNovo').addEventListener('submit', e => {
    e.preventDefault(); const f = e.target, er = $('#cErro');
    const nome = f.nome.value.trim(), email = f.email.value.trim().toLowerCase();
    const msg = nome.length < 2 ? 'Escreva o nome.' : !emailOk(email) ? 'Confira o e-mail.' : D.usuarios.some(u => u.email === email) ? 'Esse e-mail já está cadastrado.' : '';
    er.textContent = msg; er.hidden = !msg; if (msg) return;
    D.usuarios.unshift({ id: id('usr'), nome, email, acesso: f.acesso.value, status: 'verificar', criado: iso(new Date()), ultimo: 0, novo: true });
    registrar(201, 'conta criada · ' + email, 'conta.criada');
    f.reset(); f.hidden = true; $('#cBusca').value = ''; $('#cStatus').value = '';
    aviso(`${nome} foi adicionado. Mandamos o e-mail de confirmação.`); vContas();
  });

  /* ---------- API ---------- */
  let pendenteEnd = null;
  const ENDS = ['GET /v1/contas', 'POST /v1/contas', 'DELETE /v1/contas/{id}', 'GET /v1/pedidos', 'GET /v1/clientes', 'GET /v1/produtos', 'GET /v1/arquivos'];
  const prefixo = k => k.slice(0, 12) + '…' + k.slice(-4);
  function vApi() {
    $('#kTab').innerHTML = `<thead><tr><th>Chave</th><th>Permissões</th><th>Uso</th><th>Status</th><th><span class="sr">Ações</span></th></tr></thead><tbody>${D.chaves.map(k => `<tr data-id="${k.id}">
      <td><b>${esc(k.nome)}</b><span class="a-sub"><code>${prefixo(k.chave)}</code></span></td>
      <td>${Object.entries(k.perm).filter(([, v]) => v).map(([p]) => p).join(', ')}</td><td>${fNum(k.usos)}</td>
      <td><span class="st ${k.ativa ? 'st-ativo' : 'st-bloqueado'}">${k.ativa ? 'ativa' : 'revogada'}</span></td>
      <td class="a-acoes">${k.ativa ? '<button class="link link-er" data-a="rev">Revogar</button>' : '<button class="link" data-a="apagar">Remover</button>'}</td></tr>`).join('')}</tbody>`;
    const sel = $('#apChave'), atual = sel.value;
    sel.innerHTML = D.chaves.map(k => `<option value="${k.id}">${esc(k.nome)}${k.ativa ? '' : ' (revogada)'}</option>`).join('') + '<option value="">sem chave</option>';
    if ([...sel.options].some(o => o.value === atual) && atual) sel.value = atual;
    if (!$('#apEnd').options.length) $('#apEnd').innerHTML = ENDS.map(e => `<option>${e}</option>`).join('');
    if (pendenteEnd) { $('#apEnd').value = pendenteEnd; pendenteEnd = null; ajustarConsole(); setTimeout(() => $('#console').scrollIntoView({ behavior: 'smooth', block: 'start' }), 60); }
    else ajustarConsole();
  }
  $('#kTab').addEventListener('click', e => {
    const b = e.target.closest('button[data-a]'); if (!b) return;
    const k = D.chaves.find(x => x.id === b.closest('tr').dataset.id);
    if (b.dataset.a === 'rev') confirmar(b, () => { k.ativa = false; registrar(200, 'chave revogada · ' + k.nome); aviso(`A chave "${k.nome}" parou de funcionar.`); vApi(); }, 'Confirmar');
    if (b.dataset.a === 'apagar') { D.chaves = D.chaves.filter(x => x !== k); salvar(); vApi(); }
  });
  abreForm('#kNovaBtn', '#kNova', '#kCancelar');
  $('#kNova').addEventListener('submit', e => {
    e.preventDefault(); const f = e.target, er = $('#kErro'), nome = f.nome.value.trim();
    const msg = !nome ? 'Dê um nome para lembrar onde a chave é usada.' : !(f.ler.checked || f.escrever.checked || f.excluir.checked) ? 'Marque pelo menos uma permissão.' : '';
    er.textContent = msg; er.hidden = !msg; if (msg) return;
    const chave = 'nx_live_' + Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('');
    const k = { id: id('key'), nome, chave, perm: { ler: f.ler.checked, escrever: f.escrever.checked, excluir: f.excluir.checked }, criada: iso(new Date()), ativa: true, usos: 0 };
    D.chaves.unshift(k); registrar(201, 'chave criada · ' + nome);
    f.reset(); f.hidden = true; $('#kValor').textContent = chave; $('#kMostra').hidden = false;
    vApi(); $('#apChave').value = k.id;
  });
  $('#kCopiar').addEventListener('click', async () => { aviso(await copiar($('#kValor').textContent) ? 'Chave copiada.' : 'Selecione e copie a chave.'); });

  function ajustarConsole() {
    const e = $('#apEnd').value;
    $('#apCorpoC').hidden = !e.startsWith('POST');
    $('#apIdC').hidden = !e.includes('{id}');
    if (e.startsWith('POST') && !$('#apCorpo').value) $('#apCorpo').value = '{\n  "nome": "Caio Lemos",\n  "email": "caio.lemos@empresa.com.br"\n}';
    if (e.includes('{id}')) { const u = D.usuarios.find(x => x.email !== ses.email); $('#apId').value = u ? u.id : ''; }
    $('#apReq').innerHTML = `<code>${e.split(' ')[0]} https://api.nexo.app${esc(e.split(' ')[1].replace('{id}', $('#apId').value || '{id}'))}</code>`;
  }
  $('#apEnd').addEventListener('change', ajustarConsole);
  $('#apId').addEventListener('input', ajustarConsole);
  function chamar() {
    const [met, rota] = $('#apEnd').value.split(' '), k = D.chaves.find(x => x.id === $('#apChave').value);
    const t0 = performance.now();
    let st, corpo;
    const precisa = met === 'GET' ? 'ler' : met === 'POST' ? 'escrever' : 'excluir';
    if (!k) { st = 401; corpo = { erro: 'chave ausente', dica: 'envie o cabeçalho Authorization: Bearer <chave>' }; }
    else if (!k.ativa) { st = 401; corpo = { erro: 'chave revogada' }; }
    else if (!k.perm[precisa]) { st = 403; corpo = { erro: `a chave ${k.nome} não tem permissão de ${precisa}` }; }
    else {
      k.usos++;
      const lista = { '/v1/contas': D.usuarios.map(({ id, nome, email, status }) => ({ id, nome, email, status })), '/v1/pedidos': D.tabelas.pedidos, '/v1/clientes': D.tabelas.clientes, '/v1/produtos': D.tabelas.produtos, '/v1/arquivos': D.arquivos.map(({ id, nome, tam }) => ({ id, nome, bytes: tam })) };
      if (met === 'GET') { const l = lista[rota]; st = 200; corpo = { total: l.length, dados: l.slice(0, 3), proxima: l.length > 3 ? rota + '?pagina=2' : null }; }
      else if (met === 'POST') {
        let b; try { b = JSON.parse($('#apCorpo').value); } catch { b = null; }
        if (!b) { st = 400; corpo = { erro: 'JSON inválido no corpo' }; }
        else if (!b.email || !emailOk(String(b.email))) { st = 422; corpo = { erro: 'campo "email" ausente ou inválido' }; }
        else if (D.usuarios.some(u => u.email === String(b.email).toLowerCase())) { st = 409; corpo = { erro: 'e-mail já cadastrado' }; }
        else {
          const u = { id: id('usr'), nome: String(b.nome || b.email.split('@')[0]), email: String(b.email).toLowerCase(), acesso: 'cliente', status: 'verificar', criado: iso(new Date()), ultimo: 0, novo: true };
          D.usuarios.unshift(u); st = 201; corpo = { id: u.id, email: u.email, status: 'verificar_email' };
          registrar(201, `conta criada pela API · ${u.email}`, 'conta.criada');
        }
      } else {
        const idU = $('#apId').value.trim(), u = D.usuarios.find(x => x.id === idU);
        if (!u) { st = 404; corpo = { erro: `conta ${idU} não encontrada` }; }
        else if (u.email === ses.email) { st = 409; corpo = { erro: 'não é possível excluir a conta dona do projeto' }; }
        else { D.usuarios = D.usuarios.filter(x => x !== u); st = 204; corpo = null; registrar(204, `conta excluída pela API · ${u.email}`, 'conta.excluida'); }
      }
    }
    if (st >= 400) registrar(st, `${met} ${rota} · ${k ? k.nome : 'sem chave'}`);
    salvar();
    const ms = Math.round(performance.now() - t0 + 22 + Math.random() * 40);
    const nomes = { 200: 'OK', 201: 'Created', 204: 'No Content', 400: 'Bad Request', 401: 'Unauthorized', 403: 'Forbidden', 404: 'Not Found', 409: 'Conflict', 422: 'Unprocessable Entity' };
    const json = corpo == null ? '' : JSON.stringify(corpo, null, 2).replace(/("[^"]*")(\s*:)?|\b(-?\d+\.?\d*)\b|\bnull\b/g, (m, s, c, n) => s ? (c ? `<span class="jk">${esc(s)}</span>${c}` : `<span class="js">${esc(s)}</span>`) : n ? `<span class="jn">${m}</span>` : `<span class="jn">${m}</span>`);
    $('#apResp').innerHTML = `<div class="a-resp-h"><b class="${st < 400 ? 'ok' : 'er'}">${st} ${nomes[st]}</b><span>${ms} ms</span></div>${json ? `<pre>${json}</pre>` : '<p class="a-mut">Sem corpo na resposta.</p>'}`;
    vApi();
  }
  $('#apEnviar').addEventListener('click', () => { const b = $('#apEnviar'); b.disabled = true; b.textContent = 'Enviando…'; setTimeout(() => { chamar(); b.disabled = false; b.textContent = 'Enviar'; }, 380); });

  /* ---------- banco ---------- */
  const B = { tab: 'pedidos' };
  const EXEMPLOS = ['select * from pedidos where status = \'pago\' order by valor desc limit 5', 'select nome, cidade, total from clientes order by total desc', 'select nome, estoque from produtos where estoque < 20', 'select * from pedidos where cliente like \'ana\''];
  const DINHEIRO = ['valor', 'total', 'preco'];
  function vBanco() {
    $('#bTabelas').innerHTML = '<div class="a-tabs-h">Tabelas</div>' + Object.entries(D.tabelas).map(([n, l]) => `<button type="button" role="listitem" data-t="${n}" aria-current="${n === B.tab}"><span>${n}</span><em>${l.length}</em></button>`).join('');
    $('#bEx').innerHTML = EXEMPLOS.map(q => `<button type="button">${esc(q)}</button>`).join('');
    if (!$('#bSql').value) { $('#bSql').value = `select * from ${B.tab} limit 10`; rodar(); }
  }
  $('#bTabelas').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; B.tab = b.dataset.t; $('#bSql').value = `select * from ${B.tab} limit 10`; vBanco(); rodar(); });
  $('#bEx').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; $('#bSql').value = b.textContent; rodar(); });
  $('#bRodar').addEventListener('click', rodar);
  $('#bSql').addEventListener('keydown', e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); rodar(); } });
  function sql(q) {
    const m = q.trim().replace(/;\s*$/, '').replace(/\s+/g, ' ').match(/^select (.+?) from (\w+)(?: where (\w+) ?(>=|<=|!=|=|>|<| like ) ?('[^']*'|[\d.]+))?(?: order by (\w+)(?: (asc|desc))?)?(?: limit (\d+))?$/i);
    if (!m) throw 'Esta demonstração lê dados com SELECT. Exemplo: select * from pedidos limit 5';
    const [, cols, tab, wc, op, wv, oc, od, lim] = m;
    const T = D.tabelas[tab.toLowerCase()]; if (!T) throw `a tabela "${tab}" não existe. Tabelas: ${Object.keys(D.tabelas).join(', ')}`;
    const colsT = Object.keys(T[0]), chk = c => { if (!colsT.includes(c)) throw `a coluna "${c}" não existe em ${tab}. Colunas: ${colsT.join(', ')}`; };
    let rows = T.slice();
    if (wc) {
      chk(wc); const v = wv.replace(/^'|'$/g, ''), num = wv[0] !== "'", o = op.trim().toLowerCase();
      rows = rows.filter(r => { const x = num ? +r[wc] : String(r[wc]).toLowerCase(), y = num ? +v : v.toLowerCase();
        return o === '=' ? x == y : o === '!=' ? x != y : o === '>' ? x > y : o === '<' ? x < y : o === '>=' ? x >= y : o === '<=' ? x <= y : String(r[wc]).toLowerCase().includes(v.toLowerCase().replace(/%/g, '')); });
    }
    if (oc) { chk(oc); const s = od && od.toLowerCase() === 'desc' ? -1 : 1; rows.sort((a, b) => (a[oc] > b[oc] ? 1 : a[oc] < b[oc] ? -1 : 0) * s); }
    const tot = rows.length; if (lim) rows = rows.slice(0, +lim);
    const sel = cols.trim() === '*' ? colsT : cols.split(',').map(c => c.trim()); sel.forEach(chk);
    return { sel, rows, tot };
  }
  function rodar() {
    const t0 = performance.now();
    try {
      const { sel, rows } = sql($('#bSql').value);
      const ms = Math.max(2, Math.round(performance.now() - t0 + 3 + Math.random() * 8));
      $('#bInfo').innerHTML = `<b class="ok">${rows.length} linha${rows.length === 1 ? '' : 's'}</b><span>${ms} ms</span>`;
      $('#bRes').innerHTML = `<thead><tr>${sel.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${sel.map(c => `<td class="${typeof r[c] === 'number' ? 'num' : ''}">${DINHEIRO.includes(c) ? fBRL(r[c]) : /^\d{4}-\d\d-\d\d$/.test(r[c]) ? fIso(r[c]) : esc(r[c])}</td>`).join('')}</tr>`).join('') || `<tr><td colspan="${sel.length}" class="a-vazio">Nenhuma linha.</td></tr>`}</tbody>`;
    } catch (er) {
      $('#bInfo').innerHTML = `<b class="er">erro</b><span>${esc(er)}</span>`; $('#bRes').innerHTML = '';
    }
  }

  /* ---------- arquivos ---------- */
  const LIMITE = 5 * 1073741824;
  function vArquivos() {
    const uso = D.arquivos.reduce((a, f) => a + f.tam, 0) + 1.3 * 1073741824;
    $('#fUsoTxt').innerHTML = `<b>${fBytes(uso)}</b> de 5 GB usados`;
    $('#fUsoB').style.width = Math.min(100, uso / LIMITE * 100) + '%';
    $('#fTab').innerHTML = `<thead><tr><th>Arquivo</th><th>Tamanho</th><th>Enviado</th><th><span class="sr">Ações</span></th></tr></thead><tbody>${D.arquivos.map(f => `<tr data-id="${f.id}" class="${f.novo ? 'novo' : ''}">
      <td><span class="a-tipo">${esc(f.tipo)}</span><b>${esc(f.nome)}</b>${f.prog != null && f.prog < 100 ? `<span class="a-prog"><i style="width:${f.prog}%"></i></span>` : ''}</td>
      <td>${fBytes(f.tam)}</td><td class="a-mut">${f.prog != null && f.prog < 100 ? 'enviando…' : tAgo(f.t)}</td>
      <td class="a-acoes"><button class="link" data-a="link">Copiar link</button><button class="link link-er" data-a="exc">Excluir</button></td></tr>`).join('') || '<tr><td colspan="4" class="a-vazio">Nenhum arquivo.</td></tr>'}</tbody>`;
  }
  function enviar(files) {
    [...files].forEach(file => {
      if (file.size > 50 * 1048576) { aviso(`${file.name} passa de 50 MB.`, 'erro'); return; }
      const f = { id: id('arq'), nome: file.name, tam: file.size, tipo: (file.name.split('.').pop() || 'arq').toUpperCase().slice(0, 4), t: Date.now(), prog: 0, novo: true };
      D.arquivos.unshift(f); vArquivos();
      const passo = () => { f.prog = Math.min(100, f.prog + 12 + Math.random() * 22); vArquivos();
        if (f.prog < 100) setTimeout(passo, 160); else { delete f.prog; delete f.novo; registrar(200, 'arquivo enviado · ' + f.nome, 'arquivo.enviado'); vArquivos(); aviso(`${f.nome} enviado.`); } };
      setTimeout(passo, 120);
    });
  }
  $('#fInput').addEventListener('change', e => { enviar(e.target.files); e.target.value = ''; });
  const drop = $('#fDrop');
  ['dragenter', 'dragover'].forEach(t => drop.addEventListener(t, e => { e.preventDefault(); drop.classList.add('sobre'); }));
  ['dragleave', 'drop'].forEach(t => drop.addEventListener(t, e => { e.preventDefault(); drop.classList.remove('sobre'); }));
  drop.addEventListener('drop', e => enviar(e.dataTransfer.files));
  $('#fTab').addEventListener('click', async e => {
    const b = e.target.closest('button[data-a]'); if (!b) return;
    const f = D.arquivos.find(x => x.id === b.closest('tr').dataset.id);
    if (b.dataset.a === 'link') aviso(await copiar(`https://arquivos.nexo.app/loja-centro/${f.id}/${encodeURIComponent(f.nome)}`) ? 'Link seguro copiado (vale por 24 h).' : 'Não deu para copiar.');
    else confirmar(b, () => { D.arquivos = D.arquivos.filter(x => x !== f); salvar(); vArquivos(); aviso(`${f.nome} excluído.`); }, 'Confirmar');
  });

  /* ---------- webhooks ---------- */
  function vWebhooks() {
    $('#wLista').innerHTML = D.webhooks.map(w => `<article class="a-card a-wh" data-id="${w.id}">
      <div class="a-wh-h"><code>${esc(w.url)}</code><button class="tg" type="button" role="switch" aria-checked="${w.ativo}" aria-label="Webhook ativo" data-a="tg"></button></div>
      <fieldset class="a-wh-ev"><legend>Eventos</legend>${EVENTOS_WH.map(ev => `<label class="check"><input type="checkbox" data-ev="${ev}" ${w.eventos.includes(ev) ? 'checked' : ''}><span><code>${ev}</code></span></label>`).join('')}</fieldset>
      <div class="a-wh-acoes"><button class="btn btn-g btn-s" type="button" data-a="teste">Enviar teste</button><button class="link link-er" type="button" data-a="exc">Excluir</button></div>
      <div class="a-wh-log"><div class="a-tabs-h">Últimas entregas</div>${w.entregas.length ? w.entregas.map((d, i) => `<details><summary><em class="${d.status < 400 ? 'ok' : 'er'}">${d.status}</em><code>${d.evento}</code><span>${d.ms} ms · ${tAgo(d.t)}</span></summary>
        <pre>${esc(JSON.stringify({ evento: d.evento, projeto: 'loja-centro', criado_em: new Date(d.t).toISOString(), dados: d.evento.startsWith('conta') ? { email: 'caio.lemos@empresa.com.br' } : d.evento === 'arquivo.enviado' ? { arquivo: 'nota-fiscal-0412.pdf' } : { pedido: 'ped_1042', valor: 189.9 } }, null, 2))}</pre></details>`).join('') : '<p class="a-mut">Nenhuma entrega ainda.</p>'}</div>
    </article>`).join('') || '<div class="a-card a-vazio">Nenhum webhook. Adicione um para receber avisos.</div>';
  }
  $('#wLista').addEventListener('click', e => {
    const b = e.target.closest('[data-a]'); if (!b) return;
    const w = D.webhooks.find(x => x.id === b.closest('.a-wh').dataset.id);
    if (b.dataset.a === 'tg') { w.ativo = !w.ativo; salvar(); vWebhooks(); aviso(w.ativo ? 'Webhook ligado.' : 'Webhook pausado.'); }
    if (b.dataset.a === 'teste') { const ev = w.eventos[0] || 'conta.criada'; w.entregas.unshift({ t: Date.now(), evento: ev, status: w.ativo ? 200 : 503, ms: 80 + Math.floor(Math.random() * 180) }); w.entregas = w.entregas.slice(0, 8); salvar(); vWebhooks(); aviso(w.ativo ? 'Teste entregue: 200 OK.' : 'Webhook pausado: o teste não saiu.', w.ativo ? '' : 'erro'); }
    if (b.dataset.a === 'exc') confirmar(b, () => { D.webhooks = D.webhooks.filter(x => x !== w); salvar(); vWebhooks(); }, 'Confirmar');
  });
  $('#wLista').addEventListener('change', e => {
    const c = e.target.closest('[data-ev]'); if (!c) return;
    const w = D.webhooks.find(x => x.id === c.closest('.a-wh').dataset.id);
    w.eventos = c.checked ? [...new Set([...w.eventos, c.dataset.ev])] : w.eventos.filter(x => x !== c.dataset.ev); salvar();
  });
  abreForm('#wNovoBtn', '#wNovo', '#wCancelar');
  $('#wNovo').addEventListener('submit', e => {
    e.preventDefault(); const url = e.target.url.value.trim(), er = $('#wErro');
    const msg = !/^https:\/\/[^\s/]+\.[^\s/]+/.test(url) ? 'Use um endereço completo com https://' : '';
    er.textContent = msg; er.hidden = !msg; if (msg) return;
    D.webhooks.unshift({ id: id('wh'), url, eventos: ['conta.criada'], ativo: true, entregas: [] }); salvar();
    e.target.reset(); e.target.hidden = true; vWebhooks(); aviso('Webhook adicionado.');
  });

  /* ---------- configurações ---------- */
  function vConfig() {
    const f = $('#pForm'); f.nome.value = eu.nome; f.email.value = ses.email;
    $('#p2fa').setAttribute('aria-checked', !!eu.duasEtapas);
    $('#pSessao').textContent = `Entrou ${tAgo(ses.desde)} neste navegador.`;
  }
  $('#pForm').addEventListener('submit', e => {
    e.preventDefault(); const n = e.target.nome.value.trim(); if (n.length < 2) return;
    eu.nome = n; contas[ses.email] = eu; ls.gravar('nexo.contas', contas);
    const u = D.usuarios.find(x => x.email === ses.email); if (u) u.nome = n; salvar();
    $('#uNome').textContent = n; aviso('Perfil salvo.');
  });
  $('#p2fa').addEventListener('click', () => {
    eu.duasEtapas = !eu.duasEtapas; contas[ses.email] = eu; ls.gravar('nexo.contas', contas); vConfig();
    aviso(eu.duasEtapas ? 'Duas etapas ligada: o próximo login pede código.' : 'Duas etapas desligada.');
  });
  $('#pReset').addEventListener('click', e => confirmar(e.currentTarget, () => { ls.apagar('nexo.dados'); location.hash = '#geral'; location.reload(); }, 'Confirmar'));

  rota();
})();
