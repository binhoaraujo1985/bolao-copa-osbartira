// =====================================================
// BOLÃO COPA 2026 - App Principal
// =====================================================

// ==================== LIVE SCORES SYNC ====================
const TEAM_NAME_MAP = {
  // Português → variações em inglês que podem vir da API
  'México': ['Mexico'],
  'África do Sul': ['South Africa'],
  'Coreia do Sul': ['Korea Republic', 'South Korea'],
  'República Tcheca': ['Czech Republic', 'Czechia'],
  'Canadá': ['Canada'],
  'Catar': ['Qatar'],
  'Suíça': ['Switzerland'],
  'Bósnia e Herzegovina': ['Bosnia and Herzegovina', 'Bosnia-Herzegovina'],
  'Brasil': ['Brazil'],
  'Marrocos': ['Morocco'],
  'Escócia': ['Scotland'],
  'Haiti': ['Haiti'],
  'Estados Unidos': ['United States', 'USA'],
  'Paraguai': ['Paraguay'],
  'Austrália': ['Australia'],
  'Turquia': ['Turkey', 'Türkiye'],
  'Alemanha': ['Germany'],
  'Costa do Marfim': ['Ivory Coast', "Côte d'Ivoire"],
  'Equador': ['Ecuador'],
  'Curaçao': ['Curaçao', 'Curacao'],
  'Holanda': ['Netherlands'],
  'Japão': ['Japan'],
  'Suécia': ['Sweden'],
  'Tunísia': ['Tunisia'],
  'Bélgica': ['Belgium'],
  'Egito': ['Egypt'],
  'Irã': ['Iran'],
  'Nova Zelândia': ['New Zealand'],
  'Espanha': ['Spain'],
  'Arábia Saudita': ['Saudi Arabia'],
  'Uruguai': ['Uruguay'],
  'Cabo Verde': ['Cape Verde', 'Cape Verde Islands'],
  'França': ['France'],
  'Senegal': ['Senegal'],
  'Iraque': ['Iraq'],
  'Noruega': ['Norway'],
  'Argentina': ['Argentina'],
  'Argélia': ['Algeria'],
  'Áustria': ['Austria'],
  'Jordânia': ['Jordan'],
  'Portugal': ['Portugal'],
  'Colômbia': ['Colombia'],
  'Uzbequistão': ['Uzbekistan'],
  'Rep. D. Congo': ['DR Congo', 'Democratic Republic of Congo', 'Congo DR'],
  'Inglaterra': ['England'],
  'Croácia': ['Croatia'],
  'Gana': ['Ghana'],
  'Panamá': ['Panama'],
};

// Build reverse map: english name → portuguese name
const EN_TO_PT = {};
Object.entries(TEAM_NAME_MAP).forEach(([pt, enList]) => {
  enList.forEach(en => { EN_TO_PT[en.toLowerCase()] = pt; });
});

function enToPt(name) {
  return EN_TO_PT[name.toLowerCase()] || name;
}

let liveScoresInterval = null;

async function syncLiveScores(apiKey, silent = false) {
  if (!apiKey) return;
  try {
    const proxyUrl = 'https://script.google.com/macros/s/AKfycbzC2i8iYSvo_pC1ywFbzPwjOhe-RMIqYqjw0c26qEy5SBhIl62z4udicSmHa-3e0OnWZg/exec';
    const res = await fetch(`${proxyUrl}?key=${encodeURIComponent(apiKey)}`);
    if (!res.ok) { if (!silent) showToast('Erro na API: ' + res.status, 'error'); return; }
    const data = await res.json();
    const matches = data.matches || [];

    // Load current games and scoring cutoff from Firestore
    const [gamesSnap, configSnap] = await Promise.all([
      db.collection('games').get(),
      db.collection('config').doc('settings').get()
    ]);
    const games = gamesSnap.docs.map(d => ({ id: d.id, ...d.data() }));
    const scoringStartTimestamp = configSnap.data()?.scoringStartTimestamp || 1781830800; // México vs Coreia do Sul, 18/jun 22h BRT

    const batch = db.batch();
    let updated = 0;

    for (const match of matches) {
      const homeEn = match.homeTeam?.name || match.homeTeam?.shortName || '';
      const awayEn = match.awayTeam?.name || match.awayTeam?.shortName || '';
      const homePt = enToPt(homeEn);
      const awayPt = enToPt(awayEn);
      const homeGoals = match.score?.fullTime?.home;
      const awayGoals = match.score?.fullTime?.away;

      if (homeGoals == null || awayGoals == null) continue;

      const game = games.find(g =>
        g.homeTeam === homePt && g.awayTeam === awayPt
      );
      if (!game) continue;
      if ((game.date?.seconds || 0) < scoringStartTimestamp) continue;
      if (game.homeGoals === homeGoals && game.awayGoals === awayGoals) continue;

      batch.update(db.collection('games').doc(game.id), {
        homeGoals, awayGoals, status: 'finished'
      });
      updated++;
    }

    if (updated > 0) {
      await batch.commit();
      await recalcAll(true);
      if (!silent) showToast(`✅ ${updated} resultado(s) atualizado(s)!`, 'success');
      else showToast(`🔄 ${updated} resultado(s) sincronizado(s) automaticamente!`, 'success');
      // Refresh current tab
      const activeTab = document.querySelector('.nav-tab.active');
      if (activeTab) {
        const tabId = activeTab.id.replace('tab-', '');
        if (tabId === 'jogos') loadGamesTab();
        else if (tabId === 'classificacao') loadLeaderboardTab();
      }
    } else {
      if (!silent) showToast('Nenhum resultado novo encontrado.', '');
    }
  } catch (e) {
    if (!silent) showToast('Erro ao sincronizar: ' + e.message, 'error');
  }
}

function startLiveSync(apiKey) {
  stopLiveSync();
  if (!apiKey) return;
  syncLiveScores(apiKey, true); // roda imediatamente
  liveScoresInterval = setInterval(() => syncLiveScores(apiKey, true), 5 * 60 * 1000);
}

function stopLiveSync() {
  if (liveScoresInterval) { clearInterval(liveScoresInterval); liveScoresInterval = null; }
}

async function diagnoseOrphans() {
  const statusEl = document.getElementById('repair-status');
  statusEl.innerHTML = '<div class="loading" style="padding:1rem"><div class="spinner"></div><span>Verificando...</span></div>';

  try {
    const gamesSnap = await db.collection('games').get();
    const games = gamesSnap.docs.map(d => ({ id: d.id, ...d.data() }));
    const validIds = new Set(games.map(g => g.id));

    const usersSnap = await db.collection('users').get();
    const usersMap = {};
    usersSnap.docs.forEach(d => { usersMap[d.id] = d.data().name || d.data().email; });

    const picksSnap = await db.collection('picks').get();
    const orphaned = picksSnap.docs.filter(d => !validIds.has(d.data().gameId));

    if (!orphaned.length) {
      statusEl.innerHTML = '<div class="success-box">✅ Nenhum palpite órfão! Todos estão vinculados corretamente.</div>';
      return;
    }

    // Group orphans by old gameId
    const byOldGameId = {};
    orphaned.forEach(d => {
      const gid = d.data().gameId;
      if (!byOldGameId[gid]) byOldGameId[gid] = [];
      byOldGameId[gid].push({ docId: d.id, ...d.data(), userName: usersMap[d.data().userId] || '?' });
    });

    // Build game select options
    const gameOptions = games
      .sort((a,b) => (a.date?.seconds||0)-(b.date?.seconds||0))
      .map(g => `<option value="${g.id}">${g.homeTeam} × ${g.awayTeam} (${g.round})</option>`)
      .join('');

    let html = `<div style="font-weight:700;margin-bottom:.75rem;color:var(--orange)">⚠️ ${orphaned.length} palpite(s) órfão(s) em ${Object.keys(byOldGameId).length} jogo(s) antigo(s):</div>`;

    Object.entries(byOldGameId).forEach(([oldGameId, picks], idx) => {
      const names = picks.map(p => `<span style="background:var(--bg);border:1px solid var(--border);border-radius:4px;padding:.1rem .4rem;font-size:.78rem">${p.userName}: ${p.homeGoals}×${p.awayGoals}</span>`).join(' ');
      html += `<div style="background:var(--surface);border:1px solid var(--border);border-radius:8px;padding:.75rem;margin-bottom:.6rem">
        <div style="font-size:.8rem;color:var(--text-muted);margin-bottom:.4rem">ID antigo: <code>${oldGameId.substring(0,16)}…</code> — ${picks.length} palpite(s)</div>
        <div style="display:flex;flex-wrap:wrap;gap:.3rem;margin-bottom:.5rem">${names}</div>
        <div style="display:flex;gap:.5rem;align-items:center;flex-wrap:wrap">
          <select class="form-input" id="orphan-select-${idx}" style="flex:1;font-size:.82rem">
            <option value="">— Selecione o jogo correto —</option>
            ${gameOptions}
          </select>
          <button class="btn-primary" style="padding:.4rem .75rem;font-size:.82rem" onclick="linkOrphans('${oldGameId}',${idx})">Vincular</button>
        </div>
      </div>`;
    });

    statusEl.innerHTML = html;
  } catch(e) {
    statusEl.innerHTML = `<div class="error-box">Erro: ${e.message}</div>`;
  }
}

