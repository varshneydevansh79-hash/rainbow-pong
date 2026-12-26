/* RAINBOW PONG: CHAOS EDITION
   Browser multiplayer version
   Host simulates the game; guest sends controls.
*/

(() => {
  'use strict';

  const SUPABASE_URL = 'https://tfkicssxhypdznspybzd.supabase.co';
  const SUPABASE_KEY = 'sb_publishable_MJBhsMLTAaMj003OG0Nszw_ILXpIpDp';

  const W = 800, H = 500;
  const PW = 14, PH = 90, BALL = 16;
  const BASE_SPEED = 6, PADDLE_SPEED = 7, AI_SPEED = 5.4;
  const WIN = 7, FPS = 60;

  const BOT_DIFFICULTIES = {
    BEGINNER:     { speed: 3.0, reaction: 30, error: 66, prediction: false },
    NOVICE:       { speed: 3.8, reaction: 21, error: 42, prediction: false },
    INTERMEDIATE: { speed: 4.8, reaction: 13, error: 23, prediction: true },
    ADVANCED:     { speed: 5.7, reaction: 7,  error: 10, prediction: true },
    ELITE:        { speed: 6.4, reaction: 3,  error: 2,  prediction: true }
  };

  const MODES = [
    'SPEED BALL', 'DONT HIT JUICE', 'FLAPPY BIRD', 'BIG BALLS',
    'INVISIBLE WALL', 'MULTI-BALL', 'DODGEBALL', 'THE REVERSE', 'AIR HOCKEY', 'SHATTER PONG', 'CIRCULAR MODE', 'GUN MODE', 'BOSS BATTLE'
  ];

  const $ = s => document.querySelector(s);
  const byId = id => document.getElementById(id);
  const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
  const rand = (a, b) => Math.random() * (b - a) + a;
  const choice = a => a[Math.floor(Math.random() * a.length)];
  // Sandbox compatibility is defined by the eight approved four-mode combos.
  // A candidate must be unused and pairwise compatible with every active mode.
  const SANDBOX_COMBOS = [
    ['MULTI-BALL', 'BIG BALLS', 'SPEED BALL', 'INVISIBLE WALL'],
    ['GUN MODE', 'BOSS BATTLE', 'MULTI-BALL', 'SPEED BALL'],
    ['SHATTER PONG', 'SPEED BALL', 'INVISIBLE WALL', 'DONT HIT JUICE'],
    ['DODGEBALL', 'GUN MODE', 'SPEED BALL', 'INVISIBLE WALL'],
    ['FLAPPY BIRD', 'MULTI-BALL', 'BIG BALLS', 'DONT HIT JUICE'],
    ['BIG BALLS', 'GUN MODE', 'BOSS BATTLE', 'INVISIBLE WALL'],
    ['SPEED BALL', 'MULTI-BALL', 'DODGEBALL', 'FLAPPY BIRD'],
    ['BOSS BATTLE', 'GUN MODE', 'DONT HIT JUICE', 'BIG BALLS']
  ];
  const SANDBOX_MODES = [...new Set(SANDBOX_COMBOS.flat())];
  const SANDBOX_COMPATIBILITY = new Map(SANDBOX_MODES.map(mode => [mode, new Set()]));
  for (const combo of SANDBOX_COMBOS) {
    for (const mode of combo) {
      for (const partner of combo) {
        if (mode !== partner) SANDBOX_COMPATIBILITY.get(mode).add(partner);
      }
    }
  }
  const modeActive = (g, mode) => !!g && (g.style === 'SANDBOX' ? (g.activeModes || []).includes(mode) : g.mode === mode);

  function shuffle(items) {
    const shuffled = [...items];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  }

  let client = null;

  try {
    if (window.supabase?.createClient) {
      client = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
    }
  } catch (error) {
    console.error('Supabase initialization failed:', error);
  }

  const ui = {
    auth: byId('auth-screen'),
    leaderboard: byId('leaderboard-screen'), leaderboardList: byId('leaderboard-list'),
    leaderboardSelf: byId('leaderboard-self'), leaderboardMessage: byId('leaderboard-message'),
    leaderboardBtn: byId('leaderboard-button'), leaderboardBackBtn: byId('leaderboard-back-button'),
    accountLevel: byId('account-level'), accountLevelBar: byId('account-level-bar'), accountLevelFill: byId('account-level-fill'), disconnectNotice: byId('disconnect-notice'),
    account: byId('account-screen'),
    home: byId('home-screen'),
    lobby: byId('lobby-screen'),
    style: byId('style-screen'),
    sandboxTarget: byId('sandbox-target-screen'),
    sandboxTargetBackBtn: byId('sandbox-target-back-button'),
    sandboxBtn: byId('sandbox-button'),
    difficulty: byId('difficulty-screen'),
    difficultyBackBtn: byId('difficulty-back-button'),
    game: byId('game-screen'),
    over: byId('gameover-screen'),
    pausePanel: byId('pause-panel'),
    authUsername: byId('auth-username'),
    authPassword: byId('auth-password'),
    authMessage: byId('auth-message'),
    welcome: byId('welcome-message'),
    menuWelcome: byId('menu-welcome'),
    accountMessage: byId('account-message'),
    playerCountLabel: byId('player-count-label'),
    onePlayerBtn: byId('one-player-button'),
    twoPlayerBtn: byId('two-player-button'),
    accountBtn: byId('account-button'),
    loginBtn: byId('login-button'),
    signupBtn: byId('signup-button'),
    continueBtn: byId('continue-button'),
    logoutBtn: byId('logout-button'),
    pauseBtn: byId('pause-button'),
    fullscreenBtn: byId('fullscreen-button'),
    resumeBtn: byId('resume-button'),
    restartBtn: byId('restart-button'),
    pauseMenuBtn: byId('pause-menu-button'),

    canvas: byId('game-canvas') || byId('gameCanvas') || $('canvas'),

    nickname: byId('nickname-input') || byId('nickname'),
    roomCodeInput: byId('join-code-input') || byId('room-code-input'),

    roomCode: byId('room-code'),
    playerList: byId('player-list'),
    readyBtn: byId('ready-button'),
    lobbyMessage: byId('lobby-message'),
    homeMessage: byId('home-message'),
    helpBtn: byId('help-button'),
    helpPanel: byId('help-panel'),
    helpCloseBtn: byId('help-close-button'),

    hostBtn: byId('host-button'),
    joinBtn: byId('join-button'),
    startBtn: byId('start-button'),
    leaveBtn: byId('leave-button'),
    normalBtn: byId('normal-button'),
    chaosBtn: byId('chaos-button'),
    backBtn: byId('back-button'),
    mainMenuBtn: byId('menu-button'),
    playAgainBtn: byId('play-again-button'),
    gameoverMenuBtn: byId('gameover-menu-button'),

    p1Name: byId('player1-name'),
    p2Name: byId('player2-name'),
    score: byId('score'),
    modeLabel: byId('mode-label'),
    hint: byId('game-hint'),

    overTitle: byId('gameover-title'),
    overScore: byId('final-score'),
    overSubtitle: byId('gameover-subtitle'),
    endParticles: byId('end-particles')
  };

  if (!ui.canvas || typeof ui.canvas.getContext !== 'function') {
    console.error('Rainbow Pong: A canvas element with a valid 2D context is required.');
    alert('The game canvas was not found. Check that index.html contains <canvas id="game-canvas">.');
    return;
  }

  const ctx = ui.canvas.getContext('2d');

  if (!ctx) {
    alert('Your browser could not create the game canvas.');
    return;
  }

  ui.canvas.width = W;
  ui.canvas.height = H;

  const app = {
    user: null,
    nickname: 'Player',
    currentAccount: null,
    localPlayers: 1,
    room: null,
    roomChannel: null,
    isHost: false,
    roomPlayers: [],
    roomCosmetics: {},
    gameMode: 'CHAOS',
    sandboxTargetScore: 7,
    botDifficulty: 'INTERMEDIATE',
    playerCount: 1,
    running: false,
    game: null,
    raf: 0,
    lastFrame: 0,
    hue: 0,

    pressed: new Set(),
    mouseX: W / 2,
    mouseY: H / 2,
    mouseActive: false,
    touchDragEnabled: localStorage.getItem('rp-touch-drag') !== 'false',
    pointerDragging: false,

    localInput: { up: false, down: false, left: false, right: false },
    remoteInput: { up: false, down: false, left: false, right: false },

    lastSync: 0,
    pending: false,
    matchStarted: false,
    readyByPlayer: {},
    rosterIds: [], totalXp: 0, currentLevel: 1, matchId: null,
    disconnectTimer: null, disconnectInterval: null, disconnectOpponentId: null, matchOpponentId: null, wasDisconnected: false
  };

  const hints = {
    NORMAL: 'Classic Pong. No special effects or random modes.',
    'SPEED BALL': 'Red fire zones boost ball speed!',
    'DONT HIT JUICE': "Don't hit Juice! Lose both hearts and your opponent scores.",
    'FLAPPY BIRD': 'Paddles float! Press W / Up or click to flap.',
    'BIG BALLS': 'Size swap: giant ball, tiny paddles.',
    'INVISIBLE WALL': 'An invisible wall segment blocks part of the center line.',
    'MULTI-BALL': 'Two balls are live. Lose both hearts to concede a point.',
    'DODGEBALL': 'Dodge the green balls. Two hits concede a point.',
    'THE REVERSE': 'Controls are reversed: Up/W moves your paddle down, and Down/S moves it up.',
    'AIR HOCKEY': 'Move anywhere on your half with mouse/touch or WASD and arrow keys. First to 2 goals wins the point.',
    'SHATTER PONG': 'Every paddle hit breaks off the shorter section. The longer section survives; a center hit cuts the paddle in half.',
    'CIRCULAR MODE': 'Curved paddles orbit the circular arena. W/S or Up/Down move clockwise/counterclockwise. Only paddles bounce the ball.',
    'GUN MODE': 'Shoot rainbow bullets with Space or tap. Collect power-ups and protect your 5 hearts!',
    'BOSS BATTLE': 'Work together to defeat the moving boss. Hit it with the ball, dodge its rainbow shots, and protect your 3 hearts!',
  };


  function show(screen) {
    if (screen !== ui.over) {
      if (ui.endParticles) ui.endParticles.replaceChildren();
      ui.over?.classList.remove('win', 'loss');
    }
    // Enforce one visible top-level screen. Querying the DOM avoids stale
    // screens being left visible when a new screen is added to the UI.
    document.querySelectorAll('#app > .screen').forEach(s => s.classList.add('hidden'));
    ui.pausePanel?.classList.add('hidden');
    if (screen) screen.classList.remove('hidden');
  }

  function setText(el, value) {
    if (el) el.textContent = value;
  }

  function sayError(error) {
    const msg = error?.message || String(error || 'Something went wrong.');
    console.error('Rainbow Pong:', error);
    alert(msg);
  }

  function username(){return(app.currentAccount||app.nickname||'').trim().slice(0,20);}

  function levelForXp(totalXp) {
    let remaining = Math.max(0, Number(totalXp) || 0), level = 1;
    while (true) {
      const cost = 100 + 25 * (level - 1) ** 2;
      if (remaining < cost) break;
      remaining -= cost; level++;
    }
    return level;
  }
  function levelProgress(totalXp) {
    let remaining = Math.max(0, Number(totalXp) || 0), level = 1;
    while (level < 100000) {
      const cost = 100 + 25 * (level - 1) ** 2;
      if (remaining < cost) return { level, into: remaining, needed: cost };
      remaining -= cost; level++;
    }
    return { level, into: 0, needed: 0 };
  }
  async function refreshProgress() {
    if (!client || !app.user) return;
    let { data, error } = await client.from('profiles').select('username,total_xp').eq('id', app.user.id).single();
    if (error && (error.code === '42703' || /total_xp|column.*does not exist/i.test(error.message || ''))) {
      const fallback = await client.from('profiles').select('username').eq('id', app.user.id).single();
      if (fallback.error) throw fallback.error;
      data = { ...fallback.data, total_xp: 0 };
      setText(ui.accountMessage, 'Apply supabase/levels_system.sql to enable saved XP and levels.');
    } else if (error) throw error;
    app.currentAccount = data.username; app.nickname = data.username;
    app.totalXp = Number(data.total_xp || 0); app.currentLevel = levelForXp(app.totalXp);
    const p = levelProgress(app.totalXp);
    const levelPercent = p.needed > 0 ? Math.max(0, Math.min(100, (p.into / p.needed) * 100)) : 100;
    setText(ui.accountLevel, 'LEVEL ' + app.currentLevel);
    if (ui.accountLevelFill) ui.accountLevelFill.style.width = levelPercent + '%';
    if (ui.accountLevelBar) {
      ui.accountLevelBar.setAttribute('aria-valuenow', String(Math.round(levelPercent)));
      ui.accountLevelBar.setAttribute('aria-valuetext', p.needed > 0
        ? p.into.toLocaleString() + ' of ' + p.needed.toLocaleString() + ' XP toward Level ' + (p.level + 1)
        : 'Maximum level reached');
      ui.accountLevelBar.title = p.needed > 0
        ? p.into.toLocaleString() + ' / ' + p.needed.toLocaleString() + ' XP toward Level ' + (p.level + 1)
        : 'Maximum level reached';
    }
    setText(ui.menuWelcome, 'WELCOME ' + app.currentAccount.toUpperCase() + ' • LEVEL ' + app.currentLevel);
    if (ui.nickname) { ui.nickname.value = data.username; ui.nickname.readOnly = true; }
    return data;
  }
  async function refreshLeaderboard() {
    setText(ui.leaderboardMessage, 'Loading global rankings…');
    if (ui.leaderboardList) ui.leaderboardList.replaceChildren();
    const { data, error } = await client.rpc('rainbow_pong_top_levels');
    if (error) { setText(ui.leaderboardMessage, 'Leaderboard unavailable. Apply the Levels SQL migration in Supabase.'); return; }
    (data || []).forEach(row => {
      const li = document.createElement('li');
      const name = document.createElement('span'); name.className = 'leaderboard-name'; name.textContent = row.username;
      const level = document.createElement('span'); level.className = 'leaderboard-level'; level.textContent = 'LEVEL ' + row.level;
      li.append(name, level); ui.leaderboardList?.appendChild(li);
    });
    setText(ui.leaderboardMessage, data?.length ? '' : 'No ranked accounts yet.');
    if (app.user) {
      const { data: rank, error: rankError } = await client.rpc('rainbow_pong_my_level_rank');
      setText(ui.leaderboardSelf, rankError ? '' : 'YOUR GLOBAL RANK: #' + rank);
    }
  }

  function clearDisconnectTimers() {
    if (app.disconnectTimer) clearTimeout(app.disconnectTimer);
    if (app.disconnectInterval) clearInterval(app.disconnectInterval);
    app.disconnectTimer = null;
    app.disconnectInterval = null;
    app.disconnectOpponentId = null;
    ui.disconnectNotice?.classList.add('hidden');
  }

  function handlePresenceSync() {
    if (!app.room || !app.matchStarted || !app.roomChannel || !app.user) return;
    const opponent = app.roomPlayers.find(p => p.player_id === app.matchOpponentId) || app.roomPlayers.find(p => p.player_id !== app.user.id) || (app.matchOpponentId ? { player_id: app.matchOpponentId } : null);
    if (!opponent) return;
    const state = app.roomChannel.presenceState();
    const isOnline = Object.values(state).flat().some(item => item.playerId === opponent.player_id);
    if (isOnline) {
      if (app.disconnectTimer) {
        clearDisconnectTimers();
        if (ui.disconnectNotice) {
          ui.disconnectNotice.textContent = 'OPPONENT RECONNECTED — MATCH RESUMING';
          ui.disconnectNotice.classList.remove('hidden');
          setTimeout(() => ui.disconnectNotice?.classList.add('hidden'), 2500);
        }
      }
      return;
    }
    if (app.disconnectTimer || app.disconnectOpponentId === opponent.player_id) return;
    app.disconnectOpponentId = opponent.player_id;
    let seconds = 10;
    if (ui.disconnectNotice) {
      ui.disconnectNotice.textContent = 'OPPONENT DISCONNECTED — RECONNECT WITHIN 10 SECONDS';
      ui.disconnectNotice.classList.remove('hidden');
    }
    app.disconnectInterval = setInterval(() => {
      seconds--;
      if (ui.disconnectNotice && seconds > 0) {
        ui.disconnectNotice.textContent = 'OPPONENT DISCONNECTED — RECONNECT WITHIN ' + seconds + ' SECONDS';
      }
    }, 1000);
    app.disconnectTimer = setTimeout(() => {
      const missingId = app.disconnectOpponentId;
      clearDisconnectTimers();
      finishDisconnectForfeit(missingId).catch(sayError);
    }, 10000);
  }

  async function finishDisconnectForfeit(opponentId) {
    if (!app.room || !app.matchStarted || !app.game || app.game.over || !app.matchId || !opponentId) return;
    app.game.over = true;
    app.matchStarted = false;
    stopLoop();
    // Sandbox Arena never awards or deducts XP, including disconnect forfeits.
    const sandbox = app.game.style === 'SANDBOX';
    let data = null;
    if (!sandbox) {
      // Supabase decides the forfeit winner from the authenticated caller and
      // atomically closes the room match. Both clients may detect the outage,
      // but only the first valid claim can settle it.
      const result = await client.rpc('rainbow_pong_forfeit_pvp', {
        p_match_id: app.matchId
      });
      if (result.error) throw result.error;
      data = result.data;
      if (data?.already_settled || data?.winner_id !== app.user.id) return;
      await refreshProgress();
    }
    show(ui.over);
    setText(ui.overTitle, 'OPPONENT FORFEITED — YOU WIN!');
    setText(ui.overSubtitle, 'Your opponent did not reconnect within 10 seconds.');
    setText(ui.overScore, sandbox ? `Final Score: ${app.game.scoreL} - ${app.game.scoreR}` : 'XP +' + (data?.xp_change ?? 'updated'));
    startEndParticles(true);
    await app.roomChannel?.send({
      type: 'broadcast', event: 'match-over',
      payload: { scoreL: app.game.scoreL, scoreR: app.game.scoreR, title: 'OPPONENT FORFEITED — YOU WIN!', forfeit: true, winnerId: app.user.id, xpResult: data, sandbox }
    });
  }

  async function settleCompletedMatch(winnerSide) {
    // Sandbox matches are deliberately progression-neutral: no XP gain or loss.
    if (app.game?.style === 'SANDBOX') return null;
    if (!app.user || !app.matchId || !client) return null;
    if (app.room) {
      if (!app.isHost) return null;
      const opponentId = app.matchOpponentId || app.roomPlayers.find(p => p.player_id !== app.user.id)?.player_id;
      if (!opponentId) return null;
      // Only the host simulates the online match, so Supabase accepts
      // normal score settlement from the host and verifies the room roster.
      const winnerId = winnerSide === 'left' ? app.user.id : opponentId;
      const loserId = winnerSide === 'left' ? opponentId : app.user.id;
      const { data, error } = await client.rpc('rainbow_pong_settle_pvp', { p_match_id: app.matchId, p_winner_id: winnerId, p_loser_id: loserId });
      if (error) throw error;
      await refreshProgress(); return data;
    }
    if ((app.localPlayers || 1) === 1) {
      const { data, error } = await client.rpc('rainbow_pong_settle_bot', { p_match_id: app.matchId, p_won: winnerSide === 'left', p_difficulty: app.botDifficulty });
      if (error) throw error;
      await refreshProgress(); return data;
    }
    return null;
  }


  function setBusy(value) {
    app.pending = value;

    [ui.hostBtn, ui.joinBtn, ui.leaveBtn].forEach(b => {
      if (b) b.disabled = value;
    });
  }

  async function ensureAuth(){
    if(!client)throw new Error('Supabase did not load. Refresh and try again.');
    const {data,error}=await client.auth.getSession();if(error)throw error;app.user=data.session?.user||null;
    if(!app.user||app.user.is_anonymous)throw new Error('Please log in to your permanent Rainbow Pong account first.');
    await refreshProgress(); return app.user;
  }

  function makeRoomCode() {
    return Math.random().toString(36).slice(2, 7).toUpperCase();
  }

  // Register the two most important menu actions early.
  // Function declarations below are hoisted, so these handlers can safely
  // reference hostParty() and joinParty().
  ui.hostBtn?.addEventListener('click', () => {
    hostParty().catch(sayError);
  });

  ui.joinBtn?.addEventListener('click', () => {
    joinParty().catch(sayError);
  });

  async function hostParty() {
    if (app.pending) return;

    setBusy(true);

    try {
      if (app.room) {
        throw new Error('You are already in a room. Leave it before hosting another.');
      }

      app.nickname = username();
      await ensureAuth();

      let room = null;
      let lastError = null;

      // Retry if a randomly generated room code happens to collide.
      for (let attempt = 0; attempt < 3; attempt++) {
        const code = makeRoomCode();

        const result = await client
          .from('rooms')
          .insert({
            room_code: code,
            host_id: app.user.id,
            game_mode: 'normal',
            status: 'waiting'
          })
          .select()
          .single();

        if (!result.error) {
          room = result.data;
          break;
        }

        lastError = result.error;

        if (result.error.code !== '23505') {
          throw result.error;
        }
      }

      if (!room) {
        throw lastError || new Error('Could not create a room. Try again.');
      }

      const { error: memberError } = await client
        .from('room_players')
        .insert({
          room_id: room.id,
          player_id: app.user.id
        });

      if (memberError) {
        await client.from('rooms').delete().eq('id', room.id);
        throw memberError;
      }

      const { error: stateError } = await client
        .from('game_states')
        .insert({
          room_id: room.id,
          state: { status: 'waiting' }
        });

      if (stateError) {
        await client.from('room_players').delete().eq('room_id', room.id);
        await client.from('rooms').delete().eq('id', room.id);
        throw stateError;
      }

      app.room = room;
      app.isHost = true;
      app.matchStarted = false;
      app.remoteInput = { up: false, down: false };

      app.roomPlayers = [{
        player_id: app.user.id,
        nickname: app.nickname
      }];

      await enterRoomChannel();
      await refreshPlayers();
      renderLobby();

    } catch (error) {
      sayError(error);
    } finally {
      setBusy(false);
    }
  }

  async function joinParty() {
    if (app.pending) return;

    setBusy(true);

    try {
      if (app.room) {
        throw new Error('You are already in a room. Leave it before joining another.');
      }

      app.nickname = username();
      await ensureAuth();

      const code = (ui.roomCodeInput?.value || '').trim().toUpperCase();

      if (!code) {
        throw new Error('Enter a room code first.');
      }

      const { data: room, error } = await client
        .from('rooms')
        .select('*')
        .eq('room_code', code)
        .eq('status', 'waiting')
        .maybeSingle();

      if (error) throw error;

      if (!room) {
        throw new Error('Room not found. Check the code or ask the host to create a new room.');
      }

      const { data: members, error: memberReadError } = await client
        .from('room_players')
        .select('player_id')
        .eq('room_id', room.id);

      if (memberReadError) throw memberReadError;

      if ((members || []).some(p => p.player_id === app.user.id)) {
        throw new Error('You are already in this room.');
      }

      if ((members || []).length >= 2) {
        throw new Error('That room already has two players.');
      }

      const { error: insertError } = await client
        .from('room_players')
        .insert({
          room_id: room.id,
          player_id: app.user.id
        });

      if (insertError) throw insertError;

      app.room = room;
      app.isHost = false;
      app.matchStarted = false;
      app.remoteInput = { up: false, down: false };

      await enterRoomChannel();
      await refreshPlayers();
      renderLobby();

    } catch (error) {
      sayError(error);
    } finally {
      setBusy(false);
    }
  }

  async function enterRoomChannel() {
    if (!client || !app.room) {
      throw new Error('Cannot connect to the room right now.');
    }

    if (app.roomChannel) {
      await client.removeChannel(app.roomChannel);
      app.roomChannel = null;
    }

    const channel = client.channel(
      'pong-room-' + app.room.id,
      { config: { broadcast: { ack: true }, presence: { key: app.user.id } } }
    );

    app.roomChannel = channel;

    channel.on('presence', { event: 'sync' }, () => handlePresenceSync());

    channel.on('broadcast', { event: 'cosmetic-state' }, ({ payload }) => {
      if (!payload?.playerId || !payload.cosmetics) return;
      // Realtime can deliver this before refreshPlayers() finishes; the room channel
      // itself scopes messages to this party, so keep the state immediately.
      app.roomCosmetics[payload.playerId] = sanitizePlayerCosmetics(payload.cosmetics);
      if (app.game) draw();
    });

    channel.on('broadcast', { event: 'ready-state' }, ({ payload }) => {
      if (!payload?.playerId || !app.roomPlayers.some(p => p.player_id === payload.playerId)) return;
      app.readyByPlayer[payload.playerId] = !!payload.ready;
      if (!app.matchStarted && !app.game) renderLobby();
    });

    channel.on('broadcast', { event: 'ready-reset' }, ({ payload }) => {
      app.readyByPlayer = {};
      (payload?.playerIds || app.roomPlayers.map(p => p.player_id)).forEach(id => {
        app.readyByPlayer[id] = false;
      });
      if (!app.matchStarted && (!app.game || app.game.over)) renderLobby();
    });

    channel.on('broadcast', { event: 'player-left' }, ({ payload }) => {
      if (!payload?.playerId || payload.playerId === app.user?.id) return;
      if (app.matchStarted) return; // Presence handles the 10-second in-match reconnect window.
      if (payload.isHost && !app.isHost) {
        clearRoomLocally('The host left the party.');
      } else if (app.isHost && !payload.isHost) {
        handleGuestLeft();
      }
    });

    channel.on('broadcast', { event: 'replay-lobby' }, ({ payload }) => {
      if (!app.isHost && payload?.hostId) {
        stopLoop();
        app.game = null;
        app.matchStarted = false;
        app.readyByPlayer = {};
        app.localInput = { up: false, down: false };
        app.remoteInput = { up: false, down: false };
        refreshPlayers().catch(console.warn);
        renderLobby();
      }
    });

    channel.on('broadcast', { event: 'sandbox-choice-offer' }, ({ payload }) => {
      if (!app.isHost && app.game?.style === 'SANDBOX' && app.game.sandboxChoicePending) { app.game.sandboxChoiceOptions = (payload?.options || []).filter(mode => SANDBOX_MODES.includes(mode)); app.game.sandboxChoiceSide = 'RIGHT'; app.game.sandboxChoiceExpiresAt = payload?.expiresAt || Date.now() + 5000; startSandboxChoiceCountdown(app.game, false); renderSandboxChoice(); }
    });
    channel.on('broadcast', { event: 'sandbox-choice-select' }, ({ payload }) => {
      if (app.isHost && app.game?.style === 'SANDBOX' && app.game.sandboxChoicePending && payload?.playerId !== app.user?.id) resolveSandboxChoice(payload?.mode, payload?.settings || {});
    });
    channel.on('broadcast', { event: 'sandbox-choice-resolved' }, ({ payload }) => {
      if (!app.isHost && app.game?.style === 'SANDBOX' && app.game.sandboxChoicePending && SANDBOX_MODES.includes(payload?.mode)) { clearTimeout(app.game.sandboxChoiceTimer); clearInterval(app.game.sandboxChoiceInterval); app.game.sandboxChoiceInterval = null; app.game.activeModes = payload.activeModes || [...app.game.activeModes, payload.mode]; app.game.sandboxSettings = payload.sandboxSettings || app.game.sandboxSettings || {}; app.game.mode = payload.mode; app.game.sandboxChoicePending = false; app.game.sandboxChoiceOptions = []; app.game.paused = false; byId('sandbox-choice-overlay')?.classList.add('hidden'); }
    });
    channel.on('broadcast', { event: 'gun-fire' }, ({payload}) => { if(app.isHost&&payload?.playerId!==app.user?.id&&modeActive(app.game, 'GUN MODE'))gunShoot('RIGHT'); });

    channel.on('broadcast', { event: 'flap' }, ({ payload }) => {
      if (
        app.isHost &&
        payload?.playerId !== app.user?.id &&
        app.game
      ) {
        flap('right');
      }
    });

    channel.on('broadcast', { event: 'input' }, ({ payload }) => {
      if (
        app.isHost &&
        payload?.playerId !== app.user?.id
      ) {
        app.remoteInput = {
          up: !!payload?.input?.up,
          down: !!payload?.input?.down,
          left: !!payload?.input?.left,
          right: !!payload?.input?.right
        };
      }
    });

    channel.on('broadcast', { event: 'match-state' }, ({ payload }) => {
      if (!app.isHost && payload?.state) {
        if (!app.game && app.matchStarted) {
          startMatch(payload.state.style || app.gameMode);
        }
        applyRemoteState(payload.state);
      }
    });

    channel.on('broadcast', { event: 'match-over' }, ({ payload }) => {
      if (!app.isHost && app.game) {
        app.game.scoreL = payload.scoreL;
        app.game.scoreR = payload.scoreR;
        app.game.over = true;
        app.matchStarted = false;
        if (app.game.style !== 'SANDBOX') refreshProgress().catch(console.warn);

        stopLoop();
        show(ui.over);
        setText(ui.overTitle, payload.title);
        const targetScore = app.game?.targetScore || WIN;
        // The host always controls the left paddle; the guest controls the right.
        const isWin = payload.forfeit
          ? payload.winnerId === app.user?.id
          : payload.scoreR >= targetScore;
        if (payload.forfeit) setText(ui.overTitle, isWin ? 'OPPONENT FORFEITED — YOU WIN!' : 'YOU FORFEITED — OPPONENT WINS!');
        const myXpDelta = app.game.style === 'SANDBOX' ? undefined : (payload.xpResult ? (app.user?.id === payload.xpResult.winner_id ? payload.xpResult.winner_delta : payload.xpResult.loser_delta) : undefined);
        const resultText = payload.forfeit ? (isWin ? 'OPPONENT FORFEITED — YOU WIN!' : 'YOU FORFEITED THE MATCH.') : (isWin ? 'Dominant performance on the left side!' : 'Clutch victory on the right side!');
        setText(ui.overSubtitle, resultText + (myXpDelta !== undefined ? ' · ' + (myXpDelta >= 0 ? '+' : '') + myXpDelta + ' XP' : ''));
        setText(
          ui.overScore,
          `Final Score: ${payload.scoreL} - ${payload.scoreR}`
        );
        startEndParticles(isWin);
      }
    });

    channel.on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'room_players',
        filter: 'room_id=eq.' + app.room.id
      },
      () => {
        refreshPlayers().catch(console.error);
      }
    );

    channel.on(
      'postgres_changes',
      {
        event: 'UPDATE',
        schema: 'public',
        table: 'rooms',
        filter: 'id=eq.' + app.room.id
      },
      ({ new: row }) => {
        if (row?.status === 'playing' && !app.isHost) {
          app.room.game_mode = row.game_mode;
          startGuestMatch(row.game_mode, row.match_id);
        }
      }
    );

    channel.subscribe(status => {
      console.log('Room Realtime status:', status);

      if (status === 'SUBSCRIBED') {
        if (app.wasDisconnected && app.matchStarted && ui.disconnectNotice) {
          app.wasDisconnected = false;
          ui.disconnectNotice.textContent = 'RECONNECTED — MATCH RESUMING';
          ui.disconnectNotice.classList.remove('hidden');
          setTimeout(() => ui.disconnectNotice?.classList.add('hidden'), 2500);
        }
        channel.track({ playerId: app.user.id, username: app.currentAccount, onlineAt: new Date().toISOString() }).catch(console.warn);
        publishLocalCosmetics();
        const playerId = app.user?.id;
        if (playerId) {
          channel.send({
            type: 'broadcast',
            event: 'ready-state',
            payload: { playerId, ready: !!app.readyByPlayer[playerId] }
          });
        }
        if (!app.isHost) {
          // Catch a game-start update that happened before this guest
          // finished connecting to Realtime.
          syncRoomStatus().catch(console.error);
        }
      }

      if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
        console.error('Room Realtime connection problem:', status);
        if (app.matchStarted) {
          app.wasDisconnected = true;
          if (ui.disconnectNotice) {
            ui.disconnectNotice.textContent = 'YOUR CONNECTION DROPPED — RECONNECT WITHIN 10 SECONDS';
            ui.disconnectNotice.classList.remove('hidden');
          }
        }
      }
    });
  }
  async function syncRoomStatus() {
    if (!app.room || app.isHost || !client) return;

    const { data: room, error } = await client
      .from('rooms')
.select('status,game_mode,match_id')
      .eq('id', app.room.id)
      .maybeSingle();

    if (error) {
      console.warn('Could not check room status:', error);
      return;
    }

    if (room?.status === 'playing') {
      app.room.game_mode = room.game_mode;
      await refreshPlayers();
      startGuestMatch(room.game_mode, room.match_id);
    }
  }

  function startGuestMatch(mode, matchId) {
    if (app.isHost || app.matchStarted) return;

    app.matchStarted = true;

    const normalizedMode = String(mode || 'normal').trim().toLowerCase();
    const style = normalizedMode === 'normal' ? 'NORMAL' : normalizedMode === 'sandbox' ? 'SANDBOX' : 'CHAOS';

    startMatch(style, matchId);
  }

  function sanitizePlayerCosmetics(value) {
    const clean = value && typeof value === 'object' ? value : {};
    const safeItem = item => item && typeof item === 'object' ? { id: String(item.id || ''), name: String(item.name || ''), color: String(item.color || ''), emoji: String(item.emoji || '🌈') } : null;
    return { trail: safeItem(clean.trail), background: safeItem(clean.background), paddle: safeItem(clean.paddle) };
  }
  function localEquippedCosmetics() {
    return sanitizePlayerCosmetics(window.__rpEquippedCosmetics || { trail: window.__rpEquippedTrail || null, background: null, paddle: null });
  }
  function publishLocalCosmetics() {
    if (!app.user?.id) return;
    const cosmetics = localEquippedCosmetics();
    app.roomCosmetics[app.user.id] = cosmetics;
    if (app.roomChannel && app.room) app.roomChannel.send({ type: 'broadcast', event: 'cosmetic-state', payload: { playerId: app.user.id, cosmetics } }).catch?.(console.warn);
    if (app.game) draw();
  }
  function playerIdForSide(side) {
    if (!app.room) return app.user?.id || 'local';
    return side === 'LEFT' ? app.room.host_id : app.roomPlayers.find(p => p.player_id !== app.room.host_id)?.player_id;
  }
  function cosmeticsForSide(side) {
    const playerId = playerIdForSide(side);
    if (!app.room || playerId === app.user?.id) return localEquippedCosmetics();
    return app.roomCosmetics[playerId] || { trail: null, background: null, paddle: null };
  }
  window.addEventListener('rp-cosmetics-updated', publishLocalCosmetics);

  async function refreshPlayers() {
    if (!app.room || !client) return;

    const { data, error } = await client
      .from('room_players')
      .select('player_id')
      .eq('room_id', app.room.id);

    if (error) {
      console.warn('Could not refresh players:', error);
      return;
    }

    const ids = (data || []).map(p => p.player_id);
    const sortedIds = [...ids].sort();
    const oldIds = [...app.rosterIds].sort();
    const rosterChanged = oldIds.length > 0 &&
      (oldIds.length !== sortedIds.length || oldIds.some((id, i) => id !== sortedIds[i]));
    app.rosterIds = [...ids];

    if (rosterChanged) {
      app.readyByPlayer = {};
      ids.forEach(id => { app.readyByPlayer[id] = false; });
      app.roomChannel?.send({
        type: 'broadcast',
        event: 'ready-reset',
        payload: { playerIds: ids }
      });
    } else {
      ids.forEach(id => {
        if (typeof app.readyByPlayer[id] !== 'boolean') app.readyByPlayer[id] = false;
      });
      Object.keys(app.readyByPlayer).forEach(id => {
        if (!ids.includes(id)) delete app.readyByPlayer[id];
      });
    }

    let profiles = [];

    if (ids.length) {
      const { data: profileRows, error: profileError } = await client
        .from('profiles')
        .select('id,username,total_xp')
        .in('id', ids);

      if (profileError) {
        console.warn('Could not load player names:', profileError);
      }

      profiles = profileRows || [];
    }

    app.roomPlayers = (data || []).map((p, i) => ({
      player_id: p.player_id,
      nickname:
        p.player_id === app.user?.id
          ? app.nickname
          : (
              profiles.find(row => row.id === p.player_id)?.username ||
              `Player ${i + 1}`
            ),
      level: levelForXp(Number(profiles.find(row => row.id === p.player_id)?.total_xp || 0))
    }));

    if (!app.matchStarted && (!app.game || app.game.over)) renderLobby();
  }

  function renderLobby() {
    if (app.matchStarted && app.game && !app.game.over) return;
    show(ui.lobby);
    setText(ui.roomCode, app.room?.room_code || '-----');

    const players = app.roomPlayers.length ? app.roomPlayers : [{
      player_id: app.user?.id,
      nickname: app.nickname
    }];

    if (ui.playerList) {
      ui.playerList.innerHTML = '';
      players.forEach((p, i) => {
        const ready = !!app.readyByPlayer[p.player_id];
        const li = document.createElement('li');
        li.textContent =
          (p.nickname || ('Player ' + (i + 1))) + ' · LEVEL ' + (p.level || 1) +
          (p.player_id === app.user?.id ? ' (You)' : '') +
          (app.roomPlayers.length === 2 ? (ready ? ' — READY' : ' — NOT READY') : '');
        ui.playerList.appendChild(li);
      });
      if (players.length < 2) {
        const li = document.createElement('li');
        li.textContent = 'Waiting for another player…';
        ui.playerList.appendChild(li);
      }
    }

    const fullParty = app.roomPlayers.length === 2;
    const everyoneReady = fullParty &&
      app.roomPlayers.every(p => app.readyByPlayer[p.player_id] === true);
    const myReady = !!app.readyByPlayer[app.user?.id];

    if (ui.readyBtn) {
      ui.readyBtn.disabled = !fullParty || app.pending;
      ui.readyBtn.textContent = myReady ? 'CANCEL READY' : 'READY UP';
    }
    if (ui.startBtn) {
      ui.startBtn.classList.toggle('hidden', !app.isHost);
      ui.startBtn.disabled = !everyoneReady || app.pending;
      ui.startBtn.textContent = everyoneReady ? 'CHOOSE GAME MODE' : 'WAITING FOR BOTH PLAYERS';
    }
    setText(ui.lobbyMessage, !fullParty
      ? 'Waiting for another player to join.'
      : everyoneReady
        ? 'Both players are ready. The host can choose the game mode.'
        : 'Both players must press READY UP before the host can start.');
  }

  function clearRoomLocally(message) {
    stopLoop();
    const channel = app.roomChannel;
    app.roomChannel = null;
    if (channel && client) client.removeChannel(channel).catch(console.warn);
    app.room = null;
    app.isHost = false;
    app.roomPlayers = [];
    app.rosterIds = [];
    app.readyByPlayer = {};
    app.matchStarted = false;
    app.game = null;
    app.localInput = { up: false, down: false };
    app.remoteInput = { up: false, down: false };
    setText(ui.homeMessage, message || '');
    show(ui.home);
  }

  async function handleGuestLeft() {
    if (!app.room || !app.isHost) return;
    stopLoop();
    app.game = null;
    app.matchStarted = false;
    app.localInput = { up: false, down: false };
    app.remoteInput = { up: false, down: false };
    app.readyByPlayer = {};
    app.roomPlayers.forEach(p => { app.readyByPlayer[p.player_id] = false; });
    const { error } = await client.from('rooms')
      .update({ status: 'waiting' })
      .eq('id', app.room.id)
      .eq('host_id', app.user.id);
    if (error) console.warn('Could not reset room after guest left:', error);
    await new Promise(resolve => setTimeout(resolve, 180));
    await refreshPlayers();
    renderLobby();
  }

  async function resetRoomToLobby() {
    if (!app.room || !app.isHost) return;
    stopLoop();
    app.game = null;
    app.matchStarted = false;
    app.localInput = { up: false, down: false };
    app.remoteInput = { up: false, down: false };
    app.readyByPlayer = {};
    app.roomPlayers.forEach(p => { app.readyByPlayer[p.player_id] = false; });
    const { error } = await client.from('rooms')
      .update({ status: 'waiting' })
      .eq('id', app.room.id)
      .eq('host_id', app.user.id);
    if (error) throw error;
    await app.roomChannel?.send({
      type: 'broadcast',
      event: 'ready-reset',
      payload: { playerIds: app.roomPlayers.map(p => p.player_id) }
    });
    await app.roomChannel?.send({
      type: 'broadcast',
      event: 'replay-lobby',
      payload: { hostId: app.user.id }
    });
    await refreshPlayers();
    renderLobby();
  }

  async function leaveParty() {
    stopLoop();

    const oldRoom = app.room;
    const wasHost = app.isHost;

    try {
      if (oldRoom && app.roomChannel && app.user) {
        await app.roomChannel.send({
          type: 'broadcast',
          event: 'player-left',
          payload: { playerId: app.user.id, isHost: wasHost }
        });
      }
      if (oldRoom && app.user && client) {
        const { error } = await client
          .from('room_players')
          .delete()
          .eq('room_id', oldRoom.id)
          .eq('player_id', app.user.id);

        if (error) console.warn('Could not remove player from room:', error);
      }

      if (app.roomChannel && client) {
        await client.removeChannel(app.roomChannel);
        app.roomChannel = null;
      }

      if (wasHost && oldRoom && client) {
        const { error } = await client
          .from('rooms')
          .delete()
          .eq('id', oldRoom.id);

        if (error) console.warn('Could not delete hosted room:', error);
      }
    } finally {
      app.room = null;
      app.isHost = false;
      app.roomPlayers = [];
      app.rosterIds = [];
      app.readyByPlayer = {};
      app.matchStarted = false;
      app.game = null;
      app.localInput = { up: false, down: false };
      app.remoteInput = { up: false, down: false };
      show(ui.home);
    }
  }

  async function startHostedGame() {
    if (!app.room || !app.isHost || app.pending) return;

    setBusy(true);

    try {
      await refreshPlayers();

      if (app.roomPlayers.length !== 2) {
        throw new Error(
          'You need exactly two players in the lobby before starting. Share the room code and wait for your friend to join.'
        );
      }
      if (!app.roomPlayers.every(p => app.readyByPlayer[p.player_id] === true)) {
        throw new Error('Both players must press READY UP before the host can start.');
      }

      const mode = app.gameMode.toLowerCase();
      app.matchId = crypto.randomUUID();

      const { error } = await client
        .from('rooms')
        .update({
          game_mode: mode,
          status: 'playing',
          match_id: app.matchId
        })
        .eq('id', app.room.id)
        .eq('host_id', app.user.id);

      if (error) throw error;

      app.matchStarted = true;
      startMatch(app.gameMode);

    } catch (error) {
      sayError(error);
    } finally {
      setBusy(false);
    }
  }

  function renderDifficulty() {
    show(ui.difficulty);
  }

  function renderStyle() {
    setText(ui.playerCountLabel, app.room ? '2 PLAYER ONLINE' : `${app.localPlayers} PLAYER${app.localPlayers === 1 ? '' : 'S'}`);
    show(ui.style);
  }

  function newGame(style) {
    clearTimeout(app.game?.sandboxChoiceTimer);
    clearInterval(app.game?.sandboxChoiceInterval);
    app.gameMode = style;
    app.playerCount = app.room ? 2 : (app.localPlayers || 1);

    app.game = {
      style,
      targetScore: style === 'SANDBOX' ? (app.sandboxTargetScore || 7) : WIN,
      activeModes: [],
      sandboxChoicePending: false,
      sandboxChoiceOptions: [],
      sandboxSettings: {},
      sandboxPendingMode: null,
      sandboxChoiceSide: null,
      sandboxChoiceExpiresAt: 0,
      sandboxChoiceTimer: null,
      sandboxChoiceInterval: null,
      mode: style === 'NORMAL' || style === 'SANDBOX' ? 'NORMAL' : 'SPEED BALL',
      recentModes: [],
      chaosModeQueue: style === 'CHAOS' ? shuffle(MODES) : [],
      roundNumber: 0,
      modeElapsedFrames: 0,
      nextMultiSpawnFrame: 25 * FPS,
      nextDodgeSpawnFrame: 25 * FPS,
      roundBaseSpeed: BASE_SPEED,
      speedRampMultiplier: 1,

      scoreL: 0,
      scoreR: 0,

      leftY: (H - PH) / 2,
      rightY: (H - PH) / 2,
      leftAngle: Math.PI,
      rightAngle: 0,
      leftAngularVelocity: 0,
      rightAngularVelocity: 0,
      strikers: { left: { x: 105, y: H/2, vx: 0, vy: 0 }, right: { x: W-105, y: H/2, vx: 0, vy: 0 } },
      airGoalsL: 0,
      airGoalsR: 0,

      leftV: 0,
      rightV: 0,

      leftFlap: false,
      rightFlap: false,

      leftWing: 0,
      rightWing: 0,

      paddleH: PH,
      leftPaddleH: PH,
      rightPaddleH: PH,
      shatterPieces: [],
      ballSize: BALL,

      balls: [],
      boosts: [],
      gunHeartsL:5, gunHeartsR:5, gunBullets:[], gunPowerups:[], gunEffects:[], gunCooldownL:0, gunCooldownR:0, gunHeldL:null, gunHeldR:null, gunHeldExpireL:0, gunHeldExpireR:0, gunShieldL:0, gunShieldR:0, gunBrokenL:0, gunBrokenR:0, gunNextSpawnFrame:10*FPS,

      juiceY: H / 2,
      juiceV: choice([-2.8, 2.8]),

      juiceLivesL: 2,
      juiceLivesR: 2,

      multiLivesL: 2,
      multiLivesR: 2,

      dodgeLivesL: 2,
      dodgeLivesR: 2,

      dodgeCoolL: 0,
      dodgeCoolR: 0,
      lifeBreaks: [],
      aiFlapCooldown: 0,
      aiReactionTimer: 0,
      aiTargetY: (H - PH) / 2,

      walls: [],

      countdown: 3 * FPS,
      paused: false,
      over: false
    };

    setupRound(choice([-1, 1]));
  }

  function setupRound(direction) {
    const g = app.game;
    if (!g) return;

    // A point starts a fresh round: discard every ball's previous trail
    // so no streak remains from the ball's position in the last round.
    rpTrailHistory.clear();

    g.roundNumber++;

    if (g.style === 'NORMAL') {
      g.mode = 'NORMAL';
    } else if (g.style === 'CHAOS') {
      // Chaos uses a shuffled one-use deck for the entire match.
      g.mode = g.chaosModeQueue.length ? g.chaosModeQueue.shift() : 'NORMAL';
      if (!modeActive(g, 'NORMAL')) g.recentModes.push(g.mode);
    } else {
      // Sandbox keeps every selected mode active for all later rounds.
      g.mode = g.activeModes.length ? g.activeModes[g.activeModes.length - 1] : 'NORMAL';
    }

    // Gradually raise pace as the match progresses. Speed Ball has its own
    // boost-zone mechanic, so it keeps its original starting speed.
    const paceMultiplier = modeActive(g, 'SPEED BALL')
      ? 1
      : Math.min(1.20, 1 + Math.max(0, g.roundNumber - 1) * 0.015);
    const roundBallSpeed = BASE_SPEED * paceMultiplier;
    g.modeElapsedFrames = 0;
    g.circularRadius = CIRCLE_R;
    g.circularHitCount = 0;
    g.nextMultiSpawnFrame = 25 * FPS;
    g.nextDodgeSpawnFrame = 25 * FPS;
    g.roundBaseSpeed = roundBallSpeed;
    g.speedRampMultiplier = 1;

    const sandboxBigBallSize = clamp(Number(g.sandboxSettings?.['BIG BALLS']?.ballSize || PH), 30, 110);
    g.paddleH = modeActive(g, 'BIG BALLS') ? clamp(Math.round(PH * BALL / sandboxBigBallSize), 14, Math.round(H * 0.85)) : (modeActive(g, 'SHATTER PONG') ? Math.round(H * 0.85) : PH);
    g.leftPaddleH = g.rightPaddleH = g.paddleH;
    g.shatterPieces = [];
    g.ballSize = modeActive(g, 'BIG BALLS') ? sandboxBigBallSize : BALL;
    if (modeActive(g, 'AIR HOCKEY')) {
      g.airGoalsL = 0; g.airGoalsR = 0;
      g.strikers = { left: { x: 105, y: H/2, vx: 0, vy: 0 }, right: { x: W-105, y: H/2, vx: 0, vy: 0 } };
    }

    g.leftY = g.rightY = (H - g.paddleH) / 2;
    g.leftAngle = Math.PI;
    g.rightAngle = 0;
    g.leftAngularVelocity = g.rightAngularVelocity = 0;
    g.leftV = g.rightV = 0;
    g.leftFlap = g.rightFlap = false;
    g.leftWing = g.rightWing = 0;

    g.boosts = [];
    g.balls = [];
    g.gunHeartsL=g.gunHeartsR=5; g.gunBullets=[]; g.gunPowerups=[]; g.gunEffects=[]; g.gunCooldownL=g.gunCooldownR=0; g.gunHeldL=g.gunHeldR=null; g.gunHeldShotsL=g.gunHeldShotsR=0; g.gunHeldExpireL=g.gunHeldExpireR=0; g.gunShieldL=g.gunShieldR=0; g.gunBrokenL=g.gunBrokenR=0; g.gunNextSpawnFrame=10*FPS;
    g.boss=null;g.bossDeath=null;g.bossBullets=[];g.bossDefeated=false;g.bossHeartsL=g.bossHeartsR=3;g.bossBrokenL=g.bossBrokenR=0;g.bossPrevLeftY=g.leftY;g.bossPrevRightY=g.rightY;
    if(modeActive(g, 'BOSS BATTLE')){
      const ranges={BEGINNER:[60,63],NOVICE:[64,66],INTERMEDIATE:[67,69],ADVANCED:[70,72],ELITE:[73,75]};
      const [lo,hi]=ranges[app.botDifficulty]||ranges.INTERMEDIATE;
      g.boss={x:W/2,y:H/2+112*Math.sin(100*.018),hp:Math.floor(rand(lo,hi+1)),maxHp:0,motionFrame:100,shootTimer:95,erraticTarget:H/2,erraticChange:0,glow:0};
      g.boss.maxHp=g.boss.hp;g.bossBullets=[];g.bossDefeated=false;
    }

    if (modeActive(g, 'DONT HIT JUICE')) {
      g.juiceLivesL = g.juiceLivesR = 2;
      // When Boss Battle is active too, start Juice on the opposite half
      // instead of stacking both entities at the arena center.
      g.juiceY = modeActive(g, 'BOSS BATTLE') && g.boss ? H - g.boss.y : H / 2;
      g.juiceV = choice([-2.8, 2.8]);
    }

    if (modeActive(g, 'MULTI-BALL')) {
      g.multiLivesL = g.multiLivesR = 2;
    }

    if (modeActive(g, 'DODGEBALL')) {
      g.dodgeLivesL = g.dodgeLivesR = 2;
      g.dodgeCoolL = g.dodgeCoolR = 0;
    }

    if (modeActive(g, 'INVISIBLE WALL')) {
      // Both equal-sized barriers travel across the entire vertical midline.
      const wallH = Math.round(H * 0.16);
      const minY = 35;
      const maxY = H - 35 - wallH;
      g.walls = [
        { x: W / 2 - 11, y: rand(minY, H / 2 - wallH), w: 22, h: wallH, vy: 1.8, minY, maxY, reveal: 0 },
        { x: W / 2 - 11, y: rand(H / 2, maxY), w: 22, h: wallH, vy: -1.8, minY, maxY, reveal: 0 }
      ];
    }

    if (modeActive(g, 'SPEED BALL')) g.boosts = makeZones(Number(g.sandboxSettings?.['SPEED BALL']?.zoneCount || 2));

    const count =
      (modeActive(g, 'DODGEBALL') ? (g.style === 'SANDBOX' ? 3 : 4) : 1) +
      (modeActive(g, 'MULTI-BALL') ? 1 : 0);

    for (let i = 0; i < count; i++) {
      let dir = direction;
      let ox = 0;
      let oy = 0;

      if (modeActive(g, 'DODGEBALL')) {
        dir = i < 2 ? 1 : -1;
        ox = (i % 2 === 0 ? -1 : 1) * 75;
        oy = (i - 1.5) * 42;
      }

      if (modeActive(g, 'MULTI-BALL')) {
        dir = i === 0 ? 1 : -1;
        oy = i === 0 ? -45 : 45;
      }

      if (modeActive(g, 'DONT HIT JUICE')) {
        if (modeActive(g, 'MULTI-BALL') && count === 2) {
          // Left-going ball starts left of Juice; right-going ball starts right.
          dir = i === 0 ? -1 : 1;
          ox = dir * 75;
        } else {
          ox = direction * 75;
        }
      }

      // Give every opening serve a meaningful vertical component so a
      // perfectly horizontal, AFK-friendly rally cannot happen.
      const launchAngle = (Math.random() < 0.5 ? -1 : 1) * rand(.28, .50);
      g.balls.push({
        x: W / 2 - g.ballSize / 2 + (modeActive(g, 'DONT HIT JUICE') && modeActive(g, 'MULTI-BALL') ? ox : (modeActive(g, 'BOSS BATTLE') ? -dir * 90 : (modeActive(g, 'CIRCULAR MODE') ? 0 : ox))),
        y: H / 2 - g.ballSize / 2 + (modeActive(g, 'CIRCULAR MODE') ? 0 : oy),
        vx: dir * roundBallSpeed * Math.cos(launchAngle),
        vy: roundBallSpeed * Math.sin(launchAngle),
        speed: roundBallSpeed,
        lastHitter: null,
        boostInside: [],
        extra: false,
        dodgeball: modeActive(g, 'DODGEBALL') && (g.style !== 'SANDBOX' || i === 1 || i === 2)
      });
    }

    g.countdown = 3 * FPS;

    setText(ui.modeLabel, g.style === 'SANDBOX' ? 'SANDBOX · ' + (g.activeModes.join(' + ') || 'NORMAL') : 'MODE: ' + g.mode);
    setText(ui.hint, g.style === 'SANDBOX' ? (g.activeModes.length ? 'Active modes stack and remain in play.' : 'Classic Pong. Score to add your first mode.') : hints[g.mode]);
    setText(ui.score, `${g.scoreL} : ${g.scoreR}`);
  }


  function gunShoot(side) {
    const g=app.game;if(!g||!modeActive(g, 'GUN MODE')||g.countdown>0)return;
    const left=side==='LEFT',cd=left?'gunCooldownL':'gunCooldownR',held=left?'gunHeldL':'gunHeldR',broken=left?'gunBrokenL':'gunBrokenR';
    const shotsKey=left?'gunHeldShotsL':'gunHeldShotsR',expireKey=left?'gunHeldExpireL':'gunHeldExpireR';
    if(g[broken]>0)return;
    if(g[held]==='SHIELD'){g[left?'gunShieldL':'gunShieldR']=7*FPS;g[held]=null;g[expireKey]=0;return;}
    const powerShot=g[held]==='DOUBLE'||g[held]==='TRIPLE';
    // Bonus bullets can be fired immediately, even while the normal shot is cooling down.
    if(!powerShot&&g[cd]>0)return;
    if(powerShot&&g[shotsKey]<=0){
      g[held]=null;g[expireKey]=0;g[cd]=5*FPS;
      return;
    }
    // A bonus charge is the only projectile fired for this press. The normal
    // shot remains locked until five seconds after the final charge is used.
    const spawnX=left?48:752,spawnY=(left?g.leftY:g.rightY)+g.paddleH/2;
    g.gunBullets.push({x:spawnX,y:spawnY,prevX:spawnX,prevY:spawnY,vx:left?8.8:-8.8,vy:0,side,hue:Math.random()*360,r:5});
    if(powerShot){
      g[shotsKey]--;
      if(g[shotsKey]===0){g[held]=null;g[expireKey]=0;g[cd]=5*FPS;}
    }else{
      g[cd]=5*FPS;
    }
  }
  function requestGunShoot(side){if(!app.game||!modeActive(app.game, 'GUN MODE'))return;if(app.room&&!app.isHost)app.roomChannel?.send({type:'broadcast',event:'gun-fire',payload:{playerId:app.user?.id}});else gunShoot(side);}
  function giveGunPower(type,side){const g=app.game;if(type==='REVIVE'){const k=side==='LEFT'?'gunHeartsL':'gunHeartsR';g[k]=Math.min(5,g[k]+1);}else{const k=side==='LEFT'?'gunHeldL':'gunHeldR',ek=side==='LEFT'?'gunHeldExpireL':'gunHeldExpireR';if(!g[k]){g[k]=type;g[ek]=type==='SHIELD'?3*FPS:type==='DOUBLE'?10*FPS:type==='TRIPLE'?15*FPS:0;g[side==='LEFT'?'gunHeldShotsL':'gunHeldShotsR']=type==='DOUBLE'?2:type==='TRIPLE'?3:0;}}}
  function spawnGunPower(){const g=app.game;if(g.gunPowerups.length>=2)return;const types=g.style==='SANDBOX'?['DOUBLE','TRIPLE','SHIELD']:(g.gunHeartsL+g.gunHeartsR<=3?['DOUBLE','TRIPLE','SHIELD','REVIVE']:['DOUBLE','TRIPLE','SHIELD']);let x=W/2,y=H/2;for(let i=0;i<60;i++){x=rand(100,W-100);y=rand(65,H-65);if(g.balls.every(b=>Math.hypot(x-b.x-g.ballSize/2,y-b.y-g.ballSize/2)>85))break;}g.gunPowerups.push({x,y,type:choice(types),r:19});}
  function clearGunPowerup(side){const g=app.game;if(!g)return;const suffix=side==='LEFT'?'L':'R';g['gunHeld'+suffix]=null;g['gunHeldShots'+suffix]=0;g['gunHeldExpire'+suffix]=0;}
  function damageGunPaddle(side){const g=app.game,left=side==='LEFT',hk=left?'gunHeartsL':'gunHeartsR',bk=left?'gunBrokenL':'gunBrokenR',sk=left?'gunShieldL':'gunShieldR';if(g[sk]>0||g[bk]>0)return;if(g.style==='SANDBOX'){clearGunPowerup(side);point(left?1:-1);return;}g[hk]=Math.max(0,g[hk]-1);g[bk]=42;const x=left?32:768,y=(left?g.leftY:g.rightY)+g.paddleH/2;for(let i=0;i<12;i++){const a=i*Math.PI/6;g.gunEffects.push({x,y,vx:Math.cos(a)*rand(1,4),vy:Math.sin(a)*rand(1,4),age:0,side});}if(!g[hk]){clearGunPowerup(side);point(left?1:-1);}}
  function damageBossPaddle(side){
    const g=app.game,left=side==='LEFT',hk=left?'bossHeartsL':'bossHeartsR',bk=left?'bossBrokenL':'bossBrokenR';
    if(g[bk]>0)return;
    if(g.style==='SANDBOX'){point(left?1:-1);return;}
    g[hk]=Math.max(0,g[hk]-1);g[bk]=42;loseLife(side,g[hk]);
    for(let i=0;i<5;i++)g.shatterPieces.push({side,y:(left?g.leftY:g.rightY)+i*g.paddleH/5,h:g.paddleH/5,age:0,vx:rand(-2.8,2.8),vy:rand(-4,4)});
    if(g[hk]<=0)point(left?1:-1);
  }
  function updateBossMode(){
    const g=app.game;if(!g||!modeActive(g, 'BOSS BATTLE')||g.bossDefeated||!g.boss)return;
    const boss=g.boss,bot=BOT_DIFFICULTIES[app.botDifficulty]||BOT_DIFFICULTIES.INTERMEDIATE;
    boss.motionFrame++;boss.glow=(boss.glow||0)+.08;
    const cycle=boss.motionFrame%300;
    if(cycle<240){boss.y=H/2+Math.sin(boss.motionFrame*.018)*112;}
    else{if((boss.erraticChange||0)<=0){boss.erraticTarget=rand(115,H-115);boss.erraticChange=Math.floor(rand(8,22));}boss.erraticChange--;boss.y+=(boss.erraticTarget-boss.y)*.19+rand(-4.2,4.2);}
    boss.y=clamp(boss.y,95,H-95);
    // Keep Juice mirrored across the arena midline whenever both modes are
    // active. Their vertical paths are therefore opposite, not overlapping.
    if (modeActive(g, 'DONT HIT JUICE')) {
      g.juiceY = H - boss.y;
      g.juiceV = -Math.sin(boss.motionFrame * .018) * 112 * .018;
    }
    const intervals={BEGINNER:150,NOVICE:132,INTERMEDIATE:114,ADVANCED:96,ELITE:80};
    const speeds={BEGINNER:4.0,NOVICE:4.5,INTERMEDIATE:5.0,ADVANCED:5.6,ELITE:6.2};
    const errors={BEGINNER:48,NOVICE:34,INTERMEDIATE:22,ADVANCED:10,ELITE:3};
    boss.shootTimer--;
    if(boss.shootTimer<=0){
      const ball=g.balls[0],targetSide=ball&&ball.x+g.ballSize/2<W/2?'LEFT':'RIGHT',left=targetSide==='LEFT';
      const paddleY=left?g.leftY:g.rightY,prevY=left?g.bossPrevLeftY:g.bossPrevRightY,paddleVelocity=clamp(paddleY-prevY,-PADDLE_SPEED,PADDLE_SPEED);
      const speed=speeds[app.botDifficulty]||speeds.INTERMEDIATE,originX=boss.x+(left?-48:48),targetX=left?39:W-39;
      const travel=Math.abs(targetX-originX)/speed,lead={BEGINNER:.12,NOVICE:.28,INTERMEDIATE:.48,ADVANCED:.76,ELITE:1}[app.botDifficulty]??.48;
      const aimError=errors[app.botDifficulty]??22;
      const targetY=clamp(paddleY+g.paddleH/2+paddleVelocity*travel*lead+rand(-aimError,aimError),25,H-25);
      const dx=targetX-originX,dy=targetY-boss.y,len=Math.hypot(dx,dy)||1;
      g.bossBullets.push({x:originX,y:boss.y,vx:dx/len*speed,vy:dy/len*speed,side:targetSide,r:7,age:0});
      boss.shootTimer=intervals[app.botDifficulty]||114;
    }
    for(let i=g.bossBullets.length-1;i>=0;i--){
      const b=g.bossBullets[i],oldX=b.x,oldY=b.y;
      b.x+=b.vx;b.y+=b.vy;b.age++;
      if(b.side==='LEFT'&&b.vx<0&&oldX>=39&&b.x<=39){
        const t=(oldX-39)/(oldX-b.x),impactY=oldY+(b.y-oldY)*t;
        if(g.bossBrokenL<=0&&impactY+b.r>=g.leftY&&impactY-b.r<=g.leftY+g.paddleH)damageBossPaddle('LEFT');
        g.bossBullets.splice(i,1);continue;
      }
      if(b.side==='RIGHT'&&b.vx>0&&oldX<=W-39&&b.x>=W-39){
        const t=(W-39-oldX)/(b.x-oldX),impactY=oldY+(b.y-oldY)*t;
        if(g.bossBrokenR<=0&&impactY+b.r>=g.rightY&&impactY-b.r<=g.rightY+g.paddleH)damageBossPaddle('RIGHT');
        g.bossBullets.splice(i,1);continue;
      }
      if(b.x< -25||b.x>W+25||b.y< -30||b.y>H+30)g.bossBullets.splice(i,1);
    }
  }
  function applyBossDamage(amount) {
    const g = app.game;
    if (!g?.boss || g.bossDefeated) return;
    g.boss.hp = Math.max(0, g.boss.hp - amount);
    if (g.boss.hp > 0) return;
    g.boss.hp = 0; g.bossDefeated = true;
    const colors = ['#ff4d9d','#ff9d35','#ffe84d','#39ff88','#28dfff','#8b6cff','#e879ff'];
    g.bossDeath = { x:g.boss.x, y:g.boss.y, age:0, particles:Array.from({length:54},(_,i)=>{const a=Math.PI*2*i/54+rand(-.12,.12),speed=rand(1.5,6.2);return{x:g.boss.x+Math.cos(a)*rand(5,28),y:g.boss.y+Math.sin(a)*rand(5,28),vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,size:rand(2,6),age:0,color:colors[i%colors.length]};}) };
    g.bossBullets = []; g.mode = 'NORMAL';
    setText(ui.hint, 'Boss defeated! The rest of this round is normal Pong.');
    setText(ui.modeLabel, 'BOSS DEFEATED');
  }

  function updateGunMode(){
    const g=app.game;for(const k of ['gunCooldownL','gunCooldownR','gunShieldL','gunShieldR','gunBrokenL','gunBrokenR'])if(g[k]>0)g[k]--;for(const side of ['L','R']){const ek='gunHeldExpire'+side,hk='gunHeld'+side,sk='gunHeldShots'+side;if(g[ek]>0&&--g[ek]===0){g[hk]=null;g[sk]=0;}}
    g.gunEffects.forEach(e=>{e.x+=e.vx;e.y+=e.vy;e.age++;});g.gunEffects=g.gunEffects.filter(e=>e.age<42);
    for(const b of g.gunBullets){b.prevX=b.x;b.prevY=b.y;b.x+=b.vx;b.y+=b.vy;if(b.y<=b.r){b.y=b.r;b.vy=Math.abs(b.vy);}if(b.y>=H-b.r){b.y=H-b.r;b.vy=-Math.abs(b.vy);}}
    for(let i=g.gunBullets.length-1;i>=0;i--){const b=g.gunBullets[i];if(!b)continue;const other=g.gunBullets.find((q,j)=>j!==i&&q&&q.side!==b.side&&Math.hypot(q.x-b.x,q.y-b.y)<b.r+q.r);if(other){const x=(b.x+other.x)/2,y=(b.y+other.y)/2;g.gunEffects.push({x,y,vx:0,vy:0,age:0,side:'BOTH',explosion:true});g.gunBullets=g.gunBullets.filter(q=>q!==b&&q!==other);i=Math.min(i,g.gunBullets.length);continue;}if(modeActive(g,'BOSS BATTLE')&&!g.bossDefeated&&g.boss&&getBossHitRegion(b.x,b.y,g.boss)){applyBossDamage(4);g.gunEffects.push({x:b.x,y:b.y,vx:0,vy:0,age:0,side:b.side});g.gunBullets.splice(i,1);}else if(b.side==='LEFT'&&b.x>=W-40&&b.y>=g.rightY&&b.y<=g.rightY+g.paddleH){damageGunPaddle('RIGHT');g.gunBullets.splice(i,1);}else if(b.side==='RIGHT'&&b.x<=40&&b.y>=g.leftY&&b.y<=g.leftY+g.paddleH){damageGunPaddle('LEFT');g.gunBullets.splice(i,1);}else if(b.x< -10||b.x>W+10)g.gunBullets.splice(i,1);}
    for(const ball of g.balls){
      const cx=ball.x+g.ballSize/2,cy=ball.y+g.ballSize/2;
      const p=g.gunPowerups.find(q=>Math.hypot(cx-q.x,cy-q.y)<q.r+g.ballSize/2);
      if(p&&ball.lastHitter){const heldKey=ball.lastHitter==='LEFT'?'gunHeldL':'gunHeldR';if(p.type==='REVIVE'||!g[heldKey]){giveGunPower(p.type,ball.lastHitter);g.gunPowerups=g.gunPowerups.filter(q=>q!==p);g.gunNextSpawnFrame=g.modeElapsedFrames+10*FPS;}}
      // Gun bullets intentionally pass through the ball without affecting either object.
    }
    if(g.modeElapsedFrames>=g.gunNextSpawnFrame&&g.gunPowerups.length<2){spawnGunPower();g.gunNextSpawnFrame=g.modeElapsedFrames+10*FPS;}
    if(app.playerCount===1&&g.gunCooldownR<=0&&g.gunBrokenR<=0&&Math.random()<.018){const b=g.balls.find(q=>q.vx>0);if(b&&Math.abs(b.y+g.ballSize/2-g.rightY-g.paddleH/2)<115)gunShoot('RIGHT');}
  }
  function drawRainbowBullet(x,y,direction,scale=1,alpha=1){ctx.save();ctx.translate(x,y);ctx.scale(direction*scale,scale);ctx.globalAlpha=alpha;const grad=ctx.createLinearGradient(-11,0,11,0);[['0%','#ff315b'],['18%','#ff9d35'],['35%','#ffe84d'],['52%','#55ed86'],['69%','#28dfff'],['84%','#6475ff'],['100%','#c45bff']].forEach(([p,c])=>grad.addColorStop(parseFloat(p)/100,c));ctx.shadowBlur=13;ctx.shadowColor='#7deaff';ctx.fillStyle=grad;ctx.strokeStyle='rgba(255,255,255,.95)';ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(-12,-4);ctx.lineTo(5,-4);ctx.lineTo(12,0);ctx.lineTo(5,4);ctx.lineTo(-12,4);ctx.closePath();ctx.fill();ctx.stroke();ctx.fillStyle='rgba(255,255,255,.85)';ctx.fillRect(-10,-1,5,2);ctx.restore();}
  function drawGunOverlay(){const g=app.game;if(g.countdown>0){ctx.save();ctx.fillStyle='rgba(5,8,24,.55)';ctx.fillRect(0,0,W,H);ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='900 76px Arial';ctx.shadowBlur=24;ctx.shadowColor='#ff4fd8';ctx.fillStyle='#fff';ctx.fillText(String(Math.ceil(g.countdown/FPS)),W/2,H/2);ctx.restore();}if(g.style!=='SANDBOX'){const hearts=(x,n)=>{for(let i=0;i<5;i++){ctx.save();ctx.translate(x+i*19,25);ctx.scale(.62,.62);heartPath();ctx.fillStyle=i<n?'#ff315b':'#392431';ctx.strokeStyle='#ff9aaa';ctx.fill();ctx.stroke();ctx.restore();}};hearts(25,g.gunHeartsL);hearts(W-25-95,g.gunHeartsR);}
     for(const p of g.gunPowerups){ctx.save();ctx.translate(p.x,p.y);ctx.beginPath();ctx.arc(0,0,p.r,0,Math.PI*2);ctx.fillStyle='rgba(255,255,255,.12)';ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.fill();ctx.stroke();if(p.type==='REVIVE'&&g.style!=='SANDBOX'){ctx.save();ctx.scale(.78,.78);heartPath();ctx.fillStyle='#ff263f';ctx.strokeStyle='#ff9aaa';ctx.lineWidth=1.8;ctx.shadowBlur=12;ctx.shadowColor='#ff263f';ctx.fill();ctx.stroke();ctx.restore();}else if(p.type==='REVIVE'){ctx.fillStyle='#fff';ctx.font='bold 19px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('+',0,1);}else if(p.type==='SHIELD'){ctx.beginPath();ctx.moveTo(0,-12);ctx.lineTo(10,-8);ctx.lineTo(9,2);ctx.quadraticCurveTo(7,10,0,14);ctx.quadraticCurveTo(-7,10,-9,2);ctx.lineTo(-10,-8);ctx.closePath();ctx.fillStyle='#39dfff';ctx.strokeStyle='#b8f7ff';ctx.lineWidth=2;ctx.shadowBlur=14;ctx.shadowColor='#28dfff';ctx.fill();ctx.stroke();}else{ctx.fillStyle='#fff';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 14px Arial';ctx.fillText(p.type==='DOUBLE'?'●●':'●●●',0,1);}ctx.restore();}
    for(const b of g.gunBullets)drawRainbowBullet(b.x,b.y,b.side==='LEFT'?1:-1,1.25);
    for(const e of g.gunEffects){ctx.save();if(e.explosion){const t=e.age/42,fade=1-t,radius=8+t*42;ctx.globalAlpha=fade;const glow=ctx.createRadialGradient(e.x,e.y,1,e.x,e.y,radius);glow.addColorStop(0,'#fff');glow.addColorStop(.22,'#fff36b');glow.addColorStop(.52,'#ff55d8');glow.addColorStop(1,'rgba(80,210,255,0)');ctx.fillStyle=glow;ctx.beginPath();ctx.arc(e.x,e.y,radius,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#fff';ctx.lineWidth=3*(1-t)+.5;ctx.beginPath();ctx.arc(e.x,e.y,8+t*34,0,Math.PI*2);ctx.stroke();for(let k=0;k<12;k++){const a=k*Math.PI/6+e.age*.035,rr=radius*(.62+.12*Math.sin(e.age*.3+k));ctx.fillStyle=['#ff4f9a','#ffd84a','#53eaff','#a879ff'][k%4];ctx.beginPath();ctx.arc(e.x+Math.cos(a)*rr,e.y+Math.sin(a)*rr,Math.max(.8,3*(1-t)),0,Math.PI*2);ctx.fill();}}else{ctx.globalAlpha=1-e.age/42;ctx.fillStyle=e.side==='LEFT'?'#35d9ff':e.side==='RIGHT'?'#ff35bd':'#fff';ctx.beginPath();ctx.arc(e.x,e.y,Math.max(1,5-e.age*.1),0,Math.PI*2);ctx.fill();}ctx.restore();}
    if(g.gunShieldL>0){ctx.strokeStyle='#5ff';ctx.lineWidth=4;ctx.strokeRect(17,g.leftY-7,30,g.paddleH+14);}if(g.gunShieldR>0){ctx.strokeStyle='#5ff';ctx.lineWidth=4;ctx.strokeRect(W-47,g.rightY-7,30,g.paddleH+14);}
     const drawAmmoPreview=(left)=>{const side=left?'L':'R',held=g['gunHeld'+side],remaining=g['gunHeldShots'+side]||0,cooldown=g['gunCooldown'+side],broken=g['gunBroken'+side],y=(left?g.leftY:g.rightY)+g.paddleH/2,x=left?49:W-49,dir=left?1:-1;if(broken>0||g.countdown>0||held==='SHIELD')return;const count=remaining>0?remaining:(cooldown<=0?1:0);for(let n=0;n<count;n++){const offset=(n-(count-1)/2)*11;drawRainbowBullet(x,y+offset,dir,.82,.98);}}; 
     if(g.gunBrokenL<=0)drawPaddle(25,g.leftY,g.paddleH,0,'LEFT');
     if(g.gunBrokenR<=0)drawPaddle(W-39,g.rightY,g.paddleH,.66,'RIGHT');
     drawAmmoPreview(true);drawAmmoPreview(false);

  }

  function createTimedBall(dir, yOffset = 0) {
    const g = app.game;
    const angle = rand(-.45, .45);
    const speed = (g.roundBaseSpeed || BASE_SPEED) * (g.speedRampMultiplier || 1);
    return {
      // In Juice + Multi-Ball, each ball starts on the side it is travelling
      // toward, so neither opening serve crosses Juice immediately.
      x: W / 2 - g.ballSize / 2 + (modeActive(g, 'DONT HIT JUICE') ? dir * 75 : 0),
      y: H / 2 - g.ballSize / 2 + yOffset,
      vx: dir * speed * Math.cos(angle),
      vy: speed * Math.sin(angle),
      speed, lastHitter: null, boostInside: [], extra: true, alpha: 1
    };
  }

  function addTimedMultiBall() {
    app.game.balls.push(createTimedBall(choice([-1, 1]), rand(-55, 55)));
  }

  function addTimedDodgePair() {
    const g = app.game;
    [-1, 1].forEach((dir, i) => {
      const angle = rand(-.45, .45);
      const speed = (g.roundBaseSpeed || BASE_SPEED) * (g.speedRampMultiplier || 1);
      g.balls.push({
        x: W / 2 - g.ballSize / 2 + (i ? 16 : -16),
        y: H / 2 - g.ballSize / 2 + (i ? 35 : -35),
        vx: dir * speed * Math.cos(angle), vy: speed * Math.sin(angle),
        speed, lastHitter: null, boostInside: [], extra: true, alpha: 1, dodgeball: true
      });
    });
  }

  function fadeExtraDodgeballs() {
    const g = app.game;
    const extras = g.balls.filter(ball => ball.extra && !ball.fadeOut && (g.style !== 'SANDBOX' || ball.dodgeball));
    if (!extras.length) return;
    extras.forEach(ball => { ball.fadeOut = true; });
    g.nextDodgeSpawnFrame = g.modeElapsedFrames + 30 * FPS;
  }

  function makeZones(count) {
    const zones = [];
    const area = W * H;

    for (let i = 0; i < count; i++) {
      const frac = count === 1 ? rand(.09, .104) : rand(.045, .052);
      const r = Math.sqrt(area * frac / Math.PI);

      let x = W / 2;
      let y = H / 2;

      for (let n = 0; n < 120; n++) {
        x = rand(75 + r, W - 75 - r);
        y = rand(35 + r, H - 35 - r);

        if (zones.every(z => Math.hypot(x - z.x, y - z.y) > r + z.r + 24)) {
          break;
        }
      }

      zones.push({
        x, y, r,
        active: false,
        pull: 0,
        inside: false
      });
    }
    return zones;
  }
  function flap(side) {
    const g = app.game;
    if (!g || !modeActive(g, 'FLAPPY BIRD')) return;

    if (app.room && !app.isHost) {
      app.roomChannel?.send({
        type: 'broadcast',
        event: 'flap',

        payload: { playerId: app.user?.id }
      });
      return;
    }

    if (side === 'left') {
      g.leftV = -8.2;
      g.leftFlap = true;
      g.leftWing = 1;
    } else {
      g.rightV = -8.2;
      g.rightFlap = true;
      g.rightWing = 1;
    }
  }


  function moveAirHockeyStrikers() {
    const g=app.game, r=27, mid=W/2;
    const move=(p,side,input,target)=>{
      if(target){p.vx=clamp((target.x-p.x)*.22,-9,9);p.vy=clamp((target.y-p.y)*.22,-9,9);}
      else {p.vx=clamp(p.vx+((input.right?1:0)-(input.left?1:0))*.9,-7.5,7.5);p.vy=clamp(p.vy+((input.down?1:0)-(input.up?1:0))*.9,-7.5,7.5);}
      p.x+=p.vx;p.y+=p.vy;p.vx*=target?.72:.84;p.vy*=target?.72:.84;
      p.x=side==='left'?clamp(p.x,r+8,mid-r-5):clamp(p.x,mid+r+5,W-r-8);
      p.y=clamp(p.y,r+8,H-r-8);
    };
    if(app.room&&app.isHost){move(g.strikers.left,'left',app.localInput,null);move(g.strikers.right,'right',app.remoteInput,null);}
    else if(app.room&&!app.isHost){move(g.strikers.right,'right',app.localInput,null);}
    else if(app.playerCount===2){
      move(g.strikers.left,'left',{up:app.pressed.has('w'),down:app.pressed.has('s'),left:app.pressed.has('a'),right:app.pressed.has('d')},null);
      move(g.strikers.right,'right',{up:app.pressed.has('arrowup'),down:app.pressed.has('arrowdown'),left:app.pressed.has('arrowleft'),right:app.pressed.has('arrowright')},null);
    } else {
      const target=app.mouseActive?{x:clamp(app.mouseX,r+8,mid-r-5),y:clamp(app.mouseY,r+8,H-r-8)}:null;
      move(g.strikers.left,'left',app.localInput,target);
      const bot=BOT_DIFFICULTIES[app.botDifficulty]||BOT_DIFFICULTIES.INTERMEDIATE,puck=g.balls[0];
      let bx=W-105,by=H/2;
      if(puck&&puck.vx>0){const frames=Math.max(0,(bx-puck.x)/Math.max(.5,puck.vx));by=clamp(puck.y+puck.vy*frames,35,H-35);bx=W-90;}
      else if(puck){bx=W-130;by=H/2+(puck.y-H/2)*.25;}
      move(g.strikers.right,'right',{up:false,down:false,left:false,right:false},{x:bx+rand(-bot.error,bot.error)*.25,y:by+rand(-bot.error,bot.error)});
    }
  }
  function scoreAirHockeyGoal(side){
    const g=app.game;if(side==='LEFT')g.airGoalsL++;else g.airGoalsR++;
    if(g.airGoalsL>=2){point(-1);return;}if(g.airGoalsR>=2){point(1);return;}
    const p=g.balls[0];p.x=W/2;p.y=H/2;p.vx=side==='LEFT'?-5.5:5.5;p.vy=rand(-2.2,2.2);
    for(const sideName of ['left','right']){const q=g.strikers[sideName];q.x=sideName==='left'?105:W-105;q.y=H/2;q.vx=q.vy=0;}
    g.countdown=45;
  }
  function updateAirHockeyPuck(){
    const g=app.game,p=g.balls[0];if(!p)return;
    const r=12,sr=27,top=H/2-82,bottom=H/2+82;
    p.x+=p.vx;p.y+=p.vy;p.vx*=.9985;p.vy*=.9985;
    let speed=Math.hypot(p.vx,p.vy);if(speed>13){p.vx*=13/speed;p.vy*=13/speed;}
    if(p.y-r<0){p.y=r;p.vy=Math.abs(p.vy)*.98;}if(p.y+r>H){p.y=H-r;p.vy=-Math.abs(p.vy)*.98;}
    const inGoal=p.y>top&&p.y<bottom;
    if(p.x-r<=0&&inGoal){scoreAirHockeyGoal('RIGHT');return;}
    if(p.x+r>=W&&inGoal){scoreAirHockeyGoal('LEFT');return;}
    if(p.x-r<0){p.x=r;p.vx=Math.abs(p.vx)*.96;}if(p.x+r>W){p.x=W-r;p.vx=-Math.abs(p.vx)*.96;}
    for(const y of [top,bottom]){
      if(p.x<25&&Math.abs(p.y-y)<r+3){p.y=y+(y===top?r+3:-r-3);p.vy*=-.9;}
      if(p.x>W-25&&Math.abs(p.y-y)<r+3){p.y=y+(y===top?r+3:-r-3);p.vy*=-.9;}
    }
    for(const side of ['left','right']){
      const q=g.strikers[side],dx=p.x-q.x,dy=p.y-q.y,d=Math.hypot(dx,dy),min=r+sr;
      if(d<min&&d>.001){const nx=dx/d,ny=dy/d,overlap=min-d;p.x+=nx*overlap;p.y+=ny*overlap;
        const rel=(p.vx-q.vx)*nx+(p.vy-q.vy)*ny;
        if(rel<0){const impulse=-1.88*rel;p.vx+=impulse*nx+q.vx*.16;p.vy+=impulse*ny+q.vy*.16;}
      }
    }
  }
  function paddleHeight(side) {
    const g = app.game;
    if (!g) return PH;
    return modeActive(g, 'SHATTER PONG') ? (side === 'left' ? g.leftPaddleH : g.rightPaddleH) : g.paddleH;
  }

  function juiceSafePaddleTarget(ball, difficulty) {
    const g = app.game;
    if (!g || !ball || !modeActive(g, 'DONT HIT JUICE')) return null;
    const paddlePlane = W - 39 - g.ballSize;
    const frames = Math.max(0, (paddlePlane - ball.x) / Math.max(.1, ball.vx));
    const span = H - g.ballSize;
    const foldY = y => {
      const raw = ((y % (2 * span)) + 2 * span) % (2 * span);
      return raw <= span ? raw : 2 * span - raw;
    };
    const impactY = foldY(ball.y + g.ballSize / 2 + ball.vy * frames);
    const distanceToJuice = W / 2 - paddlePlane;
    const edgeHit = difficulty === 'ELITE' ? .88 : .76;
    const choices = [-edgeHit, edgeHit].map(hit => {
      const angle = hit * Math.PI / 3;
      const crossFrames = distanceToJuice / Math.max(.1, ball.speed * Math.cos(angle));
      const crossingY = foldY(impactY + Math.tan(angle) * distanceToJuice);
      const juiceY = foldY(g.juiceY + (g.juiceV || 0) * crossFrames);
      const clearance = Math.abs(crossingY - juiceY);
      const paddleTop = impactY - (1 + hit) * g.paddleH / 2;
      return { paddleTop: clamp(paddleTop, 0, H - g.paddleH), clearance };
    });
    return choices.sort((a, b) => b.clearance - a.clearance)[0].paddleTop;
  }

  function movePaddles() {
    const g = app.game;
    if (modeActive(g, 'CIRCULAR MODE')) { moveCircularPaddles(); return; }
    if(modeActive(g, 'BOSS BATTLE') && !g.bossDefeated){
      g.bossPrevLeftY=g.leftY;g.bossPrevRightY=g.rightY;
      const move=(side,input)=>{const y=side==='LEFT'?'leftY':'rightY',broken=side==='LEFT'?'bossBrokenL':'bossBrokenR',gunBroken=side==='LEFT'?'gunBrokenL':'gunBrokenR';if(g[broken]>0||(modeActive(g,'GUN MODE')&&g[gunBroken]>0))return;g[y]=clamp(g[y]+((input.down?1:0)-(input.up?1:0))*PADDLE_SPEED,0,H-g.paddleH);};
      if(app.room&&app.isHost){move('LEFT',app.localInput);move('RIGHT',app.remoteInput);}
      else if(app.room&&!app.isHost)move('RIGHT',app.localInput);
      else if(app.playerCount===2){move('LEFT',{up:app.pressed.has('w'),down:app.pressed.has('s')});move('RIGHT',{up:app.pressed.has('arrowup'),down:app.pressed.has('arrowdown')});}
      else{
        if(app.mouseActive&&g.bossBrokenL<=0&&(!modeActive(g,'GUN MODE')||g.gunBrokenL<=0))g.leftY=clamp(app.mouseY-g.paddleH/2,0,H-g.paddleH);else move('LEFT',app.localInput);
        if(g.bossBrokenR<=0&&(!modeActive(g,'GUN MODE')||g.gunBrokenR<=0)){
          const bot=BOT_DIFFICULTIES[app.botDifficulty]||BOT_DIFFICULTIES.INTERMEDIATE;
          const elite=app.botDifficulty==='ELITE';
          const paddlePlane=W-39-g.ballSize,bulletPlane=W-39,span=H-g.ballSize;
          const foldY=y=>{const raw=((y%(2*span))+2*span)%(2*span);return raw<=span?raw:2*span-raw;};
          const incoming=g.balls.filter(b=>b.vx>0).sort((a,b)=>b.x-a.x)[0];
          let ballThreat=null;
          if(incoming){
            const frames=Math.max(0,(paddlePlane-incoming.x)/Math.max(.1,incoming.vx));
            ballThreat={frames,y:foldY(incoming.y+g.ballSize/2+incoming.vy*frames)};
          }
          // Predict each boss shot at the exact paddle crossing. Boss bullets do not bounce.
          const bullets=g.bossBullets.filter(b=>b.side==='RIGHT'&&b.vx>0&&b.x<bulletPlane)
            .map(b=>{const frames=Math.max(0,(bulletPlane-b.x)/Math.max(.1,b.vx));return{frames,y:b.y+b.vy*frames,r:b.r||6};})
            .filter(t=>t.frames<=Math.max(90,bot.reaction*4)&&t.y>=-t.r&&t.y<=H+t.r)
            .sort((a,b)=>a.frames-b.frames);
          let targetY=ballThreat?clamp(ballThreat.y-g.paddleH/2,0,H-g.paddleH):H/2-g.paddleH/2;
          if(bullets.length){
            const bullet=bullets[0];
            // Treat threats as sequential events: handle whichever reaches the paddle first,
            // then immediately switch to the remaining threat on the next frame.
            const ballCanBeHitFirst=ballThreat&&ballThreat.frames+ (elite?1:bot.reaction) < bullet.frames;
            if(ballCanBeHitFirst){
              targetY=clamp(ballThreat.y-g.paddleH/2,0,H-g.paddleH);
            }else{
              const clearance=g.paddleH/2+bullet.r+ (elite?22:16);
              const safeTops=[
                clamp(bullet.y-clearance-g.paddleH/2,0,H-g.paddleH),
                clamp(bullet.y+clearance-g.paddleH/2,0,H-g.paddleH),
                0,H-g.paddleH
              ];
              // Score reachable dodge positions by bullet clearance first, then how well
              // they preserve a chance to reach the ball immediately after the shot passes.
              const frames=Math.max(0,Math.min(bullet.frames,elite?bullet.frames:Math.max(0,bullet.frames-bot.reaction)));
              const reachableLow=Math.max(0,g.rightY-bot.speed*frames);
              const reachableHigh=Math.min(H-g.paddleH,g.rightY+bot.speed*frames);
              const candidates=safeTops.map(y=>clamp(y,reachableLow,reachableHigh));
              targetY=candidates.sort((a,b)=>{
                const score=y=>{
                  const center=y+g.paddleH/2;
                  const bulletGap=Math.abs(center-bullet.y);
                  const ballMiss=ballThreat?Math.max(0,Math.abs(center-ballThreat.y)-g.paddleH/2):0;
                  const ballUrgency=ballThreat?1/(1+Math.max(0,ballThreat.frames-bullet.frames)):0;
                  return bulletGap*4-ballMiss*(ballUrgency?0.8:0.22)-Math.abs(y-g.rightY)*0.025;
                };
                return score(b)-score(a);
              })[0];
            }
          }
          // Elite reacts every frame with no deliberate hesitation or aim error.
          // Other difficulties retain their established reaction delay and inaccuracy.
          if(elite){
            g.bossBotTargetY=targetY;
            g.bossBotReactionTimer=0;
          }else{
            g.bossBotReactionTimer=Math.max(0,(g.bossBotReactionTimer||0)-1);
            if(g.bossBotReactionTimer===0){
              g.bossBotTargetY=clamp(targetY+rand(-bot.error*.18,bot.error*.18),0,H-g.paddleH);
              g.bossBotReactionTimer=Math.max(2,bot.reaction);
            }
          }
          const desired=clamp(g.bossBotTargetY??targetY,0,H-g.paddleH);
          const moveSpeed=elite?Math.max(bot.speed,PADDLE_SPEED):bot.speed;
          g.rightY=clamp(g.rightY+clamp(desired-g.rightY,-moveSpeed,moveSpeed),0,H-g.paddleH);
        }
      }
      g.leftY=clamp(g.leftY,0,H-g.paddleH);g.rightY=clamp(g.rightY,0,H-g.paddleH);return;
    }
    if(modeActive(g, 'GUN MODE')){
      const mv=(side,input)=>{const y=side==='LEFT'?'leftY':'rightY',broken=side==='LEFT'?'gunBrokenL':'gunBrokenR';if(g[broken]>0)return;g[y]=clamp(g[y]+((input.down?1:0)-(input.up?1:0))*PADDLE_SPEED,0,H-g.paddleH);};
      if(app.room&&app.isHost){mv('LEFT',app.localInput);mv('RIGHT',app.remoteInput);}
      else if(app.room&&!app.isHost)mv('RIGHT',app.localInput);
      else if(app.playerCount===2){mv('LEFT',{up:app.pressed.has('w'),down:app.pressed.has('s')});mv('RIGHT',{up:app.pressed.has('arrowup'),down:app.pressed.has('arrowdown')});}
      else{
        mv('LEFT',app.localInput);
        if(g.gunBrokenR<=0){
          const bot=BOT_DIFFICULTIES[app.botDifficulty]||BOT_DIFFICULTIES.INTERMEDIATE;
          const paddlePlane=W-39-g.ballSize, span=H-g.ballSize;
          const foldY=(y)=>{const raw=((y%(2*span))+2*span)%(2*span);return raw<=span?raw:2*span-raw;};
          const incoming=g.balls.filter(q=>q.vx>0).sort((a,b)=>b.x-a.x)[0];
          let ballThreat=null;
          if(incoming){
            const frames=Math.max(0,(paddlePlane-incoming.x)/Math.max(.1,incoming.vx));
            ballThreat={frames,y:foldY(incoming.y+g.ballSize/2+incoming.vy*frames)};
          }
          const bullets=g.gunBullets.filter(b=>b.side==='LEFT'&&b.vx>0&&b.x<W-20)
            .map(b=>({frames:Math.max(0,(W-48-b.x)/Math.max(.1,b.vx)),y:foldY(b.y+b.vy*Math.max(0,(W-48-b.x)/Math.max(.1,b.vx)))}))
            .filter(t=>t.frames<=Math.max(70,bot.reaction*3))
            .sort((a,b)=>a.frames-b.frames);
          let targetY=ballThreat?ballThreat.y-g.paddleH/2:H/2-g.paddleH/2;
          if(bullets.length){
            const bullet=bullets[0],ballFirst=ballThreat&&ballThreat.frames+bot.reaction<bullet.frames;
            if(!ballFirst){
              const clearance=g.paddleH/2+g.ballSize/2+16;
              const candidates=[0,H-g.paddleH,
                clamp(bullet.y-clearance-g.paddleH/2,0,H-g.paddleH),
                clamp(bullet.y+clearance-g.paddleH/2,0,H-g.paddleH)];
              // Choose the safest reachable position while retaining the best
              // possible alignment with the ball's predicted return point.
              targetY=candidates.sort((a,b)=>{
                const score=y=>Math.abs(y+g.paddleH/2-bullet.y)*1.8-
                  (ballThreat?Math.abs(y+g.paddleH/2-ballThreat.y)*.55:0)-
                  Math.abs(y-g.rightY)*.08;
                return score(b)-score(a);
              })[0];
            } else {
              targetY=ballThreat.y-g.paddleH/2;
            }
          }
          g.gunBotReactionTimer=Math.max(0,(g.gunBotReactionTimer||0)-1);
          if(g.gunBotReactionTimer===0){
            g.gunBotTargetY=clamp(targetY+rand(-bot.error*.18,bot.error*.18),0,H-g.paddleH);
            g.gunBotReactionTimer=Math.max(2,bot.reaction);
          }
          const desired=clamp(g.gunBotTargetY??targetY,0,H-g.paddleH);
          g.rightY=clamp(g.rightY+clamp(desired-g.rightY,-bot.speed,bot.speed),0,H-g.paddleH);
        }
      }
      return;
    }
    const leftH = paddleHeight('left');
    const rightH = paddleHeight('right');
    if (modeActive(g, 'AIR HOCKEY')) { moveAirHockeyStrikers(); return; }

    if (modeActive(g, 'FLAPPY BIRD')) {
      // One upward impulse per key press; gravity continuously pulls paddles down.
      g.leftV = clamp(g.leftV + .42, -20, 10);
      g.rightV = clamp(g.rightV + .42, -20, 10);
      g.leftWing = Math.max(0, (g.leftWing || 0) - .10);
      g.rightWing = Math.max(0, (g.rightWing || 0) - .10);
      if (app.playerCount === 1) {
        const bot = BOT_DIFFICULTIES[app.botDifficulty] || BOT_DIFFICULTIES.INTERMEDIATE;
        g.aiFlapCooldown = Math.max(0, g.aiFlapCooldown - 1);
        const incoming = g.balls.filter(b => b.vx > 0).sort((a, b) => b.x - a.x)[0];
        if (incoming && g.aiFlapCooldown === 0) {
          const needsFlap = g.rightY + g.paddleH / 2 > incoming.y + g.ballSize / 2 + (bot.error * .35);
          if (needsFlap && Math.random() > (bot.error / 110)) {
            g.rightV = -7.2 - bot.speed * .12;
            g.rightFlap = true;
            g.rightWing = 1;
            g.aiFlapCooldown = bot.reaction;
          }
        }
      }

      g.leftY = clamp(g.leftY + g.leftV, 0, H - leftH);
      g.rightY = clamp(g.rightY + g.rightV, 0, H - rightH);

      if (g.leftY === 0 || g.leftY === H - leftH) g.leftV = 0;
      if (g.rightY === 0 || g.rightY === H - rightH) g.rightV = 0;

      return;
    }

    const direction = modeActive(g, 'THE REVERSE') ? 1 : -1;

    if (app.isHost && app.room) {
      if (app.localInput.up) g.leftY += direction * PADDLE_SPEED;
      if (app.localInput.down) g.leftY -= direction * PADDLE_SPEED;

      if (app.remoteInput.up) g.rightY += direction * PADDLE_SPEED;
      if (app.remoteInput.down) g.rightY -= direction * PADDLE_SPEED;

    } else if (app.room && !app.isHost) {
      if (app.localInput.up) g.rightY += direction * PADDLE_SPEED;
      if (app.localInput.down) g.rightY -= direction * PADDLE_SPEED;

    } else if (app.playerCount === 2) {
      if (app.pressed.has('w')) g.leftY += direction * PADDLE_SPEED;
      if (app.pressed.has('s')) g.leftY -= direction * PADDLE_SPEED;
      if (app.pressed.has('arrowup')) g.rightY += direction * PADDLE_SPEED;
      if (app.pressed.has('arrowdown')) g.rightY -= direction * PADDLE_SPEED;
    } else {
      if (app.mouseActive) {
        g.leftY = app.mouseY - leftH / 2;
      } else {
        if (app.localInput.up) g.leftY += direction * PADDLE_SPEED;
        if (app.localInput.down) g.leftY -= direction * PADDLE_SPEED;
      }

      const bot = BOT_DIFFICULTIES[app.botDifficulty] || BOT_DIFFICULTIES.INTERMEDIATE;
      const incoming = g.balls.filter(b => b.vx > 0);
      const target = incoming.length ? incoming.reduce((a, b) => a.x > b.x ? a : b) : null;
      g.aiReactionTimer = Math.max(0, (g.aiReactionTimer || 0) - 1);

      if (g.aiReactionTimer === 0) {
        if (modeActive(g, 'DODGEBALL')) {
          const threats = incoming.map(b => b.y + g.ballSize / 2);
          if (threats.length) {
            const candidates = new Set([0, H - rightH]);
            threats.forEach(y => {
              candidates.add(clamp(y - rightH - g.ballSize, 0, H - rightH));
              candidates.add(clamp(y + g.ballSize, 0, H - rightH));
            });
            const safeY = [...candidates].reduce((best, candidate) => {
              const clearance = Math.min(...threats.map(y => Math.abs(candidate + rightH / 2 - y)));
              return !best || clearance > best.clearance ? { y: candidate, clearance } : best;
            }, null).y;
            g.aiTargetY = safeY + rand(-bot.error, bot.error);
          }
        } else if (target) {
          let predictedY = target.y + g.ballSize / 2;
          if (bot.prediction && target.vx > 0) {
            const paddlePlane = W - 39 - g.ballSize;
            const frames = Math.max(0, (paddlePlane - target.x) / Math.max(.1, target.vx));
            const rawY = predictedY + target.vy * frames;
            const span = H - g.ballSize;
            const folded = ((rawY % (2 * span)) + 2 * span) % (2 * span);
            predictedY = folded <= span ? folded : 2 * span - folded;
          }
          if (modeActive(g, 'DONT HIT JUICE') && (app.botDifficulty === 'INTERMEDIATE' || app.botDifficulty === 'ELITE')) {
            const juiceAim = juiceSafePaddleTarget(target, app.botDifficulty);
            g.aiTargetY = juiceAim ?? (predictedY - rightH / 2 + rand(-bot.error, bot.error));
          } else {
            g.aiTargetY = predictedY - rightH / 2 + rand(-bot.error, bot.error);
          }
        } else {
          g.aiTargetY = H / 2 - rightH / 2 + rand(-bot.error * .5, bot.error * .5);
        }
        g.aiReactionTimer = bot.reaction;
      }

      let targetY = clamp(g.aiTargetY ?? (H - rightH) / 2, 0, H - rightH);
      // In Gun Mode the bot must evade incoming player shots, never chase them.
      if (modeActive(g, 'GUN MODE')) {
        const threats = g.gunBullets.filter(b => b.side === 'LEFT' && b.vx > 0 && b.x < W - 20)
          .map(b => ({ y: b.y + b.vy * Math.max(0, (W - 48 - b.x) / b.vx), frames: Math.max(0, (W - 48 - b.x) / b.vx) }))
          .filter(t => t.frames <= 70);
        if (threats.length) {
          const danger = threats.sort((a,b)=>a.frames-b.frames)[0];
          const dodgeDistance = rightH / 2 + 18 + bot.error * .12;
          const options = [clamp(danger.y - dodgeDistance - rightH/2, 0, H-rightH), clamp(danger.y + dodgeDistance - rightH/2, 0, H-rightH)];
          const safe = options.sort((a,b)=>Math.abs(a+rightH/2-danger.y)-Math.abs(b+rightH/2-danger.y)).reverse()[0];
          const reactionWindow = clamp(90 - bot.reaction * 1.5, 35, 85);
          const canReact = danger.frames <= reactionWindow;
          if (canReact) targetY = clamp(safe + rand(-bot.error*.25, bot.error*.25), 0, H-rightH);
        }
      }
      if(modeActive(g, 'BOSS BATTLE')&&!g.bossDefeated){
        const threats=g.bossBullets.filter(b=>b.side==='RIGHT'&&b.vx<0&&b.x>40)
          .map(b=>({frames:Math.max(0,(b.x-39)/Math.max(.1,-b.vx)),y:b.y+b.vy*Math.max(0,(b.x-39)/Math.max(.1,-b.vx))}))
          .filter(t=>t.frames<=100).sort((a,b)=>a.frames-b.frames);
        if(threats.length){const danger=threats[0],clearance=rightH/2+18;const opts=[clamp(danger.y-clearance-rightH/2,0,H-rightH),clamp(danger.y+clearance-rightH/2,0,H-rightH)];const safe=opts.sort((a,b)=>Math.abs(a+rightH/2-danger.y)-Math.abs(b+rightH/2-danger.y)).reverse()[0];if(danger.frames<=clamp(100-bot.reaction*1.7,35,90))targetY=clamp(safe+rand(-bot.error*.2,bot.error*.2),0,H-rightH);}
      }
      const aiSpeed = bot.speed;
      if (g.rightY < targetY - 3) g.rightY = Math.min(targetY, g.rightY + aiSpeed);
      else if (g.rightY > targetY + 3) g.rightY = Math.max(targetY, g.rightY - aiSpeed);
    }

    g.leftY = clamp(g.leftY, 0, H - leftH);
    g.rightY = clamp(g.rightY, 0, H - rightH);
  }

  const CIRCLE_CX = W / 2, CIRCLE_CY = H / 2, CIRCLE_R = H / 2 - 2;
  const CIRCULAR_PADDLE_HALF_ANGLE = (PH / H) * Math.PI / 2;
  const CIRCULAR_PADDLE_THICKNESS = 13;
  const wrapAngle = angle => {
    while (angle > Math.PI) angle -= Math.PI * 2;
    while (angle < -Math.PI) angle += Math.PI * 2;
    return angle;
  };
  function circularAngleClamp(angle, side) {
    const half = CIRCULAR_PADDLE_HALF_ANGLE;
    return side === 'left'
      ? clamp(angle, Math.PI / 2 + half, Math.PI * 1.5 - half)
      : clamp(angle, -Math.PI / 2 + half, Math.PI / 2 - half);
  }
  function moveCircularPaddles() {
    const g = app.game;
    // Match normal Pong: apply a small position change only while a key is held.
    // Releasing the key sets velocity to zero and leaves the paddle exactly in place.
    const arenaRadius = g.circularRadius || CIRCLE_R;
    const speed = (PADDLE_SPEED * 1.8) / arenaRadius;
    let leftMove = 0, rightMove = 0;
    const localVertical = ((app.localInput.down || app.pressed.has('s') || app.pressed.has('arrowdown')) ? 1 : 0) - ((app.localInput.up || app.pressed.has('w') || app.pressed.has('arrowup')) ? 1 : 0);
    const remoteVertical = (app.remoteInput.down ? 1 : 0) - (app.remoteInput.up ? 1 : 0);

    if (app.isHost && app.room) {
      leftMove = localVertical;
      rightMove = remoteVertical;
    } else if (app.room && !app.isHost) {
      rightMove = localVertical;
    } else if (app.playerCount === 2) {
      leftMove = (app.pressed.has('s') ? 1 : 0) - (app.pressed.has('w') ? 1 : 0);
      rightMove = (app.pressed.has('arrowdown') ? 1 : 0) - (app.pressed.has('arrowup') ? 1 : 0);
    } else {
      leftMove = localVertical;
    }

    // Left paddle: change its angle only on an active movement command.
    // The left-side sign is reversed because of the circle's screen coordinates.
    g.leftAngularVelocity = -leftMove * speed;
    if (leftMove !== 0) {
      g.leftAngle = circularAngleClamp(g.leftAngle + g.leftAngularVelocity, 'left');
    }

    if (app.playerCount === 2 || app.room) {
      // Human-controlled right paddle follows the same key-press-only rule.
      g.rightAngularVelocity = rightMove * speed;
      if (rightMove !== 0) {
        g.rightAngle = circularAngleClamp(g.rightAngle + g.rightAngularVelocity, 'right');
      }
    } else {
      // Bot only moves when a ball is approaching; otherwise it holds position.
      const bot = BOT_DIFFICULTIES[app.botDifficulty] || BOT_DIFFICULTIES.INTERMEDIATE;
      const incoming = g.balls.filter(b => b.vx > 0).sort((a, b) => b.x - a.x)[0];
      if (!incoming) {
        g.rightAngularVelocity = 0;
        return;
      }

      const px = incoming.x + g.ballSize / 2 - CIRCLE_CX;
      const py = incoming.y + g.ballSize / 2 - CIRCLE_CY;
      const vx = incoming.vx, vy = incoming.vy;
      const a = vx * vx + vy * vy;
      const bq = 2 * (px * vx + py * vy);
      const arenaRadius = g.circularRadius || CIRCLE_R;
      const cq = px * px + py * py - Math.pow(arenaRadius - g.ballSize / 2, 2);
      const discriminant = bq * bq - 4 * a * cq;
      const t = discriminant >= 0 && a > 0 ? Math.max(0, (-bq + Math.sqrt(discriminant)) / (2 * a)) : 0;
      const targetAngle = circularAngleClamp(Math.atan2(py + vy * t, px + vx * t), 'right');
      const delta = wrapAngle(targetAngle - g.rightAngle);
      const botStep = (bot.speed / CIRCLE_R) * Math.sign(delta);
      g.rightAngularVelocity = Math.abs(delta) < Math.abs(botStep) ? delta : botStep;
      if (Math.abs(delta) > 0.0001) {
        g.rightAngle = circularAngleClamp(g.rightAngle + g.rightAngularVelocity, 'right');
      }
    }
  }
  function updateCircularBalls() {
    const g = app.game, arenaRadius = g.circularRadius || CIRCLE_R, boundary = arenaRadius - g.ballSize / 2;
    for (const b of [...g.balls]) {
      const oldX = b.x + g.ballSize / 2, oldY = b.y + g.ballSize / 2;
      b.x += b.vx; b.y += b.vy;
      const x = b.x + g.ballSize / 2, y = b.y + g.ballSize / 2;
      const dx = x - CIRCLE_CX, dy = y - CIRCLE_CY;
      const distance = Math.hypot(dx, dy);
      const oldDistance = Math.hypot(oldX - CIRCLE_CX, oldY - CIRCLE_CY);
      if (distance < boundary || distance <= oldDistance) continue;
      const angle = Math.atan2(dy, dx);
      const side = Math.cos(angle) < 0 ? 'left' : 'right';
      const paddleAngle = side === 'left' ? g.leftAngle : g.rightAngle;
      const halfSpan = CIRCULAR_PADDLE_HALF_ANGLE + Math.asin(Math.min(.99, (g.ballSize / 2) / arenaRadius));
      if (Math.abs(wrapAngle(angle - paddleAngle)) <= halfSpan) {
        const nx = dx / distance, ny = dy / distance;
        const normalSpeed = b.vx * nx + b.vy * ny;
        if (normalSpeed > 0) {
          b.vx -= 2 * normalSpeed * nx;
          b.vy -= 2 * normalSpeed * ny;
          const omega = side === 'left' ? g.leftAngularVelocity : g.rightAngularVelocity;
          b.vx += -ny * omega * arenaRadius * .16;
          b.vy += nx * omega * arenaRadius * .16;
          accelerateOnPaddleHit(b);
          g.circularHitCount = (g.circularHitCount || 0) + 1;
          const bend = (g.circularHitCount % 2 === 0 ? 1 : -1) * .13;
          const angleAfterHit = Math.atan2(b.vy, b.vx) + bend;
          b.vx = Math.cos(angleAfterHit) * b.speed;
          b.vy = Math.sin(angleAfterHit) * b.speed;
          b.x = CIRCLE_CX + nx * (boundary - 1) - g.ballSize / 2;
          b.y = CIRCLE_CY + ny * (boundary - 1) - g.ballSize / 2;
          b.lastHitter = side === 'left' ? 'LEFT' : 'RIGHT';
        }
      } else {
        point(side === 'left' ? 1 : -1);
        return;
      }
    }
  }

  function shatterPaddle(side, impactCenterY) {
    const g = app.game;
    const isLeft = side === 'LEFT';
    const yKey = isLeft ? 'leftY' : 'rightY';
    const hKey = isLeft ? 'leftPaddleH' : 'rightPaddleH';
    const oldY = g[yKey];
    const oldH = g[hKey];
    const splitY = clamp(impactCenterY, oldY, oldY + oldH);
    const topH = splitY - oldY;
    const bottomH = oldY + oldH - splitY;
    // The shorter side breaks away. On an exact tie, the lower half falls off.
    const keepTop = topH >= bottomH;
    const keptH = Math.max(1, keepTop ? topH : bottomH);
    const brokenY = keepTop ? splitY : oldY;
    const brokenH = Math.max(1, keepTop ? bottomH : topH);
    g.shatterPieces ||= [];
    g.shatterPieces.push({ side, y: brokenY, h: brokenH, age: 0, vx: isLeft ? -1.4 : 1.4, vy: 1.2 });
    g[yKey] = keepTop ? oldY : splitY;
    g[hKey] = keptH;
    g[yKey] = clamp(g[yKey], 0, H - keptH);
  }

  function accelerateOnPaddleHit(ball) {
    const g = app.game;
    if (modeActive(g, 'SPEED BALL')) return;
    const timedMultiplier = g.speedRampMultiplier || 1;
    const speedLimit = (g.roundBaseSpeed || BASE_SPEED) * timedMultiplier * 1.8;
    ball.speed = Math.min(speedLimit, (ball.speed || g.roundBaseSpeed || BASE_SPEED) * 1.045);
  }

  function bounce(ball, y, dir, side) {
    const g = app.game;
    accelerateOnPaddleHit(ball);
    const h = paddleHeight(side);
    const center = y + h / 2;

    const hit = clamp(
      (ball.y + g.ballSize / 2 - center) / (h / 2),
      -1,
      1
    );

    const angle = hit * Math.PI / 3;
    ball.vx = dir * ball.speed * Math.cos(angle);
    ball.vy = ball.speed * Math.sin(angle);
  }

  function loseLife(side, livesAfterLoss, lifeType = 'standard') {
    const g = app.game;
    if (!g || (g.style === 'SANDBOX' && lifeType !== 'juice')) return;
    const centerX = side === 'LEFT' ? W / 4 : W * 3 / 4;
    const heartX = lifeType === 'juice' || !modeActive(g, 'BOSS BATTLE')
      ? centerX + (livesAfterLoss >= 1 ? 17 : -17)
      : centerX + (livesAfterLoss - 1) * 34;
    g.lifeBreaks ||= [];
    g.lifeBreaks.push({
      x: heartX,
      y: 88,
      age: 0,
      seed: Math.random() * Math.PI * 2
    });
  }

  function respawn(ball, dir) {
    const g = app.game;
    // This same ball object is reused after a miss (notably in Multi-Ball).
    // Clear only its own trail before teleporting it to the center so the
    // old path cannot connect to the new spawn position.
    const respawnedBallIndex = g?.balls?.indexOf(ball);
    if (respawnedBallIndex >= 0) rpTrailHistory.delete(respawnedBallIndex);
    const angle = rand(-.45, .45);

    // Keep the ball clear of Juice at center court. In this mode only,
    // respawn on the side it is moving toward, matching the opening spawn.
    const spawnOffsetX = modeActive(g, 'DONT HIT JUICE') ? dir * 75 : 0;
    ball.x = W / 2 - g.ballSize / 2 + spawnOffsetX;
    ball.y = H / 2 - g.ballSize / 2 + choice([-45, 45]);

    const paceMultiplier = modeActive(g, 'SPEED BALL')
      ? 1
      : Math.min(1.20, 1 + Math.max(0, g.roundNumber - 1) * 0.015);
    const liveRamp = modeActive(g, 'SPEED BALL') ? 1 : (g.speedRampMultiplier || 1);
    ball.speed = BASE_SPEED * paceMultiplier * liveRamp;
    ball.vx = dir * ball.speed * Math.cos(angle);
    ball.vy = ball.speed * Math.sin(angle);
    ball.lastHitter = null;
    ball.boostInside = [];
  }

  function startEndParticles(isWin) {
    if (!ui.endParticles) return;
    ui.endParticles.replaceChildren();
    ui.over?.classList.toggle('win', isWin);
    ui.over?.classList.toggle('loss', !isWin);
    const count = isWin ? 45 : 55;
    for (let i = 0; i < count; i++) {
      const particle = document.createElement('span');
      particle.className = isWin ? 'confetti' : 'rain';
      particle.style.left = `${Math.random() * 100}%`;
      particle.style.top = `${Math.random() * 100 - 100}%`;
      particle.style.width = `${isWin ? rand(6, 12) : 2}px`;
      particle.style.height = `${isWin ? rand(4, 9) : rand(12, 22)}px`;
      if (isWin) particle.style.background = rainbow(Math.random());
      particle.style.animationDuration = `${isWin ? rand(3.5, 6) : rand(1.2, 2.2)}s`;
      particle.style.animationDelay = `${rand(-6, 0)}s`;
      ui.endParticles.appendChild(particle);
    }
  }

  function point(direction) {
    const g = app.game;
    // A single mistake can award only one point while the Sandbox choice
    // overlay is open; ignore extra collisions until that choice is resolved.
    if (!g || g.over || g.sandboxChoicePending) return;

    if(modeActive(g, 'GUN MODE')) clearGunPowerup(direction===1?'LEFT':'RIGHT');

    if (direction === 1) g.scoreR++;
    else g.scoreL++;

    setText(ui.score, `${g.scoreL} : ${g.scoreR}`);

    if (g.scoreL >= (g.targetScore || WIN) || g.scoreR >= (g.targetScore || WIN)) {
      g.over = true;
      app.matchStarted = false;
      clearDisconnectTimers();
      stopLoop();

      const title = g.scoreL >= (g.targetScore || WIN)
        ? (app.playerCount === 2 ? 'PLAYER 1 WINS!' : 'YOU WIN!')
        : (app.playerCount === 2 ? 'PLAYER 2 WINS!' : 'YOU LOSE...');

      show(ui.over);
      setText(ui.overTitle, title);
      const isWin = g.scoreL >= (g.targetScore || WIN);
      const subtitle = isWin
        ? (app.playerCount === 2 ? 'Dominant performance on the left side!' : 'Victory is yours! You defeated the machine.')
        : (app.playerCount === 2 ? 'Clutch victory on the right side!' : 'The computer won. Better luck next time.');
      setText(ui.overSubtitle, subtitle);
      setText(ui.overScore, `Final Score: ${g.scoreL} - ${g.scoreR}`);
      startEndParticles(isWin);

      const winnerSide = g.scoreL >= (g.targetScore || WIN) ? 'left' : 'right';
      const sandbox = g.style === 'SANDBOX';
      const settle = sandbox ? Promise.resolve(null) : settleCompletedMatch(winnerSide);
      settle.then(xpResult => {
        if (!sandbox && xpResult && xpResult.xp_change !== undefined) {
          setText(ui.overSubtitle, subtitle + ' · ' + (xpResult.xp_change >= 0 ? '+' : '') + xpResult.xp_change + ' XP');
        }
        if (app.isHost && app.room) app.roomChannel?.send({ type: 'broadcast', event: 'match-over', payload: { scoreL: g.scoreL, scoreR: g.scoreR, title, xpResult, sandbox } });
      }).catch(error => {
        console.error('XP settlement failed:', error);
        const detail = error?.message || error?.details || String(error || 'Unknown Supabase error');
        const migrationMissing = /rainbow_pong_settle_(bot|pvp)|function .*does not exist|could not find the function|total_xp|xp_match_results/i.test(detail);
        const xpMessage = migrationMissing
          ? 'XP could not be saved: the Levels SQL migration may be missing or incomplete. Apply supabase/levels_system.sql in Supabase SQL Editor. (' + detail + ')'
          : 'XP could not be saved: ' + detail;
        setText(ui.overSubtitle, subtitle + ' · ' + xpMessage);
        if (app.isHost && app.room) app.roomChannel?.send({ type: 'broadcast', event: 'match-over', payload: { scoreL: g.scoreL, scoreR: g.scoreR, title, xpError: true } });
      });

      return;
    }

    if (g.style === 'SANDBOX') {
      beginSandboxChoice(direction);
      return;
    }
    setupRound(direction);
  }

  function sandboxRemainingModes() {
    const active = [...new Set(app.game?.activeModes || [])];
    const activeSet = new Set(active);
    return SANDBOX_MODES.filter(mode =>
      !activeSet.has(mode) &&
      active.every(existing => SANDBOX_COMPATIBILITY.get(existing)?.has(mode))
    );
  }

  function startSandboxChoiceCountdown(g, canAutoChoose) {
    if (!g) return;
    clearInterval(g.sandboxChoiceInterval);
    g.sandboxChoiceCountdownValue = 5;
    const timerLabel = byId('sandbox-choice-timer');
    if (timerLabel) timerLabel.textContent = '5 seconds left';
    let ticks = 0;
    // Requested interval: 0.99999428 seconds (999.99428 ms).
    g.sandboxChoiceInterval = setInterval(() => {
      if (app.game !== g || !g.sandboxChoicePending) {
        clearInterval(g.sandboxChoiceInterval);
        g.sandboxChoiceInterval = null;
        return;
      }
      ticks += 1;
      g.sandboxChoiceCountdownValue = Math.max(0, 5 - ticks);
      if (timerLabel) timerLabel.textContent = g.sandboxChoiceCountdownValue + ' seconds left';
      if (ticks >= 5) {
        clearInterval(g.sandboxChoiceInterval);
        g.sandboxChoiceInterval = null;
        if (canAutoChoose && g.sandboxChoicePending) {
          const stillOffered = (g.sandboxChoiceOptions || []).filter(option => sandboxRemainingModes().includes(option));
          resolveSandboxChoice(choice(stillOffered));
        }
      }
    }, 999.99428);
  }

  function renderSandboxChoice() {
    const g = app.game;
    const overlay = byId('sandbox-choice-overlay');
    const options = byId('sandbox-choice-options');
    const message = byId('sandbox-choice-message');
    const timerLabel = byId('sandbox-choice-timer');
    if (!overlay || !g || g.style !== 'SANDBOX' || !g.sandboxChoicePending) { overlay?.classList.add('hidden'); if (options) { options.replaceChildren(); options.dataset.optionKey = ''; } return; }
    overlay.classList.remove('hidden');
    const localChooser = !app.room ? (app.playerCount === 1 ? g.sandboxChoiceSide === 'LEFT' : true) : (app.isHost ? g.sandboxChoiceSide === 'LEFT' : g.sandboxChoiceSide === 'RIGHT');
    message.textContent = localChooser ? 'Choose one mode. The other player is waiting.' : 'Your opponent is choosing the next mode…';
    if (timerLabel) timerLabel.textContent = (g.sandboxChoiceCountdownValue ?? 5) + ' seconds left';
    const optionKey = g.sandboxChoiceOptions.join('|');
    if (options.dataset.optionKey === optionKey) return;
    options.dataset.optionKey = optionKey;
    options.replaceChildren();
    if (localChooser) g.sandboxChoiceOptions.forEach(mode => {
      const button = document.createElement('button'); button.type = 'button'; button.className = 'sandbox-choice-button'; button.textContent = mode; button.dataset.mode = mode; options.appendChild(button);
    });
  }

  function showSandboxModeSettings(mode) {
    const g = app.game, options = byId('sandbox-choice-options'), panel = byId('sandbox-choice-settings');
    if (!g || !panel) return;
    g.sandboxPendingMode = mode; panel.replaceChildren(); panel.classList.remove('hidden'); options.replaceChildren();
    const title = document.createElement('p'); title.textContent = mode === 'SPEED BALL' ? 'Choose your speed zones' : 'Adjust the ball size'; panel.appendChild(title);
    if (mode === 'SPEED BALL') {
      const row = document.createElement('div'); row.className = 'sandbox-setting-row';
      [[1,'ONE BIG CIRCLE'],[2,'TWO SMALL CIRCLES']].forEach(([count,label]) => { const b=document.createElement('button');b.className='sandbox-setting-button';b.type='button';b.textContent=label;b.dataset.zoneCount=String(count);row.appendChild(b); }); panel.appendChild(row);
    } else {
      const label=document.createElement('label');label.textContent='Ball size: 90';label.id='sandbox-ball-size-label';
      const slider=document.createElement('input');slider.type='range';slider.min='30';slider.max='110';slider.step='5';slider.value=String(g.sandboxSettings?.['BIG BALLS']?.ballSize||PH);slider.className='sandbox-size-slider';slider.id='sandbox-ball-size-slider';
      slider.addEventListener('input',()=>{label.textContent='Ball size: '+slider.value;});panel.append(label,slider);
      const apply=document.createElement('button');apply.type='button';apply.className='sandbox-setting-apply';apply.dataset.applySettings='true';apply.textContent='APPLY';panel.appendChild(apply);
    }
  }

  function submitSandboxModeChoice(mode, settings) {
    const g = app.game; if (!g) return;
    g.sandboxPendingSettings = settings || {};
    if (app.room && !app.isHost && g.sandboxChoiceSide === 'RIGHT') {
      app.roomChannel?.send({ type: 'broadcast', event: 'sandbox-choice-select', payload: { playerId: app.user?.id, mode, settings: g.sandboxPendingSettings } });
      byId('sandbox-choice-options')?.replaceChildren(); byId('sandbox-choice-settings')?.classList.add('hidden');
      byId('sandbox-choice-message').textContent = 'Choice submitted. Waiting for the next round…';
    } else resolveSandboxChoice(mode, settings);
  }

  function resolveSandboxChoice(mode, settings = {}) {
    const g = app.game;
    if (!g || g.style !== 'SANDBOX' || !g.sandboxChoicePending) return;
    const remaining = sandboxRemainingModes();
    const offered = (g.sandboxChoiceOptions || []).filter(option => remaining.includes(option));
    const validChoices = offered.length ? offered : remaining;
    const selected = validChoices.includes(mode) ? mode : (validChoices.length ? choice(validChoices) : null);
    clearTimeout(g.sandboxChoiceTimer); g.sandboxChoiceTimer = null;
    clearInterval(g.sandboxChoiceInterval); g.sandboxChoiceInterval = null;
    if (!selected) { g.sandboxChoicePending = false; g.paused = false; setupRound(g.pendingServeDirection || 1); return; }
    g.activeModes.push(selected); g.recentModes.push(selected);
    if (selected === 'SPEED BALL') g.sandboxSettings['SPEED BALL'] = { zoneCount: settings.zoneCount === 1 ? 1 : 2 };
    if (selected === 'BIG BALLS') g.sandboxSettings['BIG BALLS'] = { ballSize: clamp(Number(settings.ballSize || PH), 30, 110) };
    g.sandboxChoicePending = false; g.sandboxChoiceOptions = []; g.sandboxChoiceExpiresAt = 0; g.paused = false; g.sandboxPendingMode = null; g.sandboxPendingSettings = {};
    byId('sandbox-choice-settings')?.classList.add('hidden');
    byId('sandbox-choice-overlay')?.classList.add('hidden');
    if (app.room && app.isHost) app.roomChannel?.send({ type: 'broadcast', event: 'sandbox-choice-resolved', payload: { mode: selected, activeModes: [...g.activeModes], sandboxSettings: { ...g.sandboxSettings } } });
    setupRound(g.pendingServeDirection || 1);
  }

  function beginSandboxChoice(direction) {
    const g = app.game;
    if (!g || g.style !== 'SANDBOX') return;
    const eligible = sandboxRemainingModes();
    if (!eligible.length) {
      g.sandboxChoicePending = false;
      g.sandboxChoiceOptions = [];
      g.paused = false;
      setupRound(direction);
      return;
    }

    const scorer = direction === 1 ? 'RIGHT' : 'LEFT';
    g.pendingServeDirection = direction;
    g.sandboxChoiceSide = scorer;
    g.sandboxChoicePending = true;
    g.paused = true;
    g.sandboxPendingMode = null;
    g.sandboxPendingSettings = {};
    byId('sandbox-choice-settings')?.classList.add('hidden');

    // Only two randomly selected eligible modes are ever offered.
    g.sandboxChoiceOptions = shuffle(eligible).slice(0, 2);
    g.sandboxChoiceExpiresAt = Date.now() + 5000;

    // The computer chooses randomly from the same two options a human would see.
    if (app.playerCount === 1 && scorer === 'RIGHT') {
      resolveSandboxChoice(choice(g.sandboxChoiceOptions));
      return;
    }

    renderSandboxChoice();
    if (app.room && app.isHost && scorer === 'RIGHT') {
      app.roomChannel?.send({
        type: 'broadcast',
        event: 'sandbox-choice-offer',
        payload: { options: g.sandboxChoiceOptions, side: scorer, expiresAt: g.sandboxChoiceExpiresAt }
      });
    }
    if (app.room && !app.isHost && scorer === 'RIGHT') return;

    startSandboxChoiceCountdown(g, true);
  }

  function bossPointInPolygon(x,y,points){
    let inside=false;
    for(let i=0,j=points.length-1;i<points.length;j=i++){
      const a=points[i],b=points[j];
      if(((a[1]>y)!==(b[1]>y))&&(x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0]))inside=!inside;
    }
    return inside;
  }
  function getBossHitRegion(x,y,boss){
    const lx=x-boss.x,ly=y-boss.y;
    // Four visible fins: two rear/tail fins and two dorsal fins.
    const fins=[
      [[-42,-18],[-72,-55],[-88,-34],[-78,-8],[-54,1]],
      [[-54,1],[-82,29],[-62,46],[-34,34],[-30,17]],
      [[-30,-28],[-45,-65],[-25,-58],[-8,-29]],
      [[-8,-29],[4,-61],[16,-55],[23,-47],[10,-25]]
    ];
    if(fins.some(poly=>bossPointInPolygon(lx,ly,poly)))return 'FIN';
    // Head includes the eye and the entire upper/lower mouth and jaw.
    if(bossPointInPolygon(lx,ly,[[25,-20],[50,-39],[74,-28],[79,-10],[83,9],[66,24],[44,31],[25,14]]))return 'HEAD';
    // Remaining central creature silhouette is the body.
    const body=((lx+5)/59)**2+((ly+0)/47)**2;
    if(body<=1)return 'BODY';
    return null;
  }

  function handleSandboxBallMiss(ball, side) {
    const g = app.game, left = side === 'LEFT', direction = left ? 1 : -1;
    // Sandbox has score-only mistakes: one missed ball concedes immediately,
    // regardless of which survival modes are active.
    if (g.style === 'SANDBOX') {
      if (modeActive(g, 'GUN MODE')) clearGunPowerup(side);
      point(direction);
      return;
    }
    let hasLifeRule = false, bossLivesActive = modeActive(g, 'BOSS BATTLE') && !g.bossDefeated;
    if (bossLivesActive) { const key = left ? 'bossHeartsL' : 'bossHeartsR'; g[key] = Math.max(0, g[key] - 1); loseLife(side, g[key]); hasLifeRule = true; }
    if (modeActive(g, 'GUN MODE')) { clearGunPowerup(side); const key = left ? 'gunHeartsL' : 'gunHeartsR'; g[key] = Math.max(0, g[key] - 1); loseLife(side, g[key]); hasLifeRule = true; }
    if (modeActive(g, 'MULTI-BALL')) { const key = left ? 'multiLivesL' : 'multiLivesR'; g[key] = Math.max(0, g[key] - 1); loseLife(side, g[key]); hasLifeRule = true; }
    if (modeActive(g, 'DONT HIT JUICE')) { const key = left ? 'juiceLivesL' : 'juiceLivesR'; g[key] = Math.max(0, g[key] - 1); loseLife(side, g[key]); hasLifeRule = true; }
    if ((bossLivesActive && (left ? g.bossHeartsL : g.bossHeartsR) <= 0) || (modeActive(g, 'GUN MODE') && (left ? g.gunHeartsL : g.gunHeartsR) <= 0) || (modeActive(g, 'MULTI-BALL') && (left ? g.multiLivesL : g.multiLivesR) <= 0) || (modeActive(g, 'DONT HIT JUICE') && (left ? g.juiceLivesL : g.juiceLivesR) <= 0)) { point(direction); return; }
    if (modeActive(g, 'MULTI-BALL')) {
      g.balls = g.balls.filter(item => item !== ball);
      const replacement = createTimedBall(left ? 1 : -1, rand(-45, 45)); replacement.extra = false; g.balls.push(replacement);
      g.nextMultiSpawnFrame = g.modeElapsedFrames + 30 * FPS;
    } else if (hasLifeRule) {
      respawn(ball, left ? 1 : -1);
      g.countdown = bossLivesActive ? 60 : modeActive(g, 'DONT HIT JUICE') ? 90 : 0;
    } else {
      point(direction);
    }
  }

  // Return the first time a moving ball's top-left corner enters a
  // paddle rectangle expanded by the ball dimensions. This swept AABB test
  // catches near-vertical approaches where the ball overlaps the paddle's
  // horizontal span for several frames without crossing its front plane.
  function sweptPaddleContact(oldX, oldY, newX, newY, left, top, right, bottom) {
    const dx = newX - oldX, dy = newY - oldY;
    let tMin = 0, tMax = 1;
    for (const [origin, delta, min, max] of [
      [oldX, dx, left, right],
      [oldY, dy, top, bottom]
    ]) {
      if (Math.abs(delta) < 1e-9) {
        if (origin < min || origin > max) return null;
        continue;
      }
      let t1 = (min - origin) / delta;
      let t2 = (max - origin) / delta;
      if (t1 > t2) [t1, t2] = [t2, t1];
      tMin = Math.max(tMin, t1);
      tMax = Math.min(tMax, t2);
      if (tMin > tMax) return null;
    }
    return tMin >= 0 && tMin <= 1 ? tMin : null;
  }

  function updateBalls() {
    const g = app.game;
    if (modeActive(g, 'CIRCULAR MODE')) { updateCircularBalls(); return; }

    for (const b of [...g.balls]) {
      const oldX = b.x;
      const oldY = b.y;
      // Preserve the ball's exact previous position for swept collisions (Gun Mode).
      b.prevX = oldX;
      b.prevY = oldY;

      b.x += b.vx;
      b.y += b.vy;
      if(modeActive(g, 'BOSS BATTLE')&&!g.bossDefeated&&g.boss){
        const cx=b.x+g.ballSize/2,cy=b.y+g.ballSize/2;
        const region=getBossHitRegion(cx,cy,g.boss);
        if(region&&!b.bossInside){
          const damage=region==='FIN' ? 3 : region==='HEAD' ? 8 : 5;
          g.boss.hp=Math.max(0,g.boss.hp-damage);b.bossInside=true;
          if(g.boss.hp<=0){
            g.boss.hp=0;g.bossDefeated=true;
            const colors=['#ff4d9d','#ff9d35','#ffe84d','#39ff88','#28dfff','#8b6cff','#e879ff'];
            g.bossDeath={x:g.boss.x,y:g.boss.y,age:0,particles:Array.from({length:54},(_,i)=>{const a=Math.PI*2*i/54+rand(-.12,.12),speed=rand(1.5,6.2);return{x:g.boss.x+Math.cos(a)*rand(5,28),y:g.boss.y+Math.sin(a)*rand(5,28),vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,size:rand(2,6),age:0,color:colors[i%colors.length]};})};
            g.bossBullets=[];g.mode='NORMAL';
            setText(ui.hint,'Boss defeated! The rest of this round is normal Pong.');
            setText(ui.modeLabel,'BOSS DEFEATED');
          }
        }else if(!region)b.bossInside=false;
      }

      if (b.y <= 0) {
        b.y = 0;
        b.vy = Math.abs(b.vy);
      }

      if (b.y + g.ballSize >= H) {
        b.y = H - g.ballSize;
        b.vy = -Math.abs(b.vy);
      }


      if (modeActive(g, 'INVISIBLE WALL')) {
        for (const wall of g.walls || []) {
          const crossed =
            (oldX + g.ballSize <= wall.x && b.x + g.ballSize >= wall.x) ||
            (oldX >= wall.x + wall.w && b.x <= wall.x + wall.w);
          const overlapsY =
            b.y + g.ballSize >= wall.y && b.y <= wall.y + wall.h;

          if (crossed && overlapsY) {
            b.vx *= -1;
            b.x = b.vx < 0 ? wall.x - g.ballSize - 1 : wall.x + wall.w + 1;
            wall.reveal = 90; // Show the outline for 1.5 seconds after impact.
            break;
          }
        }
      }

      if (modeActive(g, 'SPEED BALL')) {
        g.boosts.forEach((z, i) => {
          const dx = b.x - oldX, dy = b.y - oldY;
          const startX = oldX + g.ballSize / 2, startY = oldY + g.ballSize / 2;
          const lengthSq = dx * dx + dy * dy;
          const t = lengthSq > 0
            ? clamp(((z.x - startX) * dx + (z.y - startY) * dy) / lengthSq, 0, 1)
            : 0;
          const closestX = startX + dx * t, closestY = startY + dy * t;
          const radius = z.r + g.ballSize / 2;
          const crossed = Math.hypot(closestX - z.x, closestY - z.y) <= radius;
          const inside = Math.hypot(b.x + g.ballSize / 2 - z.x, b.y + g.ballSize / 2 - z.y) <= radius;

          // Swept segment-circle testing catches fast balls that enter and
          // leave a zone between frames. Each entry triggers its own white flash.
          if (crossed && !b.boostInside[i]) {
            const f = rand(1.05, 1.10);
            b.vx *= f;
            b.vy *= f;
            b.speed *= f;
            z.flashFrames = 12;
          }

          b.boostInside[i] = inside || crossed;
        });
      }

      if (modeActive(g, 'DONT HIT JUICE')) {
        const hit =
          b.x + g.ballSize >= W / 2 - 19 &&
          b.x <= W / 2 + 19 &&
          b.y + g.ballSize >= g.juiceY - 30 &&
          b.y <= g.juiceY + 30;

        if (hit) {
          if (b.lastHitter === 'LEFT') {
            g.juiceLivesL = Math.max(0, g.juiceLivesL - 1);
            loseLife('LEFT', g.juiceLivesL, 'juice');
            if (g.juiceLivesL <= 0) {
              point(1);
              return;
            }
          } else if (b.lastHitter === 'RIGHT') {
            g.juiceLivesR = Math.max(0, g.juiceLivesR - 1);
            loseLife('RIGHT', g.juiceLivesR, 'juice');
            if (g.juiceLivesR <= 0) {
              point(-1);
              return;
            }
          }

          respawn(b, choice([-1, 1]));
          g.countdown = 90;
          return;
        }
      }

      if (modeActive(g, 'DODGEBALL') && (g.style !== 'SANDBOX' || b.dodgeball)) {
        if (b.fadeOut) {
          b.alpha = Math.max(0, (b.alpha ?? 1) - 1 / 30);
          if (b.alpha <= 0) g.balls = g.balls.filter(ball => ball !== b);
          continue;
        }
        if (b.x <= 0) {
          b.x = 0;
          b.vx = Math.abs(b.vx);
        }

        if (b.x + g.ballSize >= W) {
          b.x = W - g.ballSize;
          b.vx = -Math.abs(b.vx);
        }

        const leftPlane = 39;
        const rightPlane = W - 39 - g.ballSize;
        const crossedLeft = b.vx < 0 && oldX >= leftPlane && b.x <= leftPlane;
        const crossedRight = b.vx > 0 && oldX <= rightPlane && b.x >= rightPlane;
        const leftT = crossedLeft ? (oldX - leftPlane) / (oldX - b.x) : 0;
        const rightT = crossedRight ? (rightPlane - oldX) / (b.x - oldX) : 0;
        const leftImpactY = oldY + (b.y - oldY) * leftT;
        const rightImpactY = oldY + (b.y - oldY) * rightT;

        if (
          crossedLeft &&
          g.dodgeCoolL === 0 &&
          leftImpactY + g.ballSize >= g.leftY &&
          leftImpactY <= g.leftY + g.paddleH
        ) {
          g.dodgeLivesL--;
          fadeExtraDodgeballs();
          g.dodgeCoolL = 18;
          b.y = leftImpactY;
          b.x = leftPlane + 2;
          b.vx = Math.abs(b.vx);

          if (g.style === 'SANDBOX' || g.dodgeLivesL <= 0) {
            point(1);
            return;
          }

        } else if (
          crossedRight &&
          g.dodgeCoolR === 0 &&
          rightImpactY + g.ballSize >= g.rightY &&
          rightImpactY <= g.rightY + g.paddleH
        ) {
          g.dodgeLivesR--;
          fadeExtraDodgeballs();
          g.dodgeCoolR = 18;
          b.y = rightImpactY;
          b.x = rightPlane - 2;
          b.vx = -Math.abs(b.vx);

          if (g.style === 'SANDBOX' || g.dodgeLivesR <= 0) {
            point(-1);
            return;
          }
        }

        continue;
      }

      // Swept AABB paddle collision. Expanding each paddle by the ball size
      // catches both face hits and steep-angle hits on its top/bottom edge.
      const leftPlane = 39;
      const rightPlane = W - 39 - g.ballSize;
      const leftHeight = paddleHeight('left');
      const rightHeight = paddleHeight('right');
      const canHitLeft = (!modeActive(g, 'GUN MODE') || g.gunBrokenL <= 0) &&
        (!modeActive(g, 'BOSS BATTLE') || g.bossDefeated || g.bossBrokenL <= 0);
      const canHitRight = (!modeActive(g, 'GUN MODE') || g.gunBrokenR <= 0) &&
        (!modeActive(g, 'BOSS BATTLE') || g.bossDefeated || g.bossBrokenR <= 0);

      if (b.vx < 0 && canHitLeft) {
        const t = sweptPaddleContact(
          oldX, oldY, b.x, b.y,
          25 - g.ballSize, g.leftY - g.ballSize,
          leftPlane, g.leftY + leftHeight
        );
        if (t !== null) {
          b.y = oldY + (b.y - oldY) * t;
          if (modeActive(g, 'SHATTER PONG')) shatterPaddle('LEFT', b.y + g.ballSize / 2);
          bounce(b, g.leftY, 1, 'left');
          b.x = leftPlane + 1;
          b.lastHitter = 'LEFT';
        }
      }

      if (b.vx > 0 && canHitRight) {
        const t = sweptPaddleContact(
          oldX, oldY, b.x, b.y,
          rightPlane, g.rightY - g.ballSize,
          W - 25, g.rightY + rightHeight
        );
        if (t !== null) {
          b.y = oldY + (b.y - oldY) * t;
          if (modeActive(g, 'SHATTER PONG')) shatterPaddle('RIGHT', b.y + g.ballSize / 2);
          bounce(b, g.rightY, -1, 'right');
          b.x = rightPlane - 1;
          b.lastHitter = 'RIGHT';
        }
      }

      if (b.x + g.ballSize < 0) {
        if (g.style === 'SANDBOX') { handleSandboxBallMiss(b, 'LEFT'); continue; }
        if (modeActive(g, 'BOSS BATTLE')) {
          g.bossHeartsL = Math.max(0, g.bossHeartsL - 1);
          loseLife('LEFT', g.bossHeartsL);
          if (g.bossHeartsL <= 0) { point(1); return; }
          respawn(b, 1);
          g.countdown = 60;
        } else if (modeActive(g, 'GUN MODE')) {
          clearGunPowerup('LEFT');
          g.gunHeartsL = Math.max(0, g.gunHeartsL - 1);
          loseLife('LEFT', g.gunHeartsL);
          if (g.gunHeartsL <= 0) { point(1); return; }
          respawn(b, 1);
        } else if (modeActive(g, 'MULTI-BALL')) {
          g.multiLivesL--;
          loseLife('LEFT', g.multiLivesL);

          if (g.multiLivesL <= 0) {
            point(1);
            return;
          }

          g.balls = g.balls.filter(ball => ball !== b);
          // Keep the two-ball baseline alive and restart the extra-ball timer.
          const replacement = createTimedBall(1, rand(-45, 45));
          replacement.extra = false;
          g.balls.push(replacement);
          g.nextMultiSpawnFrame = g.modeElapsedFrames + 30 * FPS;
        } else if (modeActive(g, 'DONT HIT JUICE')) {
          // Missing the left paddle costs one life, but does not end the match.
          g.juiceLivesL--;
          loseLife('LEFT', g.juiceLivesL);

          if (g.juiceLivesL <= 0) {
            point(1);
            return;
          }

          respawn(b, 1);
          g.countdown = 90;
        } else {
          point(1);
          return;
        }

      } else if (b.x > W) {
        if (g.style === 'SANDBOX') { handleSandboxBallMiss(b, 'RIGHT'); continue; }
        if (modeActive(g, 'BOSS BATTLE')) {
          g.bossHeartsR = Math.max(0, g.bossHeartsR - 1);
          loseLife('RIGHT', g.bossHeartsR);
          if (g.bossHeartsR <= 0) { point(-1); return; }
          respawn(b, -1);
          g.countdown = 60;
        } else if (modeActive(g, 'GUN MODE')) {
          clearGunPowerup('RIGHT');
          g.gunHeartsR = Math.max(0, g.gunHeartsR - 1);
          loseLife('RIGHT', g.gunHeartsR);
          if (g.gunHeartsR <= 0) { point(-1); return; }
          respawn(b, -1);
        } else if (modeActive(g, 'MULTI-BALL')) {
          g.multiLivesR--;
          loseLife('RIGHT', g.multiLivesR);

          if (g.multiLivesR <= 0) {
            point(-1);
            return;
          }

          g.balls = g.balls.filter(ball => ball !== b);
          // Keep the two-ball baseline alive and restart the extra-ball timer.
          const replacement = createTimedBall(-1, rand(-45, 45));
          replacement.extra = false;
          g.balls.push(replacement);
          g.nextMultiSpawnFrame = g.modeElapsedFrames + 30 * FPS;
        } else if (modeActive(g, 'DONT HIT JUICE')) {
          // Missing the right paddle costs one life, but does not end the match.
          g.juiceLivesR--;
          loseLife('RIGHT', g.juiceLivesR);

          if (g.juiceLivesR <= 0) {
            point(-1);
            return;
          }

          respawn(b, -1);
          g.countdown = 90;
        } else {
          point(-1);
          return;
        }
      }
    }

    // Resolve collisions after every ball has moved, for every multi-ball mode.
    resolveBallCollisions();
  }

  function resolveBallCollisions() {
    const g = app.game;
    if (!g || g.balls.length < 2) return;
    const diameter = g.ballSize;
    const radius = diameter / 2;

    for (let i = 0; i < g.balls.length; i++) {
      for (let j = i + 1; j < g.balls.length; j++) {
        const a = g.balls[i], b = g.balls[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const distance = Math.hypot(dx, dy);
        if (distance >= diameter) continue;

        const nx = distance > 0.0001 ? dx / distance : 1;
        const ny = distance > 0.0001 ? dy / distance : 0;
        const overlap = diameter - distance;
        a.x -= nx * overlap / 2;
        a.y -= ny * overlap / 2;
        b.x += nx * overlap / 2;
        b.y += ny * overlap / 2;

        // Equal-mass elastic collision: exchange normal velocity components.
        const relativeNormalSpeed = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
        if (relativeNormalSpeed < 0) {
          a.vx += relativeNormalSpeed * nx;
          a.vy += relativeNormalSpeed * ny;
          b.vx -= relativeNormalSpeed * nx;
          b.vy -= relativeNormalSpeed * ny;
        }
      }
    }
  }

  function update() {
    const g = app.game;
    if (!g || g.paused || g.over) return;

    app.hue += .006;
    if(g.bossDeath){
      const death=g.bossDeath;death.age++;
      death.particles.forEach(p=>{p.x+=p.vx;p.y+=p.vy;p.vx*=.985;p.vy=p.vy*.985+.035;p.age++;});
      death.particles=death.particles.filter(p=>p.age<105);
      if(death.age>=150){g.boss=null;g.bossDeath=null;}
    }
    if (g.lifeBreaks?.length) {
      g.lifeBreaks.forEach(effect => { effect.age++; });
      g.lifeBreaks = g.lifeBreaks.filter(effect => effect.age < 30);
    }
    if (g.shatterPieces?.length) {
      g.shatterPieces.forEach(piece => { piece.age++; piece.x = (piece.x || 0) + piece.vx; piece.y += piece.vy; piece.vy += 0.22; });
      g.shatterPieces = g.shatterPieces.filter(piece => piece.age < 45 && piece.y < H + 30);
    }

    if (modeActive(g, 'SPEED BALL')) {
      (g.boosts || []).forEach(zone => { zone.flashFrames = Math.max(0, (zone.flashFrames || 0) - 1); });
    }

    if (modeActive(g, 'INVISIBLE WALL')) {
      (g.walls || []).forEach(wall => {
        wall.y += wall.vy;
        if (wall.y <= wall.minY || wall.y >= wall.maxY) {
          wall.y = clamp(wall.y, wall.minY, wall.maxY);
          wall.vy *= -1;
        }
        if (wall.reveal > 0) wall.reveal--;
      });
    }

    if(g.bossBrokenL>0)g.bossBrokenL--;if(g.bossBrokenR>0)g.bossBrokenR--;
    if (g.countdown > 0) {
      g.countdown--;
    } else {
      g.modeElapsedFrames++;
      if (modeActive(g, 'CIRCULAR MODE')) {
        g.circularRadius = Math.max(178, CIRCLE_R - (g.modeElapsedFrames / FPS) * 0.8);
      }

      // Hidden active-play timers: paused and countdown frames do not count.
      if (!modeActive(g, 'SPEED BALL')) {
        const rampPercent = Math.min(80, Math.floor(g.modeElapsedFrames / (5 * FPS)) * 8);
        const nextMultiplier = 1 + rampPercent / 100;
        if (nextMultiplier > g.speedRampMultiplier) {
          const ratio = nextMultiplier / g.speedRampMultiplier;
          g.balls.forEach(ball => {
            ball.vx *= ratio;
            ball.vy *= ratio;
            ball.speed *= ratio;
          });
          g.speedRampMultiplier = nextMultiplier;
        }
      }

      if (modeActive(g, 'DODGEBALL')) {
        if (g.dodgeCoolL > 0) g.dodgeCoolL--;
        if (g.dodgeCoolR > 0) g.dodgeCoolR--;
      }

      if (modeActive(g, 'MULTI-BALL') && g.modeElapsedFrames >= g.nextMultiSpawnFrame) {
        addTimedMultiBall();
        g.nextMultiSpawnFrame += 15 * FPS;
      }
      if (modeActive(g, 'DODGEBALL') && g.modeElapsedFrames >= g.nextDodgeSpawnFrame) {
        addTimedDodgePair();
        g.nextDodgeSpawnFrame += 15 * FPS;
      }

      // Update the boss before ball/juice collisions so Juice's mirrored
      // position is current for this same simulation frame.
      if (modeActive(g, 'BOSS BATTLE') && !g.bossDefeated) updateBossMode();
      movePaddles();

      if (modeActive(g, 'AIR HOCKEY')) {
        updateAirHockeyPuck();
      } else {
        if (modeActive(g, 'DONT HIT JUICE') && !modeActive(g, 'BOSS BATTLE')) {
          g.juiceY += g.juiceV;
          if (g.juiceY < 70 || g.juiceY > H - 25) g.juiceV *= -1;
        }
        updateBalls();
      }
      // Run Gun Mode projectile collisions after the ball has moved, using both
      // objects' actual previous/current positions rather than predicted velocity.
      if(modeActive(g, 'GUN MODE')) updateGunMode();
    }

    draw();
  }
  function rainbow(offset) {
    return `hsl(${((app.hue * 360 + offset * 360) % 360 + 360) % 360} 100% 60%)`;
  }

  const PADDLE_ART = {
  'Inferno': { colors: ["#ff3b0a","#ffb000","#4a0800"], motif: 'flame' },
  'Frostbite': { colors: ["#c9fbff","#35c8ff","#063a72"], motif: 'crystal' },
  'Thunderstrike': { colors: ["#fff45a","#9a63ff","#21105d"], motif: 'bolt' },
  'Royal Gold': { colors: ["#fff0a3","#bd851d","#422000"], motif: 'chevron' },
  'Liquid Chrome': { colors: ["#f5fbff","#73859b","#172538"], motif: 'chrome' },
  'Obsidian': { colors: ["#a15bff","#171126","#020207"], motif: 'shard' },
  'Holo Shift': { colors: ["#8ffcff","#ff62dc","#542bff"], motif: 'holo' },
  'Neon Circuit': { colors: ["#76ff54","#00b7ff","#061b2a"], motif: 'circuit' },
  'Plasma Core': { colors: ["#ff8cff","#762cff","#170a39"], motif: 'core' },
  'Andromeda': { colors: ["#ff82d5","#7c4cff","#101044"], motif: 'stars' },
  'Supernova': { colors: ["#fff4a0","#ff5b31","#641046"], motif: 'flame' },
  'Black Hole': { colors: ["#a78cff","#24203f","#02030b"], motif: 'void' }
  };
  function drawPaddle(x, y, h, offset, side = offset < .3 ? 'LEFT' : 'RIGHT') {
    const paddle = cosmeticsForSide(side).paddle;
    const theme = paddle && PADDLE_ART[paddle.name];
    ctx.save();
    if (!theme) {
      const base = rainbow(offset);
      ctx.fillStyle = base; ctx.shadowBlur = 16; ctx.shadowColor = base;
      ctx.fillRect(x, y, PW, h);
    } else {
      const left=x-3, width=PW+6, radius=Math.min(6,width/2);
      const grad=ctx.createLinearGradient(left,y,left+width,y+h);
      grad.addColorStop(0,theme.colors[0]);grad.addColorStop(.48,theme.colors[1]);grad.addColorStop(1,theme.colors[2]);
      ctx.shadowBlur=19;ctx.shadowColor=theme.colors[0];ctx.fillStyle=grad;
      ctx.beginPath();ctx.roundRect(left,y,width,h,radius);ctx.fill();ctx.shadowBlur=0;
      ctx.save();ctx.beginPath();ctx.roundRect(left+1,y+1,width-2,Math.max(2,h-2),radius-1);ctx.clip();
      ctx.globalAlpha=.75;ctx.strokeStyle=theme.colors[0];ctx.lineWidth=1.5;
      const cx=x+PW/2;
      if(theme.motif==='bolt'){ctx.beginPath();ctx.moveTo(cx+3,y+4);ctx.lineTo(cx-3,y+h*.36);ctx.lineTo(cx+2,y+h*.42);ctx.lineTo(cx-3,y+h-4);ctx.stroke();}
      else if(theme.motif==='flame'||theme.motif==='crystal'||theme.motif==='shard'){for(let k=0;k<3;k++){ctx.beginPath();ctx.moveTo(cx,y+h-4);ctx.lineTo(cx+(k-1)*4,y+h*.52);ctx.lineTo(cx+(k-1)*2,y+4);ctx.stroke();}}
      else if(theme.motif==='circuit'){for(let k=0;k<3;k++){const yy=y+h*(.2+k*.3);ctx.beginPath();ctx.moveTo(left+2,yy);ctx.lineTo(cx,yy);ctx.lineTo(cx,yy+5);ctx.lineTo(left+width-2,yy+5);ctx.stroke();ctx.beginPath();ctx.arc(left+2,yy,1.5,0,Math.PI*2);ctx.fill();}}
      else if(theme.motif==='stars'||theme.motif==='holo'||theme.motif==='void'){for(let k=0;k<6;k++){const yy=y+8+k*((h-16)/5),xx=cx+Math.sin(k*2.2)*3;ctx.beginPath();ctx.arc(xx,yy,k%2?1:2,0,Math.PI*2);ctx.fillStyle=theme.colors[k%3];ctx.fill();}}
      else if(theme.motif==='chrome'||theme.motif==='chevron'){for(let k=0;k<4;k++){const yy=y+h*(.15+k*.22);ctx.beginPath();ctx.moveTo(left+2,yy);ctx.lineTo(cx,yy+5);ctx.lineTo(left+width-2,yy);ctx.stroke();}}
      else {for(let k=0;k<4;k++){const yy=y+h*(.15+k*.22);ctx.beginPath();ctx.moveTo(left+2,yy);ctx.lineTo(left+width-2,yy);ctx.stroke();}}
      ctx.restore();
      ctx.strokeStyle='rgba(255,255,255,.88)';ctx.lineWidth=1;ctx.beginPath();ctx.roundRect(left+.5,y+.5,width-1,Math.max(2,h-1),radius);ctx.stroke();
      ctx.fillStyle='rgba(255,255,255,.8)';ctx.fillRect(x+PW/2-1,y+3,2,Math.max(3,h-6));
    }
    ctx.restore();
  }
  function drawCountryLandmarkScene(name) {
    const ground = H * .84;
    const glow = (x,y,r,color) => {
      const g = ctx.createRadialGradient(x,y,1,x,y,r);
      g.addColorStop(0,color); g.addColorStop(1,'rgba(0,0,0,0)');
      ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
    };
    const polygon = (points, color) => {
      ctx.fillStyle=color;ctx.beginPath();
      points.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));
      ctx.closePath();ctx.fill();
    };
    const line = (points,color,width=3) => {
      ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap='round';ctx.lineJoin='round';
      ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.stroke();
    };
    ctx.save();
    glow(W*.78,H*.2,Math.min(W,H)*.22,'rgba(255,205,132,.22)');
    ctx.fillStyle='rgba(5,10,24,.28)';ctx.fillRect(0,ground,W,H-ground);
    for(let i=0;i<12;i++){
      const x=i*W/11, bh=H*(.12+((i*17)%13)/100);
      ctx.fillStyle='rgba(8,14,30,.48)';ctx.fillRect(x,ground-bh,W/18,bh);
    }
    if(name==='usa'){
      // Statue of Liberty: crown, torch arm, robe and pedestal.
      const x=W*.5, base=ground*.98, scale=H/500;
      glow(x-W*.02,H*.28,65,'rgba(89,190,255,.22)');
      polygon([[x-48*scale,base],[x+48*scale,base],[x+34*scale,base-72*scale],[x-30*scale,base-72*scale]],'#536a83');
      polygon([[x-28*scale,base-72*scale],[x+27*scale,base-72*scale],[x+17*scale,base-205*scale],[x-15*scale,base-205*scale]],'#8ba9b7');
      polygon([[x-15*scale,base-205*scale],[x+15*scale,base-205*scale],[x+9*scale,base-232*scale],[x-9*scale,base-232*scale]],'#a9c5c9');
      line([[x-5*scale,base-195*scale],[x-52*scale,base-145*scale],[x-83*scale,base-175*scale]],'#9bb8c5',9*scale);
      line([[x+5*scale,base-195*scale],[x+43*scale,base-255*scale],[x+65*scale,base-282*scale]],'#9bb8c5',9*scale);
      glow(x+66*scale,base-292*scale,25*scale,'rgba(255,207,105,.55)');
      ctx.fillStyle='#ffd27d';ctx.beginPath();ctx.arc(x+66*scale,base-292*scale,7*scale,0,Math.PI*2);ctx.fill();
      for(let i=0;i<7;i++){const a=Math.PI+i*Math.PI/6;line([[x+66*scale,base-292*scale],[x+66*scale+Math.cos(a)*16*scale,base-292*scale+Math.sin(a)*16*scale]],'#ffd27d',2*scale);}
      polygon([[x-14*scale,base-234*scale],[x+14*scale,base-234*scale],[x+10*scale,base-250*scale],[x-10*scale,base-250*scale]],'#b7d1d7');
      line([[x-10*scale,base-246*scale],[x-18*scale,base-260*scale],[x-8*scale,base-254*scale],[x,base-268*scale],[x+8*scale,base-254*scale],[x+18*scale,base-260*scale],[x+10*scale,base-246*scale]],'#b7d1d7',3*scale);
      polygon([[x-42*scale,base],[x+42*scale,base],[x+42*scale,base-12*scale],[x-42*scale,base-12*scale]],'#c3d1d5');
    } else if(name==='japan'){
      // Mount Fuji and a lit pagoda in the foreground.
      glow(W*.78,H*.19,75,'rgba(255,164,175,.2)');
      polygon([[W*.08,ground],[W*.28,H*.34],[W*.48,ground]],'#233d5d');
      polygon([[W*.28,H*.34],[W*.36,H*.49],[W*.43,H*.43],[W*.48,ground],[W*.08,ground]],'#304e70');
      polygon([[W*.28,H*.34],[W*.235,H*.43],[W*.28,H*.405],[W*.32,H*.45],[W*.36,H*.49],[W*.34,H*.39]],'#e8f1f5');
      const x=W*.72,y=ground;
      for(let k=0;k<3;k++){const yy=y-k*H*.105,w=W*(.19-k*.035);ctx.fillStyle=k===1?'#a94d4c':'#733c49';ctx.fillRect(x-w/2,yy-H*.085,w,H*.085);polygon([[x-w*.62,yy-H*.085],[x,yy-H*.15],[x+w*.62,yy-H*.085]],'#d9a36f');}
      ctx.fillStyle='#e5c28c';ctx.fillRect(x-W*.025,ground-H*.28,W*.05,H*.28);
      line([[x,ground-H*.42],[x,ground-H*.49]],'#f2d39c',3);
    } else if(name==='brazil'){
      // Christ the Redeemer silhouette on a green mountain ridge.
      polygon([[0,ground],[W*.22,H*.58],[W*.42,H*.74],[W*.62,H*.55],[W*.82,H*.69],[W,ground],[W,H],[0,H]],'#123d3c');
      const x=W*.51,y=H*.43;
      glow(x,y,70,'rgba(255,202,126,.18)');
      ctx.fillStyle='#d6d6c8';ctx.fillRect(x-8,y-5,16,H*.25);
      ctx.beginPath();ctx.arc(x,y-15,10,0,Math.PI*2);ctx.fill();
      line([[x,y+8],[x-W*.17,y-H*.025]],'#e6e1d3',10);
      line([[x,y+8],[x+W*.17,y-H*.025]],'#e6e1d3',10);
      line([[x,y+H*.18],[x-W*.045,y+H*.29]],'#c4c9c4',9);
      line([[x,y+H*.18],[x+W*.045,y+H*.29]],'#c4c9c4',9);
    } else if(name==='mexico'){
      // Chichen Itza's stepped El Castillo pyramid.
      const x=W*.5,base=ground,top=H*.27;
      polygon([[x,top],[x-W*.25,base],[x+W*.25,base]],'#bd9564');
      for(let k=0;k<8;k++){const yy=top+(base-top)*(k/8),half=W*(.018+.22*k/8);line([[x-half,yy],[x+half,yy]],'#e0bd8b',2);}
      ctx.fillStyle='#694c38';ctx.fillRect(x-W*.045,base-H*.25,W*.09,H*.25);
      for(let k=0;k<5;k++){const yy=base-H*(.05+k*.045),half=W*(.035-k*.005);polygon([[x-half,yy],[x+half,yy],[x+half*.72,yy-H*.035],[x-half*.72,yy-H*.035]],'#d8b78a');}
      glow(W*.82,H*.2,65,'rgba(255,190,112,.18)');
    } else if(name==='spain'){
      // Sagrada Familia's distinctive clustered spires.
      const base=ground,x=W*.5;
      ctx.fillStyle='#a88a70';ctx.fillRect(x-W*.24,base-H*.34,W*.48,H*.34);
      for(let i=0;i<6;i++){const sx=x-W*.2+i*W*.08,ht=H*(.38+(i%3)*.08);
        ctx.fillStyle=i%2?'#c5a789':'#92785f';ctx.fillRect(sx-W*.022,base-ht,W*.044,ht);
        polygon([[sx-W*.022,base-ht],[sx,base-ht-H*.09],[sx+W*.022,base-ht]],'#dfc19a');
        ctx.fillStyle='#26334a';ctx.beginPath();ctx.arc(sx,base-H*.16,W*.018,Math.PI,0);ctx.fill();
      }
      for(let i=0;i<5;i++){const sx=x-W*.19+i*W*.095;ctx.fillStyle='#283449';ctx.beginPath();ctx.arc(sx,base-H*.12,W*.018,Math.PI,0);ctx.fill();}
      glow(x,H*.25,75,'rgba(255,183,112,.17)');
    } else if(name==='france'){
      // Eiffel Tower with its four splayed legs and iron cross-bracing.
      const x=W*.5,top=H*.13,base=ground;
      glow(x,H*.27,80,'rgba(255,185,112,.18)');
      line([[x,top],[x-W*.16,base],[x+W*.16,base]],'#b7c5d1',7);
      line([[x-W*.095,H*.55],[x+W*.095,H*.55]],'#d5dce2',6);
      line([[x-W*.135,H*.78],[x+W*.135,H*.78]],'#d5dce2',6);
      line([[x-W*.095,H*.55],[x+W*.095,H*.78],[x-W*.135,H*.78],[x+W*.135,H*.55]],'#7e9aae',3);
      line([[x-W*.16,base],[x+W*.16,base]],'#d5dce2',6);
      line([[x-W*.1,H*.55],[x+W*.1,H*.78],[x-W*.16,base],[x+W*.16,base]],'#8da5b6',2);
      line([[x,top],[x,H*.07]],'#e9d6a7',3);
    } else if(name==='portugal'){
      // Belém Tower beside the Tagus river.
      const x=W*.52,base=ground;
      ctx.fillStyle='rgba(43,116,151,.5)';ctx.fillRect(0,H*.72,W,H*.28);
      ctx.fillStyle='#c8b28f';ctx.fillRect(x-W*.1,base-H*.48,W*.2,H*.48);
      ctx.fillStyle='#e0c9a4';ctx.fillRect(x-W*.14,base-H*.54,W*.28,H*.08);
      ctx.fillRect(x-W*.13,base-H*.67,W*.26,H*.13);
      polygon([[x-W*.15,base-H*.67],[x,base-H*.78],[x+W*.15,base-H*.67]],'#b99b73');
      ctx.fillStyle='#725c4b';ctx.fillRect(x-W*.025,base-H*.17,W*.05,H*.17);
      for(let i=0;i<3;i++){ctx.fillStyle='#5c7180';ctx.fillRect(x-W*.07+i*W*.07,base-H*.42,W*.025,H*.055);}
      line([[0,H*.72],[W,H*.72]],'rgba(173,220,236,.6)',2);
    } else if(name==='vatican city'){
      // St Peter's Basilica: central dome, lantern, facade and colonnade.
      const x=W*.5,base=ground;
      ctx.fillStyle='#b8a58e';ctx.fillRect(x-W*.29,base-H*.3,W*.58,H*.3);
      for(let i=0;i<9;i++){const px=x-W*.26+i*W*.065;ctx.fillStyle='#e0cfb7';ctx.fillRect(px,base-H*.27,W*.022,H*.25);}
      ctx.fillStyle='#d7c4a8';ctx.fillRect(x-W*.34,base-H*.34,W*.68,H*.06);
      ctx.beginPath();ctx.ellipse(x,base-H*.39,W*.14,H*.13,0,Math.PI,0);ctx.fillStyle='#c7b293';ctx.fill();
      ctx.fillRect(x-W*.14,base-H*.4,W*.28,H*.08);
      ctx.fillStyle='#e0cfb7';ctx.fillRect(x-W*.055,base-H*.55,W*.11,H*.16);
      ctx.beginPath();ctx.ellipse(x,base-H*.55,W*.055,H*.09,0,Math.PI,0);ctx.fill();
      ctx.fillRect(x-W*.018,base-H*.67,W*.036,H*.12);
      line([[x,base-H*.72],[x,base-H*.78]],'#f3dfb8',3);
      for(const side of [-1,1]){ctx.fillStyle='#9e8a73';ctx.fillRect(x+side*W*.36-W*.012,base-H*.2,W*.024,H*.2);ctx.beginPath();ctx.ellipse(x+side*W*.36,base-H*.2,W*.035,H*.025,0,Math.PI,0);ctx.fill();}
    } else if(name==='canada'){
      // CN Tower and Toronto skyline.
      const x=W*.52,base=ground;
      for(let i=0;i<10;i++){const bx=i*W/9,bh=H*(.18+(i*19%31)/100);ctx.fillStyle='#203e58';ctx.fillRect(bx,base-bh,W*.07,bh);}
      polygon([[x-W*.018,base],[x+W*.018,base],[x+W*.009,H*.32],[x-W*.009,H*.32]],'#c2d0d8');
      ctx.fillStyle='#e2e9ed';ctx.fillRect(x-W*.065,H*.34,W*.13,H*.035);
      ctx.beginPath();ctx.ellipse(x,H*.34,W*.065,H*.025,0,0,Math.PI*2);ctx.fill();
      ctx.fillRect(x-W*.025,H*.25,W*.05,H*.09);
      polygon([[x-W*.025,H*.25],[x,H*.1],[x+W*.025,H*.25]],'#d8e1e8');
      line([[x,H*.1],[x,H*.035]],'#e8eff2',2);
      glow(x,H*.34,45,'rgba(111,205,255,.2)');
    } else if(name==='england'){
      // Elizabeth Tower (Big Ben) and the Palace of Westminster.
      const x=W*.66,base=ground;
      ctx.fillStyle='#27384a';ctx.fillRect(W*.08,base-H*.34,W*.84,H*.34);
      for(let i=0;i<8;i++){const bx=W*(.1+i*.105);ctx.fillStyle='#9b8b78';ctx.fillRect(bx,base-H*.3,W*.075,H*.3);polygon([[bx-W*.005,base-H*.3],[bx+W*.0375,base-H*.38],[bx+W*.08,base-H*.3]],'#c5b092');}
      ctx.fillStyle='#c8b99f';ctx.fillRect(x-W*.065,base-H*.72,W*.13,H*.72);
      ctx.fillStyle='#e0d1b5';ctx.fillRect(x-W*.08,base-H*.76,W*.16,H*.05);
      polygon([[x-W*.07,base-H*.76],[x,base-H*.9],[x+W*.07,base-H*.76]],'#8e806d');
      ctx.fillStyle='#e8d8b9';ctx.beginPath();ctx.arc(x,base-H*.63,W*.045,0,Math.PI*2);ctx.fill();
      ctx.strokeStyle='#42546a';ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,base-H*.63,W*.037,0,Math.PI*2);ctx.stroke();
      line([[x,base-H*.63],[x,base-H*.685]],'#42546a',2);
      line([[x,base-H*.63],[x+W*.022,base-H*.61]],'#42546a',2);
      line([[x,base-H*.9],[x,base-H*.95]],'#d9c9aa',3);
      glow(x,H*.2,55,'rgba(255,194,125,.15)');
    }
    ctx.restore();
  }

  const COUNTRY_BACKGROUND_PHOTOS = {
    india: 'https://commons.wikimedia.org/wiki/Special:FilePath/The_Taj_Mahal,_India.jpg?width=1920',
    uae: 'https://commons.wikimedia.org/wiki/Special:FilePath/Burj_Khalifa_Dubai_UAE_(14323281776).jpg?width=1920',
    usa: 'https://upload.wikimedia.org/wikipedia/commons/e/e5/Statue_of_Liberty_from_front.jpg',
    japan: 'https://commons.wikimedia.org/wiki/Special:FilePath/Mount_Fuji_from_Lake_Kawaguchi_s2.jpg?width=2400',
    brazil: 'https://upload.wikimedia.org/wikipedia/commons/5/51/Christ_the_redeemer.jpg',
    mexico: 'https://upload.wikimedia.org/wikipedia/commons/1/11/Chichen_%C4%B0tza_piramidi_2014-06-12_22-19.jpg',
    spain: 'https://cdn.futura-sciences.com/sources/images/Sagrada-Familia-Barcelone.jpg',
    france: 'https://commons.wikimedia.org/wiki/Special:FilePath/Eiffel_tower_paris_france.jpg?width=2400',
    portugal: 'https://commons.wikimedia.org/wiki/Special:FilePath/Bel%C3%A9m_Tower_in_Lisbon.jpg?width=2400',
    'vatican city': 'https://commons.wikimedia.org/wiki/Special:FilePath/St._Peter%27s_Basilica,_Vatican_City.jpg?width=2400',
    canada: 'https://royalstockphoto.s3.amazonaws.com/wp-content/uploads/2018/04/28205944/x148x-Blue-Sky-Toronto-Canada-CN-Tower-.jpg',
    england: 'https://www.worldatlas.com/r/w1200/upload/41/d7/49/shutterstock-423423523.jpg'
  };
  const countryBackgroundImageCache = {};
  function getCountryBackgroundImage(name) {
    const url = COUNTRY_BACKGROUND_PHOTOS[name];
    if (!url) return null;
    if (!countryBackgroundImageCache[name]) {
      const image = new Image();
      image.onload = () => {
        countryBackgroundImageCache[name] = image;
        // Repaint the canvas immediately when the image becomes available.
        if (typeof draw === 'function') draw();
        else if (typeof render === 'function') render();
        else if (typeof drawGame === 'function') drawGame();
      };
      image.onerror = () => {
        countryBackgroundImageCache[name] = false;
        console.warn('Country background image failed to load:', name, url);
      };
      countryBackgroundImageCache[name] = image;
      image.src = url;
    }
    const image = countryBackgroundImageCache[name];
    return image && image.complete && image.naturalWidth > 0 ? image : null;
  }

  function drawEquippedBackground() {
    const background = localEquippedCosmetics().background;
    if (!background) return;
    // Normalize names coming from older inventory records too (e.g. "Brazil 🇧🇷").
    const rawName = String(background.name || '').toLowerCase().trim();
    const name = rawName.replace(/[^a-z ]/g, '').replace(/\s+/g, ' ').trim();
    const t = app.hue || 0;

    // Country collections use full-resolution landmark photography.
    // Cover-crop to the game viewport and add a light darkening layer for gameplay contrast.
    const countryPhoto = getCountryBackgroundImage(name);
    if (COUNTRY_BACKGROUND_PHOTOS[name]) {
      if (countryPhoto) {
        const scale = Math.max(W / countryPhoto.naturalWidth, H / countryPhoto.naturalHeight);
        const dw = countryPhoto.naturalWidth * scale;
        const dh = countryPhoto.naturalHeight * scale;
        ctx.drawImage(countryPhoto, (W - dw) / 2, (H - dh) / 2, dw, dh);
        ctx.fillStyle = 'rgba(3,7,18,.34)';
        ctx.fillRect(0, 0, W, H);
      } else {
        const fallback = ctx.createLinearGradient(0, 0, W, H);
        fallback.addColorStop(0, '#101b32');
        fallback.addColorStop(1, '#26334b');
        ctx.fillStyle = fallback;
        ctx.fillRect(0, 0, W, H);
      }
      return;
    }

    const gradient = ctx.createLinearGradient(0, 0, W, H);
    const palettes = {
      galaxy:['#080b2d','#25104b','#08091b'], volcano:['#170b12','#512016','#100b12'],
      'cyber city':['#07152d','#14265a','#090b20'], ocean:['#062b50','#087c9a','#03172e'],
      'enchanted forest':['#061c1a','#124b35','#071322'], sunset:['#35134f','#bd4e62','#f49a50'],
      desert:['#4a241d','#bd6d35','#f0b75e'], downtown:['#101c35','#263c58','#090f20'],
      india:['#381b39','#b95b38','#e5a65b'], uae:['#0a1835','#174d73','#090e25'],
      usa:['#071a35','#28577b','#d18a58'], japan:['#172747','#7d526d','#e6a78e'],
      brazil:['#063c37','#087b62','#e4b65f'], mexico:['#172e35','#6e563c','#d9a65e'],
      spain:['#301b32','#a64c48','#e5a56d'], france:['#17294a','#596b8b','#e5b17b'],
      portugal:['#0d354b','#287c9b','#e2b77d'], 'vatican city':['#242b43','#8b806f','#d6bd91'],
      canada:['#102943','#38617b','#c58c7b'], england:['#17243b','#526176','#c4a889']
    };
    const colors = palettes[name] || ['#10152b','#26345a','#080d1b'];
    colors.forEach((color,i)=>gradient.addColorStop(i/2,color));
    ctx.fillStyle=gradient; ctx.fillRect(0,0,W,H);
    ctx.save();
    if(name==='galaxy'){
      for(let i=0;i<95;i++){const x=(i*137.5)%W,y=(i*73.7)%H,r=1+(i%3)*.55;ctx.globalAlpha=.35+((Math.sin(t*.05+i)*.5+.5)*.55);ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();}
      ctx.globalAlpha=.22;ctx.fillStyle='#a65cff';ctx.shadowBlur=35;ctx.shadowColor='#a65cff';ctx.beginPath();ctx.ellipse(W*.52,H*.42,W*.34,35,-.25,0,Math.PI*2);ctx.fill();
    } else if(name==='volcano'){
      // Layered volcanic caldera, molten channels, and drifting embers.
      const haze=ctx.createRadialGradient(W*.48,H*.55,8,W*.48,H*.55,H*.72);
      haze.addColorStop(0,'rgba(255,76,20,.20)');haze.addColorStop(.48,'rgba(128,28,18,.10)');haze.addColorStop(1,'rgba(0,0,0,0)');
      ctx.fillStyle=haze;ctx.fillRect(0,0,W,H);
      ctx.fillStyle='#170f17';ctx.beginPath();ctx.moveTo(0,H*.66);ctx.lineTo(W*.13,H*.42);ctx.lineTo(W*.25,H*.55);ctx.lineTo(W*.43,H*.31);ctx.lineTo(W*.58,H*.57);ctx.lineTo(W*.76,H*.34);ctx.lineTo(W,H*.65);ctx.lineTo(W,H);ctx.lineTo(0,H);ctx.fill();
      ctx.fillStyle='#24151a';ctx.beginPath();ctx.moveTo(-W*.04,H*.88);ctx.lineTo(W*.28,H*.23);ctx.lineTo(W*.36,H*.34);ctx.lineTo(W*.46,H*.49);ctx.lineTo(W*.59,H*.21);ctx.lineTo(W*.67,H*.32);ctx.lineTo(W*1.04,H*.9);ctx.lineTo(W,H);ctx.lineTo(0,H);ctx.fill();
      ctx.fillStyle='rgba(8,7,13,.48)';ctx.beginPath();ctx.moveTo(W*.28,H*.23);ctx.lineTo(W*.36,H*.34);ctx.lineTo(W*.46,H*.49);ctx.lineTo(W*.35,H*.68);ctx.lineTo(W*.18,H*.83);ctx.closePath();ctx.fill();
      ctx.beginPath();ctx.moveTo(W*.59,H*.21);ctx.lineTo(W*.67,H*.32);ctx.lineTo(W*.88,H*.72);ctx.lineTo(W*.64,H*.62);ctx.lineTo(W*.52,H*.48);ctx.closePath();ctx.fill();
      ctx.save();ctx.lineCap='round';ctx.lineJoin='round';ctx.shadowBlur=26;ctx.shadowColor='#ff4a12';ctx.strokeStyle='#ff6a24';ctx.lineWidth=5;
      ctx.beginPath();ctx.moveTo(W*.28,H*.23);ctx.lineTo(W*.34,H*.28);ctx.lineTo(W*.39,H*.34);ctx.lineTo(W*.43,H*.42);ctx.lineTo(W*.46,H*.49);ctx.stroke();
      ctx.shadowBlur=18;ctx.strokeStyle='rgba(255,174,65,.9)';ctx.lineWidth=1.8;ctx.stroke();
      const lava=ctx.createLinearGradient(W*.42,H*.34,W*.5,H*.88);lava.addColorStop(0,'#ffb347');lava.addColorStop(.35,'#ff5a1f');lava.addColorStop(1,'rgba(190,35,12,0)');
      ctx.shadowBlur=22;ctx.shadowColor='#ff3c0a';ctx.strokeStyle=lava;ctx.lineWidth=7;
      ctx.beginPath();ctx.moveTo(W*.43,H*.43);ctx.bezierCurveTo(W*.46,H*.55,W*.39,H*.65,W*.44,H*.83);ctx.stroke();
      ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(W*.61,H*.31);ctx.bezierCurveTo(W*.57,H*.43,W*.65,H*.57,W*.62,H*.73);ctx.stroke();
      ctx.lineWidth=2.5;ctx.beginPath();ctx.moveTo(W*.31,H*.48);ctx.bezierCurveTo(W*.28,H*.59,W*.33,H*.68,W*.29,H*.76);ctx.stroke();
      ctx.shadowBlur=12;ctx.strokeStyle='rgba(255,91,25,.75)';ctx.lineWidth=2;
      [[.08,.86,.17,.79,.23,.82],[.73,.79,.79,.72,.84,.78],[.47,.91,.51,.83,.55,.88]].forEach(p=>{ctx.beginPath();ctx.moveTo(W*p[0],H*p[1]);ctx.lineTo(W*p[2],H*p[3]);ctx.lineTo(W*p[4],H*p[5]);ctx.stroke();});
      ctx.restore();
      const horizon=ctx.createRadialGradient(W*.5,H*.83,2,W*.5,H*.83,H*.42);horizon.addColorStop(0,'rgba(255,75,18,.20)');horizon.addColorStop(1,'rgba(255,60,10,0)');
      ctx.fillStyle=horizon;ctx.fillRect(0,H*.45,W,H*.55);
      for(let i=0;i<58;i++){
        const seed=i*127.1+19.7,phase=(t*1.9+i*.173)%1;
        const x=((Math.sin(seed)*.5+.5)*W+Math.sin(t*2.4+i)*9+W)%W;
        const y=H*(.98-phase*.92),r=i%9===0?2.4:.8+(i%3)*.45;
        ctx.globalAlpha=.18+(i%5)*.09+(i%9===0?.25:0);
        ctx.fillStyle=i%4===0?'#ffd08a':(i%3===0?'#ff4a18':'#ff8a32');
        ctx.shadowBlur=i%9===0?13:5;ctx.shadowColor='#ff5a18';
        ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
      }
      ctx.globalAlpha=1;ctx.shadowBlur=0;
    } else if(name==='cyber city'||name==='downtown'||name==='uae'){
      const base=H*.82;for(let i=0;i<18;i++){const x=i*W/17-8,bh=(.18+((i*37)%43)/100)*H;ctx.fillStyle=name==='uae'?'#102c4c':'#101a35';ctx.fillRect(x,base-bh,W/20,bh);for(let y=base-bh+10;y<base-8;y+=15)for(let xx=x+7;xx<x+W/20-4;xx+=12){ctx.fillStyle=(i+y+xx)%3?'#53eaff':'#ff4fd8';ctx.globalAlpha=.65;ctx.fillRect(xx,y,3,5);}}
      if(name==='uae'){ctx.strokeStyle='#b7eaff';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(W*.5,base);ctx.lineTo(W*.56,H*.04);ctx.lineTo(W*.6,base);ctx.stroke();}
      ctx.globalAlpha=.25;ctx.strokeStyle='#41eaff';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,H*.82);ctx.lineTo(W,H*.82);ctx.stroke();
    } else if(name==='ocean'){
      for(let row=0;row<7;row++){ctx.beginPath();for(let x=0;x<=W;x+=8){const y=H*(.48+row*.075)+Math.sin(x*.025+t*.035+row)*7; if(x===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);}ctx.strokeStyle=row%2?'#29d9ef':'#8cecff';ctx.globalAlpha=.2+row*.045;ctx.lineWidth=2;ctx.stroke();}
    } else if(name==='enchanted forest'){
      for(let i=0;i<13;i++){const x=i*W/12;const h=H*(.28+(i%4)*.08);ctx.fillStyle='#071b19';ctx.fillRect(x-5,H*.8-h*.25,10,h*.25);ctx.fillStyle=i%2?'#0d513c':'#126047';ctx.beginPath();ctx.moveTo(x,H*.8-h);ctx.lineTo(x-h*.42,H*.8);ctx.lineTo(x+h*.42,H*.8);ctx.closePath();ctx.fill();ctx.globalAlpha=.6;ctx.fillStyle='#8affb9';ctx.shadowBlur=12;ctx.shadowColor='#4dffad';ctx.beginPath();ctx.arc(x+Math.sin(t*.03+i)*5,H*.8-h*.45,2.5,0,Math.PI*2);ctx.fill();}
    } else if(name==='sunset'){
      const sun=ctx.createRadialGradient(W*.5,H*.43,4,W*.5,H*.43,H*.25);sun.addColorStop(0,'#fff1b0');sun.addColorStop(1,'#ff8b5a00');ctx.fillStyle=sun;ctx.beginPath();ctx.arc(W*.5,H*.43,H*.25,0,Math.PI*2);ctx.fill();
    } else if(name==='desert'||name==='india'){
      ctx.fillStyle=name==='india'?'#43202c':'#9b4d2d';ctx.beginPath();ctx.moveTo(0,H*.76);ctx.quadraticCurveTo(W*.25,H*.56,W*.52,H*.76);ctx.quadraticCurveTo(W*.78,H*.94,W,H*.68);ctx.lineTo(W,H);ctx.lineTo(0,H);ctx.fill();
      if(name==='india'){ctx.fillStyle='#f0d8bd';ctx.fillRect(W*.39,H*.48,W*.22,H*.2);ctx.fillRect(W*.46,H*.38,W*.08,H*.1);ctx.beginPath();ctx.arc(W*.5,H*.38,W*.04,Math.PI,0);ctx.fill();ctx.fillRect(W*.35,H*.56,W*.04,H*.12);ctx.fillRect(W*.61,H*.56,W*.04,H*.12);}
      else {ctx.fillStyle='#ffd28a';ctx.beginPath();ctx.arc(W*.78,H*.22,25,0,Math.PI*2);ctx.fill();}
    } else if(name==='aurora borealis'){
      // Layered aurora curtains: softly moving ribbons, stars, and drifting snow.
      for(let i=0;i<5;i++){
        const x0=W*(.08+i*.19),phase=t*.16+i*1.7;
        const ribbon=ctx.createLinearGradient(0,H*(.08+i*.035),0,H*.72);
        ribbon.addColorStop(0,'rgba(70,255,185,0)');
        ribbon.addColorStop(.35,i%2?'rgba(50,235,205,.10)':'rgba(100,255,170,.17)');
        ribbon.addColorStop(.72,'rgba(70,160,255,.08)');
        ribbon.addColorStop(1,'rgba(70,255,185,0)');
        ctx.save();ctx.globalAlpha=.65;ctx.fillStyle=ribbon;ctx.shadowBlur=24;ctx.shadowColor='#49ffc8';
        ctx.beginPath();ctx.moveTo(x0-W*.12,0);
        for(let y=0;y<=H*.78;y+=12){const x=x0+Math.sin(y*.012+phase)*W*.045+Math.sin(y*.025-phase)*W*.018;ctx.lineTo(x,y);}
        for(let y=H*.78;y>=0;y-=12){const x=x0+W*.075+Math.sin(y*.012+phase+1.4)*W*.045;ctx.lineTo(x,y);}
        ctx.closePath();ctx.fill();ctx.restore();
      }
      for(let i=0;i<62;i++){const x=(i*137.3)%W,y=(i*71.9)%H*.65;ctx.globalAlpha=.35+.4*(.5+.5*Math.sin(t*.035+i));ctx.fillStyle='#e5fff8';ctx.fillRect(x,y,1.3,1.3);}
      for(let i=0;i<24;i++){const x=(i*83.7+Math.sin(t*.22+i)*9)%W,y=(i*47.1+t*9)%H;ctx.globalAlpha=.28;ctx.fillStyle='#c9f8ff';ctx.beginPath();ctx.arc(x,y,1.2,0,Math.PI*2);ctx.fill();}
    } else if(name==='black hole'){
      // Deep-space starfield with a luminous, tilted accretion ring.
      for(let i=0;i<100;i++){const x=(i*157.7)%W,y=(i*83.3)%H;ctx.globalAlpha=.3+.55*(.5+.5*Math.sin(t*.04+i*2));ctx.fillStyle=i%8===0?'#9ddcff':'#fff';ctx.beginPath();ctx.arc(x,y,i%9===0?1.7:0.8,0,Math.PI*2);ctx.fill();}
      const cx=W*.52,cy=H*.46;
      ctx.save();ctx.translate(cx,cy);ctx.rotate(-.16);
      const disk=ctx.createRadialGradient(0,0,Math.min(W,H)*.07,0,0,Math.min(W,H)*.34);
      disk.addColorStop(0,'rgba(0,0,0,1)');disk.addColorStop(.35,'rgba(3,5,18,.98)');disk.addColorStop(.48,'rgba(255,105,35,.05)');disk.addColorStop(.62,'rgba(255,157,65,.72)');disk.addColorStop(.76,'rgba(104,181,255,.35)');disk.addColorStop(1,'rgba(70,120,255,0)');
      ctx.scale(1,.38);ctx.globalAlpha=.95;ctx.fillStyle=disk;ctx.shadowBlur=28;ctx.shadowColor='#ff8b45';ctx.beginPath();ctx.arc(0,0,Math.min(W,H)*.34,0,Math.PI*2);ctx.fill();
      ctx.globalCompositeOperation='destination-out';ctx.fillStyle='#000';ctx.beginPath();ctx.arc(0,0,Math.min(W,H)*.105,0,Math.PI*2);ctx.fill();ctx.globalCompositeOperation='source-over';
      ctx.restore();
      const hole=ctx.createRadialGradient(cx,cy,2,cx,cy,Math.min(W,H)*.16);hole.addColorStop(0,'#000');hole.addColorStop(.72,'rgba(0,0,0,.98)');hole.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=hole;ctx.beginPath();ctx.arc(cx,cy,Math.min(W,H)*.16,0,Math.PI*2);ctx.fill();
      for(let i=0;i<22;i++){const a=t*.12+i*.29,r=Math.min(W,H)*(.2+(i%6)*.035),x=cx+Math.cos(a)*r,y=cy+Math.sin(a)*r*.35;ctx.globalAlpha=.35;ctx.fillStyle=i%2?'#ffc078':'#83d9ff';ctx.beginPath();ctx.arc(x,y,1.2,0,Math.PI*2);ctx.fill();}
    } else if(name==='neon metropolis'){
      // Layered skyline, illuminated windows, animated signs, and fine rain.
      const base=H*.9;
      for(let layer=0;layer<3;layer++){const count=layer===0?15:22;for(let i=0;i<count;i++){const x=i*W/(count-1)-W*.025+(layer*13),bw=W/(count+4),bh=H*(.22+((i*29+layer*17)%47)/100);ctx.fillStyle=['#080d1d','#10152c','#17172e'][layer];ctx.fillRect(x,base-bh,bw,bh);for(let wy=base-bh+9;wy<base-5;wy+=12)for(let wx=x+5;wx<x+bw-3;wx+=9){ctx.globalAlpha=.35+.45*(.5+.5*Math.sin(t*.05+i*3+wy));ctx.fillStyle=(i+Math.floor(wy))%3?'#41eaff':'#ff4fd8';ctx.fillRect(wx,wy,3,5);}}}
      for(let i=0;i<8;i++){const x=(i*113+t*7)%W,y=(i*61+H*.12)%H;ctx.globalAlpha=.65;ctx.strokeStyle=i%2?'#41eaff':'#ff4fd8';ctx.shadowBlur=10;ctx.shadowColor=ctx.strokeStyle;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-3,y+10);ctx.stroke();}
      ctx.globalAlpha=.2;ctx.strokeStyle='#42e8f5';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,base);ctx.lineTo(W,base);ctx.stroke();
    } else if(name==='celestial realm'){
      // Layered nebula clouds, distant stars, and slowly drifting luminous dust.
      for(let layer=0;layer<4;layer++){const cx=W*(.2+layer*.22)+Math.sin(t*.025+layer)*W*.035,cy=H*(.28+(layer%2)*.3),r=H*(.22+layer*.035);const cloud=ctx.createRadialGradient(cx,cy,2,cx,cy,r);cloud.addColorStop(0,['rgba(255,112,206,.25)','rgba(104,145,255,.25)','rgba(112,255,224,.18)','rgba(181,110,255,.2)'][layer]);cloud.addColorStop(1,'rgba(30,20,70,0)');ctx.fillStyle=cloud;ctx.fillRect(cx-r,cy-r,r*2,r*2);}
      for(let i=0;i<125;i++){const x=(i*113.7+Math.sin(t*.025+i)*5)%W,y=(i*59.3+Math.cos(t*.02+i)*4)%H;ctx.globalAlpha=.25+.65*(.5+.5*Math.sin(t*.045+i*1.9));ctx.fillStyle=i%7===0?'#ffdbff':'#e7edff';ctx.beginPath();ctx.arc(x,y,i%13===0?1.8:.75,0,Math.PI*2);ctx.fill();}
      for(let i=0;i<18;i++){const x=(i*91+t*2.8)%W,y=(i*43+Math.sin(t*.06+i)*18)%H;ctx.globalAlpha=.38;ctx.fillStyle='#b9a7ff';ctx.shadowBlur=8;ctx.shadowColor='#b9a7ff';ctx.beginPath();ctx.arc(x,y,1.5,0,Math.PI*2);ctx.fill();}
    } else if(name==="dragon's lair"){
      // Vast volcanic cavern with molten seams, drifting smoke, and ember sparks.
      const cavern=ctx.createLinearGradient(0,0,0,H);cavern.addColorStop(0,'#080b13');cavern.addColorStop(.58,'#24131b');cavern.addColorStop(1,'#100b10');ctx.fillStyle=cavern;ctx.fillRect(0,0,W,H);
      ctx.fillStyle='#090a12';ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(W*.18,H*.08);ctx.lineTo(W*.31,H*.28);ctx.lineTo(W*.47,H*.12);ctx.lineTo(W*.63,H*.25);ctx.lineTo(W*.82,H*.06);ctx.lineTo(W,0);ctx.lineTo(W,H*.22);ctx.lineTo(W*.78,H*.17);ctx.lineTo(W*.62,H*.38);ctx.lineTo(W*.42,H*.23);ctx.lineTo(W*.23,H*.4);ctx.lineTo(0,H*.22);ctx.fill();
      ctx.fillStyle='#171019';ctx.beginPath();ctx.moveTo(0,H*.72);ctx.lineTo(W*.2,H*.55);ctx.lineTo(W*.37,H*.72);ctx.lineTo(W*.57,H*.53);ctx.lineTo(W*.8,H*.69);ctx.lineTo(W,H*.55);ctx.lineTo(W,H);ctx.lineTo(0,H);ctx.fill();
      ctx.save();ctx.lineCap='round';ctx.shadowBlur=17;ctx.shadowColor='#ff5a1c';ctx.strokeStyle='#ff672b';ctx.lineWidth=4;
      for(let i=0;i<5;i++){const x=W*(.12+i*.18),phase=t*.12+i;ctx.beginPath();ctx.moveTo(x,H*.72);ctx.bezierCurveTo(x+Math.sin(phase)*W*.04,H*.8,x-W*.025,H*.91,x+Math.sin(phase+1)*W*.025,H);ctx.stroke();}
      ctx.restore();
      for(let i=0;i<42;i++){const x=(i*79.3+Math.sin(t*.18+i)*12)%W,y=(H-(t*17+i*37)%H);ctx.globalAlpha=.25+(i%4)*.12;ctx.fillStyle=i%3?'#ff8a36':'#ffd18a';ctx.shadowBlur=8;ctx.shadowColor='#ff4b19';ctx.beginPath();ctx.arc(x,y,i%8===0?2:1,0,Math.PI*2);ctx.fill();}
      for(let i=0;i<8;i++){const x=(i*127+t*3)%W,y=H*(.2+(i%4)*.13)+Math.sin(t*.035+i)*8;ctx.globalAlpha=.07;ctx.fillStyle='#c6c1c7';ctx.beginPath();ctx.ellipse(x,y,20,7,.2,0,Math.PI*2);ctx.fill();}
    } else if(['usa','japan','brazil','mexico','spain','france','portugal','vatican city','canada','england'].includes(name)){
      // Do not fall back to the old low-detail landmark drawings. If a photo
      // fails to load, keep the clean dark gradient rather than showing a sketch.
    }
    ctx.restore();
  }

  function drawFlappyWings(x, y, h, side, flapAmount, offset) {
    const amount = clamp(flapAmount || 0, 0, 1);
    const spread = 9 + amount * 19;
    const lift = amount * 13;
    const rootY = y + h * .5;
    const direction = side === 'left' ? -1 : 1;
    const rootX = side === 'left' ? x : x + PW;
    const tint = rainbow(offset);
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.shadowBlur = 9;
    ctx.shadowColor = tint;
    for (let i = 0; i < 5; i++) {
      const t = i / 4;
      const startY = rootY - h * .29 + t * h * .58;
      const endX = rootX + direction * (spread * (1 - t * .28));
      const endY = startY - lift * .55 + (t - .5) * 17 - 3;
      ctx.beginPath();
      ctx.moveTo(rootX, rootY + (startY - rootY) * .45);
      ctx.quadraticCurveTo(rootX + direction * spread * .55, startY - 5 - lift * .35, endX, endY);
      ctx.strokeStyle = i % 2 ? 'rgba(225,250,255,.88)' : tint;
      ctx.lineWidth = 3.2 - t * 1.1;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(rootX + direction * 2, rootY + (startY - rootY) * .35);
      ctx.quadraticCurveTo(rootX + direction * spread * .45, startY + 5, endX, endY + 3);
      ctx.strokeStyle = 'rgba(255,255,255,.38)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(rootX, rootY - h * .34);
    ctx.quadraticCurveTo(rootX + direction * (spread + 5), rootY - lift - 5, rootX + direction * (spread + 2), rootY + h * .22 - lift * .35);
    ctx.strokeStyle = 'rgba(255,255,255,.9)';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.restore();
  }

  function heartPath() {
    ctx.beginPath();
    ctx.moveTo(0, 8);
    ctx.bezierCurveTo(-17, -2, -10, -13, -3, -8);
    ctx.bezierCurveTo(0, -6, 0, -3, 0, -3);
    ctx.bezierCurveTo(0, -3, 0, -6, 3, -8);
    ctx.bezierCurveTo(10, -13, 17, -2, 0, 8);
    ctx.closePath();
  }

  function drawHeart(cx, cy, active = true) {
    ctx.save();
    ctx.translate(cx, cy);
    heartPath();
    ctx.lineWidth = active ? 1.8 : 2;
    if (active) {
      ctx.fillStyle = '#ff1e38';
      ctx.strokeStyle = '#ff7585';
      ctx.shadowBlur = 12;
      ctx.shadowColor = '#ff1e38';
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.setLineDash([2.5, 3.5]);
      ctx.strokeStyle = 'rgba(255,115,135,.72)';
      ctx.fillStyle = 'rgba(255,30,56,.035)';
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawLifePair(centerX, y, lives) {
    drawHeart(centerX - 17, y, lives >= 1);
    drawHeart(centerX + 17, y, lives >= 2);
  }

  function drawLifeBreaks() {
    const effects = app.game?.lifeBreaks || [];
    effects.forEach(effect => {
      const progress = effect.age / 30;
      const alpha = Math.max(0, 1 - progress);
      ctx.save();
      ctx.translate(effect.x, effect.y);
      ctx.globalAlpha = alpha;
      // A quick fracture line flashes through the heart before its fragments scatter.
      ctx.strokeStyle = '#fff0f2';
      ctx.lineWidth = 2.4 * (1 - progress);
      ctx.shadowBlur = 10;
      ctx.shadowColor = '#ff334f';
      ctx.beginPath();
      ctx.moveTo(-2, -9);
      ctx.lineTo(3, -3);
      ctx.lineTo(-3, 2);
      ctx.lineTo(2, 8);
      ctx.stroke();

      for (let i = 0; i < 7; i++) {
        const angle = effect.seed + i * Math.PI * 2 / 7;
        const distance = 5 + progress * (19 + (i % 3) * 4);
        const px = Math.cos(angle) * distance;
        const py = Math.sin(angle) * distance + progress * progress * 10;
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(angle + progress * 2);
        ctx.fillStyle = i % 2 ? '#ff6b80' : '#ffd5dc';
        ctx.beginPath();
        ctx.moveTo(0, -3.5);
        ctx.lineTo(2.5, 2.5);
        ctx.lineTo(-2.5, 2.5);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    });
  }


  function drawAirHockeyTable(){
    const g=app.game,mid=W/2,top=H/2-82,bottom=H/2+82;
    ctx.save();ctx.fillStyle='#c8e4ec';ctx.fillRect(0,0,W,H);
    ctx.strokeStyle='rgba(25,80,103,.55)';ctx.lineWidth=4;ctx.strokeRect(3,3,W-6,H-6);
    ctx.beginPath();ctx.moveTo(mid,0);ctx.lineTo(mid,H);ctx.stroke();
    ctx.beginPath();ctx.arc(mid,H/2,72,0,Math.PI*2);ctx.stroke();
    ctx.fillStyle='#173d50';ctx.fillRect(0,top,25,bottom-top);ctx.fillRect(W-25,top,25,bottom-top);
    ctx.strokeStyle='#f7ffff';ctx.lineWidth=3;ctx.strokeRect(0,top,25,bottom-top);ctx.strokeRect(W-25,top,25,bottom-top);
    for(const side of ['left','right']){const q=g.strikers[side];ctx.shadowBlur=13;ctx.shadowColor=side==='left'?'#00a9e8':'#e23a9a';ctx.fillStyle=side==='left'?'#078ac5':'#d52b88';ctx.beginPath();ctx.arc(q.x,q.y,27,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;ctx.strokeStyle='#fff';ctx.lineWidth=3;ctx.stroke();}
    const p=g.balls[0];if(p){ctx.shadowBlur=9;ctx.shadowColor='#263640';ctx.fillStyle='#18232a';ctx.beginPath();ctx.arc(p.x,p.y,12,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;ctx.strokeStyle='#758891';ctx.lineWidth=2;ctx.stroke();}
    ctx.fillStyle='#15394a';ctx.textAlign='center';ctx.font='bold 17px Arial';ctx.fillText('GOALS',W/4,28);ctx.fillText('GOALS',W*3/4,28);
    ctx.font='bold 28px Arial';ctx.fillText(g.airGoalsL||0,W/4,59);ctx.fillText(g.airGoalsR||0,W*3/4,59);
    if(g.countdown>0){ctx.fillStyle='#15394a';ctx.font='bold 42px Arial';ctx.fillText(Math.ceil(g.countdown/FPS),mid,H/2+15);}ctx.restore();
  }
  function drawCircularMode() {
    const g = app.game, cx = CIRCLE_CX, cy = CIRCLE_CY, r = g.circularRadius || CIRCLE_R;
    ctx.save();

    // The arena interior intentionally has no fill: the equipped background
    // remains visible through the entire circular playing field.
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(177,205,255,.82)';
    ctx.shadowBlur = 12;
    ctx.shadowColor = 'rgba(110,170,255,.38)';
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Top and bottom field edges are true horizontal tangents to the circle.
    ctx.beginPath(); ctx.moveTo(0, 2); ctx.lineTo(W, 2);
    ctx.moveTo(0, H - 2); ctx.lineTo(W, H - 2);
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(210,225,255,.30)';
    ctx.stroke();

    // A readable but unobtrusive center guide, without hiding the background.
    ctx.beginPath(); ctx.moveTo(cx, cy - r); ctx.lineTo(cx, cy + r);
    ctx.setLineDash([10, 10]);
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(225,232,255,.58)';
    ctx.stroke();
    ctx.setLineDash([]);

    const drawCurvedPaddle = (angle, offset, side) => {
      const half = CIRCULAR_PADDLE_HALF_ANGLE;
      const outer = r + CIRCULAR_PADDLE_THICKNESS / 2;
      const inner = r - CIRCULAR_PADDLE_THICKNESS / 2;
      const paddle = cosmeticsForSide(side).paddle;
      const theme = paddle && PADDLE_ART[paddle.name];

      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, outer, angle - half, angle + half);
      ctx.arc(cx, cy, inner, angle + half, angle - half, true);
      ctx.closePath();

      if (!theme) {
        ctx.fillStyle = rainbow(offset);
        ctx.shadowBlur = 18;
        ctx.shadowColor = ctx.fillStyle;
        ctx.fill();
      } else {
        // Clip the same collection artwork to the curved paddle's annular shape.
        ctx.save();
        ctx.clip();
        const grad = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
        grad.addColorStop(0, theme.colors[0]);
        grad.addColorStop(.5, theme.colors[1]);
        grad.addColorStop(1, theme.colors[2]);
        ctx.fillStyle = grad;
        ctx.shadowBlur = 18;
        ctx.shadowColor = theme.colors[0];
        ctx.fillRect(cx - r - 4, cy - r - 4, r * 2 + 8, r * 2 + 8);
        ctx.shadowBlur = 0;

        // Small repeated accents keep each design recognizable at this scale.
        for (let k = 0; k < 6; k++) {
          const a = angle - half + (2 * half) * ((k + .5) / 6);
          const midRadius = (inner + outer) / 2;
          const px = cx + Math.cos(a) * midRadius;
          const py = cy + Math.sin(a) * midRadius;
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(a);
          ctx.globalAlpha = .9;
          ctx.strokeStyle = theme.colors[k % theme.colors.length];
          ctx.fillStyle = theme.colors[k % theme.colors.length];
          ctx.lineWidth = 1.5;
          if (theme.motif === 'stars' || theme.motif === 'holo' || theme.motif === 'void') {
            ctx.beginPath(); ctx.arc(0, 0, k % 2 ? 1.5 : 2.3, 0, Math.PI * 2); ctx.fill();
          } else if (theme.motif === 'bolt') {
            ctx.beginPath(); ctx.moveTo(-4, -4); ctx.lineTo(1, 0); ctx.lineTo(-3, 5); ctx.stroke();
          } else if (theme.motif === 'circuit') {
            ctx.beginPath(); ctx.moveTo(-5, -4); ctx.lineTo(1, -4); ctx.lineTo(1, 4); ctx.lineTo(5, 4); ctx.stroke();
            ctx.beginPath(); ctx.arc(-5, -4, 1.3, 0, Math.PI * 2); ctx.fill();
          } else if (theme.motif === 'chrome' || theme.motif === 'chevron') {
            ctx.beginPath(); ctx.moveTo(-5, -4); ctx.lineTo(0, 0); ctx.lineTo(-5, 4); ctx.stroke();
          } else {
            ctx.beginPath(); ctx.moveTo(-4, 5); ctx.lineTo(0, -5); ctx.lineTo(4, 5); ctx.stroke();
          }
          ctx.restore();
        }
        ctx.restore();
      }

      // Preserve a crisp luminous edge so the curved hit area stays obvious.
      ctx.beginPath();
      ctx.arc(cx, cy, outer, angle - half, angle + half);
      ctx.arc(cx, cy, inner, angle + half, angle - half, true);
      ctx.closePath();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = theme ? 'rgba(255,255,255,.92)' : 'rgba(255,255,255,.85)';
      ctx.shadowBlur = theme ? 10 : 0;
      ctx.shadowColor = theme ? theme.colors[0] : '#fff';
      ctx.stroke();
      ctx.restore();
    };

    drawCurvedPaddle(g.leftAngle, 0, 'LEFT');
    drawCurvedPaddle(g.rightAngle, .66, 'RIGHT');

    g.balls.forEach((b, i) => {
      drawEquippedBallTrail(b, i, g.ballSize);
      ctx.beginPath();
      ctx.arc(b.x + g.ballSize / 2, b.y + g.ballSize / 2, g.ballSize / 2, 0, Math.PI * 2);
      ctx.fillStyle = rainbow(.33 + i * .12);
      ctx.shadowBlur = 12;
      ctx.shadowColor = ctx.fillStyle;
      ctx.fill();
      ctx.shadowBlur = 0;
    });

    if (g.countdown > 0) {
      ctx.font = 'bold 48px Arial';
      ctx.fillStyle = 'white';
      ctx.fillText(Math.ceil(g.countdown / FPS), cx, cy + 16);
    }
    if (g.paused) {
      ctx.fillStyle = 'rgba(0,0,0,.55)';
      ctx.fillRect(0, 0, W, H);
      ctx.font = 'bold 44px Arial';
      ctx.fillStyle = 'white';
      ctx.fillText('PAUSED', cx, cy);
    }
    ctx.restore();
  }

  const rpTrailHistory = new Map();
  const RP_TRAIL_LENGTH = 30;
  const RP_UNCOMMON_TRAILS = {
    'Arctic Mist': { color:'#8bdcff', style:'mist' },
    'Aqua Ribbon': { color:'#22e6d0', style:'ribbon' },
    'Starlight': { color:'#ff72d2', style:'sparkle' },
    "Nature's Path": { color:'#8fe66b', style:'leaves' },
    'Crystal Shards': { color:'#56baff', style:'crystal' },
    'Ember Rush': { color:'#ff8a32', style:'embers' },
    'Silverline': { color:'#dce7f5', style:'silver' },
    'Bubble Pop': { color:'#42dff5', style:'bubbles' },
    'Sunset Flow': { color:'#ff987d', style:'wave' },
    'Purple Haze': { color:'#ae79ff', style:'ribbon' },
    'Emerald Flow': { color:'#55e6a2', style:'double' },
    'Static Pulse': { color:'#65aaff', style:'electric' },
    'Rose Stardust': { color:'#ff8cae', style:'flowers' },
    'Aqua Splash': { color:'#39cfff', style:'splash' },
    'Prism Flow': { color:'#e08cff', style:'prism' }
  };
  const RP_RARE_TRAILS = {
    'Phoenix Rebirth': { color:'#ff7b36', style:'phoenix', rarity:'rare' },
    'Cosmic Collapse': { color:'#a77bff', style:'cosmic', rarity:'rare' },
    'Thunderstrike': { color:'#ffd84d', style:'thunder', rarity:'rare' },
    'Enchanted Wings': { color:'#76e9ff', style:'butterflies', rarity:'rare' },
    'Crimson Tempest': { color:'#e83e62', style:'petals', rarity:'rare' }
  };
  function drawEquippedBallTrail(b, index, ballSize) {
    const ownerSide = b.lastHitter === 'RIGHT' ? 'RIGHT' : b.lastHitter === 'LEFT' ? 'LEFT' : (b.vx >= 0 ? 'LEFT' : 'RIGHT');
    const equipped = cosmeticsForSide(ownerSide).trail;
    if (app.game?.countdown > 0) { rpTrailHistory.delete(index); return; }
    const equippedName = String(equipped?.name || '').trim().toLowerCase();
    const trailSpec = Object.entries({...RP_UNCOMMON_TRAILS,...RP_RARE_TRAILS}).find(([name]) => name.trim().toLowerCase() === equippedName)?.[1];
    if (!equipped || (!equipped.color && !trailSpec)) { rpTrailHistory.delete(index); return; }

    const centerX=b.x+ballSize/2, centerY=b.y+ballSize/2;
    // Start particles just behind the ball's direction of travel, never at its leading edge.
    const velocityLength=Math.hypot(b.vx||0,b.vy||0)||1;
    const trailGap=ballSize*.72;
    const x=centerX-((b.vx||0)/velocityLength)*trailGap;
    const y=centerY-((b.vy||0)/velocityLength)*trailGap;
    const now=Date.now();
    let particles=rpTrailHistory.get(index);
    if(!particles || particles.ownerSide !== ownerSide){particles=[];particles.ownerSide=ownerSide;rpTrailHistory.set(index,particles);}
    const style=trailSpec?.style || 'solid';
    const isUncommon=!!trailSpec;
    if(!isUncommon){
      const last=particles[particles.length-1];
      if(!last || Math.hypot(x-last.x,y-last.y)>1.5) particles.push({x,y});
      if(particles.length>RP_TRAIL_LENGTH) particles.splice(0,particles.length-RP_TRAIL_LENGTH);
      if(particles.length<2)return;
      ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
      for(let p=1;p<particles.length;p++){
        const a=particles[p-1],z=particles[p],fade=p/(particles.length-1);
        ctx.globalAlpha=fade*.72;ctx.strokeStyle=equipped.color;ctx.lineWidth=1.5+fade*5;
        ctx.shadowBlur=7*fade;ctx.shadowColor=equipped.color;
        ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(z.x,z.y);ctx.stroke();
      }
      ctx.restore();return;
    }
    const last=particles[particles.length-1];
    // Emit evenly spaced particles along the entire movement segment.
    // At higher rally speeds the ball can travel farther than one spacing per
    // frame; interpolating prevents gaps and keeps the trail equally dense.
    const spacing=style==='petals'?11:style==='flowers'?7:style==='leaves'||style==='splash'||style==='butterflies'?8:9;
    if(!last){
      particles.push({x,y,born:now,seed:Math.random()*Math.PI*2});
    }else{
      const dx=x-last.x,dy=y-last.y,distance=Math.hypot(dx,dy);
      if(distance>=spacing){
        const steps=Math.floor(distance/spacing);
        for(let step=1;step<=steps;step++){
          const fraction=Math.min(1,step*spacing/distance);
          particles.push({
            x:last.x+dx*fraction,
            y:last.y+dy*fraction,
            born:now,
            seed:Math.random()*Math.PI*2
          });
        }
      }
    }
    const lifetime=style==='mist'?850:style==='flowers'?680:style==='leaves'?900:style==='splash'?760:
      style==='phoenix'?1050:style==='cosmic'?1150:style==='thunder'?620:style==='butterflies'?1250:style==='petals'?760:780;
    while(particles.length && now-particles[0].born>lifetime) particles.shift();
    if(particles.length>40) particles.splice(0,particles.length-40);

    const base=trailSpec.color || equipped.color;
    const smooth=(v)=>Math.max(0,Math.min(1,v));
    const drawStar=(r)=>{
      ctx.beginPath();
      for(let k=0;k<10;k++){
        const a=-Math.PI/2+k*Math.PI/5,rr=k%2===0?r:r*.43;
        const px=Math.cos(a)*rr,py=Math.sin(a)*rr;
        if(k===0)ctx.moveTo(px,py);else ctx.lineTo(px,py);
      }
      ctx.closePath();ctx.fill();
    };
    ctx.save();
    for(let i=0;i<particles.length;i++){
      const q=particles[i],age=Math.max(0,now-q.born),life=smooth(1-age/lifetime);
      if(life<=0)continue;
      const t=age/1000,seed=q.seed;
      // Keep the same polished head-to-tail brightness gradient throughout a rally.
      // Alpha is based on each particle's position in the live trail, not total match time.
      const trailPosition=particles.length>1?i/(particles.length-1):1;
      // Use the same smooth head-to-tail fade curve as the other polished trails.
      // Crimson previously used a separate age-based curve, which made petals
      // fade unevenly and appear to pop between animation frames.
      const fade=.22+.78*Math.pow(trailPosition,1.35);
      const drift=age/lifetime;
      const sway=Math.sin(t*5+seed);
      const px=q.x,py=q.y;
      ctx.save();
      ctx.translate(px,py);
      ctx.globalAlpha=fade;
      ctx.shadowColor=base;
      ctx.shadowBlur=style==='mist'?11*fade:style==='flowers'?4*fade:6*fade;
      ctx.fillStyle=base;
      ctx.strokeStyle=base;
      ctx.lineWidth=1;

      if(style==='phoenix'){
        // Fiery feather motes lift away and leave a small glowing ember.
        const side=(seed%1)>.5?1:-1;
        ctx.translate(Math.sin(t*5+seed)*7+side*drift*4,-drift*19);
        ctx.rotate(seed+t*2.2);
        ctx.fillStyle=i%2?'#ffcf65':'#ff7138';
        ctx.beginPath();ctx.moveTo(0,-5-life*2);ctx.quadraticCurveTo(5,0,0,6+life);ctx.quadraticCurveTo(-4,1,0,-5-life*2);ctx.fill();
        ctx.strokeStyle='#fff0ad';ctx.lineWidth=.8;ctx.beginPath();ctx.moveTo(0,-4);ctx.lineTo(0,5);ctx.stroke();
        ctx.globalAlpha=fade*.55;ctx.fillStyle='#ff9b42';ctx.beginPath();ctx.arc(side*4,3,1.3*life,0,Math.PI*2);ctx.fill();
      }else if(style==='cosmic'){
        // Clearly visible mini-galaxies: a luminous violet nebula, orbit ring,
        // and three distinct stars spiraling around each emission point.
        const angle=seed+t*4.2,orbit=4+drift*15;
        const pulse=.85+Math.sin(t*8+seed)*.15;
        const halo=ctx.createRadialGradient(0,0,1,0,0,10+life*5);
        halo.addColorStop(0,'rgba(213,185,255,.72)');
        halo.addColorStop(.42,'rgba(142,92,255,.30)');
        halo.addColorStop(1,'rgba(91,54,180,0)');
        ctx.fillStyle=halo;ctx.globalAlpha=fade*.8;
        ctx.beginPath();ctx.arc(0,0,10+life*5,0,Math.PI*2);ctx.fill();
        ctx.globalAlpha=fade*.75;ctx.strokeStyle='#bd9aff';ctx.lineWidth=1;
        ctx.beginPath();ctx.ellipse(0,0,orbit,orbit*.48,angle*.35,0,Math.PI*2);ctx.stroke();
        for(let star=0;star<3;star++){
          const a=angle+star*Math.PI*2/3;
          const radius=orbit*(.72+star*.12);
          ctx.save();ctx.translate(Math.cos(a)*radius,Math.sin(a)*radius*.48);
          ctx.rotate(a);ctx.fillStyle=['#fff4b0','#e4caff','#8beaff'][star];
          ctx.globalAlpha=fade*pulse;ctx.shadowColor=ctx.fillStyle;ctx.shadowBlur=9*fade;
          drawStar(2.6+life*1.8);ctx.restore();
        }
        ctx.globalAlpha=fade*.8;ctx.fillStyle='#f5eaff';ctx.shadowColor='#c69cff';ctx.shadowBlur=12;
        ctx.beginPath();ctx.arc(0,0,1.8+life,0,Math.PI*2);ctx.fill();
      }else if(style==='thunder'){
        // Brief branching electric forks flicker behind the ball.
        ctx.translate(Math.sin(t*9+seed)*5,-drift*5);
        ctx.rotate(seed*.5);
        ctx.strokeStyle=i%2?'#fff4a6':'#ffd84d';ctx.lineWidth=1.1+life*.5;
        ctx.shadowBlur=10*fade;ctx.beginPath();ctx.moveTo(-4,-5);ctx.lineTo(0,-1);ctx.lineTo(-2,2);ctx.lineTo(4,6);ctx.stroke();
        ctx.beginPath();ctx.moveTo(0,-1);ctx.lineTo(4,-4);ctx.stroke();
      }else if(style==='butterflies'){
        // Tiny paired wings flutter as the butterflies drift away.
        const flap=Math.sin(t*17+seed)*.65;
        ctx.translate(Math.sin(t*4+seed)*8,-drift*16);
        ctx.rotate(seed+t*.9);
        ctx.fillStyle=i%2?'#9af5ff':'#69dfff';
        ctx.beginPath();ctx.ellipse(-2.2,0,1.2+Math.abs(flap)*2,2.8,flap,0,Math.PI*2);ctx.fill();
        ctx.beginPath();ctx.ellipse(2.2,0,1.2+Math.abs(flap)*2,2.8,-flap,0,Math.PI*2);ctx.fill();
        ctx.strokeStyle='#e8ffff';ctx.lineWidth=.55;ctx.beginPath();ctx.moveTo(0,-2);ctx.lineTo(0,3);ctx.stroke();
      }else if(style==='petals'){
        // Crimson petals tumble in a loose spiral before fading.
        // Crimson-only: give each petal room to breathe and fade by its own age.
        // The restrained flutter prevents the particles bunching into a noisy ribbon.
        ctx.translate(Math.sin(t*3.2+seed)*5,-drift*9+Math.cos(t*2.4+seed)*2);
        ctx.rotate(seed+t*2.25);
        ctx.fillStyle=i%2?'#ff6680':'#c91f4d';
        ctx.beginPath();ctx.ellipse(0,0,1.8+life*.45,3.5+life*.8,.45,0,Math.PI*2);ctx.fill();
        ctx.strokeStyle='#ffb1c1';ctx.lineWidth=.65;ctx.beginPath();ctx.moveTo(0,-2.5);ctx.quadraticCurveTo(.8,0,0,2.5);ctx.stroke();
      }else if(style==='flowers'){
        const fx=sway*1.8,fy=-drift*3+Math.cos(t*4+seed)*1.2,petal=3.0+life*1.1;
        ctx.translate(fx,fy);ctx.rotate(seed+t*.12);
        ctx.fillStyle='#ff8fbe';ctx.strokeStyle='#ffd0e3';ctx.lineWidth=.65;
        for(let k=0;k<5;k++){
          const a=k*Math.PI*2/5-Math.PI/2;
          ctx.beginPath();ctx.ellipse(Math.cos(a)*petal*.88,Math.sin(a)*petal*.88,petal*.72,petal,a,0,Math.PI*2);ctx.fill();ctx.stroke();
        }
        ctx.fillStyle='#ffe9a6';ctx.shadowColor='#ffd56b';ctx.beginPath();ctx.arc(0,0,petal*.43,0,Math.PI*2);ctx.fill();
      }else if(style==='leaves'){
        // Individual leaves tumble and flutter away from the ball.
        ctx.translate(sway*7,-drift*13+Math.cos(t*4+seed)*3);
        ctx.rotate(seed+t*3.8+sway*.45);
        ctx.fillStyle=i%2?'#9bea70':'#62cf62';
        ctx.beginPath();ctx.moveTo(0,-5);ctx.bezierCurveTo(6,-3,6,4,0,6);ctx.bezierCurveTo(-6,3,-5,-3,0,-5);ctx.fill();
        ctx.strokeStyle='rgba(238,255,218,.8)';ctx.lineWidth=.8;ctx.beginPath();ctx.moveTo(0,-4);ctx.quadraticCurveTo(1,1,0,5);ctx.stroke();
      }else if(style==='splash'){
        // Droplets arc outward, then a faint expanding ripple marks the splash.
        const dx=sway*5,dy=-drift*17+drift*drift*8;
        ctx.translate(dx,dy);
        ctx.fillStyle='#75eaff';ctx.beginPath();ctx.ellipse(0,0,1.8+life,3.2+life*1.3,seed*.3,0,Math.PI*2);ctx.fill();
        ctx.globalAlpha=fade*.42;ctx.strokeStyle='#baf7ff';ctx.beginPath();ctx.ellipse(0,2+drift*3,2+drift*4,.8+drift,0,0,Math.PI*2);ctx.stroke();
      }else if(style==='mist'){
        const radius=2+drift*5;
        ctx.translate(sway*3,-drift*6);ctx.globalAlpha=fade*.32;ctx.fillStyle='#b9efff';
        ctx.beginPath();ctx.arc(0,0,radius,0,Math.PI*2);ctx.fill();
      }else if(style==='ribbon'||style==='double'||style==='wave'){
        // Detached soft silk-like wisps, rather than a hard line attached to the ball.
        ctx.translate(sway*4,-drift*5);ctx.rotate(seed+t*1.4);
        ctx.globalAlpha=fade*.62;ctx.fillStyle=base;
        ctx.beginPath();ctx.ellipse(0,0,2.2+life*1.3,5+life*2,.25,0,Math.PI*2);ctx.fill();
        if(style==='double'){ctx.globalAlpha=fade*.45;ctx.translate(4,-2);ctx.beginPath();ctx.ellipse(0,0,1.7+life,4+life,0,0,Math.PI*2);ctx.fill();}
        if(style==='wave'){ctx.globalAlpha=fade*.55;ctx.strokeStyle='#ffd1b8';ctx.beginPath();ctx.arc(0,0,3+drift*3,.2,Math.PI*1.45);ctx.stroke();}
      }else if(style==='sparkle'){
        ctx.translate(sway*4,-drift*7);ctx.rotate(seed+t*1.5);ctx.fillStyle='#ffc1eb';drawStar(2.2+life*1.5);
      }else if(style==='crystal'){
        ctx.translate(sway*4,-drift*11);ctx.rotate(seed+t*2.2);ctx.fillStyle='#8bd8ff';
        ctx.beginPath();ctx.moveTo(0,-5-life);ctx.lineTo(3+life,0);ctx.lineTo(0,5+life);ctx.lineTo(-2-life,0);ctx.closePath();ctx.fill();
        ctx.globalAlpha=fade*.65;ctx.strokeStyle='#e5f8ff';ctx.beginPath();ctx.moveTo(0,-4);ctx.lineTo(0,4);ctx.stroke();
      }else if(style==='embers'){
        ctx.translate(sway*5,-drift*12);ctx.fillStyle=i%2?'#ffd06b':'#ff7b32';
        ctx.beginPath();ctx.arc(0,0,1.1+life*1.5,0,Math.PI*2);ctx.fill();
        ctx.globalAlpha=fade*.55;ctx.beginPath();ctx.arc(-1,-2,2+life,Math.PI,Math.PI*2);ctx.stroke();
      }else if(style==='silver'){
        ctx.translate(sway*4,-drift*6);ctx.rotate(seed+t*2);ctx.fillStyle='#f4f8ff';drawStar(1.8+life*1.2);
      }else if(style==='bubbles'){
        ctx.translate(sway*5,-drift*15);ctx.strokeStyle='#baf8ff';ctx.lineWidth=1.1;
        ctx.beginPath();ctx.arc(0,0,2+life*1.5,0,Math.PI*2);ctx.stroke();
        ctx.globalAlpha=fade*.65;ctx.fillStyle='#e7fdff';ctx.beginPath();ctx.arc(-.7,-.8,.7,0,Math.PI*2);ctx.fill();
      }else if(style==='embers'){
        ctx.translate(sway*4,-drift*10);ctx.fillStyle='#ffad4f';ctx.beginPath();ctx.arc(0,0,2*life,0,Math.PI*2);ctx.fill();
      }else if(style==='electric'){
        ctx.translate(sway*3,-drift*5);ctx.rotate(seed);ctx.strokeStyle='#a9d7ff';ctx.lineWidth=1.2;
        ctx.beginPath();ctx.moveTo(-3,-2);ctx.lineTo(0,0);ctx.lineTo(-1,2);ctx.lineTo(3,4);ctx.stroke();
        ctx.fillStyle=base;ctx.beginPath();ctx.arc(0,0,1.2*life,0,Math.PI*2);ctx.fill();
      }else if(style==='prism'){
        ctx.translate(sway*4,-drift*8);ctx.rotate(seed+t*2);ctx.fillStyle=['#ff8bc8','#ffe07b','#72eaff'][i%3];
        ctx.beginPath();ctx.moveTo(0,-3-life);ctx.lineTo(3+life,0);ctx.lineTo(0,3+life);ctx.lineTo(-3-life,0);ctx.closePath();ctx.fill();
      }
      ctx.restore();
    }
    ctx.restore();
  }

  function draw() {
    const g = app.game;
    if (!g) return;

    ctx.fillStyle = '#111111';
    ctx.fillRect(0, 0, W, H);
    drawEquippedBackground();
    if(modeActive(g, 'AIR HOCKEY')){drawAirHockeyTable();return;}
    if(modeActive(g, 'CIRCULAR MODE')){drawCircularMode();return;}

    ctx.strokeStyle = '#2a2a2a';
    ctx.lineWidth = 3;

    for (let y = 10; y < H; y += 30) {
      ctx.beginPath();
      ctx.moveTo(W / 2, y);
      ctx.lineTo(W / 2, y + 15);
      ctx.stroke();
    }

    if (modeActive(g, 'SPEED BALL')) {
      const pulse = (Math.sin(app.hue * Math.PI * 16) + 1) / 2;
      g.boosts.forEach(z => {
        ctx.save();
        const flashing = (z.flashFrames || 0) > 0;
        ctx.shadowBlur = flashing ? 34 : 12;
        ctx.shadowColor = flashing ? '#ffffff' : '#ff3030';
        ctx.beginPath(); ctx.arc(z.x, z.y, z.r + (flashing ? 7 : 4), 0, Math.PI * 2);
        ctx.lineWidth = flashing ? 8 : 5;
        ctx.strokeStyle = flashing ? '#ffffff' : `rgb(${100 + pulse * 100},0,0)`;
        ctx.stroke();
        ctx.beginPath(); ctx.arc(z.x, z.y, z.r, 0, Math.PI * 2);
        ctx.fillStyle = flashing ? 'rgba(255,255,255,.24)' : '#1c0d0d'; ctx.fill();
        ctx.lineWidth = 3; ctx.strokeStyle = flashing ? '#ffffff' : `rgb(255,${20 + pulse * 60},${20 + pulse * 60})`; ctx.stroke();
        ctx.restore();
      });
    }

    if (modeActive(g, 'INVISIBLE WALL')) {
      // Invisible during normal play; reveal only the wall that was just hit.
      (g.walls || []).forEach(wall => {
        if (wall.reveal <= 0) return;
        const alpha = Math.min(0.28, (wall.reveal / 90) * 0.28);
        ctx.save();
        ctx.strokeStyle = `rgba(190,220,255,${alpha})`;
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 4]);
        ctx.strokeRect(wall.x, wall.y, wall.w, wall.h);
        ctx.restore();
      });
    }

    if (modeActive(g, 'DONT HIT JUICE')) {
      const jx = W / 2, jy = g.juiceY;
      ctx.save();
      // Keep the Juice collision rectangle active in updateBalls(), but do
      // not draw its debug outline during gameplay.
      // Stylized, non-photorealistic character: colorful hair, face, shades, and outfit.
      [-9,-6,-3,3,6,9].forEach((dx,i) => { ctx.strokeStyle = i % 2 ? '#00bfff' : '#ff4da6'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(jx + dx * .55, jy - 23); ctx.lineTo(jx + dx, jy - 10); ctx.stroke(); });
      ctx.fillStyle = '#ff4da6'; ctx.beginPath(); ctx.ellipse(jx, jy - 16, 6, 7, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#111'; ctx.fillRect(jx - 5, jy - 18, 4, 3); ctx.fillRect(jx + 1, jy - 18, 4, 3);
      ctx.fillStyle = '#00bfff'; ctx.fillRect(jx - 8, jy - 8, 16, 20);
      ctx.fillStyle = '#ff4da6'; ctx.font = 'bold 5px Arial'; ctx.fillText('999', jx, jy + 3);
      ctx.strokeStyle = '#ff4da6'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(jx - 8, jy - 5); ctx.lineTo(jx - 13, jy + 7); ctx.moveTo(jx + 8, jy - 5); ctx.lineTo(jx + 13, jy + 7); ctx.stroke();
      ctx.strokeStyle = '#00bfff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(jx - 4, jy + 12); ctx.lineTo(jx - 5, jy + 27); ctx.moveTo(jx + 4, jy + 12); ctx.lineTo(jx + 5, jy + 27); ctx.stroke();
      ctx.fillStyle = '#ff4da6'; ctx.font = 'bold 5px Arial'; ctx.fillText('JUICE', jx, jy + 27);
      ctx.restore();
      // Juice is the one Sandbox mode with its own two-life HUD.
      drawLifePair(W / 4, 88, g.juiceLivesL);
      drawLifePair(W * 3 / 4, 88, g.juiceLivesR);
    }

    if (modeActive(g, 'MULTI-BALL')) {
      ctx.font = 'bold 12px Arial';
      ctx.fillStyle = '#ff8caa';
      if (g.style !== 'SANDBOX') {
        drawLifePair(W / 4, 88, g.multiLivesL);
        drawLifePair(W * 3 / 4, 88, g.multiLivesR);
      }
    }

    // Dodgeball has its own two-hit life display, matching Multi-Ball.
    // Sandbox intentionally keeps its no-hearts rule.
    if (g.style !== 'SANDBOX' && modeActive(g, 'DODGEBALL')) {
      drawLifePair(W / 4, 88, g.dodgeLivesL);
      drawLifePair(W * 3 / 4, 88, g.dodgeLivesR);
    }

    if(g.style !== 'SANDBOX' && modeActive(g, 'BOSS BATTLE')&&!g.bossDefeated){
      for(let i=0;i<3;i++){drawHeart(W/4+(i-1)*34,88,g.bossHeartsL>i);drawHeart(W*3/4+(i-1)*34,88,g.bossHeartsR>i);}
    }

    if (g.style !== 'SANDBOX' || modeActive(g, 'DONT HIT JUICE')) drawLifeBreaks();

    if (modeActive(g, 'FLAPPY BIRD')) {
      drawFlappyWings(25, g.leftY, g.paddleH, 'left', g.leftWing, 0);
      drawFlappyWings(W - 25 - PW, g.rightY, g.paddleH, 'right', g.rightWing, .66);
    }
    if(modeActive(g, 'GUN MODE')) drawGunOverlay();
    else {
      if(!modeActive(g, 'BOSS BATTLE')||g.bossDefeated||g.bossBrokenL<=0)drawPaddle(25,g.leftY,paddleHeight('left'),0,'LEFT');
      if(!modeActive(g, 'BOSS BATTLE')||g.bossDefeated||g.bossBrokenR<=0)drawPaddle(W-25-PW,g.rightY,paddleHeight('right'),.66,'RIGHT');
    }
    if(modeActive(g, 'BOSS BATTLE')||g.bossDeath)drawBossBattleOverlay();
    (g.shatterPieces || []).forEach(piece => {
      const progress = piece.age / 45;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - progress);
      ctx.translate(piece.side === 'LEFT' ? 25 + PW / 2 : W - 25 - PW / 2, piece.y + piece.h / 2);
      ctx.rotate((piece.side === 'LEFT' ? -1 : 1) * progress * 0.7);
      ctx.fillStyle = rainbow(piece.side === 'LEFT' ? 0 : .66);
      ctx.shadowBlur = 12;
      ctx.shadowColor = ctx.fillStyle;
      ctx.fillRect(-PW / 2, -piece.h / 2, PW, piece.h);
      ctx.restore();
    });

    const activeBallIndexes = new Set();
    g.balls.forEach((b, i) => {
      activeBallIndexes.add(i);
      drawEquippedBallTrail(b, i, g.ballSize);
      ctx.save();
      ctx.globalAlpha = b.alpha ?? 1;
      ctx.beginPath();
      ctx.arc(
        b.x + g.ballSize / 2,
        b.y + g.ballSize / 2,
        g.ballSize / 2,
        0,
        Math.PI * 2
      );

      ctx.fillStyle = modeActive(g, 'DODGEBALL')
        ? (b.dodgeball ? '#39ff14' : '#ffffff')
        : rainbow(.33 + i * .12);

      ctx.fill();
      ctx.restore();
    });
    for(const index of rpTrailHistory.keys()) if(!activeBallIndexes.has(index)) rpTrailHistory.delete(index);

    if (g.countdown > 0 && !modeActive(g, 'GUN MODE')) {
      ctx.font = 'bold 48px Arial';
      ctx.fillStyle = 'white';
      ctx.fillText(Math.ceil(g.countdown / FPS), W / 2, H / 2 + 16);
    }

    if (g.paused) {
      ctx.fillStyle = '#0009';
      ctx.fillRect(0, 0, W, H);
      ctx.font = 'bold 44px Arial';
      ctx.fillStyle = 'white';
      ctx.fillText('PAUSED', W / 2, H / 2);
    }
  }

  function drawBossBattleOverlay(){
    const g=app.game;if(!g)return;
    if(g.boss&&(!g.bossDefeated||g.bossDeath)){
      const b=g.boss,death=g.bossDeath,age=death?.age||0,t=clamp(age/150,0,1);
      const pulse=death?1+Math.sin(age*.34)*.045*(1-t):1;
      const fade=death?Math.pow(1-t,1.25):1;
      ctx.save();ctx.globalAlpha=fade;ctx.translate(b.x,b.y);ctx.rotate(death?Math.sin(age*.22)*.13*t:0);ctx.scale(pulse*(death?1-.18*t:1),pulse*(death?1-.18*t:1));ctx.shadowBlur=death?24+Math.sin(age*.3)*15:24;ctx.shadowColor=death?'#ffe45c':'#8c58ff';
      // A living, deep-sea/dragon-like creature: layered hide, muscular neck,
      // swept fins, horns, luminous eyes and a tooth-lined jaw.
      const body=ctx.createRadialGradient(-12,-17,8,0,0,76);body.addColorStop(0,'#7ed8c7');body.addColorStop(.38,'#286b70');body.addColorStop(.78,'#182b48');body.addColorStop(1,'#090d22');
      ctx.fillStyle='#13263d';ctx.beginPath();ctx.moveTo(-42,-18);ctx.quadraticCurveTo(-72,-55,-88,-34);ctx.quadraticCurveTo(-78,-8,-54,1);ctx.quadraticCurveTo(-82,29,-62,46);ctx.quadraticCurveTo(-34,34,-30,17);ctx.closePath();ctx.fill();
      ctx.fillStyle=body;ctx.beginPath();ctx.moveTo(-51,-20);ctx.bezierCurveTo(-35,-48,19,-49,45,-23);ctx.bezierCurveTo(68,-4,59,26,29,35);ctx.bezierCurveTo(3,49,-37,31,-52,11);ctx.bezierCurveTo(-64,-2,-62,-11,-51,-20);ctx.fill();
      ctx.fillStyle='#244f61';ctx.beginPath();ctx.moveTo(-30,-28);ctx.quadraticCurveTo(-45,-65,-25,-58);ctx.quadraticCurveTo(-7,-49,-8,-29);ctx.quadraticCurveTo(4,-61,16,-55);ctx.quadraticCurveTo(23,-47,10,-25);ctx.fill();
      ctx.fillStyle='#3b8790';ctx.beginPath();ctx.moveTo(25,-20);ctx.bezierCurveTo(50,-39,74,-28,79,-10);ctx.bezierCurveTo(83,9,66,24,43,24);ctx.quadraticCurveTo(27,14,25,-20);ctx.fill();
      ctx.fillStyle='#102036';ctx.beginPath();ctx.moveTo(40,8);ctx.quadraticCurveTo(62,16,80,4);ctx.quadraticCurveTo(72,37,44,31);ctx.closePath();ctx.fill();
      ctx.fillStyle='#d8f5d7';for(let i=0;i<6;i++){const tx=48+i*4;ctx.beginPath();ctx.moveTo(tx,11);ctx.lineTo(tx+3,21+(i%2)*3);ctx.lineTo(tx+5,10);ctx.fill();}
      ctx.fillStyle='#f7d76b';ctx.shadowBlur=12;ctx.shadowColor='#ffe66b';ctx.beginPath();ctx.ellipse(54,-9,5,3,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#172033';ctx.beginPath();ctx.ellipse(55,-9,1.4,3,0,0,Math.PI*2);ctx.fill();
      ctx.strokeStyle='rgba(163,235,218,.55)';ctx.lineWidth=2;for(let i=0;i<5;i++){ctx.beginPath();ctx.moveTo(-28+i*11,-25+Math.sin(i)*3);ctx.quadraticCurveTo(-15+i*10,0,-24+i*10,20);ctx.stroke();}
      ctx.restore();
      if(!death){const barW=250,barX=(W-barW)/2,barY=18;ctx.save();ctx.fillStyle='rgba(5,8,22,.85)';ctx.fillRect(barX-5,barY-5,barW+10,27);ctx.fillStyle='#291b3b';ctx.fillRect(barX,barY,barW,13);const ratio=clamp(b.hp/b.maxHp,0,1),grad=ctx.createLinearGradient(barX,0,barX+barW,0);grad.addColorStop(0,'#ff3f8e');grad.addColorStop(.5,'#b64dff');grad.addColorStop(1,'#35eaff');ctx.fillStyle=grad;ctx.fillRect(barX,barY,barW*ratio,13);ctx.strokeStyle='rgba(255,255,255,.8)';ctx.lineWidth=1;ctx.strokeRect(barX,barY,barW,13);ctx.fillStyle='#fff';ctx.textAlign='center';ctx.font='bold 12px Arial';ctx.fillText(`BOSS  ${b.hp} / ${b.maxHp}`,W/2,barY+34);ctx.restore();}
    }
    if(g.bossDeath){
      const d=g.bossDeath,t=clamp(d.age/150,0,1),ring=clamp(d.age/42,0,1);
      ctx.save();ctx.globalAlpha=(1-ring)*.95;ctx.strokeStyle='#fff3a6';ctx.lineWidth=5*(1-ring)+1;ctx.shadowBlur=24;ctx.shadowColor='#ffe45c';ctx.beginPath();ctx.arc(d.x,d.y,18+ring*175,0,Math.PI*2);ctx.stroke();ctx.restore();
      d.particles.forEach(p=>{const a=clamp(1-p.age/105,0,1);if(a<=0)return;ctx.save();ctx.globalAlpha=a;ctx.fillStyle=p.color;ctx.shadowBlur=12;ctx.shadowColor=p.color;ctx.beginPath();ctx.arc(p.x,p.y,p.size*(1-p.age/130),0,Math.PI*2);ctx.fill();ctx.restore();});
      if(d.age<90){ctx.save();ctx.globalAlpha=Math.max(0,1-d.age/90)*.9;ctx.fillStyle='#fff';ctx.font='900 26px Arial';ctx.textAlign='center';ctx.shadowBlur=18;ctx.shadowColor='#ffe45c';ctx.fillText('BOSS DEFEATED!',d.x,d.y-112-d.age*.25);ctx.restore();}
    }
    if(!g.bossDeath)g.bossBullets.forEach(b=>{ctx.save();ctx.translate(b.x,b.y);ctx.shadowBlur=16;ctx.shadowColor='#ff5bd8';const grad=ctx.createLinearGradient(-b.vx*2,-b.vy*2,b.vx*2,b.vy*2);grad.addColorStop(0,'#ff4cba');grad.addColorStop(.5,'#ffe85b');grad.addColorStop(1,'#48eaff');ctx.fillStyle=grad;ctx.beginPath();ctx.ellipse(0,0,11,6,Math.atan2(b.vy,b.vx),0,Math.PI*2);ctx.fill();ctx.strokeStyle='#fff';ctx.lineWidth=1.2;ctx.stroke();ctx.restore();});
  }

  function makeSnapshot() {
    const g = app.game;

    return {
      style: g.style,
      mode: g.mode,
      targetScore: g.targetScore || WIN,
      activeModes: [...(g.activeModes || [])],
      sandboxSettings: { ...(g.sandboxSettings || {}) },
      sandboxChoicePending: !!g.sandboxChoicePending, sandboxChoiceOptions: [...(g.sandboxChoiceOptions || [])], sandboxChoiceSide: g.sandboxChoiceSide || null, sandboxChoiceExpiresAt: g.sandboxChoiceExpiresAt || 0, pendingServeDirection: g.pendingServeDirection || 1,
      gunHeartsL:g.gunHeartsL,gunHeartsR:g.gunHeartsR,gunBullets:(g.gunBullets||[]).map(x=>({...x})),gunPowerups:(g.gunPowerups||[]).map(x=>({...x})),gunEffects:(g.gunEffects||[]).map(x=>({...x})),gunCooldownL:g.gunCooldownL,gunCooldownR:g.gunCooldownR,gunHeldL:g.gunHeldL,gunHeldR:g.gunHeldR,gunHeldShotsL:g.gunHeldShotsL,gunHeldShotsR:g.gunHeldShotsR,gunHeldExpireL:g.gunHeldExpireL,gunHeldExpireR:g.gunHeldExpireR,gunShieldL:g.gunShieldL,gunShieldR:g.gunShieldR,gunBrokenL:g.gunBrokenL,gunBrokenR:g.gunBrokenR,gunNextSpawnFrame:g.gunNextSpawnFrame,
      boss:g.boss?{...g.boss}:null,bossDeath:g.bossDeath?{...g.bossDeath,particles:g.bossDeath.particles.map(p=>({...p}))}:null,bossBullets:(g.bossBullets||[]).map(x=>({...x})),bossDefeated:g.bossDefeated,bossHeartsL:g.bossHeartsL,bossHeartsR:g.bossHeartsR,bossBrokenL:g.bossBrokenL,bossBrokenR:g.bossBrokenR,bossPrevLeftY:g.bossPrevLeftY,bossPrevRightY:g.bossPrevRightY,
      roundNumber: g.roundNumber,
      recentModes: [...(g.recentModes || [])],

      scoreL: g.scoreL,
      scoreR: g.scoreR,

      leftY: g.leftY,
      rightY: g.rightY,
      leftAngle: g.leftAngle,
      rightAngle: g.rightAngle,
      leftAngularVelocity: g.leftAngularVelocity,
      rightAngularVelocity: g.rightAngularVelocity,
      strikers: g.strikers,
      airGoalsL: g.airGoalsL,
      airGoalsR: g.airGoalsR,

      leftV: g.leftV,
      rightV: g.rightV,
      leftFlap: g.leftFlap,
      rightFlap: g.rightFlap,
      leftWing: g.leftWing,
      rightWing: g.rightWing,

      paddleH: g.paddleH,
      leftPaddleH: g.leftPaddleH,
      rightPaddleH: g.rightPaddleH,
      shatterPieces: (g.shatterPieces || []).map(piece => ({ ...piece })),
      ballSize: g.ballSize,

      balls: g.balls.map(b => ({
        ...b,
        boostInside: [...(b.boostInside || [])]
      })),
      modeElapsedFrames: g.modeElapsedFrames,
      circularRadius: g.circularRadius,
      circularHitCount: g.circularHitCount,
      nextMultiSpawnFrame: g.nextMultiSpawnFrame,
      nextDodgeSpawnFrame: g.nextDodgeSpawnFrame,
      roundBaseSpeed: g.roundBaseSpeed,
      speedRampMultiplier: g.speedRampMultiplier,

      countdown: g.countdown,

      juiceY: g.juiceY,
      juiceV: g.juiceV,

      juiceLivesL: g.juiceLivesL,
      juiceLivesR: g.juiceLivesR,

      multiLivesL: g.multiLivesL,
      multiLivesR: g.multiLivesR,

      dodgeLivesL: g.dodgeLivesL,
      dodgeLivesR: g.dodgeLivesR,
      lifeBreaks: (g.lifeBreaks || []).map(effect => ({ ...effect })),

      dodgeCoolL: g.dodgeCoolL,
      dodgeCoolR: g.dodgeCoolR,

      paused: g.paused,
      over: g.over,

      walls: (g.walls || []).map(wall => ({ ...wall })),

      boosts: g.boosts.map(z => ({ ...z })),
    };
  }

  function applyRemoteState(s) {
    if (!app.game || !s) return;

    Object.assign(app.game, s);
    setText(ui.modeLabel, app.game.bossDefeated?'BOSS DEFEATED':(app.game.style==='SANDBOX'?'SANDBOX ARENA · '+(app.game.activeModes?.join(' + ')||'NORMAL'):'MODE: '+app.game.mode));
    renderSandboxChoice();
    setText(ui.hint, app.game.bossDefeated?'Boss defeated! The rest of this round is normal Pong.':(hints[app.game.mode]||''));
    setText(ui.score, `${app.game.scoreL} : ${app.game.scoreR}`);
    renderSandboxChoice();
    draw();
  }

  function startLoop() {
    stopLoop();

    app.running = true;
    app.lastFrame = 0;

    const frame = t => {
      if (!app.running) return;

      if (!app.lastFrame) app.lastFrame = t;

      if (t - app.lastFrame >= 1000 / FPS) {
        app.lastFrame = t;

        if (!app.room || app.isHost) {
          update();

          if (
            app.room &&
            app.roomChannel &&
            t - app.lastSync > 50
          ) {
            app.lastSync = t;

            app.roomChannel.send({
              type: 'broadcast',
              event: 'match-state',
              payload: { state: makeSnapshot() }
            });
          }
        } else {
          draw();
        }
      }

      app.raf = requestAnimationFrame(frame);
    };

    app.raf = requestAnimationFrame(frame);
  }

  function stopLoop() {
    app.running = false;

    if (app.raf) cancelAnimationFrame(app.raf);

    app.raf = 0;
  }

  function startMatch(style, matchId) {
    stopLoop();
    rpTrailHistory.clear();
    // Never carry held keys or stale movement flags into a new match.
    app.pressed.clear();
    app.localInput = { up: false, down: false, left: false, right: false };
    app.remoteInput = { up: false, down: false, left: false, right: false };
    clearDisconnectTimers();
    app.matchId = matchId || ((app.room && app.isHost && app.matchId) ? app.matchId : crypto.randomUUID());
    app.matchOpponentId = app.room ? (app.roomPlayers.find(p => p.player_id !== app.user?.id)?.player_id || app.matchOpponentId) : null;

    app.gameMode = style;
    app.playerCount = app.room ? 2 : (app.localPlayers || 1);
    app.matchStarted = true;

    newGame(style);
    show(ui.game);

    const rightPlayer = app.roomPlayers.find(
      p => p.player_id !== app.user?.id
    );

    const leftPlayer = app.roomPlayers.find(p => p.player_id === app.user?.id);
    const leftLevel = leftPlayer?.level || app.currentLevel || 1;
    const rightLevel = rightPlayer?.level || 1;
    setText(ui.p1Name, app.room
      ? 'P1: ' + (app.isHost ? app.nickname : rightPlayer?.nickname || 'Player 1') + ' · LVL ' + (app.isHost ? leftLevel : rightLevel)
      : (app.playerCount === 2 ? 'P1' : (app.currentAccount || app.nickname || 'Player') + ' · LVL ' + (app.currentLevel || 1)));
    setText(ui.p2Name, app.room
      ? 'P2: ' + (app.isHost ? rightPlayer?.nickname || 'Player 2' : app.nickname) + ' · LVL ' + (app.isHost ? rightLevel : leftLevel)
      : (app.playerCount === 2 ? 'P2' : 'CPU · ' + app.botDifficulty));

    if (ui.pauseBtn) ui.pauseBtn.disabled = !!(app.room && !app.isHost);
    startLoop();
  }

  function sendInput() {
    if (!app.room || !app.roomChannel || app.isHost) return;

    app.roomChannel.send({
      type: 'broadcast',
      event: 'input',
      payload: {
        playerId: app.user?.id,
        input: {
          up: !!app.localInput.up,
          down: !!app.localInput.down,
          left: !!app.localInput.left,
          right: !!app.localInput.right
        }
      }
    });
  }

  function setKey(key, down) {
    const k = key.toLowerCase();
    const wasDown = app.pressed.has(k);

    // Always synchronize the movement flags, even for a repeated keydown.
    // The pressed set can outlive a reset of localInput (menu/replay/focus changes).
    if (k === 'w' || k === 'arrowup') app.localInput.up = down;
    if (k === 's' || k === 'arrowdown') app.localInput.down = down;
    if (k === 'a' || k === 'arrowleft') app.localInput.left = down;
    if (k === 'd' || k === 'arrowright') app.localInput.right = down;

    if ((k === 'p' || k === 'escape') && down && !wasDown && app.game && !app.game.over && !app.game.sandboxChoicePending) {
      // A pending Sandbox mode choice owns the game pause. Pause hotkeys must
      // not resume the simulation behind the choice overlay.
      if (!app.room || app.isHost) {
        app.game.paused = !app.game.paused;
        ui.pausePanel?.classList.toggle('hidden', !app.game.paused);
      }
    }

    if (
      (k === ' ' || k === 'arrowup' || k === 'w') &&
      down &&
      !wasDown &&
      modeActive(app.game, 'FLAPPY BIRD')
    ) {
      if (app.room && !app.isHost) flap('right');
      else if (!app.room && app.playerCount === 2 && (k === 'arrowup' || k === 'arrowdown')) flap('right');
      else flap('left');
    }

    sendInput();
  }

  window.addEventListener('keydown', e => {
    const targetTag = e.target?.tagName?.toLowerCase();
    const typing = targetTag === 'input' || targetTag === 'textarea' || e.target?.isContentEditable;
    if (!typing && e.key.toLowerCase() === 'f' && !e.repeat) {
      e.preventDefault();
      toggleGameFullscreen();
      return;
    }
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
      e.preventDefault();
    }

    if (!e.repeat && modeActive(app.game, 'GUN MODE')) {
      if (e.key === ' ') requestGunShoot(app.room && !app.isHost ? 'RIGHT' : 'LEFT');
      else if (e.key === 'Enter' && !app.room && app.playerCount === 2) requestGunShoot('RIGHT');
    }
    setKey(e.key, true);
    app.pressed.add(e.key.toLowerCase());
  });

  window.addEventListener('keyup', e => {
    app.pressed.delete(e.key.toLowerCase());
    setKey(e.key, false);
  });

  // Browsers may not deliver keyup if the tab loses focus while a key is held.
  // Clear the held state so the next keydown can never get stuck behind it.
  window.addEventListener('blur', () => {
    app.pressed.clear();
    app.localInput = { up: false, down: false, left: false, right: false };
    sendInput();
  });

  const updatePointerPaddle = e => {
    const r = ui.canvas.getBoundingClientRect();
    app.mouseX = (e.clientX-r.left)*W/r.width;
    app.mouseY = (e.clientY-r.top)*H/r.height;
    app.mouseActive = true;
  };

  ui.canvas.addEventListener('pointerdown', e => {
    if (!app.touchDragEnabled || e.pointerType === 'touch') return;
    if (e.button !== 0) return;
    app.pointerDragging = true;
    updatePointerPaddle(e);
    try { ui.canvas.setPointerCapture(e.pointerId); } catch (_) {}
  });

  ui.canvas.addEventListener('pointermove', e => {
    if (!app.touchDragEnabled || e.pointerType === 'touch' || !app.pointerDragging) return;
    updatePointerPaddle(e);
  });

  const stopPointerDrag = () => {
    app.pointerDragging = false;
    app.mouseActive = false;
  };
  ui.canvas.addEventListener('pointerup', stopPointerDrag);
  ui.canvas.addEventListener('pointercancel', stopPointerDrag);
  ui.canvas.addEventListener('lostpointercapture', stopPointerDrag);
  ui.canvas.addEventListener('mouseleave', () => {
    if (!app.pointerDragging) app.mouseActive = false;
  });

  ui.canvas.addEventListener('click', e => {
    const rect = ui.canvas.getBoundingClientRect();
    const clickedRight = app.playerCount === 2 && e.clientX >= rect.left + rect.width / 2;
    const side = app.room ? (app.isHost ? 'LEFT' : 'RIGHT') : (clickedRight ? 'RIGHT' : 'LEFT');
    if (modeActive(app.game, 'GUN MODE')) requestGunShoot(side);
    else if (modeActive(app.game, 'FLAPPY BIRD')) flap(side.toLowerCase());
  });

  ui.canvas.addEventListener('touchstart', e => {
    e.preventDefault();
    if (!e.touches[0]) return;
    const r = ui.canvas.getBoundingClientRect();
    const touchX = e.touches[0].clientX;
    const clickedRight = app.playerCount === 2 && touchX >= r.left + r.width / 2;
    const side = app.room ? (app.isHost ? 'LEFT' : 'RIGHT') : (clickedRight ? 'RIGHT' : 'LEFT');
    if (modeActive(app.game, 'GUN MODE')) requestGunShoot(side);
    else if (modeActive(app.game, 'FLAPPY BIRD')) flap(side.toLowerCase());
    else if (app.touchDragEnabled) {
      app.mouseX = (touchX - r.left) * W / r.width;
      app.mouseY = (e.touches[0].clientY - r.top) * H / r.height;
      app.mouseActive = true;
    }
  }, { passive: false });

  ui.canvas.addEventListener('touchmove', e => {
    if (app.touchDragEnabled && e.touches[0] && !modeActive(app.game, 'FLAPPY BIRD')) {
      const r = ui.canvas.getBoundingClientRect();
      app.mouseX=(e.touches[0].clientX-r.left)*W/r.width;
      app.mouseY = (e.touches[0].clientY - r.top) * H / r.height;
      app.mouseActive = true;
    }
  }, { passive: true });

  ui.canvas.addEventListener('touchend', e => {
    if (!e.touches.length) app.mouseActive = false;
  }, { passive: true });

  // Settings panel and saved Touch Drag preference.
  const settingsButton = document.getElementById('settings-button');
  const settingsOverlay = document.getElementById('settings-overlay');
  const touchDragToggle = document.getElementById('touch-drag-toggle');
  const touchDragStatus = document.getElementById('touch-drag-status');
  const autoEquipToggle = document.getElementById('auto-equip-toggle');
  const autoEquipStatus = document.getElementById('auto-equip-status');
  const syncTouchDragSetting = () => {
    if (touchDragToggle) {
      touchDragToggle.checked = app.touchDragEnabled;
      touchDragToggle.setAttribute('aria-checked', String(app.touchDragEnabled));
    }
    if (touchDragStatus) touchDragStatus.textContent = app.touchDragEnabled ? 'Enabled' : 'Disabled';
    const autoEquipEnabled = localStorage.getItem('rp-auto-equip') === 'true';
    if (autoEquipToggle) {
      autoEquipToggle.checked = autoEquipEnabled;
      autoEquipToggle.setAttribute('aria-checked', String(autoEquipEnabled));
    }
    if (autoEquipStatus) autoEquipStatus.textContent = autoEquipEnabled ? 'Enabled' : 'Disabled';
  };
  const closeSettings = () => settingsOverlay?.classList.remove('open');
  settingsButton?.addEventListener('click', () => {
    syncTouchDragSetting();
    settingsOverlay?.classList.add('open');
  });
  touchDragToggle?.addEventListener('change', () => {
    app.touchDragEnabled = touchDragToggle.checked;
    localStorage.setItem('rp-touch-drag', String(app.touchDragEnabled));
    if (!app.touchDragEnabled) {
      app.pointerDragging = false;
      app.mouseActive = false;
    }
    syncTouchDragSetting();
  });
  autoEquipToggle?.addEventListener('change', () => {
    localStorage.setItem('rp-auto-equip', String(autoEquipToggle.checked));
    syncTouchDragSetting();
  });
  document.getElementById('settings-close')?.addEventListener('click', closeSettings);
  settingsOverlay?.addEventListener('click', e => {
    if (e.target === settingsOverlay) closeSettings();
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') closeSettings();
  });
  syncTouchDragSetting();

  // Remaining menu button connections.
  ui.leaveBtn?.addEventListener('click', () => {
    leaveParty().catch(sayError);
  });

  ui.readyBtn?.addEventListener('click', async () => {
    if (!app.room || app.roomPlayers.length !== 2 || !app.user) return;
    const nextReady = !app.readyByPlayer[app.user.id];
    app.readyByPlayer[app.user.id] = nextReady;
    renderLobby();
    try {
      await app.roomChannel?.send({
        type: 'broadcast',
        event: 'ready-state',
        payload: { playerId: app.user.id, ready: nextReady }
      });
    } catch (error) {
      app.readyByPlayer[app.user.id] = false;
      renderLobby();
      sayError(error);
    }
  });

  ui.startBtn?.addEventListener('click', () => {
    if (!app.isHost || !app.roomPlayers.length ||
        !app.roomPlayers.every(p => app.readyByPlayer[p.player_id] === true)) return;
    renderStyle();
  });

  ui.helpBtn?.addEventListener('click', () => ui.helpPanel?.classList.remove('hidden'));
  ui.helpCloseBtn?.addEventListener('click', () => ui.helpPanel?.classList.add('hidden'));
  ui.helpPanel?.addEventListener('click', event => {
    if (event.target === ui.helpPanel) ui.helpPanel.classList.add('hidden');
  });

  ui.normalBtn?.addEventListener('click', () => {
    app.gameMode = 'NORMAL';

    if (app.room && app.isHost) {
      startHostedGame();
    } else {
      startMatch('NORMAL');
    }
  });

  byId('sandbox-choice-settings')?.addEventListener('click', event => {
    const g = app.game; if (!g?.sandboxPendingMode) return;
    const zoneButton = event.target.closest('button[data-zone-count]');
    if (zoneButton) { submitSandboxModeChoice(g.sandboxPendingMode, { zoneCount: Number(zoneButton.dataset.zoneCount) }); return; }
    if (event.target.closest('button[data-apply-settings]')) { submitSandboxModeChoice(g.sandboxPendingMode, { ballSize: Number(byId('sandbox-ball-size-slider')?.value || PH) }); }
  });

  byId('sandbox-choice-options')?.addEventListener('click', event => {
    const button = event.target.closest('button[data-mode]'); if (!button || !app.game?.sandboxChoicePending) return;
    const mode = button.dataset.mode;
    if (mode === 'SPEED BALL' || mode === 'BIG BALLS') showSandboxModeSettings(mode);
    else submitSandboxModeChoice(mode, {});
  });
  ui.sandboxBtn?.addEventListener('click', () => { show(ui.sandboxTarget); });
  ui.sandboxTargetBackBtn?.addEventListener('click', () => show(ui.style));
  document.querySelectorAll('.sandbox-target-button').forEach(button => {
    button.addEventListener('click', () => {
      const target = Number(button.dataset.target);
      if (![1,3,5,7,10].includes(target)) return;
      app.sandboxTargetScore = target;
      app.gameMode = 'SANDBOX';
      if (app.room && app.isHost) startHostedGame();
      else startMatch('SANDBOX');
    });
  });

  ui.chaosBtn?.addEventListener('click', () => {
    app.gameMode = 'CHAOS';

    if (app.room && app.isHost) {
      startHostedGame();
    } else {
      startMatch('CHAOS');
    }
  });

  ui.backBtn?.addEventListener('click', () => {
    show(app.room ? ui.lobby : ui.home);
  });

  function goToMainMenu() {
    stopLoop();
    ui.pausePanel?.classList.add('hidden');

    if (app.room) {
      leaveParty().catch(sayError);
    } else {
      app.game = null;
      app.pressed.clear();
      if (ui.pausePanel) ui.pausePanel.classList.add('hidden');
      show(ui.home);
    }
  }

  ui.mainMenuBtn?.addEventListener('click', goToMainMenu);
  ui.gameoverMenuBtn?.addEventListener('click', goToMainMenu);

  ui.playAgainBtn?.addEventListener('click', () => {
    if (app.room) {
      if (app.isHost) {
        resetRoomToLobby().catch(sayError);
      } else {
        alert('Wait for the host to start the next game.');
      }
    } else {
      startMatch(app.gameMode);
    }
  });

  const ACCOUNT_EMAIL_DOMAIN='@accounts.rainbowpong.invalid';
  const accountEmail=name=>name.trim().toLowerCase()+ACCOUNT_EMAIL_DOMAIN;
  const validUsername=name=>/^[A-Za-z0-9_]{3,20}$/.test(name);
  function showAuth(message=''){setText(ui.authMessage,message);if(ui.authPassword)ui.authPassword.value='';show(ui.auth);}
  function enterAccount(name,message=''){app.currentAccount=name;app.nickname=name;if(ui.nickname){ui.nickname.value=name;ui.nickname.readOnly=true;}setText(ui.welcome,`Welcome, ${name}!`);setText(ui.accountMessage,message);setText(ui.menuWelcome,`WELCOME ${name.toUpperCase()} • LEVEL ${app.currentLevel || 1}`);show(ui.account);}
  async function loadSignedInAccount(){if(!client){showAuth('Could not connect to the account service. Refresh and try again.');return;}try{const {data,error}=await client.auth.getSession();if(error)throw error;const user=data.session?.user;if(!user||user.is_anonymous){if(user?.is_anonymous)await client.auth.signOut();app.user=null;app.currentAccount=null;showAuth();return;}app.user=user;await refreshProgress();enterAccount(app.currentAccount,'You are already logged in.');}catch(e){console.error('Session restore failed:',e);showAuth(e?.message||'Could not restore your account. Please log in again.');}}
  ui.signupBtn?.addEventListener('click',async()=>{const name=(ui.authUsername?.value||'').trim(),password=ui.authPassword?.value||'';if(!validUsername(name)){setText(ui.authMessage,'Username must be 3–20 letters, numbers, or underscores.');return;}if(password.length<8){setText(ui.authMessage,'Password must be at least 8 characters.');return;}if(!client){setText(ui.authMessage,'Account service unavailable. Refresh and try again.');return;}ui.signupBtn.disabled=true;ui.loginBtn.disabled=true;setText(ui.authMessage,'Creating your account...');try{const {data,error}=await client.auth.signUp({email:accountEmail(name),password,options:{data:{username:name}}});if(error)throw error;if(!data.session||!data.user||data.user.is_anonymous){setText(ui.authMessage,'Account created, but no session started. Confirm that Email confirmation is OFF, then log in.');return;}app.user=data.user;await refreshProgress();enterAccount(app.currentAccount,'Account created successfully. Your username cannot be changed.');if(ui.authPassword)ui.authPassword.value='';}catch(e){console.error('Sign-up failed:',e);const m=e?.message||'Could not create your account.';setText(ui.authMessage,/already registered|already exists|user already/i.test(m)||e?.code==='23505'?'That username is already taken. Choose another or log in.':m);}finally{ui.signupBtn.disabled=false;ui.loginBtn.disabled=false;}});
  ui.loginBtn?.addEventListener('click',async()=>{const name=(ui.authUsername?.value||'').trim(),password=ui.authPassword?.value||'';if(!validUsername(name)){setText(ui.authMessage,'Enter a valid username (3–20 letters, numbers, or underscores).');return;}if(!password){setText(ui.authMessage,'Enter your password.');return;}if(!client){setText(ui.authMessage,'Account service unavailable. Refresh and try again.');return;}ui.signupBtn.disabled=true;ui.loginBtn.disabled=true;setText(ui.authMessage,'Logging in...');try{const {data,error}=await client.auth.signInWithPassword({email:accountEmail(name),password});if(error)throw error;if(!data.user||data.user.is_anonymous)throw new Error('No permanent account was returned.');app.user=data.user;await refreshProgress();enterAccount(app.currentAccount,'You are now logged in.');if(ui.authPassword)ui.authPassword.value='';}catch(e){console.error('Login failed:',e);setText(ui.authMessage,'Incorrect username or password, or the account could not be reached.');}finally{ui.signupBtn.disabled=false;ui.loginBtn.disabled=false;}});
  ui.continueBtn?.addEventListener('click',()=>{if(!app.currentAccount||!app.user||app.user.is_anonymous){showAuth('Please log in to continue.');return;}setText(ui.menuWelcome,`WELCOME ${app.currentAccount.toUpperCase()} • LEVEL ${app.currentLevel || 1}`);show(ui.home);});
  ui.logoutBtn?.addEventListener('click',async()=>{if(app.room)await leaveParty();try{if(client){const {error}=await client.auth.signOut();if(error)throw error;}app.user=null;app.currentAccount=null;app.nickname='Player';if(ui.nickname){ui.nickname.value='';ui.nickname.readOnly=true;}showAuth('You have been logged out.');}catch(e){console.error('Logout failed:',e);setText(ui.accountMessage,'Logout failed. Please try again.');}});
  ui.accountBtn?.addEventListener('click',()=>{if(app.currentAccount)enterAccount(app.currentAccount,'Your account is active.');else showAuth();});
  ui.leaderboardBtn?.addEventListener('click',()=>{show(ui.leaderboard);refreshLeaderboard().catch(error=>setText(ui.leaderboardMessage,error.message));});
  ui.leaderboardBackBtn?.addEventListener('click',()=>show(ui.home));

  ui.onePlayerBtn?.addEventListener('click', () => { app.localPlayers = 1; renderDifficulty(); });
  ui.twoPlayerBtn?.addEventListener('click', () => { app.localPlayers = 2; renderStyle(); });
  document.querySelectorAll('.difficulty-button').forEach(button => {
    button.addEventListener('click', () => {
      const selected = button.dataset.difficulty;
      if (!BOT_DIFFICULTIES[selected]) return;
      app.botDifficulty = selected;
      renderStyle();
    });
  });
  ui.difficultyBackBtn?.addEventListener('click', () => show(ui.home));
  ui.pauseBtn?.addEventListener('click', () => { if (app.game && (!app.room || app.isHost)) { app.game.paused = true; ui.pausePanel.classList.remove('hidden'); } });

  // Fullscreen changes only the presentation size. The canvas stays at its
  // fixed 800x500 internal resolution, so physics and hit detection are unchanged.
  async function toggleGameFullscreen() {
    const fullscreenRoot = byId('app');
    try {
      if (document.fullscreenElement === fullscreenRoot) {
        await document.exitFullscreen();
      } else if (fullscreenRoot?.requestFullscreen) {
        if (document.fullscreenElement) await document.exitFullscreen();
        await fullscreenRoot.requestFullscreen();
      }
    } catch (error) {
      console.warn('Rainbow Pong could not change fullscreen mode:', error);
    }
  }

  function syncFullscreenButton() {
    const active = document.fullscreenElement === byId('app');
    if (ui.fullscreenBtn) {
      ui.fullscreenBtn.textContent = active ? '⛶ EXIT FULLSCREEN' : '⛶ FULLSCREEN';
      ui.fullscreenBtn.setAttribute('aria-label', active ? 'Exit fullscreen' : 'Enter fullscreen');
    }
  }

  ui.fullscreenBtn?.addEventListener('click', toggleGameFullscreen);
  document.addEventListener('fullscreenchange', syncFullscreenButton);
  ui.resumeBtn?.addEventListener('click', () => { if (app.game) app.game.paused = false; ui.pausePanel.classList.add('hidden'); });
  ui.restartBtn?.addEventListener('click', () => { if (app.game && (!app.room || app.isHost)) { startMatch(app.gameMode); ui.pausePanel.classList.add('hidden'); } });
  ui.pauseMenuBtn?.addEventListener('click', () => { ui.pausePanel.classList.add('hidden'); goToMainMenu(); });

  if(client){client.auth.onAuthStateChange((_event,session)=>{app.user=session?.user||null;if(!session?.user)app.currentAccount=null;});}
  loadSignedInAccount();

  console.log('Rainbow Pong browser client loaded.');
})();
