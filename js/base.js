/* Nexo · base compartilhada (landing + painel): armazenamento local, dados de exemplo, gráfico clicável, aviso */
window.NX = (() => {
  const ls = {
    ler(k, d = null) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
    gravar(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
    apagar(k) { try { localStorage.removeItem(k); } catch {} }
  };

  function prng(seed) {
    return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }

  const hoje = new Date(); hoje.setHours(12, 0, 0, 0);
  const dia = n => { const d = new Date(hoje); d.setDate(d.getDate() - n); return d; };
  const fData = d => d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
  const fDiaLongo = d => { const t = d.toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: '2-digit' }); return t[0].toUpperCase() + t.slice(1); };
  const fNum = n => Math.round(n).toLocaleString('pt-BR');
  const fBRL = n => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const fBytes = b => b < 1024 ? b + ' B' : b < 1048576 ? (b / 1024).toLocaleString('pt-BR', { maximumFractionDigits: 0 }) + ' KB'
    : b < 1073741824 ? (b / 1048576).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' MB' : (b / 1073741824).toLocaleString('pt-BR', { maximumFractionDigits: 2 }) + ' GB';
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* 60 dias de métricas (os 30 últimos aparecem, os anteriores servem de comparação) */
  function series(seed = 42) {
    const r = prng(seed), out = [];
    for (let i = 59; i >= 0; i--) {
      const d = dia(i), fds = d.getDay() === 0 || d.getDay() === 6, tend = 1 + (59 - i) * 0.012;
      const req = Math.round((fds ? 820 : 1240) * tend * (0.86 + r() * 0.28));
      const err = Math.max(1, Math.round(req * (0.003 + r() * (r() > .9 ? .03 : .01))));
      const nov = Math.round((fds ? 9 : 17) * tend * (0.65 + r() * 0.7));
      const lat = Math.round(32 + r() * 20 + (err / req) * 700);
      out.push({ data: d, rot: fData(d), req, err, nov, lat });
    }
    return out;
  }
  const metricas = {
    req: { nome: 'Requisições', un: 'requisições', fmt: fNum },
    err: { nome: 'Erros', un: 'erros', fmt: fNum },
    nov: { nome: 'Novos usuários', un: 'novos usuários', fmt: fNum },
    lat: { nome: 'Tempo de resposta', un: 'ms', fmt: v => fNum(v) + ' ms', linha: true }
  };

  function escala(max) {
    if (max <= 0) return 1;
    const p = 10 ** Math.floor(Math.log10(max)), m = max / p;
    return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 5 ? 5 : 10) * p;
  }
  const abrev = v => v >= 1000 ? (v / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' mil' : fNum(v);

  /* gráfico de barras ou linha, cada ponto é um botão (mouse, toque e teclado) */
  function grafico(el, o) {
    const n = o.dados.length, topo = escala(Math.max(...o.dados.map(d => d.v)) * 1.05), mant = topo / 10 ** Math.floor(Math.log10(topo)), passos = mant === 2.5 || mant === 5 ? 5 : 4;
    const cada = n > 20 ? 5 : n > 10 ? 2 : 1;
    el.className = 'gr' + (o.linha ? ' gr-linha' : '');
    let h = '<div class="gr-eixo" aria-hidden="true">';
    for (let i = 0; i <= passos; i++) h += `<span style="bottom:${i / passos * 100}%">${(o.eixo || abrev)(topo * i / passos)}</span>`;
    h += '</div><div class="gr-area">';
    for (let i = 1; i <= passos; i++) h += `<i class="gr-grade" style="bottom:${i / passos * 100}%"></i>`;
    if (o.linha) {
      const pts = o.dados.map((d, k) => `${((k + .5) / n * 100).toFixed(2)},${(100 - d.v / topo * 100).toFixed(2)}`).join(' ');
      h += `<svg class="gr-svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline points="${pts}"/></svg>`;
    }
    h += '<div class="gr-cols">';
    o.dados.forEach((d, k) => {
      const lado = k < 2 ? ' ini' : k > n - 3 ? ' fim' : '';
      h += `<button type="button" class="gr-col${lado}${k === o.sel ? ' sel' : ''}" style="--h:${d.v / topo * 100}%;--d:${k * 18}ms" data-k="${k}" aria-label="${esc(d.rot)}: ${esc(o.fmt(d.v))}" aria-pressed="${k === o.sel}">
        <span class="gr-barra"></span><span class="gr-ponto"></span><span class="gr-tip">${esc(d.rot)}<b>${esc(o.fmt(d.v))}</b></span>
        <span class="gr-rot">${(n - 1 - k) % cada === 0 ? esc(d.rot) : ''}</span></button>`;
    });
    el.innerHTML = h + '</div></div>';
    const cols = [...el.querySelectorAll('.gr-col')];
    const escolher = k => {
      cols.forEach((c, j) => { c.classList.toggle('sel', j === k); c.setAttribute('aria-pressed', j === k); });
      o.onSel && o.onSel(k);
    };
    cols.forEach((c, k) => {
      c.addEventListener('click', () => escolher(k));
      c.addEventListener('keydown', e => {
        const j = e.key === 'ArrowRight' ? k + 1 : e.key === 'ArrowLeft' ? k - 1 : -1;
        if (j >= 0 && j < n) { e.preventDefault(); cols[j].focus(); escolher(j); }
      });
    });
    requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('in')));
    return { escolher };
  }

  let tTimer;
  function aviso(msg, tipo = '') {
    let t = document.getElementById('aviso');
    if (!t) { t = document.createElement('div'); t.id = 'aviso'; t.className = 'aviso'; t.setAttribute('role', 'status'); t.setAttribute('aria-live', 'polite'); document.body.appendChild(t); }
    t.textContent = msg; t.className = 'aviso vis ' + tipo;
    clearTimeout(tTimer); tTimer = setTimeout(() => t.classList.remove('vis'), 2600);
  }

  async function copiar(txt) {
    try { await navigator.clipboard.writeText(txt); return true; }
    catch {
      const a = document.createElement('textarea'); a.value = txt; a.style.position = 'fixed'; a.style.opacity = '0';
      document.body.appendChild(a); a.select(); let ok = false; try { ok = document.execCommand('copy'); } catch {} a.remove(); return ok;
    }
  }

  /* botão perigoso: 1º toque pede confirmação, 2º executa */
  function confirmar(btn, acao, rotulo = 'Confirmar?') {
    if (btn.dataset.conf === '1') { btn.dataset.conf = ''; acao(); return; }
    const orig = btn.textContent; btn.dataset.conf = '1'; btn.textContent = rotulo; btn.classList.add('perigo');
    setTimeout(() => { if (btn.isConnected && btn.dataset.conf === '1') { btn.dataset.conf = ''; btn.textContent = orig; btn.classList.remove('perigo'); } }, 3000);
  }

  async function hash(s) {
    try { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('nexo:' + s));
      return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); }
    catch { let h = 0; for (const c of 'nexo:' + s) h = Math.imul(31, h) + c.charCodeAt(0) | 0; return 'h' + h; }
  }

  return { ls, prng, dia, hoje, fData, fDiaLongo, fNum, fBRL, fBytes, esc, series, metricas, grafico, aviso, copiar, confirmar, hash };
})();