async function linkOrphans(oldGameId, idx) {
  const newGameId = document.getElementById(`orphan-select-${idx}`).value;
  if (!newGameId) { showToast('Selecione um jogo.', 'error'); return; }

  try {
    const picksSnap = await db.collection('picks').where('gameId','==',oldGameId).get();
    if (!picksSnap.docs.length) { showToast('Nenhum palpite encontrado.', 'error'); return; }

    const batch = db.batch();
    picksSnap.docs.forEach(d => batch.update(d.ref, { gameId: newGameId }));
    await batch.commit();

    showToast(`✅ ${picksSnap.docs.length} palpite(s) vinculado(s)!`, 'success');
    diagnoseOrphans(); // refresh
  } catch(e) {
    showToast('Erro: ' + e.message, 'error');
  }
}

async function repairOrphanedPicks() {
  const statusEl = document.getElementById('repair-status');
  statusEl.innerHTML = '<div class="loading" style="padding:1rem"><div class="spinner"></div><span>Reparando palpites...</span></div>';

  try {
    // Load all current games (deterministic IDs)
    const gamesSnap = await db.collection('games').get();
    const games = gamesSnap.docs.map(d => ({ id: d.id, ...d.data() }));

    // Build lookup: 'homeTeam_awayTeam' → game
    const gameByMatchup = {};
    games.forEach(g => { gameByMatchup[`${g.homeTeam}_${g.awayTeam}`] = g; });

    // Build lookup: deterministicId → true (valid IDs)
    const validIds = new Set(games.map(g => g.id));

    // Load all picks
    const picksSnap = await db.collection('picks').get();
    const orphaned = picksSnap.docs.filter(d => !validIds.has(d.data().gameId));

    if (!orphaned.length) {
      statusEl.innerHTML = '<div class="success-box">✅ Nenhum palpite órfão encontrado. Tudo ok!</div>';
      return;
    }

    // For orphaned picks: extract old gameId from pick doc ID → {userId}_{oldGameId}
    // Try to match using multipliers which also store gameIds per round
    // Load multipliers to get round info per old gameId
    const multsSnap = await db.collection('multipliers').get();
    const oldGameIdToRound = {}; // oldGameId → round
    multsSnap.docs.forEach(d => {
      const data = d.data();
      const round = data.round;
      [...(data.x2 || []), ...(data.x3 || [])].forEach(gid => {
        if (!validIds.has(gid)) oldGameIdToRound[gid] = round;
      });
    });

    // Group orphaned picks by old gameId to detect patterns
    const byOldGameId = {};
    orphaned.forEach(d => {
      const gid = d.data().gameId;
      if (!byOldGameId[gid]) byOldGameId[gid] = [];
      byOldGameId[gid].push(d);
    });

    // Match old game IDs to new games using COPA_2026_GAMES order
    // Original import order = COPA_2026_GAMES order
    // Get all old unique game IDs from picks, sorted by pick creation time
    const oldGameIds = Object.keys(byOldGameId);

    // Try to match by round + index within round
    // Build: round → [games in order]
    const gamesByRound = {};
    COPA_2026_GAMES.forEach(g => {
      if (!gamesByRound[g.round]) gamesByRound[g.round] = [];
      gamesByRound[g.round].push(g);
    });

    // Group old gameIds by round (using multiplier info)
    const oldIdsByRound = {};
    oldGameIds.forEach(gid => {
      const round = oldGameIdToRound[gid];
      if (round) {
        if (!oldIdsByRound[round]) oldIdsByRound[round] = new Set();
        oldIdsByRound[round].add(gid);
      }
    });

    // Build final mapping: oldId → newId using picks score patterns
    // Best approach: match by most common score in picks for each game pair
    // For each old gameId, find the corresponding new game by comparing
    // the picks' scores against the actual COPA_2026_GAMES matchups
    // Since we can't do this without extra data, use position-based matching
    // as a best effort (games were imported in COPA_2026_GAMES order)

    // Get all unique old gameIds from picks ordered by first pick timestamp
    const oldIdsByTime = {};
    orphaned.forEach(d => {
      const gid = d.data().gameId;
      const ts = d.data().updatedAt?.seconds || 0;
      if (!oldIdsByTime[gid] || ts < oldIdsByTime[gid]) oldIdsByTime[gid] = ts;
    });

    const sortedOldIds = Object.keys(oldIdsByTime).sort((a,b) => oldIdsByTime[a]-oldIdsByTime[b]);

    // Map each old ID to a new deterministic ID by position
    const idMap = {};
    sortedOldIds.forEach((oldId, i) => {
      if (i < COPA_2026_GAMES.length) {
        const newId = _gameDocId(COPA_2026_GAMES[i]);
        idMap[oldId] = newId;
      }
    });

    // Apply mapping
    const batch = db.batch();
    let fixed = 0;
    orphaned.forEach(d => {
      const newId = idMap[d.data().gameId];
      if (newId && validIds.has(newId)) {
        batch.update(d.ref, { gameId: newId });
        fixed++;
      }
    });

    if (fixed > 0) await batch.commit();

    // Also repair multiplier docs
    const multBatch = db.batch();
    multsSnap.docs.forEach(d => {
      const data = d.data();
      let changed = false;
      const x2 = (data.x2 || []).map(gid => { const n = idMap[gid]; if(n){changed=true;return n;} return gid; });
      const x3 = (data.x3 || []).map(gid => { const n = idMap[gid]; if(n){changed=true;return n;} return gid; });
      if (changed) multBatch.update(d.ref, { x2, x3 });
    });
    await multBatch.commit();

    statusEl.innerHTML = `<div class="success-box">✅ ${fixed} palpite(s) reparado(s) de ${orphaned.length} órfãos! Recarregue a página para ver.</div>`;
    showToast(`✅ ${fixed} palpites recuperados!`, 'success');
  } catch(e) {
    statusEl.innerHTML = `<div class="error-box">Erro: ${e.message}</div>`;
  }
}

function saveLiveApiKey() {
  const key = document.getElementById('live-api-key').value.trim();
  if (!key) { showToast('Digite a chave de API.', 'error'); return; }
  localStorage.setItem('fdApiKey', key);
  startLiveSync(key);
  document.getElementById('live-sync-status').innerHTML = '<span style="color:var(--green);font-size:.85rem">✅ Chave salva — sync ativo a cada 5 minutos!</span>';
  showToast('✅ Sync ativado!', 'success');
}

// ==================== FLAG HELPER ====================
function flagImg(emoji, size = 32) {
  if (!emoji) return '';
  // Convert flag emoji to ISO country code (e.g. 🇧🇷 → "br")
  const codePoints = [...emoji].map(c => c.codePointAt(0));
  const isRegionalIndicator = codePoints.every(cp => cp >= 0x1F1E6 && cp <= 0x1F1FF);
  if (!isRegionalIndicator || codePoints.length < 2) {
    // Fallback for non-standard flags (e.g. England 🏴󠁧󠁢󠁥󠁮󠁧󠁿, Scotland 🏴󠁧󠁢󠁳󠁣󠁴󠁿)
    const specialMap = {
      '🏴󠁧󠁢󠁥󠁮󠁧󠁿': 'gb-eng', '🏴󠁧󠁢󠁳󠁣󠁴󠁿': 'gb-sct', '🏴󠁧󠁢󠁷󠁬󠁳󠁿': 'gb-wls'
    };
    const code = specialMap[emoji];
    if (!code) return `<span style="font-size:${size * 0.7}px">${emoji}</span>`;
    return `<img src="https://flagcdn.com/${size}x${Math.round(size*0.75)}/${code}.png" style="width:${size}px;height:auto;border-radius:2px" onerror="this.style.display='none'">`;
  }
  const code = codePoints.map(cp => String.fromCharCode(cp - 0x1F1E6 + 65)).join('').toLowerCase();
  return `<img src="https://flagcdn.com/${size}x${Math.round(size*0.75)}/${code}.png" style="width:${size}px;height:auto;border-radius:2px" onerror="this.style.display='none'">`;
}

// ==================== STATE ====================
let db, auth;
let currentUser = null;
let currentUserData = null;
let allGames = [];
let myPicks = {};         // { gameId: pickData }
let myMultipliers = {};   // { round: { x2: [gameId,...], x3: [gameId] } }
let currentModalGame = null;
let selectedMultiplier = 1;
let unsubscribers = [];

// ==================== AUTO REFRESH ====================
let autoRefreshInterval = null;

function startAutoRefresh() {
  if (autoRefreshInterval) return;
  autoRefreshInterval = setInterval(async () => {
    try {
      // Refresh games silently
      const gamesSnap = await db.collection('games').orderBy('date').get();
      allGames = gamesSnap.docs.map(d => ({ id: d.id, ...d.data() }));

      // Refresh my picks
      const picksSnap = await db.collection('picks').where('userId', '==', currentUser.uid).get();
      myPicks = {};
      picksSnap.docs.forEach(d => { myPicks[d.data().gameId] = { id: d.id, ...d.data() }; });

      // Reload current visible tab
      const activeTab = document.querySelector('.nav-tab.active');
      if (activeTab) {
        const tabId = activeTab.id.replace('tab-', '');
        if (tabId === 'jogos') { const c = document.getElementById('content-jogos'); renderGamesTab(c); }
        else if (tabId === 'palpites') loadMyPicksTab();
        else if (tabId === 'classificacao') loadLeaderboardTab();
      }
    } catch (e) { /* silencioso */ }
  }, 5 * 60 * 1000); // a cada 5 minutos
}

function stopAutoRefresh() {
  if (autoRefreshInterval) { clearInterval(autoRefreshInterval); autoRefreshInterval = null; }
}

// ==================== ROUND CONFIG ====================
const ROUND_LABELS = {
  'groups_1': 'Fase de Grupos — 1ª Rodada',
  'groups_2': 'Fase de Grupos — 2ª Rodada',
  'groups_3': 'Fase de Grupos — 3ª Rodada',
  'r32':      '16avos de Final',
  'r16':      'Oitavas de Final',
  'qf':       'Quartas de Final',
  'sf':       'Semifinal',
  '3rd':      'Disputa de 3º Lugar',
  'final':    'Final',
};

const ROUND_ORDER = ['groups_1','groups_2','groups_3','r32','r16','qf','sf','3rd','final'];
const MULTIPLIER_ROUNDS = new Set(['groups_1','groups_2','groups_3','r32']);

// ==================== INIT ====================
window.addEventListener('DOMContentLoaded', () => {
  db   = firebase.firestore();
  auth = firebase.auth();

  auth.onAuthStateChanged(user => {
    if (user) {
      currentUser = user;
      loadUserData();
    } else {
      currentUser = null;
      currentUserData = null;
      showAuthScreen();
    }
  });
});

async function loadUserData() {
  try {
    const doc = await db.collection('users').doc(currentUser.uid).get();
    if (doc.exists) {
      currentUserData = { id: doc.id, ...doc.data() };
      showAppScreen();
    } else {
      // First login, create user doc
      const userData = {
        name: currentUser.displayName || currentUser.email.split('@')[0],
        email: currentUser.email,
        isAdmin: false,
        totalPoints: 0,
        createdAt: firebase.firestore.FieldValue.serverTimestamp(),
      };
      await db.collection('users').doc(currentUser.uid).set(userData);
      currentUserData = { id: currentUser.uid, ...userData };
      showAppScreen();
    }
  } catch (e) {
    showToast('Erro ao carregar dados: ' + e.message, 'error');
  }
}

// ==================== AUTH SCREEN ====================
function showAuthScreen() {
  document.getElementById('auth-screen').classList.remove('hidden');
  document.getElementById('app-screen').classList.add('hidden');
}

function showAppScreen() {
  document.getElementById('auth-screen').classList.add('hidden');
  document.getElementById('app-screen').classList.remove('hidden');
  document.getElementById('user-name-display').textContent = currentUserData.name;
  const adminTab = document.getElementById('tab-admin');
  if (currentUserData.isAdmin) {
    adminTab.classList.remove('hidden');
    adminTab.style.display = 'flex';
  } else {
    adminTab.classList.add('hidden');
    adminTab.style.display = 'none';
  }
  showTab('jogos');
  startAutoRefresh();
  // Se admin com chave salva, ativa sync automático
  if (currentUserData.isAdmin) {
    const savedKey = localStorage.getItem('fdApiKey');
    if (savedKey) startLiveSync(savedKey);
  }
}

function switchAuthTab(tab) {
  document.getElementById('auth-login-form').classList.toggle('hidden', tab !== 'login');
  document.getElementById('auth-register-form').classList.toggle('hidden', tab !== 'register');
  document.querySelectorAll('.auth-tab').forEach(el => el.classList.remove('active'));
  document.querySelector(`.auth-tab[data-tab="${tab}"]`).classList.add('active');
  clearAuthErrors();
}

function clearAuthErrors() {
  document.getElementById('auth-error').classList.add('hidden');
  document.getElementById('auth-error').textContent = '';
}

function showAuthError(msg) {
  const el = document.getElementById('auth-error');
  el.textContent = msg;
  el.classList.remove('hidden');
}

async function doLogin() {
  const email = document.getElementById('login-email').value.trim();
  const pass  = document.getElementById('login-password').value;
  if (!email || !pass) { showAuthError('Preencha e-mail e senha.'); return; }
  const btn = document.getElementById('btn-login');
  btn.disabled = true; btn.textContent = 'Entrando...';
  try {
    await auth.signInWithEmailAndPassword(email, pass);
  } catch (e) {
    btn.disabled = false; btn.textContent = 'Entrar';
    const msgs = {
      'auth/user-not-found': 'E-mail não cadastrado.',
      'auth/wrong-password': 'Senha incorreta.',
      'auth/invalid-email': 'E-mail inválido.',
      'auth/too-many-requests': 'Muitas tentativas. Tente mais tarde.',
    };
    showAuthError(msgs[e.code] || e.message);
  }
}

async function doRegister() {
  const name     = document.getElementById('reg-name').value.trim();
  const email    = document.getElementById('reg-email').value.trim();
  const pass     = document.getElementById('reg-password').value;
  const passConf = document.getElementById('reg-password-confirm').value;
  const adminCode = document.getElementById('reg-admin-code').value.trim();

  if (!name || !email || !pass) { showAuthError('Preencha todos os campos obrigatórios.'); return; }
  if (pass.length < 6) { showAuthError('Senha deve ter pelo menos 6 caracteres.'); return; }
  if (pass !== passConf) { showAuthError('As senhas não coincidem.'); return; }

  const btn = document.getElementById('btn-register');
  btn.disabled = true; btn.textContent = 'Criando conta...';

  try {
    const cred = await auth.createUserWithEmailAndPassword(email, pass);
    await cred.user.updateProfile({ displayName: name });
    const isAdmin = (adminCode === ADMIN_CODE);
    await db.collection('users').doc(cred.user.uid).set({
      name, email, isAdmin,
      totalPoints: 0,
      createdAt: firebase.firestore.FieldValue.serverTimestamp(),
    });
    if (isAdmin) showToast('✅ Conta criada! Você tem acesso de administrador.', 'success');
  } catch (e) {
    btn.disabled = false; btn.textContent = 'Criar Conta';
    const msgs = {
      'auth/email-already-in-use': 'Este e-mail já está cadastrado.',
      'auth/invalid-email': 'E-mail inválido.',
      'auth/weak-password': 'Senha fraca. Use pelo menos 6 caracteres.',
    };
    showAuthError(msgs[e.code] || e.message);
  }
}

async function doLogout() {
  stopAutoRefresh();
  stopLiveSync();
  unsubscribers.forEach(fn => fn());
  unsubscribers = [];
  myPicks = {};
  myMultipliers = {};
  allGames = [];
  await auth.signOut();
}

// ==================== TABS ====================
function showTab(tab) {
  document.querySelectorAll('.tab-content').forEach(el => el.classList.add('hidden'));
  document.querySelectorAll('.nav-tab').forEach(el => el.classList.remove('active'));
  document.getElementById(`content-${tab}`).classList.remove('hidden');
  document.getElementById(`tab-${tab}`).classList.add('active');

  if (tab === 'jogos')         loadGamesTab();
  if (tab === 'palpites')      loadMyPicksTab();
  if (tab === 'classificacao') loadLeaderboardTab();
  if (tab === 'admin')         loadAdminTab();
}

// ==================== SCORING ====================
function calcPoints(ph, pa, rh, ra) {
  ph = parseInt(ph); pa = parseInt(pa);
  rh = parseInt(rh); ra = parseInt(ra);
  if (isNaN(ph)||isNaN(pa)||isNaN(rh)||isNaN(ra)) return null;

  const sign = v => v > 0 ? 1 : v < 0 ? -1 : 0;
  const pickSign   = sign(ph - pa);
  const resultSign = sign(rh - ra);
  const correctResult = pickSign === resultSign;

  if (ph === rh && pa === ra) return 8;
  if (correctResult && (ph === rh || pa === ra)) return 5;
  if (correctResult) return 3;
  if (ph === rh || pa === ra) return 1;
  return 0;
}

// ==================== GAMES TAB ====================
async function loadGamesTab() {
  const container = document.getElementById('content-jogos');
  container.innerHTML = '<div class="loading"><div class="spinner"></div><span>Carregando jogos...</span></div>';

  try {
    const gamesSnap = await db.collection('games').orderBy('date').get();
    allGames = gamesSnap.docs.map(d => ({ id: d.id, ...d.data() }));

    // Load my picks
    const picksSnap = await db.collection('picks')
      .where('userId', '==', currentUser.uid).get();
    myPicks = {};
    picksSnap.docs.forEach(d => { myPicks[d.data().gameId] = { id: d.id, ...d.data() }; });

    // Load my multipliers
    const multSnap = await db.collection('multipliers')
      .where('userId', '==', currentUser.uid).get();
    myMultipliers = {};
    multSnap.docs.forEach(d => { myMultipliers[d.data().round] = { id: d.id, ...d.data() }; });

    renderGamesTab(container);
  } catch (e) {
    container.innerHTML = `<div class="empty-state"><div class="empty-icon">⚠️</div><p>${e.message}</p></div>`;
  }
}

function renderGamesTab(container) {
  if (!allGames.length) {
    container.innerHTML = `<div class="empty-state">
      <div class="empty-icon">⚽</div>
      <p>Nenhum jogo cadastrado ainda.<br>${currentUserData.isAdmin ? 'Use o painel Admin para adicionar jogos.' : 'Aguarde o administrador cadastrar os jogos.'}</p>
    </div>`;
    return;
  }

  const bannerHtml = `<div style="display:flex;flex-direction:column;align-items:center;justify-content:center;padding:1.5rem 1rem 1rem;background:linear-gradient(135deg,#002776 0%,#009c3b 100%);margin-bottom:.5rem">
    <img src="img/logo.png" alt="OSBARTIRA" style="width:140px;height:140px;object-fit:contain;filter:drop-shadow(0 2px 8px rgba(0,0,0,.4))">
    <div style="color:#ffdf00;font-size:1.1rem;font-weight:800;letter-spacing:.05em;margin-top:.25rem;text-shadow:0 1px 4px rgba(0,0,0,.5)">BOLÃO COPA OSBARTIRA 2026</div>
  </div>`;

  // Group by round
  const byRound = {};
  allGames.forEach(g => {
    const r = g.round || 'outros';
    if (!byRound[r]) byRound[r] = [];
    byRound[r].push(g);
  });

  let html = bannerHtml;
  ROUND_ORDER.forEach(round => {
    if (!byRound[round]) return;
    const games = byRound[round];
    const label = ROUND_LABELS[round] || round;

    // Multiplier status for this round
    let multStatusHtml = '';
    if (MULTIPLIER_ROUNDS.has(round)) {
      const mult = myMultipliers[round] || { x2: [], x3: [] };
      const x2Used = (mult.x2 || []).length;
      const x3Used = (mult.x3 || []).length;
      const x2Left = 2 - x2Used;
      const x3Left = 1 - x3Used;
      if (x2Left > 0 || x3Left > 0) {
        const chips = [];
        for (let i = 0; i < x2Left; i++) chips.push(`<span class="mult-chip available"><span class="chip-icon">🟡</span>2× disponível</span>`);
        for (let i = 0; i < x2Used; i++) chips.push(`<span class="mult-chip used"><span class="chip-icon">🟡</span>2× usado</span>`);
        for (let i = 0; i < x3Left; i++) chips.push(`<span class="mult-chip available"><span class="chip-icon">🟠</span>3× disponível</span>`);
        for (let i = 0; i < x3Used; i++) chips.push(`<span class="mult-chip used"><span class="chip-icon">🟠</span>3× usado</span>`);
        multStatusHtml = `<div class="mult-status-box">
          <div class="mult-status-title">⚡ Multiplicadores desta rodada</div>
          <div class="mult-status-row">${chips.join('')}</div>
        </div>`;
      }
    }

    html += `<div class="section-header"><span class="section-title">${label}</span><span class="section-badge">${games.length} jogos</span></div>`;
    html += multStatusHtml;
    games.forEach(game => { html += renderGameCard(game); });
  });

  // Games with unknown round
  if (byRound['outros']) {
    html += `<div class="section-header"><span class="section-title">Outros Jogos</span></div>`;
    byRound['outros'].forEach(game => { html += renderGameCard(game); });
  }

  container.innerHTML = html;
}

function renderGameCard(game) {
  const pick = myPicks[game.id];
  const isFinished = game.status === 'finished' && game.homeGoals != null;
  const gameDate = game.date ? (game.date.toDate ? game.date.toDate() : new Date(game.date)) : null;
  const minutesUntilGame = gameDate ? (gameDate - Date.now()) / 60000 : Infinity;
  const canPick = game.status === 'upcoming' && minutesUntilGame > 5;

  const statusMap = { upcoming: ['status-upcoming','⏰ Em breve'], live: ['status-live','🔴 Ao vivo'], finished: ['status-finished','✅ Encerrado'] };
  const [statusClass, statusText] = statusMap[game.status] || statusMap.upcoming;

  const dateStr = game.date ? formatDate(game.date.toDate ? game.date.toDate() : new Date(game.date)) : '';

  // Score display
  let scoreHtml = '';
  if (isFinished) {
    scoreHtml = `<div class="score-result">${game.homeGoals}<span style="font-size:.9rem;opacity:.5;margin:0 2px">×</span>${game.awayGoals}</div>`;
  } else {
    scoreHtml = `<div class="score-vs">vs</div>`;
  }

  // Pick display
  let pickHtml = '';
  if (pick) {
    const multBadge = pick.multiplier > 1 ? `<span class="multiplier-badge">${pick.multiplier}×</span>` : '';
    if (isFinished && pick.points != null) {
      const ptsClass = ['pts-0','pts-1','','pts-3','','pts-5','','','pts-8'][pick.points] || 'pts-0';
      const finalPts = pick.points * (pick.multiplier || 1);
      pickHtml = `<div class="pick-points-badge ${ptsClass}">🎯 ${pick.homeGoals}×${pick.awayGoals}${multBadge} = <b>${finalPts}pts</b></div>`;
    } else {
      pickHtml = `<div class="score-pick">Seu palpite: ${pick.homeGoals}×${pick.awayGoals}${multBadge}</div>`;
    }
  } else if (game.status === 'upcoming' && minutesUntilGame <= 5 && minutesUntilGame > 0) {
    pickHtml = `<div class="score-pick" style="color:var(--orange);font-weight:600">⏱ Palpites encerrados</div>`;
  } else if (canPick) {
    pickHtml = `<div class="score-pick" style="color:var(--green);font-weight:600">Clique para palpitar</div>`;
  }

  return `<div class="game-card ${pick ? 'has-pick' : ''} ${isFinished ? 'finished' : ''}" id="game-card-${game.id}">
    <div class="game-card-header">
      <span>${dateStr}</span>
      <span class="status-badge ${statusClass}">${statusText}</span>
    </div>
    <div class="game-card-body ${canPick ? '' : 'no-click'}" onclick="${canPick ? `openPickModal('${game.id}')` : ''}">
      <div class="team-block">
        <div class="team-flag">${flagImg(game.homeFlag, 36)}</div>
        <div class="team-name">${game.homeTeam}</div>
      </div>
      <div class="score-block">
        ${scoreHtml}
        ${pickHtml}
      </div>
      <div class="team-block">
        <div class="team-flag">${flagImg(game.awayFlag, 36)}</div>
        <div class="team-name">${game.awayTeam}</div>
      </div>
    </div>
  </div>`;
}

// ==================== PICK MODAL ====================
function openPickModal(gameId) {
  const game = allGames.find(g => g.id === gameId);
  if (!game || game.status === 'finished') return;
  const gameDate = game.date ? (game.date.toDate ? game.date.toDate() : new Date(game.date)) : null;
  const minutesUntilGame = gameDate ? (gameDate - Date.now()) / 60000 : Infinity;
  if (minutesUntilGame <= 5) {
    showToast('⏱ Palpites encerrados — faltam menos de 5 minutos para o jogo.', 'error'); return;
  }
  currentModalGame = game;

  const pick = myPicks[gameId] || { homeGoals: 0, awayGoals: 0, multiplier: 1 };
  selectedMultiplier = pick.multiplier || 1;

  document.getElementById('modal-home-flag').innerHTML = flagImg(game.homeFlag, 48);
  document.getElementById('modal-away-flag').innerHTML = flagImg(game.awayFlag, 48);
  document.getElementById('modal-home-name').textContent = game.homeTeam;
  document.getElementById('modal-away-name').textContent = game.awayTeam;
  document.getElementById('modal-pick-home').value = pick.homeGoals;
  document.getElementById('modal-pick-away').value = pick.awayGoals;

  updateMultiplierUI(game);
  document.getElementById('pick-modal').classList.remove('hidden');
  document.body.style.overflow = 'hidden';
}

function closePickModal() {
  document.getElementById('pick-modal').classList.add('hidden');
  document.body.style.overflow = '';
  currentModalGame = null;
  const btn = document.getElementById('btn-save-pick');
  btn.disabled = false;
  btn.textContent = '💾 Salvar Palpite';
}

function updateMultiplierUI(game) {
  const round = game.round;
  const showMult = MULTIPLIER_ROUNDS.has(round);
  const multSection = document.getElementById('modal-mult-section');
  multSection.classList.toggle('hidden', !showMult);
  if (!showMult) return;

  const mult = myMultipliers[round] || { x2: [], x3: [] };
  const x2Games = mult.x2 || [];
  const x3Games = mult.x3 || [];
  const thisPickX2 = x2Games.includes(game.id);
  const thisPickX3 = x3Games.includes(game.id);
  const x2Available = x2Games.length < 2 || thisPickX2;
  const x3Available = x3Games.length < 1 || thisPickX3;

  const btn1 = document.getElementById('mult-btn-1');
  const btn2 = document.getElementById('mult-btn-2');
  const btn3 = document.getElementById('mult-btn-3');

  btn1.disabled = false;
  btn2.disabled = !x2Available;
  btn3.disabled = !x3Available;

  btn1.className = `mult-btn${selectedMultiplier === 1 ? ' active' : ''}`;
  btn2.className = `mult-btn${selectedMultiplier === 2 ? ' x2-active' : ''}${!x2Available ? '' : ''}`;
  btn3.className = `mult-btn${selectedMultiplier === 3 ? ' x3-active' : ''}`;

  const x2Left = 2 - x2Games.length + (thisPickX2 ? 1 : 0);
  const x3Left = 1 - x3Games.length + (thisPickX3 ? 1 : 0);
  const infoEl = document.getElementById('mult-info');
  const parts = [];
  if (x2Left > 0) parts.push(`🟡 ${x2Left} × 2× restante(s)`);
  if (x3Left > 0) parts.push(`🟠 ${x3Left} × 3× restante(s)`);
  infoEl.textContent = parts.join('  ·  ');
  infoEl.className = 'mult-info' + (parts.length === 0 ? ' warn' : '');
  if (parts.length === 0) infoEl.textContent = 'Multiplicadores desta rodada já foram usados.';
}

function selectMultiplier(val) {
  if (!currentModalGame) return;
  const round = currentModalGame.round;
  const mult = myMultipliers[round] || { x2: [], x3: [] };
  const x2Games = mult.x2 || [];
  const x3Games = mult.x3 || [];

  if (val === 2 && x2Games.length >= 2 && !x2Games.includes(currentModalGame.id)) return;
  if (val === 3 && x3Games.length >= 1 && !x3Games.includes(currentModalGame.id)) return;

  selectedMultiplier = val;
  updateMultiplierUI(currentModalGame);
}

async function savePick() {
  if (!currentModalGame) return;

  // Double-check cutoff before saving
  const gameDate = currentModalGame.date ? (currentModalGame.date.toDate ? currentModalGame.date.toDate() : new Date(currentModalGame.date)) : null;
  const minutesUntilGame = gameDate ? (gameDate - Date.now()) / 60000 : Infinity;
  if (minutesUntilGame <= 5) {
    showToast('⏱ Palpites encerrados — faltam menos de 5 minutos para o jogo.', 'error');
    closePickModal(); return;
  }

  const homeGoals = parseInt(document.getElementById('modal-pick-home').value);
  const awayGoals = parseInt(document.getElementById('modal-pick-away').value);

  if (isNaN(homeGoals)||isNaN(awayGoals)||homeGoals<0||awayGoals<0) {
    showToast('Palpite inválido. Insira números ≥ 0.', 'error'); return;
  }

  const btn = document.getElementById('btn-save-pick');
  btn.disabled = true; btn.textContent = 'Salvando...';

  const game = currentModalGame;
  const round = game.round;
  const pickId = `${currentUser.uid}_${game.id}`;
  const multEligible = MULTIPLIER_ROUNDS.has(round);
  const multiplier = multEligible ? selectedMultiplier : 1;

  try {
    // Save pick
    await db.collection('picks').doc(pickId).set({
      userId: currentUser.uid,
      gameId: game.id,
      homeGoals, awayGoals, multiplier,
      points: null,
      updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
    }, { merge: true });

    // Update multiplier allocation for this round
    if (multEligible) {
      const multDocId = `${currentUser.uid}_${round}`;
      const multRef = db.collection('multipliers').doc(multDocId);
      const multDoc = await multRef.get();
      let x2 = (multDoc.exists ? multDoc.data().x2 : []) || [];
      let x3 = (multDoc.exists ? multDoc.data().x3 : []) || [];

      // Remove this game from any existing multiplier assignment
      x2 = x2.filter(id => id !== game.id);
      x3 = x3.filter(id => id !== game.id);

      // Add back with new multiplier
      if (multiplier === 2) x2.push(game.id);
      if (multiplier === 3) x3.push(game.id);

      await multRef.set({ userId: currentUser.uid, round, x2, x3 }, { merge: true });
      myMultipliers[round] = { id: multDocId, userId: currentUser.uid, round, x2, x3 };
    }

    // Update local state
    myPicks[game.id] = { id: pickId, userId: currentUser.uid, gameId: game.id, homeGoals, awayGoals, multiplier, points: null };

    showToast('✅ Palpite salvo!', 'success');
    closePickModal();
    // Refresh game card
    const cardEl = document.getElementById(`game-card-${game.id}`);
    if (cardEl) cardEl.outerHTML = renderGameCard(game);
  } catch (e) {
    showToast('Erro: ' + e.message, 'error');
    btn.disabled = false; btn.textContent = 'Salvar Palpite';
  }
}

// ==================== MY PICKS TAB ====================
async function loadMyPicksTab() {
  const container = document.getElementById('content-palpites');
  container.innerHTML = '<div class="loading"><div class="spinner"></div><span>Carregando palpites...</span></div>';

  try {
    // Load my picks
    const myPicksSnap = await db.collection('picks').where('userId', '==', currentUser.uid).get();
    myPicks = {};
    myPicksSnap.docs.forEach(d => { myPicks[d.data().gameId] = { id: d.id, ...d.data() }; });

    if (!allGames.length) {
      const gamesSnap = await db.collection('games').orderBy('date').get();
      allGames = gamesSnap.docs.map(d => ({ id: d.id, ...d.data() }));
    }

    // Load ALL picks for games whose cutoff has passed (to show everyone's picks)
    // Wrapped separately so failures here don't break the user's own picks display
    let allPicksMap = {};
    try {
      const now = Date.now();
      const revealedGameIds = new Set(
        allGames
          .filter(g => {
            const gd = g.date ? (g.date.toDate ? g.date.toDate() : new Date(g.date)) : null;
            return gd && (now >= gd.getTime() - 5 * 60000);
          })
          .map(g => g.id)
      );

      if (revealedGameIds.size > 0) {
        const usersSnap = await db.collection('users').get();
        const usersMap = {};
        usersSnap.docs.forEach(d => { usersMap[d.id] = d.data().name || d.data().email; });

        const allPicksSnap = await db.collection('picks').get();
        allPicksSnap.docs.forEach(d => {
          const p = { id: d.id, ...d.data(), userName: usersMap[d.data().userId] || '?' };
          if (revealedGameIds.has(p.gameId)) {
            if (!allPicksMap[p.gameId]) allPicksMap[p.gameId] = [];
            allPicksMap[p.gameId].push(p);
          }
        });
      }
    } catch (_) { /* palpites revelados indisponíveis — exibe apenas os próprios */ }

    renderMyPicksTab(container, allPicksMap);
  } catch (e) {
    container.innerHTML = `<div class="empty-state"><div class="empty-icon">⚠️</div><p>${e.message}</p></div>`;
  }
}

function renderMyPicksTab(container, allPicksMap = {}) {
  const picks = Object.values(myPicks);
  if (!picks.length) {
    container.innerHTML = `<div class="empty-state"><div class="empty-icon">📋</div><p>Você ainda não fez nenhum palpite.<br>Vá em <b>Jogos</b> para palpitar!</p></div>`;
    return;
  }

  // Count stats
  let pts8=0,pts5=0,pts3=0,pts1=0,total=0;
  picks.forEach(p => {
    if (p.points == null) return;
    const fp = p.points * (p.multiplier||1);
    total += fp;
    if (p.points===8) pts8++; else if (p.points===5) pts5++;
    else if (p.points===3) pts3++; else if (p.points===1) pts1++;
  });

  let html = `<div class="stats-row">
    <div class="stat-card"><div class="stat-value">${total}</div><div class="stat-label">Pontos</div></div>
    <div class="stat-card"><div class="stat-value" style="color:var(--orange)">${pts8}</div><div class="stat-label">Placar exato</div></div>
    <div class="stat-card"><div class="stat-value" style="color:var(--green)">${pts5}</div><div class="stat-label">Resultado+gol</div></div>
    <div class="stat-card"><div class="stat-value" style="color:var(--blue)">${pts3+pts1}</div><div class="stat-label">Parciais</div></div>
  </div>`;

  // Group by round
  const byRound = {};
  picks.forEach(p => {
    const game = allGames.find(g => g.id === p.gameId);
    if (!game) return;
    const r = game.round || 'outros';
    if (!byRound[r]) byRound[r] = [];
    byRound[r].push({ pick: p, game });
  });

  ROUND_ORDER.forEach(round => {
    if (!byRound[round]) return;
    html += `<div class="section-header"><span class="section-title">${ROUND_LABELS[round] || round}</span></div>`;
    byRound[round].forEach(({ pick, game }) => {
      html += renderPickRow(pick, game, allPicksMap[game.id] || []);
    });
  });

  // Show revealed games that I didn't pick (so others' picks are still visible)
  const myGameIds = new Set(picks.map(p => p.gameId));
  const revealedNotPicked = allGames.filter(g => allPicksMap[g.id] && !myGameIds.has(g.id));
  if (revealedNotPicked.length > 0) {
    html += `<div class="section-header"><span class="section-title">🔓 Palpites revelados (sem meu palpite)</span></div>`;
    revealedNotPicked.forEach(game => {
      html += renderRevealedGame(game, allPicksMap[game.id]);
    });
  }

  container.innerHTML = html;
}

function renderPickRow(pick, game, allGamePicks = []) {
  const isFinished = game.status === 'finished' && game.homeGoals != null;
  const multBadge = pick.multiplier > 1 ? `<span class="multiplier-badge">${pick.multiplier}×</span>` : '';

  let rightHtml = '';
  if (isFinished && pick.points != null) {
    const finalPts = pick.points * (pick.multiplier||1);
    const ptsClass = ['pts-0','pts-1','','pts-3','','pts-5','','','pts-8'][pick.points] || 'pts-0';
    rightHtml = `<div class="pick-points-badge ${ptsClass}"><b>+${finalPts}pts</b></div>`;
  } else if (isFinished) {
    rightHtml = `<span class="text-muted" style="font-size:.8rem">Aguardando cálculo</span>`;
  } else {
    rightHtml = `<span class="text-muted" style="font-size:.8rem">Aguardando jogo</span>`;
  }

  const resultStr = isFinished ? `<span style="font-weight:700;color:var(--blue)">(${game.homeGoals}×${game.awayGoals})</span>` : '';

  // Others' picks (revealed after cutoff)
  let othersHtml = '';
  const others = allGamePicks.filter(p => p.userId !== currentUser.uid);
  if (others.length > 0) {
    const chips = others.map(p => {
      const mb = p.multiplier > 1 ? ` <span style="background:var(--orange);color:#fff;border-radius:3px;padding:0 3px;font-size:.68rem">${p.multiplier}×</span>` : '';
      const pts = p.points != null ? ` <b style="color:var(--green)">+${p.points*(p.multiplier||1)}pts</b>` : '';
      return `<span style="background:var(--bg);border:1px solid var(--border);border-radius:5px;padding:.18rem .45rem;font-size:.75rem"><b>${p.userName}</b>: ${p.homeGoals}×${p.awayGoals}${mb}${pts}</span>`;
    }).join(' ');
    othersHtml = `<div style="margin-top:.4rem;display:flex;flex-wrap:wrap;gap:.3rem;padding-top:.4rem;border-top:1px solid var(--border)">
      <span style="font-size:.72rem;color:var(--text-muted);width:100%">🔓 Palpites revelados:</span>${chips}</div>`;
  }

  return `<div class="game-card has-pick ${isFinished?'finished':''}">
    <div class="game-card-body no-click" style="padding:.6rem 1rem;flex-direction:column;align-items:stretch">
      <div style="display:flex;align-items:center">
        <div style="flex:1;min-width:0">
          <div style="font-weight:700;font-size:.88rem">${game.homeTeam} × ${game.awayTeam}</div>
          <div style="font-size:.78rem;color:var(--text-muted);margin-top:.15rem">
            Meu palpite: ${pick.homeGoals}×${pick.awayGoals}${multBadge} ${resultStr}
          </div>
        </div>
        ${rightHtml}
      </div>
      ${othersHtml}
    </div>
  </div>`;
}

function renderRevealedGame(game, gamePicks = []) {
  const isFinished = game.status === 'finished' && game.homeGoals != null;
  const resultStr = isFinished ? ` — <b>${game.homeGoals}×${game.awayGoals}</b>` : '';
  const chips = gamePicks.map(p => {
    const mb = p.multiplier > 1 ? ` <span style="background:var(--orange);color:#fff;border-radius:3px;padding:0 3px;font-size:.68rem">${p.multiplier}×</span>` : '';
    const pts = p.points != null ? ` <b style="color:var(--green)">+${p.points*(p.multiplier||1)}pts</b>` : '';
    return `<span style="background:var(--bg);border:1px solid var(--border);border-radius:5px;padding:.18rem .45rem;font-size:.75rem"><b>${p.userName}</b>: ${p.homeGoals}×${p.awayGoals}${mb}${pts}</span>`;
  }).join(' ');

  return `<div class="game-card ${isFinished?'finished':''}">
    <div class="game-card-body no-click" style="padding:.6rem 1rem;flex-direction:column;align-items:stretch">
      <div style="font-weight:700;font-size:.88rem;margin-bottom:.4rem;display:flex;align-items:center;gap:.3rem">${flagImg(game.homeFlag,20)} ${game.homeTeam} × ${game.awayTeam} ${flagImg(game.awayFlag,20)}${resultStr}</div>
      <div style="display:flex;flex-wrap:wrap;gap:.3rem">${chips || '<span style="font-size:.8rem;color:var(--text-muted)">Ninguém palpitou neste jogo.</span>'}</div>
    </div>
  </div>`;
}

// ==================== LEADERBOARD TAB ====================
async function loadLeaderboardTab() {
  const container = document.getElementById('content-classificacao');
  container.innerHTML = '<div class="loading"><div class="spinner"></div><span>Carregando...</span></div>';

  try {
    const usersSnap = await db.collection('users').orderBy('totalPoints', 'desc').get();
    const users = usersSnap.docs.map(d => ({ id: d.id, ...d.data() }));

    if (!users.length) {
      container.innerHTML = `<div class="empty-state"><div class="empty-icon">🏆</div><p>Nenhum participante ainda.</p></div>`;
      return;
    }

    const medals = ['🥇','🥈','🥉'];
    let html = `<div class="leaderboard-table">
      <div class="lb-header">
        <div>#</div><div>Participante</div><div style="text-align:center">Pts</div>
        <div style="text-align:center">8pts</div><div style="text-align:center">5pts</div><div style="text-align:center">3pts</div>
      </div>`;

    for (let i = 0; i < users.length; i++) {
      const u = users[i];
      const isCurrent = u.id === currentUser.uid;
      const rankDisplay = i < 3 ? medals[i] : `${i+1}`;
      const rankClass = i === 0 ? 'top-1' : i === 1 ? 'top-2' : i === 2 ? 'top-3' : '';
      html += `<div class="lb-row ${isCurrent ? 'current-user' : ''}">
        <div class="lb-rank ${rankClass}">${rankDisplay}</div>
        <div class="lb-name">${u.name}${isCurrent ? ' 👈' : ''}</div>
        <div class="lb-pts">${u.totalPoints || 0}</div>
        <div class="lb-count">${u.count8 || 0}</div>
        <div class="lb-count">${u.count5 || 0}</div>
        <div class="lb-count">${u.count3 || 0}</div>
      </div>`;
    }
    html += `</div>`;
    container.innerHTML = html;
  } catch (e) {
    container.innerHTML = `<div class="empty-state"><div class="empty-icon">⚠️</div><p>${e.message}</p></div>`;
  }
}

// ==================== ADMIN TAB ====================
async function loadAdminTab() {
  if (!currentUserData.isAdmin) {
    document.getElementById('content-admin').innerHTML = `<div class="empty-state"><div class="empty-icon">🔒</div><p>Acesso restrito a administradores.</p></div>`;
    return;
  }

  const container = document.getElementById('content-admin');
  container.innerHTML = '<div class="loading"><div class="spinner"></div><span>Carregando...</span></div>';

  try {
    const gamesSnap = await db.collection('games').orderBy('date').get();
    allGames = gamesSnap.docs.map(d => ({ id: d.id, ...d.data() }));
    renderAdminTab(container);
  } catch (e) {
    container.innerHTML = `<div class="empty-state"><div class="empty-icon">⚠️</div><p>${e.message}</p></div>`;
  }
}

function renderAdminTab(container) {
  const pendingResults = allGames.filter(g => g.status === 'finished' && g.homeGoals == null).length
    + allGames.filter(g => g.status !== 'finished' && g.status !== 'upcoming').length;

  let html = `
  <!-- Add Game -->
  <div class="admin-section">
    <div class="admin-section-title">➕ Adicionar Jogo</div>
    <div class="add-game-form">
      <div class="form-grid-2">
        <div class="form-group">
          <label class="form-label">Time Casa (emoji + nome)</label>
          <input class="form-input" id="ag-home-flag" placeholder="🇧🇷" style="max-width:60px;display:inline;margin-right:.3rem">
          <input class="form-input" id="ag-home-team" placeholder="Brasil" style="flex:1">
        </div>
        <div class="form-group">
          <label class="form-label">Time Visitante</label>
          <input class="form-input" id="ag-away-flag" placeholder="🇦🇷" style="max-width:60px;display:inline;margin-right:.3rem">
          <input class="form-input" id="ag-away-team" placeholder="Argentina" style="flex:1">
        </div>
      </div>
      <div class="form-grid-2">
        <div class="form-group">
          <label class="form-label">Data e Hora</label>
          <input class="form-input" id="ag-date" type="datetime-local">
        </div>
        <div class="form-group">
          <label class="form-label">Rodada</label>
          <select class="form-input" id="ag-round">
            <option value="groups_1">Grupos - 1ª Rodada</option>
            <option value="groups_2">Grupos - 2ª Rodada</option>
            <option value="groups_3">Grupos - 3ª Rodada</option>
            <option value="r32">16avos de Final</option>
            <option value="r16">Oitavas de Final</option>
            <option value="qf">Quartas de Final</option>
            <option value="sf">Semifinal</option>
            <option value="3rd">Disputa de 3º Lugar</option>
            <option value="final">Final</option>
          </select>
        </div>
      </div>
      <div class="form-group">
        <label class="form-label">Grupo (ex: A, B, C... — opcional para grupos)</label>
        <input class="form-input" id="ag-group" placeholder="A">
      </div>
      <button class="btn-primary" onclick="addGame()">➕ Adicionar Jogo</button>
    </div>
  </div>

  <!-- Enter Results -->
  <div class="admin-section">
    <div class="admin-section-title">⚽ Inserir Resultados</div>
    ${allGames.length === 0 ? '<p class="text-muted">Nenhum jogo cadastrado ainda.</p>' : ''}
    <div id="admin-games-list">`;

  allGames.forEach(game => {
    const dateStr = game.date ? formatDate(game.date.toDate ? game.date.toDate() : new Date(game.date)) : 'Data não definida';
    const resultHtml = game.homeGoals != null
      ? `<span style="font-weight:700;color:var(--green)">${game.homeGoals}×${game.awayGoals} ✅</span>`
      : `<div class="admin-score-inputs">
          <input class="admin-score-input form-input" type="number" min="0" max="20" id="res-home-${game.id}" placeholder="0">
          <span class="admin-score-sep">×</span>
          <input class="admin-score-input form-input" type="number" min="0" max="20" id="res-away-${game.id}" placeholder="0">
          <button class="btn-primary" style="padding:.4rem .7rem;font-size:.78rem" onclick="saveResult('${game.id}')">OK</button>
        </div>`;

    html += `<div class="admin-game-row">
      <div>
        <div class="admin-game-teams" style="display:flex;align-items:center;gap:.3rem">${flagImg(game.homeFlag,20)} ${game.homeTeam} × ${game.awayTeam} ${flagImg(game.awayFlag,20)}</div>
        <div class="admin-game-round">${ROUND_LABELS[game.round]||game.round} · ${dateStr}</div>
      </div>
      <div style="display:flex;align-items:center;gap:.5rem">
        ${resultHtml}
        <button class="btn-danger" onclick="deleteGame('${game.id}')">🗑</button>
      </div>
    </div>`;
  });

  html += `</div></div>

  <!-- All Picks -->
  <div class="admin-section">
    <div class="admin-section-title">👁 Palpites de Todos</div>
    <p class="text-muted" style="margin-bottom:1rem;font-size:.85rem">Visualize os palpites de todos os participantes por jogo.</p>
    <button class="btn-primary" style="background:var(--blue)" onclick="loadAllPicks()">📋 Ver Todos os Palpites</button>
    <div id="all-picks-container" style="margin-top:1rem"></div>
  </div>

  <!-- Import Copa 2026 -->
  <div class="admin-section">
    <div class="admin-section-title">⚽ Importar Jogos da Copa 2026</div>
    <p class="text-muted" style="margin-bottom:.5rem;font-size:.85rem">Importa automaticamente todos os <b>72 jogos</b> da fase de grupos com times, bandeiras e datas aproximadas.</p>
    <p class="text-muted" style="margin-bottom:1rem;font-size:.82rem">⚠️ Os horários são aproximados (horário de Brasília). Verifique e ajuste se necessário após a importação.</p>
    <button class="btn-primary" style="background:var(--blue)" onclick="importCopa2026()">📥 Reimportar 72 Jogos (com IDs fixos)</button>
    <div id="import-status" style="margin-top:.75rem"></div>
  </div>

  <!-- Repair Orphaned Picks -->
  <div class="admin-section" style="border:2px solid var(--orange)">
    <div class="admin-section-title">🔧 Reparar Palpites Perdidos</div>
    <p class="text-muted" style="margin-bottom:.5rem;font-size:.85rem">Passo 1: clique em "Diagnosticar" para ver palpites órfãos. Passo 2: selecione o jogo correto para cada grupo e clique em "Vincular".</p>
    <button class="btn-primary" style="background:var(--orange);margin-bottom:.75rem" onclick="diagnoseOrphans()">🔍 Diagnosticar Palpites Órfãos</button>
    <div id="repair-status" style="margin-top:.25rem"></div>
  </div>

  <!-- Recalculate Scores -->
  <div class="admin-section">
    <div class="admin-section-title">🔄 Recalcular Pontuações</div>
    <p class="text-muted" style="margin-bottom:1rem;font-size:.85rem">Recalcula os pontos de TODOS os palpites com resultado definido e atualiza a classificação.</p>
    <button class="btn-primary" onclick="recalcAll()">🔄 Recalcular Agora</button>
    <div id="recalc-status" style="margin-top:.75rem"></div>
  </div>

  <!-- Live Scores Sync -->
  <div class="admin-section">
    <div class="admin-section-title">🌐 Sincronização Automática de Resultados</div>
    <p class="text-muted" style="margin-bottom:.5rem;font-size:.85rem">
      Busca resultados automaticamente da API <b>football-data.org</b> a cada 5 minutos e atualiza o ranking.
    </p>
    <p class="text-muted" style="margin-bottom:1rem;font-size:.82rem">
      ⚠️ Necessário cadastro gratuito em <b>football-data.org</b> para obter a chave de API.
    </p>
    <div class="form-group" style="margin-bottom:.75rem">
      <label class="form-label">Chave de API (football-data.org)</label>
      <input class="form-input" id="live-api-key" type="text" placeholder="Cole sua chave aqui" value="${localStorage.getItem('fdApiKey')||''}">
    </div>
    <div style="display:flex;gap:.5rem;flex-wrap:wrap">
      <button class="btn-primary" style="background:var(--green)" onclick="saveLiveApiKey()">💾 Salvar e Ativar Sync</button>
      <button class="btn-primary" onclick="syncLiveScores(localStorage.getItem('fdApiKey'))">🔄 Sincronizar Agora</button>
      <button class="btn-danger" onclick="stopLiveSync();showToast('Sync pausado.','')">⏹ Pausar Sync</button>
    </div>
    <div id="live-sync-status" style="margin-top:.75rem">
      ${localStorage.getItem('fdApiKey') ? '<span style="color:var(--green);font-size:.85rem">✅ Chave configurada — sync ativo</span>' : '<span style="color:var(--text-muted);font-size:.85rem">Nenhuma chave configurada.</span>'}
    </div>
  </div>`;

  container.innerHTML = html;
}

async function addGame() {
  const homeFlag = document.getElementById('ag-home-flag').value.trim();
  const homeTeam = document.getElementById('ag-home-team').value.trim();
  const awayFlag = document.getElementById('ag-away-flag').value.trim();
  const awayTeam = document.getElementById('ag-away-team').value.trim();
  const dateVal  = document.getElementById('ag-date').value;
  const round    = document.getElementById('ag-round').value;
  const group    = document.getElementById('ag-group').value.trim().toUpperCase();

  if (!homeTeam || !awayTeam) { showToast('Preencha os nomes dos times.', 'error'); return; }
  if (!dateVal)               { showToast('Informe a data e hora do jogo.', 'error'); return; }

  try {
    await db.collection('games').add({
      homeTeam, homeFlag, awayTeam, awayFlag,
      date: firebase.firestore.Timestamp.fromDate(new Date(dateVal)),
      round, group: group || null,
      status: 'upcoming',
      homeGoals: null, awayGoals: null,
      createdAt: firebase.firestore.FieldValue.serverTimestamp(),
    });
    showToast('✅ Jogo adicionado!', 'success');
    loadAdminTab();
  } catch (e) { showToast('Erro: ' + e.message, 'error'); }
}

async function saveResult(gameId) {
  const homeGoals = parseInt(document.getElementById(`res-home-${gameId}`).value);
  const awayGoals = parseInt(document.getElementById(`res-away-${gameId}`).value);
  if (isNaN(homeGoals)||isNaN(awayGoals)||homeGoals<0||awayGoals<0) {
    showToast('Resultado inválido.', 'error'); return;
  }
  try {
    await db.collection('games').doc(gameId).update({ homeGoals, awayGoals, status: 'finished' });
    showToast(`✅ Resultado ${homeGoals}×${awayGoals} salvo! Recalculando pontuações...`, 'success');
    await recalcAll(true);
    loadAdminTab();
  } catch (e) { showToast('Erro: ' + e.message, 'error'); }
}

async function deleteGame(gameId) {
  if (!confirm('Tem certeza que quer remover este jogo? Isso NÃO remove os palpites associados.')) return;
  try {
    await db.collection('games').doc(gameId).delete();
    showToast('Jogo removido.', 'success');
    loadAdminTab();
  } catch (e) { showToast('Erro: ' + e.message, 'error'); }
}

async function recalcAll(silent = false) {
  const statusEl = document.getElementById('recalc-status');
  if (statusEl && !silent) statusEl.innerHTML = '<div class="loading" style="padding:1rem"><div class="spinner"></div><span>Calculando...</span></div>';

  try {
    // Get all finished games with results
    const gamesSnap = await db.collection('games')
      .where('status', '==', 'finished').get();
    const finishedGames = {};
    gamesSnap.docs.forEach(d => {
      const g = { id: d.id, ...d.data() };
      if (g.homeGoals != null) finishedGames[g.id] = g;
    });

    // Get all picks for finished games
    const gameIds = Object.keys(finishedGames);
    if (!gameIds.length) {
      statusEl.innerHTML = '<p class="text-muted">Nenhum jogo encerrado com resultado.</p>'; return;
    }

    const picksSnap = await db.collection('picks').get();
    const batch = db.batch();
    let count = 0;

    // Aggregate user totals
    const userTotals = {}; // userId -> { total, count8, count5, count3, count1 }

    for (const pickDoc of picksSnap.docs) {
      const pick = pickDoc.data();
      const game = finishedGames[pick.gameId];
      if (!game) continue;

      const pts = calcPoints(pick.homeGoals, pick.awayGoals, game.homeGoals, game.awayGoals);
      if (pts === null) continue;

      batch.update(pickDoc.ref, { points: pts });

      const uid = pick.userId;
      if (!userTotals[uid]) userTotals[uid] = { total: 0, count8: 0, count5: 0, count3: 0, count1: 0 };
      const mult = pick.multiplier || 1;
      userTotals[uid].total += pts * mult;
      if (pts === 8) userTotals[uid].count8++;
      else if (pts === 5) userTotals[uid].count5++;
      else if (pts === 3) userTotals[uid].count3++;
      else if (pts === 1) userTotals[uid].count1++;
      count++;
    }

    await batch.commit();

    // Update user totals
    const batch2 = db.batch();
    for (const [uid, totals] of Object.entries(userTotals)) {
      batch2.update(db.collection('users').doc(uid), {
        totalPoints: totals.total,
        count8: totals.count8,
        count5: totals.count5,
        count3: totals.count3,
        count1: totals.count1,
      });
    }
    await batch2.commit();

    if (statusEl && !silent) statusEl.innerHTML = `<div class="success-box">✅ ${count} palpite(s) recalculado(s) com sucesso! Classificação atualizada.</div>`;
    if (silent) showToast(`✅ Pontuações recalculadas (${count} palpites)!`, 'success');
  } catch (e) {
    if (statusEl && !silent) statusEl.innerHTML = `<div class="error-box">Erro: ${e.message}</div>`;
    else showToast('Erro ao recalcular: ' + e.message, 'error');
  }
}

// ==================== ALL PICKS (ADMIN) ====================
async function loadAllPicks() {
  const container = document.getElementById('all-picks-container');
  container.innerHTML = '<div class="loading" style="padding:1rem"><div class="spinner"></div><span>Carregando palpites...</span></div>';

  try {
    // Load users map
    const usersSnap = await db.collection('users').get();
    const usersMap = {};
    usersSnap.docs.forEach(d => { usersMap[d.id] = d.data().name || d.data().email; });

    // Load all picks
    const picksSnap = await db.collection('picks').get();
    const picks = picksSnap.docs.map(d => ({ id: d.id, ...d.data() }));

    if (!picks.length) {
      container.innerHTML = '<p class="text-muted">Nenhum palpite feito ainda.</p>';
      return;
    }

    // Load games if needed
    if (!allGames.length) {
      const gamesSnap = await db.collection('games').orderBy('date').get();
      allGames = gamesSnap.docs.map(d => ({ id: d.id, ...d.data() }));
    }

    // Group picks by gameId
    const picksByGame = {};
    picks.forEach(p => {
      if (!picksByGame[p.gameId]) picksByGame[p.gameId] = [];
      picksByGame[p.gameId].push(p);
    });

    let html = '';
    // Show games in order, only those that have at least 1 pick
    const gamesWithPicks = allGames.filter(g => picksByGame[g.id] && picksByGame[g.id].length > 0);

    if (!gamesWithPicks.length) {
      container.innerHTML = '<p class="text-muted">Nenhum palpite encontrado para os jogos cadastrados.</p>';
      return;
    }

    gamesWithPicks.forEach(game => {
      const gamePicks = picksByGame[game.id];
      const dateStr = game.date ? formatDate(game.date.toDate ? game.date.toDate() : new Date(game.date)) : '';
      const resultStr = game.homeGoals != null ? ` — Resultado: <b>${game.homeGoals}×${game.awayGoals}</b>` : '';

      html += `<div style="margin-bottom:1.2rem;background:var(--bg);border-radius:10px;padding:.75rem 1rem">
        <div style="font-weight:700;font-size:.9rem;margin-bottom:.5rem">
          <span style="display:flex;align-items:center;gap:.3rem">${flagImg(game.homeFlag,20)} ${game.homeTeam} × ${game.awayTeam} ${flagImg(game.awayFlag,20)}</span>
          <span style="font-weight:400;font-size:.8rem;color:var(--text-muted)"> · ${dateStr}${resultStr}</span>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:.4rem">`;

      gamePicks.sort((a,b) => (usersMap[a.userId]||'').localeCompare(usersMap[b.userId]||''));
      gamePicks.forEach(p => {
        const name = usersMap[p.userId] || 'Desconhecido';
        const multBadge = p.multiplier > 1 ? ` <span style="background:var(--orange);color:#fff;border-radius:4px;padding:0 4px;font-size:.7rem">${p.multiplier}×</span>` : '';
        const ptsStr = p.points != null ? ` <b style="color:var(--green)">+${p.points*(p.multiplier||1)}pts</b>` : '';
        html += `<span style="background:var(--surface);border:1px solid var(--border);border-radius:6px;padding:.25rem .5rem;font-size:.8rem">
          <b>${name}</b>: ${p.homeGoals}×${p.awayGoals}${multBadge}${ptsStr}
        </span>`;
      });

      html += `</div></div>`;
    });

    container.innerHTML = html;
  } catch (e) {
    container.innerHTML = `<div class="error-box">Erro: ${e.message}</div>`;
  }
}

// ==================== HELPERS ====================
function formatDate(date) {
  if (!date) return '';
  const d = date instanceof Date ? date : new Date(date);
  return d.toLocaleDateString('pt-BR', { day:'2-digit', month:'2-digit', hour:'2-digit', minute:'2-digit' });
}

function showToast(msg, type = '') {
  const container = document.getElementById('toast-container');
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.textContent = msg;
  container.appendChild(el);
  setTimeout(() => el.remove(), 3000);
}

// ==================== IMPORT COPA 2026 ====================
function _gameDocId(game) {
  const slug = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9]/g,'').substring(0, 12);
  return `g_${(game.group||'xx').toLowerCase()}_${game.round}_${slug(game.homeTeam)}`;
}

async function importCopa2026() {
  if (!currentUserData.isAdmin) return;
  if (typeof COPA_2026_GAMES === 'undefined') {
    showToast('Arquivo games-data.js não carregado.', 'error'); return;
  }

  const statusEl = document.getElementById('import-status');
  statusEl.innerHTML = '<div class="loading" style="padding:1rem"><div class="spinner"></div><span>Importando jogos...</span></div>';

  try {
    // Load all existing games to build old-ID → new-ID mapping for pick migration
    const existingSnap = await db.collection('games').get();
    const oldIdByMatchup = {};
    existingSnap.docs.forEach(d => {
      oldIdByMatchup[`${d.data().homeTeam}_${d.data().awayTeam}`] = d.id;
    });

    // Build mapping: oldRandomId -> newDeterministicId (only for same matchup)
    const idMap = {};
    COPA_2026_GAMES.forEach(game => {
      const key = `${game.homeTeam}_${game.awayTeam}`;
      const oldId = oldIdByMatchup[key];
      const newId = _gameDocId(game);
      if (oldId && oldId !== newId) idMap[oldId] = newId;
    });

    // Delete all existing games
    if (existingSnap.docs.length > 0) {
      const delBatch = db.batch();
      existingSnap.docs.forEach(d => delBatch.delete(d.ref));
      await delBatch.commit();
    }

    // Import with deterministic IDs
    const batchSize = 20;
    let batch = db.batch();
    let batchCount = 0;

    for (const game of COPA_2026_GAMES) {
      const ref = db.collection('games').doc(_gameDocId(game));
      batch.set(ref, {
        homeTeam: game.homeTeam, homeFlag: game.homeFlag,
        awayTeam: game.awayTeam, awayFlag: game.awayFlag,
        date: firebase.firestore.Timestamp.fromDate(new Date(game.date)),
        round: game.round, group: game.group,
        status: 'upcoming',
        homeGoals: null, awayGoals: null,
        createdAt: firebase.firestore.FieldValue.serverTimestamp(),
      });
      batchCount++;
      if (batchCount === batchSize) {
        await batch.commit();
        batch = db.batch();
        batchCount = 0;
      }
    }
    if (batchCount > 0) await batch.commit();

    // Migrate picks: update gameId from old random IDs to new deterministic IDs
    let migrated = 0;
    if (Object.keys(idMap).length > 0) {
      const picksSnap = await db.collection('picks').get();
      const pickBatch = db.batch();
      picksSnap.docs.forEach(d => {
        const newId = idMap[d.data().gameId];
        if (newId) { pickBatch.update(d.ref, { gameId: newId }); migrated++; }
      });
      if (migrated > 0) await pickBatch.commit();
    }

    const migrMsg = migrated > 0 ? ` ${migrated} palpite(s) migrado(s) para os novos IDs.` : '';
    statusEl.innerHTML = `<div class="success-box">✅ 72 jogos importados com IDs fixos!${migrMsg}</div>`;
    showToast('✅ 72 jogos importados!', 'success');
    loadAdminTab();
  } catch (e) {
    statusEl.innerHTML = `<div class="error-box">Erro: ${e.message}</div>`;
  }
}

// Close modal on Escape key
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') closePickModal();
});
