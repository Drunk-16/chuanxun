(() => {
  'use strict';

  const STORAGE_KEY = 'zika-chuanxun-v2';
  const MAX_STICKERS = 60;

  const DEFAULT_GROUPS = [
    { id: 'g1', name: '日常' },
    { id: 'g2', name: '关心' },
    { id: 'g3', name: '晚安' },
  ];

  const DEFAULT_CARDS = [
    ['g1', '在呢。'],
    ['g1', '刚刚在忙，现在看到啦。'],
    ['g1', '今天过得怎么样？'],
    ['g1', '说来听听。'],
    ['g1', '嗯，我听着。'],
    ['g1', '好呀，都听你的。'],
    ['g1', '真的假的？'],
    ['g1', '那你打算怎么办？'],
    ['g1', '我陪你。'],
    ['g1', '别急，慢慢来。'],
    ['g1', '那就这么说定了。'],
    ['g1', '我刚好也在想这件事。'],
    ['g1', '有点意思。'],
    ['g1', '我记住了。'],
    ['g1', '你决定就好。'],
    ['g1', '我站你这边。'],
    ['g2', '吃饭了吗？'],
    ['g2', '记得喝水。'],
    ['g2', '早点睡，别熬夜。'],
    ['g2', '抱抱。'],
    ['g2', '今天累不累？'],
    ['g2', '别一个人扛着。'],
    ['g2', '想说什么都可以。'],
    ['g2', '慢慢说，不着急。'],
    ['g2', '今天也辛苦了。'],
    ['g2', '先照顾好自己。'],
    ['g3', '晚安，做个好梦。'],
    ['g3', '睡吧，我在。'],
    ['g3', '明天见。'],
    ['g3', '梦里也要有我。'],
  ];

  const DICE_OPTIONS = ['可以', '不可以', '不确定', '再想想', '顺其自然', '听你的'];
  const ADVANCED_SCHEMA = [
    { section: '主动消息' },
    { type: 'percent', key: 'proactiveChance', label: '主动发信息概率' },
    { type: 'time', key: 'proactiveMin', unitKey: 'proactiveMinUnit', label: '主动消息最短间隔', units: ['m', 'h'] },
    { type: 'time', key: 'proactiveMax', unitKey: 'proactiveMaxUnit', label: '主动消息最长间隔', units: ['m', 'h'] },
    { type: 'select', key: 'proactiveSpecial', label: '主动消息特殊显示', options: [['text', '文字（启讯）'], ['icon', '图标（※）'], ['off', '不开启']] },
    { section: '来电' },
    { type: 'switch', key: 'callEnabled', label: '对方主动来电', hint: '关掉后只发消息、不再来电' },
    { type: 'percent', key: 'callChance', label: '主动来电概率' },
    { type: 'time', key: 'callInterval', unitKey: 'callUnit', label: '来电间隔', units: ['s', 'm', 'h'] },
    { section: '回复行为' },
    { type: 'switch', key: 'combineEnabled', label: '开启拼字卡', hint: '部分回复会把多条字卡拼成一条发出' },
    { type: 'percent', key: 'combineChance', label: '拼字卡概率' },
    { type: 'num', key: 'combineMin', label: '每条最少拼几条字卡', suffix: '条' },
    { type: 'num', key: 'combineMax', label: '每条最多拼几条字卡', suffix: '条' },
    { type: 'select', key: 'readStyle', label: '已读显示', options: [['text', '文字'], ['icon', '图标 ☆/★'], ['off', '不开启']] },
    { type: 'switch', key: 'quoteEnabled', label: '开启引用' },
    { type: 'percent', key: 'quoteChance', label: '引用概率' },
    { section: '对方主动行为' },
    { type: 'switch', key: 'absorbEnabled', label: '对方将你说过的话加入字卡' },
    { type: 'percent', key: 'absorbChance', label: '加入字卡概率' },
    { type: 'percent', key: 'patChance', label: '拍一拍概率' },
    { type: 'link', key: 'patTexts', label: '对方拍一拍内容' },
    { type: 'percent', key: 'redPacketChance', label: '主动发红包概率' },
    { type: 'percent', key: 'transferChance', label: '主动转账概率' },
    { section: '朋友圈' },
    { type: 'switch', key: 'momentsEnabled', label: '朋友圈发布是否开启', hint: '关闭后对方不会自动发朋友圈' },
    { type: 'time', key: 'momentPostMin', unitKey: 'momentPostMinUnit', label: '发布最短间隔', units: ['m', 'h'] },
    { type: 'time', key: 'momentPostMax', unitKey: 'momentPostMaxUnit', label: '发布最长间隔', units: ['m', 'h'] },
    { type: 'num', key: 'momentContentMin', label: '内容最少条数', suffix: '条' },
    { type: 'num', key: 'momentContentMax', label: '内容最多条数', suffix: '条' },
    { type: 'percent', key: 'likeChance', label: '点赞概率' },
    { type: 'percent', key: 'commentChance', label: '评论概率' },
  ];

  const $ = (id) => document.getElementById(id);
  const messagesEl = $('messages');
  const inputEl = $('msgInput');
  const statusEl = $('status');
  const plusPanel = $('plusPanel');
  const emojiRow = $('emojiRow');

  let state = loadState();
  let typingEl = null;
  let replyTimer = null;
  let seqToken = 0;
  let toastTimer = null;
  let bannerTimer = null;
  let pendingQuote = null;
  let menuMsg = null;
  let menuOpenedAt = 0;
  let pressTimer = null;
  let pressStart = null;
  let diceBusy = false;
  let libGroup = 'all';
  let libQuery = '';
  let libSelected = new Set();
  let askMode = 'single';
  let lastActivity = Date.now();
  let lastCallAt = Date.now();
  let callState = 'idle';
  let callStartedAt = 0;
  let callTimer = null;
  let callTimeout = null;
  let callAnswerTimer = null;
  let callAutoHangupTimer = null;
  let nextProactiveAt = 0;
  let nextMomentAt = 0;
  let callMuted = false;
  let callMinimized = false;
  let activeTab = 'messages';
  let chatStatus = '在线';

  // ---------- default stickers ----------
  function builtinStickers() {
    return [
      { id: 'st1', name: '小黄', dataUrl: svgSticker('chick') },
      { id: 'st2', name: '小白', dataUrl: svgSticker('ghost') },
      { id: 'st3', name: '比心', dataUrl: svgSticker('heart') },
    ];
  }

  function svgSticker(kind) {
    let inner = '';
    if (kind === 'chick') {
      inner = '<ellipse cx="64" cy="66" rx="44" ry="40" fill="#FFD95E"/>' +
        '<ellipse cx="64" cy="82" rx="24" ry="20" fill="#FFE9A8"/>' +
        '<circle cx="48" cy="58" r="4.6" fill="#2b2b2b"/><circle cx="80" cy="58" r="4.6" fill="#2b2b2b"/>' +
        '<circle cx="49.6" cy="56.4" r="1.4" fill="#fff"/><circle cx="81.6" cy="56.4" r="1.4" fill="#fff"/>' +
        '<path d="M59 70h10l-5 7z" fill="#F5A623"/>' +
        '<path d="M30 92c-8-2-14-9-15-18" stroke="#E8B93C" stroke-width="4" fill="none" stroke-linecap="round"/>';
    } else if (kind === 'ghost') {
      inner = '<path d="M64 18c-22 0-36 18-36 40v34l10-8 10 8 10-8 10 8 10-8 10 8 2-34c0-22-14-40-36-40z" fill="#FFFFFF"/>' +
        '<circle cx="51" cy="52" r="5" fill="#2b2b2b"/><circle cx="77" cy="52" r="5" fill="#2b2b2b"/>' +
        '<ellipse cx="64" cy="70" rx="8" ry="6" fill="#FFB4C0"/>';
    } else {
      inner = '<path d="M64 104S22 78 22 50c0-16 12-26 26-26 8 0 13 4 16 9 3-5 8-9 16-9 14 0 26 10 26 26 0 28-42 54-42 54z" fill="#FF8FA3"/>' +
        '<circle cx="51" cy="50" r="4" fill="#5b1f2a"/><circle cx="77" cy="50" r="4" fill="#5b1f2a"/>' +
        '<path d="M56 62c3 4 13 4 16 0" stroke="#5b1f2a" stroke-width="3" fill="none" stroke-linecap="round"/>';
    }
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">' + inner + '</svg>';
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }

  // ---------- state ----------
  function defaultState() {
    const chId = 'ch1';
    const messages = [];
    return {
      title: '字卡传讯',
      them: '阿岚',
      me: '小满',
      myAvatar: '',
      background: '',
      deskWallpaper: '',
      momentsCover: '',
      meId: 'wxid_' + Math.random().toString(36).slice(2, 10),
      meStatus: '',
      walletBalance: 888.88,
      myBubbleColor: '#95ec69',
      themBubbleColor: '#ffffff',
      myTextColor: '',
      themTextColor: '',
      settings: {
        delayMin: 3,
        delayMax: 5,
        delayUnit: 's',
        proactiveChance: 44,
        proactiveMin: 5,
        proactiveMinUnit: 'm',
        proactiveMax: 30,
        proactiveMaxUnit: 'm',
        proactiveSpecial: 'off',
        callEnabled: true,
        callChance: 75,
        callInterval: 10,
        callUnit: 'm',
        autoHangup: true,
        hangupChance: 40,
        hangupMin: 6,
        hangupMinUnit: 's',
        hangupMax: 20,
        hangupMaxUnit: 's',
        combineEnabled: true,
        combineChance: 89,
        combineMin: 2,
        combineMax: 2,
        readStyle: 'text',
        quoteEnabled: true,
        quoteChance: 86,
        absorbEnabled: true,
        absorbChance: 11,
        darkMode: false,
        patChance: 15,
        redPacketChance: 9,
        transferChance: 8,
        momentsEnabled: true,
        momentPostMin: 30,
        momentPostMinUnit: 'm',
        momentPostMax: 6,
        momentPostMaxUnit: 'h',
        momentContentMin: 1,
        momentContentMax: 5,
        likeChance: 30,
        commentChance: 25,
        likeDelayMin: 10,
        likeDelayMinUnit: 's',
        likeDelayMax: 1,
        likeDelayMaxUnit: 'm',
        keepAlive: false,
        pushEnabled: false,
      },
      patTexts: [
        '拍了拍你的头',
        '戳了戳你的脸',
        '拍了拍你的肩',
        '揉了揉你的头发',
        '捏了捏你的脸',
        '拍了拍你的背',
        '抱了抱你',
        '碰了碰你的手',
        '拍了拍你的脑袋',
        '戳了戳你',
        '拍了拍你并说想你了',
        '揉了揉你的脸',
        '拍了拍你的腿',
        '敲了敲你的脑袋',
        '在你身后站了一会儿',
      ],
      letters: [
        { id: 'l1', from: 'them', text: '有空的时候，写封信给我吧。不着急，我等着。', ts: Date.now() },
      ],
      groups: DEFAULT_GROUPS.map((g) => ({ ...g })),
      cards: DEFAULT_CARDS.map(([groupId, text], i) => ({ id: 'c' + i, groupId, text })),
      stickers: builtinStickers(),
      characters: [{ id: chId, name: '阿岚', avatar: '', statuses: ['在线'], customCss: '', messages, unread: 0 }],
      activeCharId: chId,
      moments: [
        { id: 'mo1', authorId: chId, text: '今天路过一家很安静的小店，下次带你去。', image: '', ts: Date.now() - 2 * 3600000, liked: false, likes: 3, comments: [] },
        { id: 'mo2', authorId: chId, text: '晚安。', image: '', ts: Date.now() - 20 * 3600000, liked: false, likes: 1, comments: [] },
      ],
      messages,
    };
  }

  function normalizeMessages(list) {
    return Array.isArray(list) ? list.filter(isValidMessage).map(normalizeMessage) : [];
  }

  function normalizeMoments(list) {
    if (!Array.isArray(list)) return null;
    return list
      .filter((p) => p && typeof p.text === 'string')
      .map((p) => ({
        id: String(p.id || uid('mo')),
        authorId: String(p.authorId || 'me'),
        text: String(p.text).slice(0, 500),
        image: typeof p.image === 'string' && p.image.startsWith('data:image/') ? p.image : '',
        ts: Number(p.ts) || Date.now(),
        liked: Boolean(p.liked),
        likes: Math.max(0, Math.round(Number(p.likes) || 0)),
        likedBy: Array.isArray(p.likedBy)
          ? [...new Set(p.likedBy.map(String))].slice(0, 20)
          : (p.liked ? ['me'] : []),
        comments: Array.isArray(p.comments)
          ? p.comments.filter((c) => c && typeof c.text === 'string').map((c) => ({
              id: String(c.id || uid('cm')),
              by: String(c.by || 'me'),
              text: String(c.text).slice(0, 200),
              ts: Number(c.ts) || Date.now(),
            }))
          : [],
      }));
  }

  function normalizeStatuses(value) {
    const raw = Array.isArray(value) ? value : typeof value === 'string' ? [value] : [];
    const list = raw.map((s) => String(s).trim().slice(0, 30)).filter(Boolean).slice(0, 50);
    return list.length ? list : ['在线'];
  }

  function pickStatus(c) {
    const list = c && Array.isArray(c.statuses) && c.statuses.length ? c.statuses : ['在线'];
    return list[Math.floor(Math.random() * list.length)];
  }

  function statusForChar(c) {
    const list = c && Array.isArray(c.statuses) && c.statuses.length ? c.statuses : ['在线'];
    if (c.statusText && list.includes(c.statusText)) return c.statusText;
    const picked = pickStatus(c);
    if (c) c.statusText = picked;
    return picked;
  }

  function maybeShiftStatus(c) {
    if (!c || !Array.isArray(c.statuses) || c.statuses.length < 2) return;
    if (Math.random() > 0.35) return;
    const others = c.statuses.filter((s) => s !== c.statusText);
    if (!others.length) return;
    c.statusText = others[Math.floor(Math.random() * others.length)];
    if (c.id === state.activeCharId) {
      chatStatus = c.statusText;
      if (statusEl) statusEl.textContent = chatStatus;
    }
  }

  function applyCharCss() {
    let el = document.getElementById('charCustomCss');
    if (!el) {
      el = document.createElement('style');
      el.id = 'charCustomCss';
      document.head.appendChild(el);
    }
    const c = activeChar();
    const css = c && c.customCss ? String(c.customCss) : '';
    el.textContent = css.replace(/<\/style/gi, '<\\/style');
  }

  function loadState() {
    const base = defaultState();
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return base;
      const saved = JSON.parse(raw);
      if (!saved || typeof saved !== 'object') return base;

      const groups = Array.isArray(saved.groups) && saved.groups.length
        ? saved.groups.filter((g) => g && typeof g.name === 'string' && g.name.trim()).map((g) => ({
            id: String(g.id || uid('g')),
            name: String(g.name).trim().slice(0, 12),
          }))
        : base.groups;

      const groupIds = new Set(groups.map((g) => g.id));
      const fallbackGroup = groups[0].id;

      const cards = Array.isArray(saved.cards)
        ? saved.cards.filter((c) => c && typeof c.text === 'string' && c.text.trim()).map((c) => ({
            id: String(c.id || uid('c')),
            groupId: groupIds.has(c.groupId) ? c.groupId : fallbackGroup,
            text: String(c.text).trim().slice(0, 300),
          }))
        : base.cards;

      const stickers = Array.isArray(saved.stickers)
        ? saved.stickers.filter((s) => s && typeof s.dataUrl === 'string' && s.dataUrl.startsWith('data:image/')).map((s) => ({
            id: String(s.id || uid('s')),
            name: String(s.name || '表情').slice(0, 30),
            dataUrl: s.dataUrl,
          }))
        : base.stickers;

      const legacyMessages = normalizeMessages(saved.messages);
      let characters = Array.isArray(saved.characters)
        ? saved.characters
            .filter((c) => c && typeof c.name === 'string' && c.name.trim())
            .map((c) => ({
              id: String(c.id || uid('ch')),
              name: String(c.name).trim().slice(0, 12),
              avatar: typeof c.avatar === 'string' && c.avatar.startsWith('data:image/') ? c.avatar : '',
              statuses: normalizeStatuses(c.statuses),
              statusText: typeof c.statusText === 'string' ? c.statusText.slice(0, 20) : '',
              customCss: typeof c.customCss === 'string' ? c.customCss.slice(0, 4000) : '',
              messages: normalizeMessages(c.messages),
              unread: clampInt(c.unread, 0, 999, 0),
              chatCleared: !!c.chatCleared,
            }))
        : [{ id: uid('ch'), name: textOr(saved.them, base.them, 12), avatar: '', messages: legacyMessages }];
      if (!characters.length) characters = base.characters;

      const activeCharId = characters.some((c) => c.id === saved.activeCharId)
        ? saved.activeCharId
        : characters[0].id;
      const activeChar = characters.find((c) => c.id === activeCharId) || characters[0];

      const ss = saved.settings && typeof saved.settings === 'object' ? saved.settings : {};
      const settings = { ...base.settings };
      Object.keys(base.settings).forEach((key) => {
        if (!(key in ss)) return;
        const bv = base.settings[key];
        const v = ss[key];
        if (typeof bv === 'boolean') {
          if (typeof v === 'boolean') settings[key] = v;
        } else if (typeof bv === 'number') {
          settings[key] = clampInt(v, 0, 86400, bv);
        } else if (typeof bv === 'string') {
          if (typeof v === 'string') settings[key] = v;
        }
      });
      ['proactiveMinUnit', 'proactiveMaxUnit', 'hangupMinUnit', 'hangupMaxUnit', 'momentPostMinUnit', 'momentPostMaxUnit', 'likeDelayMinUnit', 'likeDelayMaxUnit', 'delayUnit', 'callUnit'].forEach((key) => {
        if (!['s', 'm', 'h'].includes(settings[key])) settings[key] = base.settings[key];
      });
      if (!['text', 'icon', 'off'].includes(settings.proactiveSpecial)) settings.proactiveSpecial = 'off';
      if (!['text', 'icon', 'off'].includes(settings.readStyle)) settings.readStyle = 'text';
      if (settings.delayMax < settings.delayMin) {
        const t = settings.delayMin;
        settings.delayMin = settings.delayMax;
        settings.delayMax = t;
      }

      const patTexts = Array.isArray(saved.patTexts)
        ? saved.patTexts.filter((t) => typeof t === 'string' && t.trim()).map((t) => t.trim().slice(0, 40)).slice(0, 60)
        : base.patTexts;

      const letters = Array.isArray(saved.letters)
        ? saved.letters.filter((l) => l && (l.from === 'me' || l.from === 'them') && typeof l.text === 'string' && l.text.trim()).map((l) => ({
            id: String(l.id || uid('l')),
            from: l.from,
            text: String(l.text).slice(0, 500),
            ts: Number(l.ts) || Date.now(),
          }))
        : base.letters;

      const moments = normalizeMoments(saved.moments) || base.moments.map((p) => ({
        ...p,
        authorId: characters[0].id,
        comments: [],
      }));

      return {
        title: textOr(saved.title, base.title, 20),
        them: activeChar.name,
        me: textOr(saved.me, base.me, 12),
        myAvatar: typeof saved.myAvatar === 'string' && saved.myAvatar.startsWith('data:image/') ? saved.myAvatar : '',
        background: typeof saved.background === 'string' && saved.background.startsWith('data:image/') ? saved.background : '',
        deskWallpaper: typeof saved.deskWallpaper === 'string' && saved.deskWallpaper.startsWith('data:image/') ? saved.deskWallpaper : '',
        momentsCover: typeof saved.momentsCover === 'string' && saved.momentsCover.startsWith('data:image/') ? saved.momentsCover : '',
        meId: typeof saved.meId === 'string' && saved.meId ? saved.meId : 'wxid_' + Math.random().toString(36).slice(2, 10),
        meStatus: textOr(saved.meStatus, '', 20),
        walletBalance: typeof saved.walletBalance === 'number' && isFinite(saved.walletBalance) ? Math.max(0, saved.walletBalance) : 888.88,
        myBubbleColor: saved.myBubbleColor === '#0099ff' || !validHex(saved.myBubbleColor) ? base.myBubbleColor : saved.myBubbleColor,
        themBubbleColor: validHex(saved.themBubbleColor) ? saved.themBubbleColor : base.themBubbleColor,
        myTextColor: validHex(saved.myTextColor) ? saved.myTextColor : '',
        themTextColor: validHex(saved.themTextColor) ? saved.themTextColor : '',
        settings,
        patTexts,
        groups,
        cards,
        stickers,
        messages: activeChar.messages,
        letters,
        characters,
        activeCharId,
        moments,
      };
    } catch (e) {
      return base;
    }
  }

  function textOr(value, fallback, max) {
    return typeof value === 'string' && value.trim() ? value.trim().slice(0, max) : fallback;
  }

  function validHex(value) {
    return typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value);
  }

  function clampInt(value, min, max, fallback) {
    const n = Math.round(Number(value));
    if (!Number.isFinite(n)) return fallback;
    return Math.min(max, Math.max(min, n));
  }

  function toMs(value, unit) {
    const factor = unit === 'h' ? 3600000 : unit === 'm' ? 60000 : 1000;
    return Math.min(2147480000, Math.round(value * factor));
  }

  function delayRandMs() {
    const s = state.settings;
    const a = toMs(s.delayMin, s.delayUnit);
    const b = toMs(s.delayMax, s.delayUnit);
    return rand(Math.min(a, b), Math.max(a, b));
  }

  function fmtDuration(totalSeconds) {
    const s = Math.max(0, Math.round(totalSeconds));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    return (h ? h + ':' : '') + pad(m) + ':' + pad(sec);
  }

  function hexToRgb(hex) {
    const v = hex.replace('#', '');
    return {
      r: parseInt(v.slice(0, 2), 16),
      g: parseInt(v.slice(2, 4), 16),
      b: parseInt(v.slice(4, 6), 16),
    };
  }

  function luminance(hex) {
    const { r, g, b } = hexToRgb(hex);
    const f = (c) => {
      const x = c / 255;
      return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  }

  function textColorFor(hex) {
    return luminance(hex) > 0.58 ? '#1a1a1a' : '#ffffff';
  }

  function applyTheme() {
    const root = document.documentElement;
    root.style.setProperty('--my-bubble', state.myBubbleColor);
    root.style.setProperty('--them-bubble', state.themBubbleColor);
    root.style.setProperty('--my-text', state.myTextColor || textColorFor(state.myBubbleColor));
    root.style.setProperty('--them-text', state.themTextColor || textColorFor(state.themBubbleColor));

    if (state.background) {
      messagesEl.style.backgroundImage = 'url("' + state.background + '")';
      messagesEl.style.backgroundSize = 'cover';
      messagesEl.style.backgroundPosition = 'center';
    } else {
      messagesEl.style.backgroundImage = '';
      messagesEl.style.backgroundSize = '';
      messagesEl.style.backgroundPosition = '';
    }
    renderBgPreview();
  }

  let keepAudioCtx = null;
  let keepWakeLock = null;

  async function applyKeepAlive() {
    const on = !!state.settings.keepAlive;
    if (!on) {
      if (keepAudioCtx) {
        try { await keepAudioCtx.close(); } catch (e) {}
        keepAudioCtx = null;
      }
      if (keepWakeLock) {
        try { keepWakeLock.release(); } catch (e) {}
        keepWakeLock = null;
      }
      return;
    }
    try {
      if (!keepAudioCtx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) {
          keepAudioCtx = new AC();
          const osc = keepAudioCtx.createOscillator();
          const gain = keepAudioCtx.createGain();
          gain.gain.value = 0.00001;
          osc.type = 'sine';
          osc.frequency.value = 440;
          osc.connect(gain).connect(keepAudioCtx.destination);
          osc.start();
        }
      }
      if (keepAudioCtx && keepAudioCtx.state === 'suspended') await keepAudioCtx.resume();
    } catch (e) {}
    try {
      if ('wakeLock' in navigator && !keepWakeLock) {
        keepWakeLock = await navigator.wakeLock.request('screen');
        keepWakeLock.addEventListener('release', () => { keepWakeLock = null; });
      }
    } catch (e) {}
  }

  function renderBgPreview() {
    const preview = $('bgPreview');
    if (!preview) return;
    if (state.background) {
      preview.style.backgroundImage = 'url("' + state.background + '")';
      preview.style.backgroundSize = 'cover';
      preview.style.backgroundPosition = 'center';
    } else {
      preview.style.backgroundImage = '';
      preview.style.backgroundSize = '';
      preview.style.backgroundPosition = '';
    }
  }

  function renderDeskBgPreview() {
    const preview = $('deskBgPreview');
    if (!preview) return;
    if (state.deskWallpaper) {
      preview.style.backgroundImage = 'url("' + state.deskWallpaper + '")';
      preview.style.backgroundSize = 'cover';
      preview.style.backgroundPosition = 'center';
    } else {
      preview.style.backgroundImage = '';
      preview.style.backgroundSize = '';
      preview.style.backgroundPosition = '';
    }
  }

  function applyDeskWallpaper() {
    const desk = $('desktop');
    if (!desk) return;
    if (state.deskWallpaper) {
      desk.style.backgroundImage = 'url("' + state.deskWallpaper + '")';
      desk.style.backgroundSize = 'cover';
      desk.style.backgroundPosition = 'center';
    } else {
      desk.style.backgroundImage = '';
      desk.style.backgroundSize = '';
      desk.style.backgroundPosition = '';
    }
    renderDeskBgPreview();
  }

  function isValidMessage(m) {
    if (!m || (m.role !== 'me' && m.role !== 'them')) return false;
    if (m.kind === 'sticker') return typeof m.stickerId === 'string';
    if (m.kind === 'question') return typeof m.text === 'string' && Array.isArray(m.options);
    return typeof m.text === 'string';
  }

  function normalizeMessage(m) {
    const kinds = ['text', 'sticker', 'question', 'call', 'system', 'redpacket', 'transfer'];
    const base = {
      id: String(m.id || uid('m')),
      role: m.role,
      kind: kinds.includes(m.kind) ? m.kind : 'text',
      text: typeof m.text === 'string' ? m.text.slice(0, 300) : '',
      ts: Number(m.ts) || Date.now(),
    };
    if (base.kind === 'sticker') {
      base.stickerId = String(m.stickerId);
      base.text = '';
    } else if (base.kind === 'question') {
      base.options = (Array.isArray(m.options) ? m.options : []).map((o) => String(o).slice(0, 100));
      base.multi = Boolean(m.multi);
      base.selected = Array.isArray(m.selected) ? m.selected.map(Number).filter((n) => n >= 0 && n < base.options.length) : [];
    } else if (base.kind === 'redpacket' || base.kind === 'transfer') {
      base.text = '';
      base.amount = Math.max(0, Number(m.amount) || 0);
      base.received = Boolean(m.received);
      if (typeof m.greeting === 'string' && m.greeting.trim()) base.greeting = m.greeting.slice(0, 20);
    } else if (base.kind === 'text') {
      if (m.quote && typeof m.quote.text === 'string' && m.quote.text.trim()) {
        base.quote = { text: m.quote.text.slice(0, 80) };
      }
      if (m.read) base.read = true;
      if (m.proactive) base.proactive = true;
    }
    return base;
  }

  function saveState() {
    try {
      const c = activeChar();
      if (c) {
        c.messages = state.messages;
        c.name = state.them;
      }
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      return true;
    } catch (e) {
      showToast('保存失败，本机存储空间可能已满');
      return false;
    }
  }

  function activeChar() {
    if (!Array.isArray(state.characters) || !state.characters.length) return null;
    return state.characters.find((c) => c.id === state.activeCharId) || state.characters[0];
  }

  function charById(id) {
    return state.characters.find((c) => c.id === id) || null;
  }

  function authorName(id) {
    if (id === 'me') return state.me;
    const c = charById(id);
    return c ? c.name : '梦角';
  }

  function authorAvatar(id) {
    if (id === 'me') return state.myAvatar;
    const c = charById(id);
    return c ? c.avatar : '';
  }

  const avatarBlankCache = new Map();

  function imageIsBlank(img) {
    try {
      const c = document.createElement('canvas');
      c.width = 24;
      c.height = 24;
      const ctx = c.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(img, 0, 0, 24, 24);
      const d = ctx.getImageData(0, 0, 24, 24).data;
      let max = 0;
      for (let i = 0; i < d.length; i += 4) {
        if (d[i + 3] < 8) continue;
        const l = Math.max(d[i], d[i + 1], d[i + 2]);
        if (l > max) max = l;
      }
      return max < 10;
    } catch (e) {
      return false;
    }
  }

  function applyAvatar(el, url, fallbackText) {
    el.style.backgroundImage = '';
    el.textContent = fallbackText;
    if (!url) return;
    const probe = new Image();
    probe.onload = () => {
      if (!probe.naturalWidth) return;
      let blank = avatarBlankCache.get(url);
      if (blank === undefined) {
        blank = imageIsBlank(probe);
        if (avatarBlankCache.size > 120) avatarBlankCache.clear();
        avatarBlankCache.set(url, blank);
      }
      if (blank) return;
      el.textContent = '';
      el.style.backgroundImage = '';
      let img = el.querySelector('img.avatar-img');
      if (!img) {
        img = document.createElement('img');
        img.className = 'avatar-img';
        img.style.cssText = 'width:100%;height:100%;object-fit:cover;object-position:center;border-radius:inherit;';
        el.appendChild(img);
      }
      img.src = url;
    };
    probe.onerror = () => { /* 图片无法解码时保留兜底文字 */ };
    probe.src = url;
  }

  function setAvatar(el, name, url) {
    applyAvatar(el, url, initialOf(name));
  }

  function uid(prefix) {
    return (prefix || 'x') + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  }

  // ---------- helpers ----------
  function showToast(text) {
    const el = $('toast');
    el.textContent = text;
    el.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add('hidden'), 2000);
  }

  function rand(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function wait(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  function pad(n) {
    return String(n).padStart(2, '0');
  }

  function formatSep(ts) {
    const d = new Date(ts);
    const now = new Date();
    const hm = pad(d.getHours()) + ':' + pad(d.getMinutes());
    if (d.toDateString() === now.toDateString()) return hm;
    return (d.getMonth() + 1) + '月' + d.getDate() + '日 ' + hm;
  }

  function initialOf(name) {
    return (name || '字').trim().slice(0, 1) || '字';
  }

  function scrollToBottom() {
    requestAnimationFrame(() => {
      messagesEl.scrollTop = messagesEl.scrollHeight;
    });
  }

  function groupName(id) {
    const g = state.groups.find((x) => x.id === id);
    return g ? g.name : '未分组';
  }

  // ---------- header ----------
  function renderHeader() {
    document.title = state.title;
    $('themName').textContent = state.them;
    statusEl.textContent = chatStatus;
    statusEl.classList.remove('typing');
  }

  // ---------- conversations ----------
  function lastTsOf(c) {
    const m = c.messages[c.messages.length - 1];
    return m ? m.ts : 0;
  }

  function convPreview(c) {
    const m = c.messages[c.messages.length - 1];
    if (!m) return '还没有消息';
    if (m.kind === 'sticker') return '[表情]';
    if (m.kind === 'image') return '[图片]';
    if (m.kind === 'call') return '[' + m.text + ']';
    if (m.kind === 'question') return '[问问你]';
    return m.text;
  }

  function convTime(ts) {
    if (!ts) return '';
    const d = new Date(ts);
    const now = new Date();
    if (d.toDateString() === now.toDateString()) return pad(d.getHours()) + ':' + pad(d.getMinutes());
    if (d.getFullYear() === now.getFullYear()) return (d.getMonth() + 1) + '/' + d.getDate();
    return d.getFullYear() + '/' + (d.getMonth() + 1) + '/' + d.getDate();
  }

  function quoteTextOf(msg) {
    const kind = msg.kind || 'text';
    if (kind === 'sticker') {
      const st = state.stickers.find((s) => s.id === msg.stickerId);
      return '[表情]' + (st && st.name ? ' ' + st.name : '');
    }
    if (kind === 'transfer') return '[转账] ¥' + (Number(msg.amount) || 0).toFixed(2);
    if (kind === 'redpacket') return '[红包] ' + (msg.greeting || '恭喜发财，大吉大利');
    if (kind === 'image') return '[图片]';
    return msg.text || '';
  }

  function setPendingQuote(msg) {
    pendingQuote = { text: quoteTextOf(msg).slice(0, 60) };
    $('quoteBarText').textContent = pendingQuote.text;
    $('quoteBar').classList.remove('hidden');
    inputEl.focus();
  }

  function clearPendingQuote() {
    pendingQuote = null;
    const bar = $('quoteBar');
    if (bar) bar.classList.add('hidden');
  }

  function closeMsgMenu() {
    const menu = $('msgMenu');
    if (menu) menu.classList.add('hidden');
    menuMsg = null;
  }

  function openMsgMenu(row) {
    const msg = state.messages.find((m) => m.id === row.dataset.id);
    if (!msg) return;
    menuMsg = msg;
    const menu = $('msgMenu');
    menu.querySelector('[data-act="quote"]').classList.toggle('hidden', msg.kind === 'system' || msg.kind === 'call');
    menu.querySelector('[data-act="copy"]').classList.toggle('hidden', !msg.text);
    menu.classList.remove('hidden');
    const r = row.getBoundingClientRect();
    const mw = menu.offsetWidth;
    const mh = menu.offsetHeight;
    let left = Math.min(Math.max(8, r.left + 12), window.innerWidth - mw - 8);
    let top = r.top - mh - 8;
    if (top < 52) top = Math.min(r.bottom + 8, window.innerHeight - mh - 8);
    menu.style.left = left + 'px';
    menu.style.top = top + 'px';
    menuOpenedAt = Date.now();
  }

  function bannerPreview(msg) {
    const kind = msg.kind || 'text';
    if (kind === 'sticker') return '[表情]';
    if (kind === 'image') return '[图片]';
    if (kind === 'transfer') return '[转账] ¥' + (Number(msg.amount) || 0).toFixed(2);
    if (kind === 'redpacket') return '[红包] ' + (msg.greeting || '恭喜发财，大吉大利');
    return msg.text || '';
  }

  function hideMsgBanner() {
    const el = $('msgBanner');
    if (!el) return;
    el.classList.add('hidden');
    clearTimeout(bannerTimer);
    bannerTimer = null;
  }

  function showMsgBanner(c, msg) {
    const el = $('msgBanner');
    if (!el) return;
    el.dataset.charId = c.id;
    setAvatar($('msgBannerAvatar'), c.name, c.avatar);
    $('msgBannerName').textContent = c.name;
    $('msgBannerText').textContent = bannerPreview(msg);
    el.classList.remove('hidden');
    clearTimeout(bannerTimer);
    bannerTimer = setTimeout(hideMsgBanner, 4200);
  }

  function downloadJson(obj, name) {
    const blob = new Blob([JSON.stringify(obj, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  function exportCards() {
    downloadJson({
      app: 'zika-chuanxun',
      type: 'cards',
      exportedAt: Date.now(),
      groups: state.groups,
      cards: state.cards,
    }, '字卡-' + new Date().toISOString().slice(0, 10) + '.json');
    showToast('字卡已导出');
  }

  function exportStickers() {
    downloadJson({
      app: 'zika-chuanxun',
      type: 'stickers',
      exportedAt: Date.now(),
      stickers: state.stickers,
    }, '表情包-' + new Date().toISOString().slice(0, 10) + '.json');
    showToast('表情包已导出');
  }

  function exportAll() {
    downloadJson({
      app: 'zika-chuanxun',
      type: 'full',
      version: currentVersion(),
      exportedAt: Date.now(),
      data: state,
    }, '字卡传讯备份-' + new Date().toISOString().slice(0, 10) + '.json');
    showToast('数据已导出');
  }

  async function importDataFile(file) {
    if (!file) return;
    try {
      const obj = JSON.parse(await file.text());
      if (obj && obj.type === 'cards' && Array.isArray(obj.cards)) {
        const srcGroups = Array.isArray(obj.groups) ? obj.groups : [];
        const idToGroup = {};
        srcGroups.forEach((g) => {
          if (!g || !g.name) return;
          const gname = String(g.name).trim().slice(0, 20);
          let target = state.groups.find((x) => x.name === gname);
          if (!target) {
            target = { id: uid('g'), name: gname };
            state.groups.push(target);
          }
          idToGroup[g.id] = target.id;
        });
        let added = 0;
        obj.cards.forEach((c) => {
          const text = c && typeof c.text === 'string' ? c.text.trim().slice(0, 300) : '';
          if (!text || state.cards.some((x) => x.text === text)) return;
          const gid = idToGroup[c.groupId] || (state.groups[0] && state.groups[0].id);
          if (!gid) return;
          state.cards.push({ id: uid('c'), groupId: gid, text });
          added++;
        });
        saveState();
        if (!$('cardsMask').classList.contains('hidden')) renderLibList();
        showToast('已导入 ' + added + ' 条字卡');
        return;
      }
      if (obj && obj.type === 'stickers' && Array.isArray(obj.stickers)) {
        let added = 0;
        obj.stickers.forEach((s) => {
          if (state.stickers.length >= MAX_STICKERS) return;
          if (!s || typeof s.dataUrl !== 'string' || !s.dataUrl.startsWith('data:image/')) return;
          if (state.stickers.some((x) => x.dataUrl === s.dataUrl)) return;
          state.stickers.push({ id: uid('s'), name: String(s.name || '表情').slice(0, 30), dataUrl: s.dataUrl });
          added++;
        });
        saveState();
        showToast('已导入 ' + added + ' 张表情');
        return;
      }
      const data = obj && obj.type === 'full' ? obj.data : obj;
      if (!data || (!Array.isArray(data.characters) && !data.settings)) throw new Error('bad');
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      showToast('导入成功，正在刷新…');
      setTimeout(() => window.location.reload(), 600);
    } catch (e) {
      showToast('导入失败，文件格式不正确');
    }
  }

  async function checkUpdate() {
    const btn = $('btnCheckUpdate');
    const cur = currentVersion();
    btn.disabled = true;
    btn.textContent = '检查中…';
    try {
      const res = await fetch('./index.html?t=' + Date.now(), { cache: 'no-store' });
      const html = await res.text();
      const m = html.match(/app\.js\?v=(\d+)/);
      const remote = m ? Number(m[1]) : cur;
      if (remote > cur) {
        showToast('发现新版本，正在更新…');
        setTimeout(() => { window.location.href = './index.html?t=' + Date.now(); }, 700);
        return;
      }
      showToast('已是最新版本');
      btn.disabled = false;
      btn.textContent = 'v' + cur;
    } catch (e) {
      showToast('检查更新失败，请稍后再试');
      btn.disabled = false;
      btn.textContent = 'v' + cur;
    }
  }

  function currentVersion() {
    const s = document.querySelector('script[src*="app.js"]');
    const m = s && s.src.match(/[?&]v=(\d+)/);
    return m ? Number(m[1]) : 0;
  }

  function applyThemeMode() {
    const on = !!state.settings.darkMode;
    if (on) document.documentElement.setAttribute('data-theme', 'dark');
    else document.documentElement.removeAttribute('data-theme');
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', on ? '#111111' : '#fbf7e8');
  }

  function totalUnread() {
    return state.characters.reduce((n, c) => n + (c.unread || 0), 0);
  }

  function syncAppBadge() {
    const n = totalUnread();
    try {
      if (n > 0 && navigator.setAppBadge) navigator.setAppBadge(Math.min(n, 999)).catch(() => {});
      else if (n === 0 && navigator.clearAppBadge) navigator.clearAppBadge().catch(() => {});
    } catch (e) { /* 不支持角标的浏览器忽略 */ }
  }

  function renderTabBadge() {
    syncAppBadge();
    const n = totalUnread();
    const dockBadge = $('deskChatBadge');
    if (dockBadge) {
      dockBadge.textContent = n > 99 ? '99+' : String(n);
      dockBadge.classList.toggle('hidden', n === 0);
    }
    const badge = $('tabBadge');
    if (!badge) return;
    badge.textContent = n > 99 ? '99+' : String(n);
    badge.classList.toggle('hidden', n === 0);
  }

  function renderConvList() {
    const box = $('convList');
    if (!box) return;
    renderTabBadge();
    box.textContent = '';

    const q = ($('convSearch').value || '').trim().toLowerCase();
    const chars = state.characters
      .slice()
      .sort((a, b) => ((b.pinned ? 1 : 0) - (a.pinned ? 1 : 0)) || (lastTsOf(b) - lastTsOf(a)))
      .filter((c) => !(c.chatCleared && !c.unread))
      .filter((c) => {
        if (!q) return true;
        if (c.name.toLowerCase().includes(q)) return true;
        return c.messages.some((m) => m.kind === 'text' && m.text.toLowerCase().includes(q));
      });

    if (!chars.length) {
      const empty = document.createElement('div');
      empty.className = 'conv-empty';
      empty.textContent = q ? '没有找到相关消息' : '还没有梦角，点右上角 + 添加一个';
      box.appendChild(empty);
      return;
    }

    chars.forEach((c) => {
      const wrap = document.createElement('div');
      wrap.className = 'conv-swipe';

      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'conv-delete';
      del.textContent = '删除';
      del.addEventListener('click', (e) => {
        e.stopPropagation();
        deleteConversation(c);
      });
      wrap.appendChild(del);

      const row = document.createElement('div');
      row.className = 'conv-row';

      const av = document.createElement('div');
      av.className = 'conv-avatar';
      setAvatar(av, c.name, c.avatar);
      if (c.unread) {
        const dot = document.createElement('i');
        dot.className = 'conv-dot';
        dot.textContent = c.unread > 99 ? '99+' : String(c.unread);
        av.appendChild(dot);
      }

      const main = document.createElement('div');
      main.className = 'conv-main';
      const top = document.createElement('div');
      top.className = 'conv-top';
      const name = document.createElement('div');
      name.className = 'conv-name';
      name.textContent = c.name;
      const time = document.createElement('div');
      time.className = 'conv-time';
      time.textContent = convTime(lastTsOf(c));
      top.appendChild(name);
      top.appendChild(time);
      const preview = document.createElement('div');
      preview.className = 'conv-preview';
      preview.textContent = convPreview(c) || '暂无消息';

      main.appendChild(top);
      main.appendChild(preview);
      row.appendChild(av);
      row.appendChild(main);
      row.addEventListener('click', () => {
        if (row.dataset.swiped) return;
        if (row.classList.contains('is-open')) { row.classList.remove('is-open'); return; }
        openChat(c.id);
      });
      attachConvSwipe(row);
      wrap.appendChild(row);
      box.appendChild(wrap);
    });
  }

  function attachConvSwipe(row) {
    let sx = 0, sy = 0, dx = 0, active = false, wasOpen = false;
    row.addEventListener('touchstart', (e) => {
      const t = e.touches[0];
      sx = t.clientX; sy = t.clientY; dx = 0;
      wasOpen = row.classList.contains('is-open');
      active = true;
      row.style.transition = 'none';
    }, { passive: true });
    row.addEventListener('touchmove', (e) => {
      if (!active) return;
      const t = e.touches[0];
      dx = t.clientX - sx;
      if (Math.abs(t.clientY - sy) > Math.abs(dx)) return;
      const base = wasOpen ? -76 : 0;
      const x = Math.min(0, Math.max(-76, base + dx));
      row.style.transform = 'translateX(' + x + 'px)';
    }, { passive: true });
    row.addEventListener('touchend', () => {
      if (!active) return;
      active = false;
      row.style.transition = '';
      row.style.transform = '';
      if (Math.abs(dx) > 8) {
        row.dataset.swiped = '1';
        setTimeout(() => { delete row.dataset.swiped; }, 300);
      }
      const open = wasOpen ? dx <= 35 : dx < -35;
      if (open) {
        document.querySelectorAll('.conv-row.is-open').forEach((r) => { if (r !== row) r.classList.remove('is-open'); });
      }
      row.classList.toggle('is-open', open);
    });
    row.addEventListener('touchcancel', () => {
      active = false;
      row.style.transition = '';
      row.style.transform = '';
    });
  }

  function deleteConversation(c) {
    c.messages = [];
    c.unread = 0;
    c.chatCleared = true;
    if (c.id === state.activeCharId) state.messages = c.messages;
    saveState();
    renderConvList();
    renderTabBadge();
    showToast('已删除该聊天');
  }

  function renderContacts() {
    const box = $('contactList');
    if (!box) return;
    box.textContent = '';
    if (!state.characters.length) {
      const empty = document.createElement('div');
      empty.className = 'conv-empty';
      empty.textContent = '还没有梦角，点右上角 + 添加一个';
      box.appendChild(empty);
      return;
    }
    state.characters.forEach((c) => {
      const row = document.createElement('div');
      row.className = 'contact-row';
      const av = document.createElement('div');
      av.className = 'conv-avatar';
      setAvatar(av, c.name, c.avatar);
      if (c.unread) {
        const dot = document.createElement('i');
        dot.className = 'conv-dot';
        av.appendChild(dot);
      }
      const name = document.createElement('div');
      name.className = 'contact-name';
      name.textContent = c.name;
      const arrow = document.createElement('span');
      arrow.className = 'contact-arrow';
      arrow.textContent = '›';
      row.appendChild(av);
      row.appendChild(name);
      row.appendChild(arrow);
      row.addEventListener('click', () => openFriendProfile(c.id));
      box.appendChild(row);
    });
  }

  function openChat(charId) {
    const c = charById(charId);
    if (!c) return;
    cancelReplies();
    clearPendingQuote();
    closeMsgMenu();
    state.activeCharId = c.id;
    state.messages = c.messages;
    state.them = c.name;
    chatStatus = statusForChar(c);
    applyCharCss();
    if (c.chatCleared) {
      c.chatCleared = false;
      saveState();
    }
    if (c.unread) {
      c.unread = 0;
      saveState();
      renderTabBadge();
    }
    activeTab = 'chat';
    $('app').classList.remove('sub-open');
    document.querySelectorAll('.page').forEach((p) => p.classList.add('hidden'));
    $('pageChat').classList.remove('hidden');
    $('app').classList.add('chat-open');
    renderHeader();
    renderMessages();
    scrollToBottom();
  }

  let friendId = null;
  let profileReturn = 'contacts';

  function showSubPage(id) {
    document.querySelectorAll('.page').forEach((p) => p.classList.add('hidden'));
    $(id).classList.remove('hidden');
    $('app').classList.remove('chat-open');
    $('app').classList.add('sub-open');
  }

  function openChatInfo() {
    const c = activeChar();
    if (!c) return;
    setAvatar($('ciAvatar'), c.name, c.avatar);
    $('ciName').textContent = c.name;
    $('ciMute').checked = !!c.muted;
    $('ciPin').checked = !!c.pinned;
    $('ciRemind').checked = !!c.remind;
    showSubPage('pageChatInfo');
  }

  function msgSearchText(m) {
    if (m.kind === 'sticker') {
      const s = state.stickers.find((x) => x.id === m.stickerId);
      return '[表情]' + (s && s.name ? s.name : '');
    }
    if (m.kind === 'image') return '[图片]';
    if (m.kind === 'redpacket') return '[红包]' + (m.text || '');
    if (m.kind === 'transfer') return '[转账]' + (m.text || '');
    if (m.kind === 'call') return '[通话]' + (m.text || '');
    return m.text || '';
  }

  function openChatSearch() {
    if (!activeChar()) return;
    $('chatSearchInput').value = '';
    renderChatSearch('');
    showSubPage('pageChatSearch');
    setTimeout(() => $('chatSearchInput').focus(), 80);
  }

  function appendHighlighted(el, text, kw) {
    const lower = text.toLowerCase();
    let pos = 0;
    let idx = lower.indexOf(kw);
    while (idx !== -1) {
      if (idx > pos) el.appendChild(document.createTextNode(text.slice(pos, idx)));
      const mark = document.createElement('mark');
      mark.textContent = text.slice(idx, idx + kw.length);
      el.appendChild(mark);
      pos = idx + kw.length;
      idx = lower.indexOf(kw, pos);
    }
    if (pos < text.length) el.appendChild(document.createTextNode(text.slice(pos)));
  }

  function renderChatSearch(keyword) {
    const box = $('chatSearchResults');
    box.textContent = '';
    const kw = keyword.trim().toLowerCase();
    if (!kw) {
      const hint = document.createElement('div');
      hint.className = 'chat-search-empty';
      hint.textContent = '输入关键词，搜索当前聊天里的消息';
      box.appendChild(hint);
      return;
    }
    const list = state.messages.filter((m) => msgSearchText(m).toLowerCase().includes(kw)).slice().reverse();
    if (!list.length) {
      const empty = document.createElement('div');
      empty.className = 'chat-search-empty';
      empty.textContent = '没有找到「' + keyword.trim() + '」相关内容';
      box.appendChild(empty);
      return;
    }
    list.forEach((m) => {
      const item = document.createElement('button');
      item.type = 'button';
      item.className = 'chat-search-item';

      const av = document.createElement('div');
      av.className = 'cs-avatar';
      const c = activeChar();
      setAvatar(av, m.role === 'me' ? state.me : state.them, m.role === 'me' ? state.myAvatar : (c ? c.avatar : ''));

      const main = document.createElement('div');
      main.className = 'cs-main';
      const top = document.createElement('div');
      top.className = 'cs-top';
      const nm = document.createElement('span');
      nm.textContent = m.role === 'me' ? state.me : state.them;
      const dt = document.createElement('span');
      dt.textContent = formatSep(m.ts);
      top.appendChild(nm);
      top.appendChild(dt);
      const text = document.createElement('div');
      text.className = 'cs-text';
      appendHighlighted(text, msgSearchText(m), kw);
      main.appendChild(top);
      main.appendChild(text);

      item.appendChild(av);
      item.appendChild(main);
      item.addEventListener('click', () => {
        const id = state.activeCharId;
        openChat(id);
        const row = messagesEl.querySelector('[data-id="' + m.id + '"]');
        if (row) {
          row.scrollIntoView({ block: 'center' });
          row.classList.add('msg-flash');
          setTimeout(() => row.classList.remove('msg-flash'), 1500);
        }
      });
      box.appendChild(item);
    });
  }

  function openFriendProfile(id, from) {
    const c = charById(id);
    if (!c) return;
    friendId = c.id;
    profileReturn = from || (activeTab === 'chat' ? 'chat' : 'contacts');
    if (!c.wxid) {
      c.wxid = 'wxid_' + Math.random().toString(36).slice(2, 12);
      saveState();
    }
    setAvatar($('fpAvatar'), c.name, c.avatar);
    $('fpName').textContent = c.name;
    $('fpNick').textContent = '昵称：' + (c.nickname || c.name);
    $('fpWxid').textContent = '微信号：' + c.wxid;
    const thumbs = $('fpThumbs');
    thumbs.textContent = '';
    state.moments
      .filter((p) => p.authorId === c.id && p.image)
      .slice(0, 4)
      .forEach((p) => {
        const img = document.createElement('img');
        img.src = p.image;
        thumbs.appendChild(img);
      });
    showSubPage('pageFriendProfile');
  }

  function openFriendSettings() {
    const c = charById(friendId);
    if (!c) return;
    $('fsName').textContent = c.name;
    $('fsStar').checked = !!c.starred;
    $('fsBlock').checked = !!c.blocked;
    showSubPage('pageFriendSettings');
  }

  function backFromFriendProfile() {
    if (profileReturn === 'chat') openChat(friendId);
    else if (profileReturn === 'chatInfo') openChatInfo();
    else switchTab('contacts');
  }

  function deleteFriendFromSettings() {
    const c = charById(friendId);
    if (!c) return;
    if (state.characters.length <= 1) { showToast('至少保留一个梦角'); return; }
    if (!window.confirm('删除这个梦角和全部聊天记录？')) return;
    cancelReplies();
    const wasActive = state.activeCharId === c.id;
    state.characters = state.characters.filter((x) => x.id !== c.id);
    state.moments = state.moments.filter((p) => p.authorId !== c.id);
    state.moments.forEach((p) => { p.comments = p.comments.filter((cm) => cm.by !== c.id); });
    if (wasActive) {
      const next = state.characters[0];
      state.activeCharId = next.id;
      state.messages = next.messages;
      state.them = next.name;
    }
    friendId = null;
    saveState();
    switchTab('contacts');
    showToast('已删除');
  }

  let deskLatestId = null;
  const TOGETHER_KEY = 'zika.togetherSince';
  const DESK_LAYOUT_KEY = 'zika.deskLayout';

  function ymd(date) {
    return date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate());
  }

  function togetherStart() {
    const saved = localStorage.getItem(TOGETHER_KEY) || '';
    if (/^\d{4}-\d{2}-\d{2}$/.test(saved)) return saved;
    let earliest = Infinity;
    state.characters.forEach((c) => {
      (c.messages || []).forEach((m) => {
        if (m.ts && m.ts < earliest) earliest = m.ts;
      });
    });
    return ymd(new Date(earliest === Infinity ? Date.now() : earliest));
  }

  function daysSince(start) {
    const parts = start.split('-').map(Number);
    const s = new Date(parts[0], parts[1] - 1, parts[2]);
    const t = new Date();
    t.setHours(0, 0, 0, 0);
    return Math.max(1, Math.round((t - s) / 86400000) + 1);
  }

  function readDeskPos(key) {
    try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch (e) { return null; }
  }

  function writeDeskPos(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) { /* ignore */ }
  }

  let deskSuppressClick = false;

  function layoutList() {
    const grid = $('deskGrid');
    if (!grid) return [];
    const all = Array.from(grid.querySelectorAll('[data-desk-item]')).map((el) => el.dataset.deskItem);
    const saved = readDeskPos(DESK_LAYOUT_KEY);
    if (!Array.isArray(saved)) return all;
    const order = saved.filter((k) => all.includes(k));
    all.forEach((k) => { if (!order.includes(k)) order.push(k); });
    return order;
  }

  function applyDeskLayout() {
    const grid = $('deskGrid');
    if (!grid) return;
    const map = {};
    grid.querySelectorAll('[data-desk-item]').forEach((el) => { map[el.dataset.deskItem] = el; });
    layoutList().forEach((key) => { if (map[key]) grid.appendChild(map[key]); });
  }

  function saveDeskLayout() {
    const grid = $('deskGrid');
    if (!grid) return;
    writeDeskPos(DESK_LAYOUT_KEY, Array.from(grid.querySelectorAll('[data-desk-item]')).map((el) => el.dataset.deskItem));
  }

  function setupDeskSort() {
    const grid = $('deskGrid');
    if (!grid) return;

    applyDeskLayout();

    let dragEl = null;
    let pointerId = null;
    let pressTimer = null;
    let ghost = null;
    let grabX = 0;
    let grabY = 0;
    let lastX = 0;
    let lastY = 0;
    let sampleX = 0;
    let sampleY = 0;
    let moveRaf = 0;

    function moveGhost(x, y) {
      if (!ghost) return;
      ghost.style.transform = 'translate3d(' + (x - grabX) + 'px,' + (y - grabY) + 'px,0) scale(1.07)';
    }

    function clearGhost() {
      if (ghost && ghost.parentNode) ghost.remove();
      ghost = null;
    }

    function swapWith(over) {
      if (!over || over === dragEl || over.parentElement !== grid) return;
      const from = Array.from(grid.children).indexOf(dragEl);
      const to = Array.from(grid.children).indexOf(over);
      if (from < 0 || to < 0 || from === to) return;
      const marker = document.createComment('slot');
      grid.insertBefore(marker, dragEl);
      grid.insertBefore(dragEl, over);
      grid.insertBefore(over, marker.nextSibling);
      marker.remove();
      saveDeskLayout();
    }

    function sampleSwap(x, y) {
      const hit = document.elementFromPoint(x, y);
      if (!hit || !hit.closest) return;
      swapWith(hit.closest('[data-desk-item]'));
    }

    function processMove() {
      moveRaf = 0;
      if (!dragEl) return;
      const dx = lastX - sampleX;
      const dy = lastY - sampleY;
      if (!dx && !dy) return;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const steps = Math.max(1, Math.min(8, Math.round(dist / 14)));
      for (let i = 1; i <= steps; i += 1) {
        sampleSwap(sampleX + (dx * i) / steps, sampleY + (dy * i) / steps);
      }
      sampleX = lastX;
      sampleY = lastY;
    }

    function onMove(e) {
      if (!dragEl || e.pointerId !== pointerId) return;
      e.preventDefault();
      moveGhost(e.clientX, e.clientY);
      lastX = e.clientX;
      lastY = e.clientY;
      if (!moveRaf) moveRaf = requestAnimationFrame(processMove);
    }

    function onEnd(e) {
      if (!dragEl) return;
      if (e && e.type !== 'blur' && e.pointerId !== pointerId) return;
      const el = dragEl;
      if (moveRaf) { cancelAnimationFrame(moveRaf); moveRaf = 0; }
      clearGhost();
      el.classList.remove('dragging');
      grid.classList.remove('is-sorting');
      dragEl = null;
      pointerId = null;
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onEnd);
      window.removeEventListener('pointercancel', onEnd);
      window.removeEventListener('blur', onEnd);
      setTimeout(() => { deskSuppressClick = false; }, 350);
    }

    function startDrag(el, startEvent) {
      const rect = el.getBoundingClientRect();
      grabX = startEvent.clientX - rect.left;
      grabY = startEvent.clientY - rect.top;
      ghost = el.cloneNode(true);
      ghost.classList.remove('dragging');
      ghost.classList.add('drag-ghost');
      ghost.querySelectorAll('input').forEach((node) => node.remove());
      ghost.style.left = '0px';
      ghost.style.top = '0px';
      ghost.style.width = rect.width + 'px';
      ghost.style.height = rect.height + 'px';
      ghost.style.transform = 'translate3d(' + rect.left + 'px,' + rect.top + 'px,0) scale(1.07)';
      document.body.appendChild(ghost);
      dragEl = el;
      pointerId = startEvent.pointerId;
      lastX = startEvent.clientX;
      lastY = startEvent.clientY;
      sampleX = startEvent.clientX;
      sampleY = startEvent.clientY;
      deskSuppressClick = true;
      grid.classList.add('is-sorting');
      el.classList.add('dragging');
      try { grid.setPointerCapture(pointerId); } catch (err) { /* ignore */ }
      window.addEventListener('pointermove', onMove, { passive: false });
      window.addEventListener('pointerup', onEnd);
      window.addEventListener('pointercancel', onEnd);
      window.addEventListener('blur', onEnd);
      if (navigator.vibrate) { try { navigator.vibrate(12); } catch (err) { /* ignore */ } }
    }

    grid.querySelectorAll('[data-desk-item]').forEach((el) => {
      el.addEventListener('pointerdown', (e) => {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        clearTimeout(pressTimer);
        const startEvent = { clientX: e.clientX, clientY: e.clientY, pointerId: e.pointerId };
        pressTimer = setTimeout(() => startDrag(el, startEvent), 360);
        const cancelPress = () => {
          clearTimeout(pressTimer);
          window.removeEventListener('pointerup', cancelPress);
          window.removeEventListener('pointercancel', cancelPress);
        };
        window.addEventListener('pointerup', cancelPress);
        window.addEventListener('pointercancel', cancelPress);
      });
    });

    grid.addEventListener('click', (e) => {
      if (!deskSuppressClick) return;
      e.stopPropagation();
      e.preventDefault();
      deskSuppressClick = false;
    }, true);
  }

  function updateDesktop() {
    applyDeskWallpaper();
    const now = new Date();
    $('deskClock').textContent = pad(now.getHours()) + ':' + pad(now.getMinutes());

    const c = state.characters.find((x) => x.id === state.activeCharId) || state.characters[0];
    $('deskTogetherName').textContent = c ? c.name : state.them;

    const since = togetherStart();
    $('deskDaysNum').textContent = daysSince(since);
    $('deskSince').textContent = since.split('-').join('.');
    $('deskDatePick').value = since;

    const meAvatarEl = $('deskMeAvatar');
    if (meAvatarEl) applyAvatar(meAvatarEl, state.myAvatar, '我');

    renderTabBadge();
  }

  function showDesktop() {
    activeTab = 'desktop';
    updateDesktop();
    $('desktop').classList.remove('hidden');
  }

  function hideDesktop() {
    $('desktop').classList.add('hidden');
  }

  function showMessageList() {
    saveState();
    clearPendingQuote();
    activeTab = 'messages';
    $('app').classList.remove('chat-open');
    switchTab('messages');
  }

  // ---------- messages ----------
  function timeSep(ts) {
    const el = document.createElement('div');
    el.className = 'time-sep';
    el.textContent = formatSep(ts);
    return el;
  }

  function renderMessages() {
    messagesEl.textContent = '';
    hideTyping();

    if (!state.messages.length) {
      const hint = document.createElement('div');
      hint.className = 'chat-hint';
      const b = document.createElement('b');
      b.textContent = '发一句话试试';
      hint.appendChild(b);
      hint.appendChild(document.createTextNode('对方会从字卡库和表情包里随机回你'));
      messagesEl.appendChild(hint);
      return;
    }

    let prevTs = 0;
    state.messages.forEach((m) => {
      if (!prevTs || m.ts - prevTs > 5 * 60 * 1000) messagesEl.appendChild(timeSep(m.ts));
      messagesEl.appendChild(buildMessage(m));
      prevTs = m.ts;
    });
    scrollToBottom();
  }

  function buildMessage(msg) {
    if (msg.kind === 'call') {
      const record = document.createElement('div');
      record.className = 'call-record';
      record.dataset.id = msg.id;
      record.textContent = msg.text;
      return record;
    }

    const row = document.createElement('div');
    row.className = 'msg ' + (msg.role === 'me' ? 'me' : 'them');
    row.dataset.id = msg.id;

    const avatar = document.createElement('div');
    avatar.className = 'msg-avatar ' + (msg.role === 'me' ? 'me' : 'them');
    setAvatar(avatar, msg.role === 'me' ? state.me : state.them, msg.role === 'me' ? state.myAvatar : (activeChar() ? activeChar().avatar : ''));
    if (msg.role === 'them') avatar.addEventListener('dblclick', patThem);
    row.appendChild(avatar);

    if (msg.kind === 'system') {
      row.removeChild(avatar);
      row.className = 'call-record';
      row.textContent = msg.text;
      return row;
    }

    if (msg.kind === 'redpacket' || msg.kind === 'transfer') {
      row.appendChild(buildPacketBubble(msg));
      return row;
    }

    if (msg.kind === 'sticker') {
      const sticker = state.stickers.find((s) => s.id === msg.stickerId);
      if (sticker) {
        const img = document.createElement('img');
        img.className = 'sticker-media';
        img.alt = sticker.name || '表情';
        img.src = sticker.dataUrl;
        row.appendChild(img);
      } else {
        const bubble = document.createElement('div');
        bubble.className = 'bubble';
        bubble.textContent = '（表情已删除）';
        row.appendChild(bubble);
      }
      return row;
    }

    if (msg.kind === 'image') {
      const img = document.createElement('img');
      img.className = 'chat-image';
      img.src = msg.image;
      img.alt = '图片';
      row.appendChild(img);
      return row;
    }

    if (msg.kind === 'question') {
      row.appendChild(buildQuestionBubble(msg));
      return row;
    }

    const bubble = document.createElement('div');
    bubble.className = 'bubble';
    if (msg.quote && msg.quote.text) {
      const quote = document.createElement('div');
      quote.className = 'quote-block';
      quote.textContent = msg.quote.text;
      bubble.appendChild(quote);
    }
    bubble.appendChild(document.createTextNode(msg.text));
    if (msg.role === 'them' && msg.proactive && state.settings.proactiveSpecial !== 'off') {
      const tag = document.createElement('span');
      tag.className = 'proactive-tag';
      tag.textContent = state.settings.proactiveSpecial === 'icon' ? '※' : '启讯';
      bubble.appendChild(tag);
    }
    if (msg.role === 'me') {
      const wrap = document.createElement('div');
      wrap.className = 'bubble-wrap';
      wrap.appendChild(bubble);
      if (msg.read && state.settings.readStyle !== 'off') {
        const mark = document.createElement('span');
        mark.className = 'read-mark';
        mark.textContent = state.settings.readStyle === 'icon' ? '★' : '已读';
        wrap.appendChild(mark);
      }
      row.appendChild(wrap);
      return row;
    }
    row.appendChild(bubble);
    return row;
  }

  function buildPacketBubble(msg) {
    const bubble = document.createElement('div');
    bubble.className = 'packet-bubble ' + msg.kind + (msg.received ? ' is-received' : '');
    let statusEl = null;

    if (msg.kind === 'transfer') {
      const check = document.createElement('div');
      check.className = 'transfer-check';
      check.textContent = '✓';

      const body = document.createElement('div');
      body.className = 'transfer-body';

      const amount = document.createElement('div');
      amount.className = 'transfer-amount';
      amount.textContent = '¥' + Number(msg.amount || 0).toFixed(2);

      const status = document.createElement('div');
      status.className = 'transfer-status';
      status.textContent = msg.role === 'me'
        ? (msg.received ? '已收款' : '等待对方收款')
        : (msg.received ? '已被接收' : '请收款');
      statusEl = status;

      const label = document.createElement('div');
      label.className = 'transfer-label';
      label.textContent = '转账';

      body.appendChild(amount);
      body.appendChild(status);
      body.appendChild(label);
      bubble.appendChild(check);
      bubble.appendChild(body);
    } else {
      const icon = document.createElement('div');
      icon.className = 'packet-icon';
      icon.innerHTML = '<svg viewBox="0 0 40 50" aria-hidden="true">' +
        '<rect x="1.5" y="2" width="37" height="46" rx="4" fill="#e8433a"/>' +
        '<path d="M1.5 9c0-4 2-7 5-7h27c3 0 5 3 5 7v2.5c-7 5.6-13.4 8.2-18.5 8.2S8.5 17.1 1.5 11.5z" fill="#f4675a"/>' +
        '<path d="M1.5 11.5C8.5 17.1 14.9 19.7 20 19.7s11.5-2.6 18.5-8.2" fill="none" stroke="#cf322a" stroke-width="1.1"/>' +
        '<circle cx="20" cy="29" r="7.6" fill="#f8d06b"/>' +
        '<circle cx="20" cy="29" r="6.1" fill="#f4bd45"/>' +
        '<text x="20" y="32.6" text-anchor="middle" font-size="9" font-weight="700" fill="#a8261d">福</text>' +
        '</svg>';

      const body = document.createElement('div');
      body.className = 'packet-body';

      const title = document.createElement('div');
      title.className = 'packet-title';
      title.textContent = msg.greeting || '恭喜发财，大吉大利';

      const sub = document.createElement('div');
      sub.className = 'packet-sub';
      sub.textContent = msg.role === 'me'
        ? (msg.received ? '已领取' : '微信红包')
        : (msg.received ? '已领取' : '领取红包');
      statusEl = sub;

      body.appendChild(title);
      body.appendChild(sub);
      bubble.appendChild(icon);
      bubble.appendChild(body);
    }

    if (msg.role !== 'me') {
      bubble.addEventListener('click', () => {
        if (msg.received) return;
        msg.received = true;
        saveState();
        bubble.classList.add('is-received');
        if (statusEl) statusEl.textContent = msg.kind === 'transfer' ? '已收款' : '已领取';
      });
    }
    return bubble;
  }

  function buildQuestionBubble(msg) {
    const bubble = document.createElement('div');
    bubble.className = 'bubble question-bubble' + (textColorFor(state.myBubbleColor) === '#1a1a1a' ? ' light-bubble' : '');

    const q = document.createElement('div');
    q.className = 'q-text';
    q.textContent = msg.text;
    bubble.appendChild(q);

    const opts = document.createElement('div');
    opts.className = 'q-options';
    msg.options.forEach((text, i) => {
      const opt = document.createElement('div');
      opt.className = 'q-option' + (msg.selected.includes(i) ? ' is-picked' : '');
      const letter = document.createElement('b');
      letter.textContent = String.fromCharCode(65 + i);
      const span = document.createElement('span');
      span.textContent = text;
      opt.appendChild(letter);
      opt.appendChild(span);
      opts.appendChild(opt);
    });
    bubble.appendChild(opts);

    const foot = document.createElement('div');
    foot.className = 'q-foot';
    foot.textContent = (msg.multi ? '多选' : '单选') + (msg.selected.length ? ' · 已回答' : ' · 等待回答');
    bubble.appendChild(foot);
    return bubble;
  }

  function appendMessage(msg, prev) {
    const hint = messagesEl.querySelector('.chat-hint');
    if (hint) hint.remove();
    if (!prev || msg.ts - prev.ts > 5 * 60 * 1000) messagesEl.appendChild(timeSep(msg.ts));
    messagesEl.appendChild(buildMessage(msg));
    scrollToBottom();
  }

  function pushMsg(msg) {
    const prev = state.messages[state.messages.length - 1];
    const owner = activeChar();
    if (owner) owner.chatCleared = false;
    state.messages.push(msg);
    if (state.messages.length > 400) state.messages = state.messages.slice(-400);
    if (msg.role !== 'me' && owner) {
      maybeShiftStatus(owner);
      const viewing = activeTab === 'chat' && !document.hidden;
      if (!viewing) {
        owner.unread = Math.min(999, (owner.unread || 0) + 1);
        const kind = msg.kind || 'text';
        if (['text', 'sticker', 'image', 'transfer', 'redpacket'].includes(kind)) showMsgBanner(owner, msg);
        notifyBackground(owner, msg);
      }
    }
    saveState();
    renderTabBadge();
    if (activeTab === 'messages') renderConvList();
    if (activeTab === 'contacts') renderContacts();
    if (activeTab === 'chat') appendMessage(msg, prev);
    return msg;
  }

  function notifyBackground(owner, msg) {
    if (!state.settings.pushEnabled || !document.hidden) return;
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    const kind = msg.kind || 'text';
    if (!['text', 'sticker', 'image', 'transfer', 'redpacket'].includes(kind)) return;
    let body = msg.text || '';
    if (kind === 'sticker') body = '[表情]';
    else if (kind === 'image') body = '[图片]';
    else if (kind === 'transfer') body = '[转账]';
    else if (kind === 'redpacket') body = '[红包]';
    try {
      const n = new Notification(owner.name, { body: body.slice(0, 80), icon: 'icon-192.png', tag: 'cx-' + owner.id });
      n.onclick = () => {
        try { window.focus(); openChat(owner.id); } catch (e) { /* ignore */ }
        n.close();
      };
    } catch (e) { /* ignore */ }
  }

  function newText(role, text, quote, opts) {
    const msg = { id: uid('m'), role, kind: 'text', text: text.slice(0, 300), ts: Date.now() };
    if (quote && quote.text) msg.quote = { text: quote.text.slice(0, 80) };
    if (opts && opts.proactive) msg.proactive = true;
    return msg;
  }

  function pushText(role, text, quote, opts) {
    return pushMsg(newText(role, text, quote, opts));
  }

  function pushSystem(text) {
    return pushMsg({ id: uid('m'), role: 'them', kind: 'system', text, ts: Date.now() });
  }

  function pushSticker(role, sticker, opts) {
    const msg = { id: uid('m'), role, kind: 'sticker', stickerId: sticker.id, text: '', ts: Date.now() };
    if (opts && opts.proactive) msg.proactive = true;
    return pushMsg(msg);
  }

  async function sendChatImage(file) {
    if (!file) return;
    try {
      const dataUrl = await compressImage(file, 1080, 0.72);
      pushMsg({ id: uid('m'), role: 'me', kind: 'image', image: dataUrl, text: '', ts: Date.now() });
    } catch (e) {
      showToast('图片读取失败');
    }
  }

  // ---------- typing ----------
  function showTyping() {
    if (typingEl) return;
    const row = document.createElement('div');
    row.className = 'msg them';

    const avatar = document.createElement('div');
    avatar.className = 'msg-avatar them';
    const c = activeChar();
    setAvatar(avatar, state.them, c ? c.avatar : '');

    const bubble = document.createElement('div');
    bubble.className = 'typing-bubble';
    bubble.appendChild(document.createElement('i'));
    bubble.appendChild(document.createElement('i'));
    bubble.appendChild(document.createElement('i'));

    row.appendChild(avatar);
    row.appendChild(bubble);
    typingEl = row;
    messagesEl.appendChild(row);
    $('themName').textContent = '对方正在输入中…';
    scrollToBottom();
  }

  function hideTyping() {
    if (typingEl && typingEl.parentNode) typingEl.remove();
    typingEl = null;
    $('themName').textContent = state.them;
  }

  // ---------- reply engine ----------
  function cancelReplies() {
    seqToken += 1;
    clearTimeout(replyTimer);
    replyTimer = null;
    hideTyping();
  }

  function replyPoolEmpty() {
    return !state.cards.length && !state.stickers.length;
  }

  function scheduleReplies() {
    cancelReplies();
    const token = seqToken;

    if (replyPoolEmpty()) {
      showToast('字卡库和表情包都是空的，先去添加一些');
      return;
    }

    showTyping();
    replyTimer = setTimeout(async () => {
      if (token !== seqToken) return;
      const s = state.settings;
      markLastUserRead();
      const count = rand(1, 3);

      for (let i = 0; i < count; i++) {
        if (token !== seqToken) return;
        hideTyping();
        sendRandomReply();

        if (i < count - 1) {
          showTyping();
          await wait(delayRandMs());
          if (token !== seqToken) return;
        }
      }
      hideTyping();
    }, delayRandMs());
  }

  function markLastUserRead() {
    const style = state.settings.readStyle;
    if (style === 'off') return;
    const msg = [...state.messages].reverse().find((m) => m.role === 'me' && m.kind === 'text');
    if (!msg || msg.read) return;
    msg.read = true;
    saveState();
    if (activeTab !== 'chat') return;
    const row = messagesEl.querySelector('.msg.me[data-id="' + msg.id + '"]');
    const wrap = row && row.querySelector('.bubble-wrap');
    if (wrap && !wrap.querySelector('.read-mark')) {
      const mark = document.createElement('span');
      mark.className = 'read-mark';
      mark.textContent = style === 'icon' ? '★' : '已读';
      wrap.appendChild(mark);
    }
  }

  function pickQuote() {
    if (!state.settings.quoteEnabled) return null;
    const mine = [...state.messages].reverse().find((m) => m.role === 'me' && m.kind === 'text' && m.text);
    if (!mine) return null;
    if (rand(1, 100) > state.settings.quoteChance) return null;
    return { text: mine.text };
  }

  function randomPatText() {
    const list = state.patTexts || [];
    return list.length ? list[rand(0, list.length - 1)] : '';
  }

  function patThem() {
    if (activeTab !== 'chat') return;
    pushSystem('你拍了拍' + state.them);
  }

  function sendRandomReply(opts) {
    opts = opts || {};
    const s = state.settings;
    const useSticker = state.stickers.length && (!state.cards.length || Math.random() < 0.32);
    if (useSticker) {
      pushSticker('them', state.stickers[Math.floor(Math.random() * state.stickers.length)], opts);
    } else if (state.cards.length) {
      let text = state.cards[Math.floor(Math.random() * state.cards.length)].text;
      if (s.combineEnabled && state.cards.length > 1 && rand(1, 100) <= s.combineChance) {
        const min = Math.max(2, Math.min(s.combineMin, s.combineMax));
        const max = Math.max(min, Math.max(s.combineMin, s.combineMax));
        const n = Math.min(rand(min, max), state.cards.length);
        const parts = [];
        for (let i = 0; i < n; i++) parts.push(state.cards[rand(0, state.cards.length - 1)].text);
        text = parts.join('　');
      }
      pushText('them', text, opts.proactive ? null : pickQuote(), opts);
    }
    lastActivity = Date.now();

    if (!opts.proactive && rand(1, 100) <= s.patChance) {
      const token = seqToken;
      setTimeout(() => {
        if (token === seqToken && activeTab === 'chat') {
          pushSystem(state.them + '拍了拍你：' + randomPatText());
        }
      }, 900);
    }
  }

  // ---------- proactive messages & calls ----------
  function scheduleNextProactive() {
    const s = state.settings;
    const min = Math.max(1000, toMs(s.proactiveMin, s.proactiveMinUnit));
    const max = Math.max(min, toMs(s.proactiveMax, s.proactiveMaxUnit));
    nextProactiveAt = Date.now() + rand(min, max);
  }

  function pushPacket(kind) {
    const amount = kind === 'redpacket' ? rand(1, 88) : Math.round(rand(520, 5200)) / 100;
    pushMsg({ id: uid('m'), role: 'them', kind, amount, received: false, text: '', ts: Date.now() });
  }

  let packetKind = 'redpacket';

  function openPacketCompose(kind) {
    packetKind = kind === 'transfer' ? 'transfer' : 'redpacket';
    const c = activeChar();
    const peerName = c ? c.name : state.them;
    $('packetMask').dataset.kind = packetKind;
    $('packetTitle').textContent = packetKind === 'transfer' ? '转账' : '发红包';
    $('payLabel').textContent = packetKind === 'transfer' ? '转账金额' : '红包金额';
    $('payPeerName').textContent = (packetKind === 'transfer' ? '转账给 ' : '发给 ') + peerName;
    setAvatar($('payPeerAvatar'), peerName, c ? c.avatar : '');
    $('packetAmount').value = '';
    $('packetGreeting').value = '';
    $('packetGreeting').placeholder = packetKind === 'transfer' ? '添加转账说明' : '恭喜发财，大吉大利';
    $('packetSend').textContent = packetKind === 'transfer' ? '转账' : '塞钱进红包';
    $('packetMask').classList.remove('hidden');
  }

  function closePacketCompose() {
    $('packetMask').classList.add('hidden');
  }

  function pressPayKey(key) {
    const input = $('packetAmount');
    let v = input.value;
    if (key === 'del') {
      v = v.slice(0, -1);
    } else if (key === '.') {
      if (v.includes('.')) return;
      v = v ? v + '.' : '0.';
    } else {
      if (v.includes('.') && v.split('.')[1].length >= 2) return;
      if (!v.includes('.') && v.replace('.', '').length >= 8) return;
      v = v === '0' ? key : v + key;
    }
    input.value = v;
  }

  function sendPacketMine() {
    const amount = Math.round(Number($('packetAmount').value) * 100) / 100;
    const max = packetKind === 'transfer' ? 200000 : 200;
    if (!isFinite(amount) || amount < 0.01 || amount > max) {
      showToast('金额需在 0.01 ~ ' + max + ' 元之间');
      return;
    }
    const kind = packetKind;
    const greeting = $('packetGreeting').value.trim().slice(0, 20);
    const msg = pushMsg({
      id: uid('m'),
      role: 'me',
      kind,
      amount,
      greeting: kind === 'redpacket' ? (greeting || '恭喜发财，大吉大利') : greeting,
      received: false,
      text: '',
      ts: Date.now(),
    });
    closePacketCompose();
    showToast(kind === 'redpacket' ? '红包已发出' : '转账已发出');
    setTimeout(() => {
      const holder = state.characters.find((c) => c.messages.some((m) => m.id === msg.id));
      if (!holder) return;
      msg.received = true;
      holder.messages.push({
        id: uid('m'),
        role: 'them',
        kind: 'system',
        text: holder.name + (kind === 'redpacket' ? '领取了你的红包' : '已收款'),
        ts: Date.now(),
      });
      saveState();
      if (holder.id === state.activeCharId && activeTab === 'chat') renderMessages();
      if (activeTab === 'messages') renderConvList();
    }, rand(1500, 4000));
  }

  function sendProactiveAction() {
    const s = state.settings;
    if (rand(1, 100) <= s.redPacketChance) { pushPacket('redpacket'); return; }
    if (rand(1, 100) <= s.transferChance) { pushPacket('transfer'); return; }
    showTyping();
    const token = seqToken;
    setTimeout(() => {
      if (token !== seqToken || callState !== 'idle') { hideTyping(); return; }
      hideTyping();
      sendRandomReply({ proactive: true });
    }, rand(800, 2000));
  }

  function proactiveTick() {
    if (activeTab !== 'chat') return;
    if (callState !== 'idle' || typingEl) return;
    if (!state.messages.length) return;
    if (Date.now() - lastActivity < 60000) return;
    if (!nextProactiveAt) scheduleNextProactive();
    if (Date.now() < nextProactiveAt) return;
    scheduleNextProactive();

    const chance = state.settings.proactiveChance;
    if (chance <= 0 || rand(1, 100) > chance) return;
    if (replyPoolEmpty()) return;
    sendProactiveAction();
  }

  function callTick() {
    if (activeTab !== 'chat') return;
    if (callState !== 'idle' || !state.settings.callEnabled) return;
    if (!state.messages.length) return;

    const interval = toMs(state.settings.callInterval, state.settings.callUnit);
    if (Date.now() - lastCallAt < interval) return;
    if (Date.now() - lastActivity < 30000) return;
    lastCallAt = Date.now();
    if (rand(1, 100) > state.settings.callChance) return;
    startCall('incoming');
  }

  function startCall(direction) {
    if (callState !== 'idle') return;
    callState = direction;
    callMinimized = false;
    closePanels();

    const c = activeChar();
    setAvatar($('callAvatar'), state.them, c ? c.avatar : '');
    $('callName').textContent = state.them;
    $('miniCall').classList.add('hidden');
    $('callScreen').classList.remove('hidden');
    $('callTimer').classList.add('hidden');
    $('btnCallMin').classList.add('hidden');
    $('callRinging').classList.remove('hidden');
    $('callOngoing').classList.add('hidden');
    $('acceptAction').classList.toggle('hidden', direction === 'outgoing');
    $('btnCallDecline').parentNode.lastElementChild.textContent = direction === 'outgoing' ? '取消' : '挂断';
    $('callStatus').textContent = direction === 'incoming' ? '邀请你语音通话…' : '正在呼叫…';

    callMuted = false;
    $('btnCallMute').classList.remove('is-on');
    $('btnCallMute').parentNode.lastElementChild.textContent = '静音';

    clearTimeout(callTimeout);
    clearTimeout(callAnswerTimer);
    clearTimeout(callAutoHangupTimer);

    if (direction === 'incoming') {
      callTimeout = setTimeout(() => {
        if (callState === 'incoming') endCall('missed');
      }, 30000);
    } else {
      callAnswerTimer = setTimeout(() => {
        if (callState === 'outgoing') connectCall();
      }, rand(2500, 4000));
    }
  }

  function connectCall() {
    if (callState !== 'incoming' && callState !== 'outgoing') return;
    clearTimeout(callTimeout);
    clearTimeout(callAnswerTimer);
    callState = 'active';
    callStartedAt = Date.now();

    $('callRinging').classList.add('hidden');
    $('callOngoing').classList.remove('hidden');
    $('btnCallMin').classList.remove('hidden');
    $('callTimer').classList.remove('hidden');
    $('callTimer').textContent = '00:00';
    $('callStatus').textContent = '通话已接通';

    clearInterval(callTimer);
    callTimer = setInterval(() => {
      const seconds = Math.floor((Date.now() - callStartedAt) / 1000);
      const text = fmtDuration(seconds);
      $('callTimer').textContent = text;
      $('miniTime').textContent = text;
    }, 1000);

    clearTimeout(callAutoHangupTimer);
    if (state.settings.autoHangup && rand(1, 100) <= state.settings.hangupChance) {
      const delay = rand(
        Math.max(1000, toMs(state.settings.hangupMin, state.settings.hangupMinUnit)),
        Math.max(1000, toMs(state.settings.hangupMax, state.settings.hangupMaxUnit))
      );
      callAutoHangupTimer = setTimeout(() => {
        if (callState === 'active') endCall('remote');
      }, delay);
    }
  }

  function minimizeCall() {
    if (callState !== 'active') return;
    callMinimized = true;
    const c = activeChar();
    setAvatar($('miniAvatar'), state.them, c ? c.avatar : '');
    $('miniName').textContent = state.them;
    $('miniTime').textContent = fmtDuration(Math.floor((Date.now() - callStartedAt) / 1000));
    $('callScreen').classList.add('hidden');
    $('miniCall').classList.remove('hidden');
  }

  function restoreCall() {
    if (callState !== 'active') return;
    callMinimized = false;
    $('miniCall').classList.add('hidden');
    $('callScreen').classList.remove('hidden');
  }

  function endCall(reason) {
    if (callState === 'idle') return;
    const wasActive = callState === 'active';
    const duration = wasActive ? Math.max(1, Math.round((Date.now() - callStartedAt) / 1000)) : 0;

    clearInterval(callTimer);
    clearTimeout(callTimeout);
    clearTimeout(callAnswerTimer);
    clearTimeout(callAutoHangupTimer);
    callState = 'idle';
    callMinimized = false;
    lastCallAt = Date.now();
    $('callScreen').classList.add('hidden');
    $('miniCall').classList.add('hidden');
    $('callTimer').classList.add('hidden');

    let text;
    if (reason === 'missed') text = '未接来电';
    else if (reason === 'declined') text = wasActive ? '通话时长 ' + fmtDuration(duration) : '已拒绝来电';
    else if (reason === 'canceled') text = '已取消通话';
    else if (reason === 'remote') text = '对方挂断了电话 · 通话时长 ' + fmtDuration(duration);
    else text = '通话时长 ' + fmtDuration(duration);

    pushMsg({ id: uid('m'), role: 'them', kind: 'call', text, ts: Date.now() });
  }

  function toggleMute() {
    callMuted = !callMuted;
    $('btnCallMute').classList.toggle('is-on', callMuted);
    $('btnCallMute').parentNode.lastElementChild.textContent = callMuted ? '取消静音' : '静音';
  }

  // ---------- send text ----------
  function sendMessage() {
    const text = inputEl.value.trim();
    if (!text) return;
    inputEl.value = '';
    updateSendBtn();
    inputEl.focus();
    closePanels();
    lastActivity = Date.now();
    pushText('me', text, pendingQuote);
    clearPendingQuote();
    maybeAbsorb(text);
    scheduleReplies();
  }

  function maybeAbsorb(text) {
    const s = state.settings;
    if (!s.absorbEnabled || rand(1, 100) > s.absorbChance) return;
    const group = state.groups[0];
    const clean = text.trim().slice(0, 120);
    if (!group || !clean) return;
    if (state.cards.some((c) => c.text === clean)) return;
    state.cards.push({ id: uid('c'), groupId: group.id, text: clean });
    saveState();
    pushSystem('对方把你的这句话收进了字卡');
  }

  // ---------- question ----------
  function scheduleQuestionAnswer(questionMsg) {
    cancelReplies();
    const token = seqToken;
    const options = questionMsg.options;

    showTyping();
    replyTimer = setTimeout(async () => {
      if (token !== seqToken) return;
      await wait(rand(600, 1200));
      if (token !== seqToken) return;

      const indexes = options.map((_, i) => i);
      let picked;
      if (questionMsg.multi) {
        const n = rand(1, options.length);
        for (let i = indexes.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [indexes[i], indexes[j]] = [indexes[j], indexes[i]];
        }
        picked = indexes.slice(0, n).sort((a, b) => a - b);
      } else {
        picked = [indexes[Math.floor(Math.random() * indexes.length)]];
      }

      hideTyping();
      questionMsg.selected = picked;
      saveState();
      markQuestionAnswered(questionMsg.id, picked);
      pushText('them', picked.map((i) => String.fromCharCode(65 + i) + '. ' + options[i]).join('、'));
    }, rand(3000, 5000));
  }

  function markQuestionAnswered(id, selected) {
    const row = messagesEl.querySelector('.msg[data-id="' + id + '"]');
    if (!row) return;
    row.querySelectorAll('.q-option').forEach((el, i) => {
      el.classList.toggle('is-picked', selected.includes(i));
    });
    const foot = row.querySelector('.q-foot');
    if (foot) foot.textContent = (foot.textContent.split('·')[0] || '') + '· 已回答';
    scrollToBottom();
  }

  // ---------- panels ----------
  function closePanels() {
    plusPanel.classList.add('hidden');
    emojiRow.classList.add('hidden');
    $('btnPlus').classList.remove('active');
    $('btnEmoji').classList.remove('active');
    updateSendBtn();
  }

  function togglePlus() {
    const willOpen = plusPanel.classList.contains('hidden');
    closePanels();
    if (willOpen) {
      plusPanel.classList.remove('hidden');
      $('btnPlus').classList.add('active');
      scrollToBottom();
    }
  }

  function toggleEmoji() {
    const willOpen = emojiRow.classList.contains('hidden');
    closePanels();
    if (willOpen) {
      emojiRow.classList.remove('hidden');
      $('btnEmoji').classList.add('active');
      renderEmojiPanel();
      scrollToBottom();
    }
  }

  function initEmojis() {
    renderEmojiPanel();
  }

  const stickerCleanCache = new Map();

  function cleanStickerBg(dataUrl, cb) {
    if (!dataUrl || dataUrl.indexOf('data:image/svg') === 0) { cb(''); return; }
    let done = false;
    const finish = (url) => {
      if (done) return;
      done = true;
      cb(url || '');
    };
    const img = new Image();
    img.onload = () => {
      try {
        const maxSide = 640;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        const imageData = ctx.getImageData(0, 0, w, h);
        const d = imageData.data;
        const cleared = new Uint8Array(w * h);
        let bgLike = 0;
        let edgeCount = 0;
        const inspect = (x, y) => {
          edgeCount += 1;
          const i = (y * w + x) * 4;
          if (d[i + 3] === 0) { bgLike += 1; return; }
          const r = d[i], g = d[i + 1], b = d[i + 2];
          if ((r > 228 && g > 228 && b > 228) || (Math.min(r, g, b) > 200 && Math.max(r, g, b) - Math.min(r, g, b) < 26)) bgLike += 1;
        };
        for (let x = 0; x < w; x += 1) { inspect(x, 0); inspect(x, h - 1); }
        for (let y = 0; y < h; y += 1) { inspect(0, y); inspect(w - 1, y); }
        if (bgLike < edgeCount * 0.45) { finish(''); return; }

        let changed = 0;
        const visit = (source, stack) => {
          if (source.x < 0 || source.y < 0 || source.x >= w || source.y >= h) return;
          const p = source.y * w + source.x;
          if (cleared[p]) return;
          const i = p * 4;
          if (d[i + 3] === 0) {
            cleared[p] = 1;
            stack.push(p);
            return;
          }
          if (d[i] > 228 && d[i + 1] > 228 && d[i + 2] > 228) {
            cleared[p] = 1;
            d[i + 3] = 0;
            changed += 1;
            stack.push(p);
          }
        };
        const flood = (seedPixels) => {
          const stack = [];
          seedPixels.forEach((p) => {
            const x = p % w;
            const y = (p - x) / w;
            visit({ x, y }, stack);
            visit({ x: x + 1, y }, stack);
            visit({ x: x - 1, y }, stack);
            visit({ x, y: y + 1 }, stack);
            visit({ x, y: y - 1 }, stack);
          });
          while (stack.length) {
            const p = stack.pop();
            const x = p % w;
            const y = (p - x) / w;
            visit({ x: x + 1, y }, stack);
            visit({ x: x - 1, y }, stack);
            visit({ x, y: y + 1 }, stack);
            visit({ x, y: y - 1 }, stack);
          }
        };
        const erode = () => {
          const next = [];
          for (let y = 0; y < h; y += 1) {
            for (let x = 0; x < w; x += 1) {
              const p = y * w + x;
              if (cleared[p]) continue;
              const i = p * 4;
              if (d[i + 3] === 0) { cleared[p] = 1; next.push(p); continue; }
              const r = d[i], g = d[i + 1], b = d[i + 2];
              if (!(r > 205 && g > 205 && b > 205)) continue;
              if (Math.max(r, g, b) - Math.min(r, g, b) > 26) continue;
              let adj = false;
              if (x > 0 && cleared[p - 1]) adj = true;
              else if (x < w - 1 && cleared[p + 1]) adj = true;
              else if (y > 0 && cleared[p - w]) adj = true;
              else if (y < h - 1 && cleared[p + w]) adj = true;
              if (adj) {
                cleared[p] = 1;
                d[i + 3] = 0;
                changed += 1;
                next.push(p);
              }
            }
          }
          return next;
        };

        let seeds = [];
        for (let x = 0; x < w; x += 1) { seeds.push(x); seeds.push((h - 1) * w + x); }
        for (let y = 0; y < h; y += 1) { seeds.push(y * w); seeds.push(y * w + w - 1); }
        for (let k = 0; k < 10; k += 1) {
          flood(seeds);
          seeds = erode();
          if (!seeds.length) break;
        }
        if (!changed) { finish(''); return; }
        ctx.putImageData(imageData, 0, 0);
        finish(canvas.toDataURL('image/png'));
      } catch (err) {
        finish('');
      }
    };
    img.onerror = () => finish('');
    img.src = dataUrl;
  }

  function applyCleanedSticker(img, sticker) {
    const key = sticker.id || sticker.name || 'sticker';
    const cached = stickerCleanCache.get(key);
    if (cached) { img.src = cached; return; }
    img.src = sticker.dataUrl;
    cleanStickerBg(sticker.dataUrl, (url) => {
      if (!url) return;
      stickerCleanCache.set(key, url);
      if (img.isConnected) img.src = url;
    });
  }

  function renderEmojiPanel() {
    emojiRow.textContent = '';

    const top = document.createElement('div');
    top.className = 'emoji-top';
    const tabDefs = [
      {
        mode: 'stickers',
        label: '表情包',
        icon: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20.2S4.6 15.7 4.6 10.6a4.1 4.1 0 0 1 7.4-2.5 4.1 4.1 0 0 1 7.4 2.5c0 5.1-7.4 9.6-7.4 9.6z"/></svg>',
      },
    ];
    tabDefs.forEach((def) => {
      const tab = document.createElement('button');
      tab.type = 'button';
      tab.className = 'emoji-tab is-on';
      tab.innerHTML = def.icon;
      tab.setAttribute('aria-label', def.label);
      tab.addEventListener('click', renderEmojiPanel);
      top.appendChild(tab);
    });

    const scroll = document.createElement('div');
    scroll.className = 'emoji-scroll';

    const grid = document.createElement('div');
    grid.className = 'emoji-grid is-stickers';
    const add = document.createElement('button');
    add.type = 'button';
    add.className = 'sticker-add';
    add.textContent = '＋';
    add.setAttribute('aria-label', '添加表情包');
    add.addEventListener('click', () => {
      closePanels();
      openStickers();
    });
    grid.appendChild(add);
    state.stickers.forEach((sticker) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'sticker-thumb';
      const img = document.createElement('img');
      applyCleanedSticker(img, sticker);
      img.alt = sticker.name || '表情';
      btn.appendChild(img);
      btn.addEventListener('click', () => {
        pushSticker('me', sticker);
        closePanels();
        inputEl.focus();
      });
      grid.appendChild(btn);
    });
    scroll.appendChild(grid);

    emojiRow.appendChild(top);
    emojiRow.appendChild(scroll);
    updateSendBtn();
  }

  // ---------- characters & avatars ----------
  let pendingNewAvatar = '';
  let pendingCharAvatar = '';

  function paintAvatarBox(el, name, url) {
    applyAvatar(el, url, name ? name.slice(0, 1) : '头像');
  }

  function compressPhoto(file, max) {
    return compressImage(file, max || 480, 0.95);
  }

  function openAddChar() {
    pendingNewAvatar = '';
    $('newCharName').value = '';
    paintAvatarBox($('newCharAvatarPreview'), '', '');
    $('addCharMask').classList.remove('hidden');
    setTimeout(() => $('newCharName').focus(), 80);
  }

  function closeAddChar() {
    $('addCharMask').classList.add('hidden');
  }

  function createCharacter() {
    const name = $('newCharName').value.trim();
    if (!name) { showToast('给他取个名字'); return; }
    const c = {
      id: uid('ch'),
      name: name.slice(0, 12),
      avatar: pendingNewAvatar,
      messages: [],
      unread: 0,
    };
    state.characters.push(c);
    saveState();
    closeAddChar();
    showToast('已添加 ' + c.name);
    openChat(c.id);
  }

  function openCharProfile(charId) {
    if (charId && charId !== state.activeCharId) {
      const target = charById(charId);
      if (target) {
        state.activeCharId = target.id;
        state.messages = target.messages;
        state.them = target.name;
      }
    }
    const c = activeChar();
    if (!c) return;
    pendingCharAvatar = c.avatar;
    $('charName').value = c.name;
    $('charStatuses').value = normalizeStatuses(c.statuses).join('\n');
    $('charCss').value = c.customCss || '';
    paintAvatarBox($('charAvatarPreview'), c.name, c.avatar);
    $('charMask').classList.remove('hidden');
  }

  function closeCharProfile() {
    $('charMask').classList.add('hidden');
  }

  function saveCharProfile() {
    const c = activeChar();
    if (!c) return;
    const name = $('charName').value.trim();
    if (!name) { showToast('名字不能为空'); return; }
    c.name = name.slice(0, 12);
    c.avatar = pendingCharAvatar;
    c.statuses = normalizeStatuses($('charStatuses').value.split('\n'));
    c.customCss = $('charCss').value.slice(0, 4000);
    state.them = c.name;
    chatStatus = pickStatus(c);
    c.statusText = chatStatus;
    applyCharCss();
    saveState();
    renderHeader();
    renderMessages();
    renderConvList();
    renderCharManage();
    if (!$('pageFriendProfile').classList.contains('hidden')) {
      setAvatar($('fpAvatar'), c.name, c.avatar);
      $('fpName').textContent = c.name;
      $('fpNick').textContent = '昵称：' + (c.nickname || c.name);
    }
    if (!$('pageFriendSettings').classList.contains('hidden')) $('fsName').textContent = c.name;
    closeCharProfile();
    showToast('已保存');
  }

  function deleteCharacter() {
    if (state.characters.length <= 1) { showToast('至少保留一个梦角'); return; }
    if (!window.confirm('删除这个梦角和全部聊天记录？')) return;
    cancelReplies();
    const id = state.activeCharId;
    state.characters = state.characters.filter((c) => c.id !== id);
    state.moments = state.moments.filter((p) => p.authorId !== id);
    state.moments.forEach((p) => { p.comments = p.comments.filter((cm) => cm.by !== id); });
    const next = state.characters[0];
    state.activeCharId = next.id;
    state.messages = next.messages;
    state.them = next.name;
    saveState();
    closeCharProfile();
    renderCharManage();
    showMessageList();
    showToast('已删除');
  }

  // ---------- tabs ----------
  function switchTab(tab) {
    activeTab = tab;
    $('app').classList.remove('chat-open');
    $('app').classList.remove('sub-open');
    document.querySelectorAll('.page').forEach((p) => p.classList.add('hidden'));
    const page = $('page' + tab.charAt(0).toUpperCase() + tab.slice(1));
    if (page) page.classList.remove('hidden');
    const activeKey = (tab === 'moments' || tab === 'letters' || tab === 'myMoments') ? 'discover' : ((tab === 'settings' || tab === 'wallet') ? 'me' : tab);
    document.querySelectorAll('.tab-item').forEach((b) => b.classList.toggle('is-active', b.dataset.tab === activeKey));

    if (tab === 'messages') renderConvList();
    else if (tab === 'contacts') renderContacts();
    else if (tab === 'me') renderMe();
    else if (tab === 'wallet') renderWallet();
    else if (tab === 'settings') fillSettings();
    else if (tab === 'appearance') fillSettings();
    else if (tab === 'moments') renderMoments();
    else if (tab === 'myMoments') renderMyMoments();
    else if (tab === 'letters') renderLetters();
    renderTabBadge();
  }

  // ---------- moments ----------
  function relativeTime(ts) {
    const diff = Date.now() - ts;
    if (diff < 60000) return '刚刚';
    if (diff < 3600000) return Math.floor(diff / 60000) + ' 分钟前';
    const d = new Date(ts);
    const hm = pad(d.getHours()) + ':' + pad(d.getMinutes());
    const today = new Date();
    const yesterday = new Date(Date.now() - 86400000);
    if (d.toDateString() === today.toDateString()) return '今天 ' + hm;
    if (d.toDateString() === yesterday.toDateString()) return '昨天 ' + hm;
    return (d.getMonth() + 1) + '月' + d.getDate() + '日';
  }

  function renderMoments() {
    const body = $('momentsBody');
    body.textContent = '';

    const cover = document.createElement('div');
    cover.className = 'moments-cover';
    if (state.momentsCover) cover.style.backgroundImage = 'url("' + state.momentsCover + '")';
    cover.addEventListener('click', () => $('momentsCoverFile').click());

    const name = document.createElement('div');
    name.className = 'cover-name';
    name.textContent = state.me;
    name.addEventListener('click', (e) => { e.stopPropagation(); openMyMoments(); });

    const coverAvatar = document.createElement('div');
    coverAvatar.className = 'cover-avatar';
    setAvatar(coverAvatar, state.me, state.myAvatar);
    coverAvatar.addEventListener('click', (e) => { e.stopPropagation(); openMyMoments(); });

    const hint = document.createElement('div');
    hint.className = 'cover-hint';
    hint.textContent = '点击更换封面';

    cover.appendChild(name);
    cover.appendChild(coverAvatar);
    cover.appendChild(hint);
    body.appendChild(cover);

    if (!state.moments.length) {
      const empty = document.createElement('div');
      empty.className = 'conv-empty';
      empty.textContent = '还没有朋友圈，点右上角 + 发一条';
      body.appendChild(empty);
      return;
    }

    [...state.moments].sort((a, b) => b.ts - a.ts).forEach((post) => {
      const comments = Array.isArray(post.comments) ? post.comments : [];
      const likedBy = Array.isArray(post.likedBy) ? post.likedBy : [];
      const card = document.createElement('div');
      card.className = 'moment-card';

      const head = document.createElement('div');
      head.className = 'moment-head';
      const av = document.createElement('div');
      av.className = 'moment-avatar';
      setAvatar(av, authorName(post.authorId), authorAvatar(post.authorId));
      const nm = document.createElement('div');
      nm.className = 'moment-name';
      nm.textContent = authorName(post.authorId);
      head.appendChild(av);
      head.appendChild(nm);
      card.appendChild(head);

      if (post.text) {
        const text = document.createElement('div');
        text.className = 'moment-text';
        text.textContent = post.text;
        card.appendChild(text);
      }

      if (post.image) {
        const img = document.createElement('img');
        img.className = 'moment-photo';
        img.src = post.image;
        img.alt = '朋友圈图片';
        card.appendChild(img);
      }

      const foot = document.createElement('div');
      foot.className = 'moment-foot';
      const tm = document.createElement('span');
      tm.className = 'moment-time';
      tm.textContent = relativeTime(post.ts);
      const more = document.createElement('button');
      more.className = 'moment-more';
      more.type = 'button';
      more.textContent = '••';
      more.setAttribute('aria-label', '赞或评论');
      foot.appendChild(tm);
      foot.appendChild(more);
      card.appendChild(foot);

      if (likedBy.length || comments.length) {
        const social = document.createElement('div');
        social.className = 'moment-social';
        if (likedBy.length) {
          const likeLine = document.createElement('div');
          likeLine.className = 'moment-like-line';
          likeLine.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20s-7-4.4-7-9a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 4.6-7 9-7 9Z"/></svg>';
          const names = document.createElement('span');
          names.textContent = likedBy.map(authorName).join('、');
          likeLine.appendChild(names);
          social.appendChild(likeLine);
        }
        comments.forEach((cm, i) => {
          const row = document.createElement('div');
          row.className = 'moment-comment';
          if (i >= 2) row.classList.add('hidden');
          const who = document.createElement('b');
          who.textContent = authorName(cm.by) + '：';
          row.appendChild(who);
          row.appendChild(document.createTextNode(cm.text));
          social.appendChild(row);
        });
        if (comments.length > 2) {
          const moreC = document.createElement('button');
          moreC.type = 'button';
          moreC.className = 'moment-more-comments';
          moreC.textContent = '余下' + (comments.length - 2) + '条 ›';
          moreC.addEventListener('click', () => {
            const hiddenList = social.querySelectorAll('.moment-comment.hidden');
            if (hiddenList.length) {
              hiddenList.forEach((n) => n.classList.remove('hidden'));
              moreC.textContent = '收起';
            } else {
              social.querySelectorAll('.moment-comment').forEach((n, i) => {
                if (i >= 2) n.classList.add('hidden');
              });
              moreC.textContent = '余下' + (comments.length - 2) + '条 ›';
            }
          });
          social.appendChild(moreC);
        }
        card.appendChild(social);
      }

      const menu = document.createElement('div');
      menu.className = 'moment-menu hidden';
      const likeBtn = document.createElement('button');
      likeBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20s-7-4.4-7-9a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 4.6-7 9-7 9Z"/></svg><span>' + (likedBy.includes('me') ? '取消' : '赞') + '</span>';
      likeBtn.addEventListener('click', () => {
        if (!Array.isArray(post.likedBy)) post.likedBy = [];
        if (post.likedBy.includes('me')) post.likedBy = post.likedBy.filter((x) => x !== 'me');
        else post.likedBy.push('me');
        saveState();
        renderMoments();
      });
      const cmtBtn = document.createElement('button');
      cmtBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 6.2A2.2 2.2 0 0 1 6.7 4h10.6a2.2 2.2 0 0 1 2.2 2.2v6.6a2.2 2.2 0 0 1-2.2 2.2H9.5L5.6 18.6a.7.7 0 0 1-1.1-.6v-2.2a2.3 2.3 0 0 1 0-1.2V6.2Z"/></svg><span>评论</span>';
      menu.appendChild(likeBtn);
      menu.appendChild(cmtBtn);
      card.appendChild(menu);

      more.addEventListener('click', (e) => {
        e.stopPropagation();
        menu.classList.toggle('hidden');
      });

      const inputRow = document.createElement('div');
      inputRow.className = 'comment-input-row hidden';
      const input = document.createElement('input');
      input.type = 'text';
      input.maxLength = 200;
      input.placeholder = '回复 ' + authorName(post.authorId) + '…';
      const send = document.createElement('button');
      send.textContent = '发送';
      send.addEventListener('click', () => {
        const text = input.value.trim();
        if (!text) return;
        post.comments.push({ id: uid('cm'), by: 'me', text: text.slice(0, 200), ts: Date.now() });
        saveState();
        renderMoments();
      });
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') { e.preventDefault(); send.click(); }
      });
      cmtBtn.addEventListener('click', () => {
        menu.classList.add('hidden');
        inputRow.classList.remove('hidden');
        input.focus();
      });
      inputRow.appendChild(input);
      inputRow.appendChild(send);
      card.appendChild(inputRow);

      body.appendChild(card);
    });
  }

  function openMyMoments() {
    switchTab('myMoments');
    $('app').classList.add('sub-open');
  }

  function renderMyMoments() {
    const body = $('myMomentsBody');
    if (!body) return;
    body.textContent = '';

    const cover = document.createElement('div');
    cover.className = 'mm-cover';
    if (state.momentsCover) cover.style.backgroundImage = 'url("' + state.momentsCover + '")';

    const back = document.createElement('button');
    back.className = 'mm-back';
    back.setAttribute('aria-label', '返回');
    back.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M15 4.5 7.5 12 15 19.5"/></svg>';
    back.addEventListener('click', () => switchTab('moments'));
    cover.appendChild(back);

    const idRow = document.createElement('div');
    idRow.className = 'mm-id';
    const nm = document.createElement('div');
    nm.className = 'mm-name';
    nm.textContent = state.me;
    const av = document.createElement('div');
    av.className = 'mm-avatar';
    setAvatar(av, state.me, state.myAvatar);
    idRow.appendChild(nm);
    idRow.appendChild(av);
    cover.appendChild(idRow);
    body.appendChild(cover);

    const sig = document.createElement('div');
    sig.className = 'mm-sig';
    sig.textContent = state.meStatus || '';
    body.appendChild(sig);

    const mine = state.moments.filter((p) => p.authorId === 'me').sort((a, b) => b.ts - a.ts);
    const todayKey = new Date().toDateString();
    const groups = new Map();
    mine.forEach((p) => {
      const d = new Date(p.ts);
      const key = d.toDateString();
      if (!groups.has(key)) groups.set(key, { date: d, posts: [] });
      groups.get(key).posts.push(p);
    });
    if (!groups.has(todayKey)) groups.set(todayKey, { date: new Date(), posts: [] });

    [...groups.entries()]
      .sort((a, b) => (a[0] === todayKey ? -1 : b[0] === todayKey ? 1 : b[1].date - a[1].date))
      .forEach(([key, group]) => {
        const row = document.createElement('div');
        row.className = 'mm-group';

        const dateEl = document.createElement('div');
        dateEl.className = 'mm-date';
        if (key === todayKey) {
          dateEl.textContent = '今天';
          dateEl.classList.add('is-today');
        } else {
          const day = document.createElement('span');
          day.className = 'mm-day';
          day.textContent = pad(group.date.getDate());
          const month = document.createElement('span');
          month.className = 'mm-month';
          month.textContent = (group.date.getMonth() + 1) + '月';
          dateEl.appendChild(day);
          dateEl.appendChild(month);
        }

        const list = document.createElement('div');
        list.className = 'mm-posts';

        if (key === todayKey) {
          const pub = document.createElement('button');
          pub.className = 'mm-publish';
          pub.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 8.5h3.2L8.3 6h7.4l1.6 2.5h3.2v10.5h-17z"/><circle cx="12" cy="13.4" r="3.5"/></svg><span>发表</span>';
          pub.addEventListener('click', openMomentCompose);
          list.appendChild(pub);
        }

        group.posts.forEach((post) => {
          const item = document.createElement('div');
          item.className = 'mm-post';
          if (post.text) {
            const t = document.createElement('div');
            t.textContent = post.text;
            item.appendChild(t);
          }
          if (post.image) {
            const img = document.createElement('img');
            img.src = post.image;
            img.alt = '';
            item.appendChild(img);
          }
          list.appendChild(item);
        });

        row.appendChild(dateEl);
        row.appendChild(list);
        body.appendChild(row);
      });
  }

  let pendingMomentImage = '';

  function openMomentCompose() {
    pendingMomentImage = '';
    $('momentText').value = '';
    $('momentImg').src = '';
    $('momentImgPreview').classList.add('hidden');
    $('momentMask').classList.remove('hidden');
    setTimeout(() => $('momentText').focus(), 80);
  }

  function closeMomentCompose() {
    $('momentMask').classList.add('hidden');
  }

  function publishMoment() {
    const text = $('momentText').value.trim();
    if (!text && !pendingMomentImage) { showToast('写点什么，或者添加一张图片'); return; }
    const post = {
      id: uid('mo'),
      authorId: 'me',
      text: text.slice(0, 500),
      image: pendingMomentImage,
      ts: Date.now(),
      liked: false,
      likes: 0,
      likedBy: [],
      comments: [],
    };
    state.moments.push(post);
    saveState();
    closeMomentCompose();
    renderMoments();
    if (!$('pageMyMoments').classList.contains('hidden')) renderMyMoments();
    showToast('已发布');
    scheduleMomentReactions(post);
  }

  function scheduleMomentReactions(post) {
    const s = state.settings;
    if (!s.momentsEnabled || !state.characters.length) return;
    const actor = state.characters[rand(0, state.characters.length - 1)];
    const min = Math.max(1000, toMs(s.likeDelayMin, s.likeDelayMinUnit));
    const max = Math.max(min, toMs(s.likeDelayMax, s.likeDelayMaxUnit));
    const delay = rand(min, max);
    setTimeout(() => {
      if (!state.moments.some((p) => p.id === post.id)) return;
      let changed = false;
      if (rand(1, 100) <= s.likeChance) {
        if (!Array.isArray(post.likedBy)) post.likedBy = [];
        if (!post.likedBy.includes(actor.id)) { post.likedBy.push(actor.id); changed = true; }
      }
      if (rand(1, 100) <= s.commentChance && state.cards.length) {
        post.comments.push({
          id: uid('cm'),
          by: actor.id,
          text: state.cards[rand(0, state.cards.length - 1)].text.slice(0, 200),
          ts: Date.now(),
        });
        changed = true;
      }
      if (changed) {
        saveState();
        if (activeTab === 'moments') renderMoments();
      }
    }, delay);
  }

  // ---------- moments auto post ----------
  function scheduleNextMoment() {
    const s = state.settings;
    const min = Math.max(60000, toMs(s.momentPostMin, s.momentPostMinUnit));
    const max = Math.max(min, toMs(s.momentPostMax, s.momentPostMaxUnit));
    nextMomentAt = Date.now() + rand(min, max);
  }

  function momentTick() {
    const s = state.settings;
    if (!s.momentsEnabled) return;
    if (!nextMomentAt) { scheduleNextMoment(); return; }
    if (Date.now() < nextMomentAt) return;
    scheduleNextMoment();
    if (!state.characters.length || !state.cards.length) return;
    const actor = state.characters[rand(0, state.characters.length - 1)];
    const min = Math.max(1, Math.min(s.momentContentMin, s.momentContentMax));
    const max = Math.max(min, Math.max(s.momentContentMin, s.momentContentMax));
    const n = Math.min(rand(min, max), state.cards.length);
    const parts = [];
    for (let i = 0; i < n; i++) parts.push(state.cards[rand(0, state.cards.length - 1)].text);
    state.moments.push({
      id: uid('mo'),
      authorId: actor.id,
      text: parts.join('\n').slice(0, 500),
      image: '',
      ts: Date.now(),
      liked: false,
      likes: 0,
      likedBy: [],
      comments: [],
    });
    saveState();
    if (activeTab === 'moments') renderMoments();
  }

  // ---------- letters ----------
  let letterReplyTo = null;

  function renderLetters() {
    const list = $('lettersList');
    list.textContent = '';

    if (!state.letters.length) {
      const empty = document.createElement('div');
      empty.className = 'letter-empty';
      empty.textContent = '还没有信件，点右上角写一封吧。';
      list.appendChild(empty);
      return;
    }

    [...state.letters].sort((a, b) => b.ts - a.ts).forEach((letter) => {
      const item = document.createElement('div');
      item.className = 'letter-item' + (letter.from === 'me' ? ' me' : '');

      const head = document.createElement('div');
      head.className = 'letter-head';
      const from = document.createElement('span');
      from.className = 'letter-from';
      from.textContent = letter.from === 'me' ? state.me + ' 寄出' : state.them + ' 寄来';
      const time = document.createElement('span');
      time.textContent = formatSep(letter.ts);
      head.appendChild(from);
      head.appendChild(time);

      item.appendChild(head);
      if (letter.replyToText) {
        const quote = document.createElement('div');
        quote.className = 'letter-quote';
        quote.textContent = '回复：' + letter.replyToText;
        item.appendChild(quote);
      }
      const body = document.createElement('div');
      body.className = 'letter-body';
      body.textContent = letter.text;
      item.appendChild(body);

      if (letter.from === 'them') {
        const reply = document.createElement('button');
        reply.className = 'letter-reply-btn';
        reply.textContent = '回信';
        reply.addEventListener('click', () => openLetterReply(letter));
        item.appendChild(reply);
      }

      list.appendChild(item);
    });
  }

  function openLetterReply(letter) {
    letterReplyTo = letter.id;
    $('letterReplyLabel').textContent = '回复' + state.them + '的来信：' + letter.text.slice(0, 14) + (letter.text.length > 14 ? '…' : '');
    $('letterReplyHint').classList.remove('hidden');
    $('letterCompose').classList.remove('hidden');
    $('letterCompose').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    $('letterText').focus();
  }

  function cancelLetterReply() {
    letterReplyTo = null;
    $('letterReplyHint').classList.add('hidden');
  }

  function sendLetter() {
    const text = $('letterText').value.trim();
    if (!text) { showToast('先写点内容再寄出'); return; }

    const target = letterReplyTo ? state.letters.find((l) => l.id === letterReplyTo) : null;
    state.letters.push({
      id: uid('l'),
      from: 'me',
      text: text.slice(0, 500),
      replyTo: target ? target.id : undefined,
      replyToText: target ? target.text.slice(0, 80) : '',
      ts: Date.now(),
    });
    saveState();
    $('letterText').value = '';
    $('letterCompose').classList.add('hidden');
    cancelLetterReply();
    renderLetters();
    showToast(target ? '回信已寄出' : '已寄出，等他的回信');

    setTimeout(() => {
      const pool = state.cards.length ? state.cards : [{ text: '嗯，我收到了。' }];
      const reply = pool[rand(0, pool.length - 1)].text;
      state.letters.push({
        id: uid('l'),
        from: 'them',
        text: reply,
        replyToText: text.slice(0, 80),
        ts: Date.now(),
      });
      saveState();
      if (activeTab === 'letters') renderLetters();
      showToast('收到一封回信');
    }, rand(4000, 7000));
  }

  // ---------- me ----------
  function renderMe() {
    setAvatar($('meAvatar'), state.me, state.myAvatar);
    $('meName').textContent = state.me;
    $('meId').textContent = state.meId || 'wxid_zika';
    $('btnMeStatus').textContent = state.meStatus || '＋ 状态';
    const count = state.characters.length;
    $('meFriendCount').textContent = count + '个朋友';
  }

  function renderWallet() {
    $('walletBalance').textContent = (Number(state.walletBalance) || 0).toFixed(2);
  }

  let editAvatarData = null;

  function openProfileEdit() {
    editAvatarData = null;
    $('editMeName').value = state.me;
    $('editMeId').value = state.meId || '';
    $('editMeStatus').value = state.meStatus || '';
    setAvatar($('editMeAvatarPreview'), state.me, state.myAvatar);
    $('profileMask').classList.remove('hidden');
  }

  function closeProfileEdit() {
    $('profileMask').classList.add('hidden');
  }

  function saveProfile() {
    const name = $('editMeName').value.trim();
    const wxid = $('editMeId').value.trim();
    const status = $('editMeStatus').value.trim();
    if (name) state.me = name.slice(0, 12);
    if (wxid) state.meId = wxid.slice(0, 24);
    state.meStatus = status.slice(0, 20);
    if (editAvatarData) state.myAvatar = editAvatarData;
    saveState();
    renderMe();
    if (activeTab === 'chat') renderMessages();
    closeProfileEdit();
    showToast('资料已更新');
  }

  function meRowAction(row) {
    const kind = row.dataset.row;
    if (kind === 'settings') { closePanels(); switchTab('settings'); return; }
    if (kind === 'moments') { switchTab('moments'); return; }
    if (kind === 'stickers') { openStickers(); return; }
    if (kind === 'service') { switchTab('wallet'); return; }
    showToast('该功能仅作展示');
  }

  // ---------- settings ----------
  function openSettings() {
    closePanels();
    switchTab('settings');
  }

  function fillSettings() {
    $('myBubbleColor').value = state.myBubbleColor;
    $('themBubbleColor').value = state.themBubbleColor;
    $('myTextColor').value = state.myTextColor || textColorFor(state.myBubbleColor);
    $('themTextColor').value = state.themTextColor || textColorFor(state.themBubbleColor);
    $('setKeepAlive').checked = !!state.settings.keepAlive;
    $('setPush').checked = !!state.settings.pushEnabled;
    $('setMyName').value = state.me;
    $('setMyStatus').value = state.meStatus || '';
    $('setDarkMode').checked = !!state.settings.darkMode;

    const s = state.settings;
    const delayMinEl = $('setDelayMin');
    const delayMaxEl = $('setDelayMax');
    const delayUnitEl = $('setDelayUnit');
    if (delayMinEl) delayMinEl.value = s.delayMin;
    if (delayMaxEl) delayMaxEl.value = s.delayMax;
    if (delayUnitEl) delayUnitEl.value = s.delayUnit;

    renderBgPreview();
    renderDeskBgPreview();
    paintAvatarBox($('myAvatarPreview'), '', state.myAvatar);
    renderAdvancedSettings();
    renderCardManage();
    renderCharManage();
  }

  function readInteractionSettings() {
    const s = state.settings;
    const delayMinEl = $('setDelayMin');
    const delayMaxEl = $('setDelayMax');
    const delayUnitEl = $('setDelayUnit');
    if (!delayMinEl || !delayMaxEl || !delayUnitEl) return;
    s.delayMin = clampInt(delayMinEl.value, 1, 86400, s.delayMin);
    s.delayMax = clampInt(delayMaxEl.value, 1, 86400, s.delayMax);
    if (s.delayMax < s.delayMin) {
      const t = s.delayMin;
      s.delayMin = s.delayMax;
      s.delayMax = t;
    }
    if (['s', 'm', 'h'].includes(delayUnitEl.value)) s.delayUnit = delayUnitEl.value;
    delayMinEl.value = s.delayMin;
    delayMaxEl.value = s.delayMax;
    saveState();
  }

  function renderCardManage() {
    const box = $('cardManageSummary');
    if (!box) return;
    box.textContent = '';
    state.groups.forEach((g) => {
      const count = state.cards.filter((c) => c.groupId === g.id).length;
      const chip = document.createElement('span');
      chip.textContent = g.name + ' ' + count;
      box.appendChild(chip);
    });
    const total = document.createElement('span');
    total.textContent = '总计 ' + state.cards.length + ' 条';
    box.appendChild(total);
  }

  function renderCharManage() {
    const list = $('charManageList');
    if (!list) return;
    list.textContent = '';
    state.characters.forEach((c) => {
      const row = document.createElement('div');
      row.className = 'char-manage-row';
      const av = document.createElement('div');
      av.className = 'char-manage-avatar';
      setAvatar(av, c.name, c.avatar);
      const info = document.createElement('div');
      info.className = 'char-manage-name';
      info.textContent = c.name;
      const small = document.createElement('small');
      small.textContent = c.messages.length + ' 条消息' + (c.id === state.activeCharId ? ' · 当前' : '');
      info.appendChild(small);
      const btn = document.createElement('button');
      btn.className = 'char-manage-btn';
      btn.textContent = '管理';
      btn.addEventListener('click', () => openCharProfile(c.id));
      row.appendChild(av);
      row.appendChild(info);
      row.appendChild(btn);
      list.appendChild(row);
    });
  }

  function renderAdvancedSettings() {
    const box = $('moreSettings');
    if (!box) return;
    box.textContent = '';
    const s = state.settings;

    ADVANCED_SCHEMA.forEach((f) => {
      if (f.section) {
        const t = document.createElement('div');
        t.className = 'setting-sub';
        t.textContent = f.section;
        box.appendChild(t);
        return;
      }
      const row = document.createElement('div');
      row.className = 'setting-row';
      const label = document.createElement('span');
      label.className = 'setting-label';
      label.textContent = f.label;
      if (f.hint) {
        const hint = document.createElement('small');
        hint.className = 'setting-hint';
        hint.textContent = f.hint;
        label.appendChild(hint);
      }
      row.appendChild(label);

      if (f.type === 'switch') {
        const sw = document.createElement('label');
        sw.className = 'switch';
        const cb = document.createElement('input');
        cb.type = 'checkbox';
        cb.dataset.key = f.key;
        cb.dataset.kind = 'switch';
        cb.checked = Boolean(s[f.key]);
        sw.appendChild(cb);
        sw.appendChild(document.createElement('span'));
        row.appendChild(sw);
      } else {
        const ctrl = document.createElement('div');
        ctrl.className = 'inline-ctrl';
        if (f.type === 'percent' || f.type === 'num' || f.type === 'time') {
          const input = document.createElement('input');
          input.type = 'number';
          input.min = f.type === 'percent' ? '0' : '1';
          input.max = f.type === 'percent' ? '100' : f.type === 'num' ? '60' : '86400';
          input.value = String(s[f.key] ?? 1);
          input.dataset.key = f.key;
          input.dataset.kind = f.type;
          ctrl.appendChild(input);
          if (f.type === 'time') {
            const sel = document.createElement('select');
            sel.dataset.key = f.unitKey;
            sel.dataset.kind = 'unit';
            f.units.forEach((u) => {
              const opt = document.createElement('option');
              opt.value = u;
              opt.textContent = u === 's' ? '秒' : u === 'm' ? '分' : '时';
              if (s[f.unitKey] === u) opt.selected = true;
              sel.appendChild(opt);
            });
            ctrl.appendChild(sel);
          } else {
            const em = document.createElement('em');
            em.textContent = f.type === 'percent' ? '%' : f.suffix || '';
            ctrl.appendChild(em);
          }
        } else if (f.type === 'select') {
          const sel = document.createElement('select');
          sel.dataset.key = f.key;
          sel.dataset.kind = 'select';
          f.options.forEach(([val, text]) => {
            const opt = document.createElement('option');
            opt.value = val;
            opt.textContent = text;
            if (s[f.key] === val) opt.selected = true;
            sel.appendChild(opt);
          });
          ctrl.appendChild(sel);
        } else if (f.type === 'link') {
          const b = document.createElement('button');
          b.className = 'rs-link';
          b.dataset.link = f.key;
          b.textContent = '管理';
          ctrl.appendChild(b);
        }
        row.appendChild(ctrl);
      }
      box.appendChild(row);
    });
  }

  function onAdvancedSettingChange(e) {
    const key = e.target.dataset && e.target.dataset.key;
    if (!key) return;
    const kind = e.target.dataset.kind;
    if (kind === 'switch') state.settings[key] = e.target.checked;
    else if (kind === 'percent') state.settings[key] = clampInt(e.target.value, 0, 100, state.settings[key]);
    else if (kind === 'num') state.settings[key] = clampInt(e.target.value, 1, 60, state.settings[key]);
    else if (kind === 'time') state.settings[key] = clampInt(e.target.value, 1, 86400, state.settings[key]);
    else state.settings[key] = e.target.value;
    saveState();
  }

  function onAdvancedSettingClick(e) {
    const link = e.target.closest('.rs-link');
    if (link && link.dataset.link === 'patTexts') openPatEditor();
  }

  function openPatEditor() {
    $('patTextArea').value = state.patTexts.join('\n');
    $('patMask').classList.remove('hidden');
  }

  function closePatEditor() {
    $('patMask').classList.add('hidden');
  }

  function savePatEditor() {
    const lines = $('patTextArea').value.split('\n').map((t) => t.trim()).filter(Boolean).slice(0, 60);
    if (!lines.length) { showToast('至少保留一条内容'); return; }
    state.patTexts = lines;
    saveState();
    closePatEditor();
    showToast('已保存');
  }

  function closeSettings() {
    showMessageList();
  }

  function saveSettings() {
    readInteractionSettings();
    const myName = $('setMyName').value.trim();
    if (myName) state.me = myName.slice(0, 12);
    state.meStatus = $('setMyStatus').value.trim().slice(0, 20);
    saveState();
    renderHeader();
    renderMe();
    renderConvList();
    renderCharManage();
    if (activeTab === 'chat') renderMessages();
    showToast('已保存');
  }

  function clearChat() {
    closePanels();
    if (!state.messages.length) { showToast('聊天记录已经是空的'); return; }
    if (!window.confirm('确定清空全部聊天记录？')) return;
    cancelReplies();
    state.messages = [];
    saveState();
    renderMessages();
    closeSettings();
    showToast('聊天已清空');
  }

  // ---------- card library ----------
  function openCards() {
    closePanels();
    libGroup = 'all';
    libQuery = '';
    libSelected.clear();
    $('libSearch').value = '';
    $('batchText').value = '';
    renderLibrary();
    $('cardsMask').classList.remove('hidden');
  }

  function closeCards() {
    $('cardsMask').classList.add('hidden');
  }

  function renderLibrary() {
    renderLibChips();
    renderBatchGroupSelect();
    renderMoveGroupSelect();
    renderLibList();
  }

  function renderLibChips() {
    const box = $('libChips');
    box.textContent = '';

    const all = document.createElement('button');
    all.className = 'lib-chip' + (libGroup === 'all' && !libQuery ? ' is-active' : '');
    all.innerHTML = '全部<b></b>';
    all.querySelector('b').textContent = String(state.cards.length);
    all.addEventListener('click', () => {
      libGroup = 'all';
      libQuery = '';
      libSelected.clear();
      $('libSearch').value = '';
      renderLibrary();
    });
    box.appendChild(all);

    state.groups.forEach((g) => {
      const count = state.cards.filter((c) => c.groupId === g.id).length;
      const chip = document.createElement('button');
      chip.className = 'lib-chip' + (libGroup === g.id && !libQuery ? ' is-active' : '');
      chip.innerHTML = '<span></span><b></b>';
      chip.querySelector('span').textContent = g.name;
      chip.querySelector('b').textContent = String(count);
      chip.addEventListener('click', () => {
        libGroup = g.id;
        libQuery = '';
        libSelected.clear();
        $('libSearch').value = '';
        renderLibrary();
      });
      box.appendChild(chip);
    });

    const add = document.createElement('button');
    add.className = 'lib-chip add';
    add.textContent = '＋ 新建分组';
    add.addEventListener('click', openGroupModal);
    box.appendChild(add);
  }

  function renderBatchGroupSelect() {
    const sel = $('batchGroup');
    sel.textContent = '';
    state.groups.forEach((g) => {
      const opt = document.createElement('option');
      opt.value = g.id;
      opt.textContent = '添加到：' + g.name;
      if (libGroup !== 'all' && libGroup === g.id) opt.selected = true;
      sel.appendChild(opt);
    });
  }

  function renderMoveGroupSelect() {
    const sel = $('libMoveGroup');
    if (!sel) return;
    sel.textContent = '';
    state.groups.forEach((g) => {
      const opt = document.createElement('option');
      opt.value = g.id;
      opt.textContent = '移到：' + g.name;
      if (libGroup !== 'all' && libGroup === g.id) opt.selected = true;
      sel.appendChild(opt);
    });
  }

  function getLibCards() {
    if (libQuery) {
      const q = libQuery.toLowerCase();
      return state.cards.filter((c) => c.text.toLowerCase().includes(q));
    }
    return state.cards.filter((c) => libGroup === 'all' || c.groupId === libGroup);
  }

  function syncLibManage(cards) {
    const picked = cards.filter((c) => libSelected.has(c.id)).length;
    $('libPicked').textContent = '已选 ' + libSelected.size + ' 条';
    const allBox = $('libSelectAll');
    allBox.checked = cards.length > 0 && picked === cards.length;
    allBox.indeterminate = picked > 0 && picked < cards.length;
  }

  function renderLibList() {
    const list = $('libList');
    list.textContent = '';
    const cards = getLibCards();
    $('libCount').textContent = (libQuery ? '搜索到 ' : '') + cards.length + ' 条';
    syncLibManage(cards);

    if (!cards.length) {
      const empty = document.createElement('div');
      empty.className = 'lib-empty';
      empty.textContent = libQuery ? '没有匹配的字卡' : '这个分组还没有字卡，用上面的输入框批量添加吧';
      list.appendChild(empty);
      return;
    }

    cards.forEach((card) => {
      const row = document.createElement('div');
      row.className = 'lib-row' + (libSelected.has(card.id) ? ' is-selected' : '');

      const check = document.createElement('input');
      check.type = 'checkbox';
      check.className = 'lib-check';
      check.checked = libSelected.has(card.id);
      check.setAttribute('aria-label', '选择字卡');
      check.addEventListener('change', () => {
        if (check.checked) libSelected.add(card.id);
        else libSelected.delete(card.id);
        row.classList.toggle('is-selected', check.checked);
        syncLibManage(cards);
      });

      const text = document.createElement('div');
      text.className = 'lib-text';
      text.textContent = card.text;

      const tag = document.createElement('span');
      tag.className = 'lib-tag';
      tag.textContent = groupName(card.groupId);

      const del = document.createElement('button');
      del.className = 'lib-del';
      del.setAttribute('aria-label', '删除');
      del.innerHTML = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M6 7h12M10 7V5h4v2M8 7l1 12h6l1-12"/></svg>';
      del.addEventListener('click', (e) => {
        e.stopPropagation();
        state.cards = state.cards.filter((c) => c.id !== card.id);
        libSelected.delete(card.id);
        saveState();
        renderLibrary();
      });

      row.addEventListener('click', (e) => {
        if (e.target.closest('button') || e.target === check) return;
        check.checked = !check.checked;
        check.dispatchEvent(new Event('change'));
      });

      row.appendChild(check);
      row.appendChild(text);
      row.appendChild(tag);
      row.appendChild(del);
      list.appendChild(row);
    });
  }

  function toggleSelectAll() {
    const cards = getLibCards();
    const box = $('libSelectAll');
    if (box.checked) cards.forEach((c) => libSelected.add(c.id));
    else cards.forEach((c) => libSelected.delete(c.id));
    renderLibList();
  }

  function deleteSelectedCards() {
    if (!libSelected.size) { showToast('先勾选要删除的字卡'); return; }
    if (!window.confirm('删除选中的 ' + libSelected.size + ' 条字卡？')) return;
    state.cards = state.cards.filter((c) => !libSelected.has(c.id));
    const n = libSelected.size;
    libSelected.clear();
    saveState();
    renderLibrary();
    showToast('已删除 ' + n + ' 条字卡');
  }

  function moveSelectedCards() {
    if (!libSelected.size) { showToast('先勾选要移动的字卡'); return; }
    const groupId = $('libMoveGroup').value;
    if (!groupId) { showToast('还没有分组'); return; }
    state.cards.forEach((c) => {
      if (libSelected.has(c.id)) c.groupId = groupId;
    });
    const n = libSelected.size;
    libSelected.clear();
    saveState();
    renderLibrary();
    showToast('已移动 ' + n + ' 条字卡');
  }

  function batchAddCards() {
    const lines = $('batchText').value
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 100);
    if (!lines.length) { showToast('先输入几条字卡，每行一条'); return; }

    const groupId = $('batchGroup').value || state.groups[0].id;
    lines.forEach((text) => {
      state.cards.push({ id: uid('c'), groupId, text: text.slice(0, 300) });
    });
    saveState();
    $('batchText').value = '';
    renderLibrary();
    showToast('已添加 ' + lines.length + ' 条字卡');
  }

  function openGroupModal() {
    $('groupName').value = '';
    $('groupMask').classList.remove('hidden');
    setTimeout(() => $('groupName').focus(), 60);
  }

  function closeGroupModal() {
    $('groupMask').classList.add('hidden');
  }

  function createGroup() {
    const name = $('groupName').value.trim();
    if (!name) { showToast('给分组起个名字'); return; }
    if (state.groups.some((g) => g.name === name)) { showToast('分组已存在'); return; }
    const group = { id: uid('g'), name: name.slice(0, 12) };
    state.groups.push(group);
    saveState();
    libGroup = group.id;
    closeGroupModal();
    renderLibrary();
    showToast('已创建分组');
  }

  // ---------- stickers ----------
  function openStickers() {
    closePanels();
    renderStickers();
    $('stickersMask').classList.remove('hidden');
  }

  function closeStickers() {
    $('stickersMask').classList.add('hidden');
  }

  function renderStickers() {
    const grid = $('stickerGrid');
    grid.textContent = '';
    $('stickerCount').textContent = state.stickers.length + ' 张';

    if (!state.stickers.length) {
      const empty = document.createElement('div');
      empty.className = 'sticker-empty';
      empty.textContent = '还没有表情，点上方按钮批量添加图片';
      grid.appendChild(empty);
      return;
    }

    state.stickers.forEach((sticker) => {
      const cell = document.createElement('div');
      cell.className = 'sticker-cell';

      const img = document.createElement('img');
      img.src = sticker.dataUrl;
      img.alt = sticker.name;
      cell.appendChild(img);

      const del = document.createElement('button');
      del.className = 'sticker-del';
      del.textContent = '×';
      del.setAttribute('aria-label', '删除表情');
      del.addEventListener('click', () => {
        state.stickers = state.stickers.filter((s) => s.id !== sticker.id);
        saveState();
        renderStickers();
      });
      cell.appendChild(del);
      grid.appendChild(cell);
    });

    const addTile = document.createElement('label');
    addTile.className = 'sticker-cell sticker-add-tile';
    addTile.htmlFor = 'stickerFiles';
    addTile.textContent = '＋';
    addTile.setAttribute('aria-label', '添加表情包');
    grid.appendChild(addTile);
  }

  function canvasIsBlank(canvas) {
    try {
      const ctx = canvas.getContext('2d');
      const w = canvas.width;
      const h = canvas.height;
      const spots = [[0.5, 0.5], [0.25, 0.25], [0.75, 0.75], [0.2, 0.8], [0.8, 0.2]];
      for (const [px, py] of spots) {
        const d = ctx.getImageData(Math.floor(w * px), Math.floor(h * py), 1, 1).data;
        if (d[3] > 16 && d[0] + d[1] + d[2] > 24) return false;
      }
      return true;
    } catch (e) {
      return false;
    }
  }

  function compressImage(file, maxSize, quality) {
    const max = maxSize || 240;
    const q = quality || 0.82;
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = reject;
      reader.onload = () => {
        const original = reader.result;
        const img = new Image();
        img.onerror = reject;
        img.onload = () => {
          const scale = Math.min(1, max / Math.max(img.width, img.height));
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(img.width * scale));
          canvas.height = Math.max(1, Math.round(img.height * scale));
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          let out = '';
          try { out = canvas.toDataURL('image/webp', q); } catch (e) { out = ''; }
          if (!out || !out.startsWith('data:image/webp')) {
            try { out = canvas.toDataURL('image/jpeg', q); } catch (e) { out = ''; }
          }
          // iPhone 的 HEIC 等格式画进画布可能得到全黑图，此时保留原图，避免头像变黑
          if (!out || canvasIsBlank(canvas)) { resolve(original); return; }
          resolve(out);
        };
        img.src = original;
      };
      reader.readAsDataURL(file);
    });
  }

  async function changeBackground(file) {
    if (!file) return;
    try {
      const dataUrl = await compressImage(file, 1400, 0.72);
      state.background = dataUrl;
      saveState();
      applyTheme();
      showToast('背景已更换');
    } catch (e) {
      showToast('图片读取失败');
    }
  }

  async function changeDeskWallpaper(file) {
    if (!file) return;
    try {
      const dataUrl = await compressImage(file, 1600, 0.72);
      state.deskWallpaper = dataUrl;
      saveState();
      applyDeskWallpaper();
      showToast('桌面壁纸已更换');
    } catch (e) {
      showToast('图片读取失败');
    }
  }

  async function addStickerFiles(files) {
    const list = Array.from(files || []).filter((f) => f.type.startsWith('image/'));
    if (!list.length) { showToast('请选择图片文件'); return; }

    let added = 0;
    for (const file of list) {
      if (state.stickers.length >= MAX_STICKERS) {
        showToast('最多保存 ' + MAX_STICKERS + ' 张表情');
        break;
      }
      try {
        const dataUrl = await compressImage(file);
        state.stickers.push({ id: uid('s'), name: file.name.slice(0, 30), dataUrl });
        added += 1;
      } catch (e) {
        /* skip broken image */
      }
    }

    if (!added) { showToast('没有可添加的图片'); return; }
    saveState();
    renderStickers();
    showToast('已添加 ' + added + ' 张表情');
  }

  // ---------- ask question ----------
  function openAsk() {
    closePanels();
    askMode = 'single';
    $('askQuestion').value = '';
    $('askMode').querySelectorAll('button').forEach((b) => b.classList.toggle('is-active', b.dataset.mode === 'single'));
    const box = $('askOptions');
    box.textContent = '';
    addAskOption();
    addAskOption();
    $('askMask').classList.remove('hidden');
    setTimeout(() => $('askQuestion').focus(), 80);
  }

  function closeAsk() {
    $('askMask').classList.add('hidden');
  }

  function addAskOption(value) {
    const box = $('askOptions');
    if (box.children.length >= 6) { showToast('最多 6 个选项'); return; }
    const row = document.createElement('div');
    row.className = 'ask-opt';

    const letter = document.createElement('span');
    letter.className = 'opt-letter';

    const input = document.createElement('input');
    input.type = 'text';
    input.maxLength = 40;
    input.placeholder = '输入选项内容…';
    if (value) input.value = value;

    const del = document.createElement('button');
    del.className = 'opt-del';
    del.textContent = '×';
    del.setAttribute('aria-label', '删除选项');
    del.addEventListener('click', () => {
      if (box.children.length <= 2) { showToast('至少保留两个选项'); return; }
      row.remove();
      reindexAskOptions();
    });

    row.appendChild(letter);
    row.appendChild(input);
    row.appendChild(del);
    box.appendChild(row);
    reindexAskOptions();
  }

  function reindexAskOptions() {
    Array.from($('askOptions').children).forEach((row, i) => {
      row.querySelector('.opt-letter').textContent = String.fromCharCode(65 + i);
    });
  }

  function sendQuestion() {
    const text = $('askQuestion').value.trim();
    if (!text) { showToast('先写下你的问题'); $('askQuestion').focus(); return; }

    const options = Array.from($('askOptions').querySelectorAll('input'))
      .map((i) => i.value.trim())
      .filter(Boolean);
    if (options.length < 2) { showToast('至少填写两个选项'); return; }

    const msg = {
      id: uid('m'),
      role: 'me',
      kind: 'question',
      text: text.slice(0, 300),
      options: options.slice(0, 6),
      multi: askMode === 'multi',
      selected: [],
      ts: Date.now(),
    };

    closeAsk();
    closePanels();
    lastActivity = Date.now();
    pushMsg(msg);
    scheduleQuestionAnswer(msg);
  }

  // ---------- dice ----------
  function openDice() {
    closePanels();
    $('diceFace').textContent = '？';
    $('diceFace').classList.remove('rolling');
    $('diceMask').classList.remove('hidden');
  }

  function closeDice() {
    $('diceMask').classList.add('hidden');
  }

  function rollDice() {
    if (diceBusy) return;
    diceBusy = true;
    const face = $('diceFace');
    face.classList.remove('rolling');
    void face.offsetWidth;
    face.classList.add('rolling');
    let ticks = 0;
    const timer = setInterval(() => {
      face.textContent = DICE_OPTIONS[Math.floor(Math.random() * DICE_OPTIONS.length)];
      ticks += 1;
      if (ticks >= 8) {
        clearInterval(timer);
        face.textContent = DICE_OPTIONS[Math.floor(Math.random() * DICE_OPTIONS.length)];
        diceBusy = false;
      }
    }, 65);
  }

  // ---------- init dice options ----------
  function initDiceOptions() {
    const box = $('diceOptions');
    DICE_OPTIONS.forEach((text) => {
      const chip = document.createElement('span');
      chip.textContent = text;
      box.appendChild(chip);
    });
  }

  function updateSendBtn() {
    const has = !!inputEl.value.trim();
    $('btnSend').classList.toggle('hidden', !has || !emojiRow.classList.contains('hidden'));
    $('btnPlus').classList.toggle('hidden', has);
  }

  // ---------- events ----------
  function bindEvents() {
    $('btnSend').addEventListener('click', sendMessage);
    inputEl.addEventListener('input', updateSendBtn);
    inputEl.addEventListener('keydown', (e) => {
      if (e.isComposing) return;
      if (e.key === 'Enter') { e.preventDefault(); sendMessage(); }
    });

    $('btnPlus').addEventListener('click', togglePlus);
    $('btnEmoji').addEventListener('click', toggleEmoji);
    document.addEventListener('click', (e) => {
      const t = e.target;
      if (!(t instanceof Element) || !t.isConnected) return;
      if (t.closest('#btnEmoji, #btnPlus, #emojiRow, #plusPanel')) return;
      if (emojiRow.classList.contains('hidden') && plusPanel.classList.contains('hidden')) return;
      closePanels();
    });
    $('btnBack').addEventListener('click', showMessageList);    $('convSearch').addEventListener('input', renderConvList);
    $('btnAddChar').addEventListener('click', openAddChar);
    $('btnConvSearch').addEventListener('click', () => {
      const box = $('convSearchBox');
      box.classList.toggle('hidden');
      if (!box.classList.contains('hidden')) {
        $('convSearch').focus();
      } else {
        $('convSearch').value = '';
        renderConvList();
      }
    });
    $('btnAddContact').addEventListener('click', openAddChar);
    $('btnMomentsBack').addEventListener('click', () => switchTab('discover'));
    $('btnLettersBack').addEventListener('click', () => switchTab('discover'));
    document.querySelectorAll('.discover-cell').forEach((cell) => {
      cell.addEventListener('click', () => switchTab(cell.dataset.discover));
    });
    $('setKeepAlive').addEventListener('change', (e) => {
      state.settings.keepAlive = e.target.checked;
      saveState();
      applyKeepAlive();
    });
    $('setPush').addEventListener('change', async (e) => {
      const on = e.target.checked;
      if (on) {
        if (!('Notification' in window)) {
          e.target.checked = false;
          showToast('当前浏览器不支持通知');
          return;
        }
        if (Notification.permission !== 'granted') {
          let perm = 'denied';
          try { perm = await Notification.requestPermission(); } catch (err) { /* ignore */ }
          if (perm !== 'granted') {
            e.target.checked = false;
            state.settings.pushEnabled = false;
            saveState();
            showToast('未获得通知权限');
            return;
          }
        }
      }
      state.settings.pushEnabled = on;
      saveState();
      if (on) showToast('已开启后台消息推送');
    });
    $('setDarkMode').addEventListener('change', (e) => {
      state.settings.darkMode = e.target.checked;
      saveState();
      applyThemeMode();
    });
    $('btnCheckUpdate').textContent = 'v' + currentVersion();
    $('btnCheckUpdate').addEventListener('click', checkUpdate);
    $('btnSaveData').addEventListener('click', () => {
      saveState();
      showToast('数据已保存到本机');
    });
    $('btnExportCards').addEventListener('click', exportCards);
    $('btnExportStickers').addEventListener('click', exportStickers);
    $('btnExportAll').addEventListener('click', exportAll);
    $('btnImportData').addEventListener('click', () => $('importFile').click());
    $('importFile').addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      e.target.value = '';
      if (file) importDataFile(file);
    });
    $('msgBanner').addEventListener('click', () => {
      const id = $('msgBanner').dataset.charId;
      hideMsgBanner();
      if (id) openChat(id);
    });
    $('msgBannerClose').addEventListener('click', (e) => {
      e.stopPropagation();
      hideMsgBanner();
    });
    $('quoteBarClose').addEventListener('click', clearPendingQuote);
    $('msgMenu').addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-act]');
      if (!btn || !menuMsg) return;
      const msg = menuMsg;
      if (btn.dataset.act === 'quote') {
        setPendingQuote(msg);
        closeMsgMenu();
      } else if (btn.dataset.act === 'copy') {
        const text = quoteTextOf(msg);
        closeMsgMenu();
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(() => showToast('已复制')).catch(() => showToast('复制失败'));
        } else {
          showToast('复制失败');
        }
      }
    });
    document.addEventListener('pointerdown', (e) => {
      if (Date.now() - menuOpenedAt < 350) return;
      if (!e.target.closest('#msgMenu')) closeMsgMenu();
    });
    messagesEl.addEventListener('touchstart', (e) => {
      const row = e.target.closest('.msg[data-id]');
      if (!row) return;
      const t = e.touches[0];
      pressStart = { x: t.clientX, y: t.clientY };
      clearTimeout(pressTimer);
      pressTimer = setTimeout(() => {
        pressStart = null;
        openMsgMenu(row);
      }, 500);
    }, { passive: true });
    messagesEl.addEventListener('touchmove', (e) => {
      if (!pressStart) return;
      const t = e.touches[0];
      if (Math.abs(t.clientX - pressStart.x) > 8 || Math.abs(t.clientY - pressStart.y) > 8) {
        clearTimeout(pressTimer);
        pressStart = null;
      }
    }, { passive: true });
    messagesEl.addEventListener('touchend', () => { clearTimeout(pressTimer); pressStart = null; });
    messagesEl.addEventListener('touchcancel', () => { clearTimeout(pressTimer); pressStart = null; });
    messagesEl.addEventListener('contextmenu', (e) => {
      const row = e.target.closest('.msg[data-id]');
      if (!row) return;
      e.preventDefault();
      openMsgMenu(row);
    });
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && state.settings.keepAlive) applyKeepAlive();
    });

    plusPanel.addEventListener('click', (e) => {
      const btn = e.target.closest('.plus-item');
      if (!btn) return;
      const action = btn.dataset.action;
      closePanels();
      if (action === 'ask') openAsk();
      else if (action === 'cards') openCards();
      else if (action === 'stickers') openStickers();
      else if (action === 'dice') openDice();
      else if (action === 'photo') $('chatImageFile').click();
      else if (action === 'transfer') openPacketCompose('transfer');
      else if (action === 'settings') openSettings();
      else if (action === 'moments') switchTab('moments');
    });

    $('chatImageFile').addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      e.target.value = '';
      if (file) sendChatImage(file);
    });

    $('btnSaveSettings').addEventListener('click', saveSettings);
    $('btnClearChat').addEventListener('click', clearChat);

    $('packetCancel').addEventListener('click', closePacketCompose);
    $('packetSend').addEventListener('click', sendPacketMine);
    $('payKeypad').addEventListener('click', (e) => {
      const key = e.target.closest('[data-key]');
      if (key) pressPayKey(key.dataset.key);
    });
    $('packetMask').addEventListener('click', (e) => { if (e.target === $('packetMask')) closePacketCompose(); });

    $('btnChatMore').addEventListener('click', (e) => {
      e.stopPropagation();
      $('chatMenu').classList.toggle('hidden');
    });
    $('chatMenu').addEventListener('click', (e) => {
      const item = e.target.closest('[data-menu]');
      if (!item) return;
      $('chatMenu').classList.add('hidden');
      if (item.dataset.menu === 'profile') openCharProfile();
      else if (item.dataset.menu === 'info') openChatInfo();
      else if (item.dataset.menu === 'call') startCall('outgoing');
    });
    document.addEventListener('click', (e) => {
      if ($('chatMenu').classList.contains('hidden')) return;
      if (e.target.closest('#chatMenu') || e.target.closest('#btnChatMore')) return;
      $('chatMenu').classList.add('hidden');
    });
    $('charClose').addEventListener('click', closeCharProfile);
    $('charSave').addEventListener('click', saveCharProfile);
    $('charDelete').addEventListener('click', deleteCharacter);
    $('charMask').addEventListener('click', (e) => { if (e.target === $('charMask')) closeCharProfile(); });

    $('btnChatInfoBack').addEventListener('click', () => openChat(activeChar() ? activeChar().id : state.activeCharId));
    $('btnHome').addEventListener('click', showDesktop);
    document.querySelectorAll('.dc-dock-item').forEach((btn) => {
      btn.addEventListener('click', () => {
        const dest = btn.dataset.desk;
        hideDesktop();
        if (dest === 'letters') switchTab('letters');
        else if (dest === 'cards') openCards();
        else if (dest === 'settings') openSettings();
        else if (dest === 'data') switchTab('data');
        else if (dest === 'appearance') switchTab('appearance');
        else switchTab('messages');
      });
    });
    $('btnDataBack').addEventListener('click', showDesktop);
    $('btnAppearanceBack').addEventListener('click', showDesktop);
    $('deskDays').addEventListener('click', () => {
      const input = $('deskDatePick');
      if (typeof input.showPicker === 'function') {
        try { input.showPicker(); return; } catch (e) { /* fallback */ }
      }
      input.click();
    });
    setupDeskSort();
    $('deskDatePick').addEventListener('change', (e) => {
      if (!e.target.value) return;
      localStorage.setItem(TOGETHER_KEY, e.target.value);
      updateDesktop();
    });
    $('btnCiProfile').addEventListener('click', () => openFriendProfile(state.activeCharId, 'chatInfo'));
    $('btnCiAdd').addEventListener('click', () => showToast('单聊暂不支持添加成员'));
    $('btnCiSearch').addEventListener('click', openChatSearch);
    $('btnChatSearchBack').addEventListener('click', openChatInfo);
    $('chatSearchInput').addEventListener('input', (e) => renderChatSearch(e.target.value));
    $('ciMute').addEventListener('change', (e) => {
      const c = activeChar();
      if (!c) return;
      c.muted = e.target.checked;
      saveState();
    });
    $('ciPin').addEventListener('change', (e) => {
      const c = activeChar();
      if (!c) return;
      c.pinned = e.target.checked;
      saveState();
      renderConvList();
    });
    $('ciRemind').addEventListener('change', (e) => {
      const c = activeChar();
      if (!c) return;
      c.remind = e.target.checked;
      saveState();
    });
    $('btnCiBg').addEventListener('click', () => switchTab('settings'));
    $('btnCiClear').addEventListener('click', () => {
      const c = activeChar();
      if (!c) return;
      if (!window.confirm('确定清空当前聊天记录？')) return;
      cancelReplies();
      c.messages = [];
      state.messages = c.messages;
      saveState();
      renderMessages();
      openChatInfo();
      showToast('已清空');
    });
    $('btnCiReport').addEventListener('click', () => showToast('已收到反馈（模拟）'));

    $('btnFriendBack').addEventListener('click', backFromFriendProfile);
    $('btnFriendMore').addEventListener('click', openFriendSettings);
    $('btnFpDetail').addEventListener('click', openFriendSettings);
    $('btnFpMoments').addEventListener('click', () => switchTab('moments'));
    $('btnFpMessage').addEventListener('click', () => { if (friendId) openChat(friendId); });
    $('btnFpCall').addEventListener('click', () => {
      if (!friendId) return;
      openChat(friendId);
      startCall('outgoing');
    });

    $('btnFriendSettingsBack').addEventListener('click', () => openFriendProfile(friendId, profileReturn));
    $('btnFsEdit').addEventListener('click', () => {
      const c = charById(friendId);
      if (!c) return;
      state.activeCharId = c.id;
      state.messages = c.messages;
      state.them = c.name;
      openCharProfile(c.id);
    });
    $('btnFsPerm').addEventListener('click', () => showToast('朋友权限仅作展示'));
    $('btnFsRecommend').addEventListener('click', () => showToast('已生成推荐名片（模拟）'));
    $('btnFsDesktop').addEventListener('click', () => showToast('已添加到桌面（模拟）'));
    $('btnFsReport').addEventListener('click', () => showToast('已收到反馈（模拟）'));
    $('fsStar').addEventListener('change', (e) => {
      const c = charById(friendId);
      if (!c) return;
      c.starred = e.target.checked;
      saveState();
    });
    $('fsBlock').addEventListener('change', (e) => {
      const c = charById(friendId);
      if (!c) return;
      c.blocked = e.target.checked;
      saveState();
      showToast(e.target.checked ? '已加入黑名单' : '已移出黑名单');
    });
    $('btnFsDelete').addEventListener('click', deleteFriendFromSettings);

    $('addCharClose').addEventListener('click', closeAddChar);
    $('addCharCancel').addEventListener('click', closeAddChar);
    $('addCharOk').addEventListener('click', createCharacter);
    $('addCharMask').addEventListener('click', (e) => { if (e.target === $('addCharMask')) closeAddChar(); });
    $('newCharName').addEventListener('keydown', (e) => { if (e.key === 'Enter') createCharacter(); });

    $('newCharAvatar').addEventListener('change', async (e) => {
      const file = e.target.files && e.target.files[0];
      e.target.value = '';
      if (!file) return;
      try {
        pendingNewAvatar = await compressPhoto(file, 480);
        paintAvatarBox($('newCharAvatarPreview'), '', pendingNewAvatar);
      } catch (err) { showToast('头像处理失败'); }
    });
    $('charAvatarFile').addEventListener('change', async (e) => {
      const file = e.target.files && e.target.files[0];
      e.target.value = '';
      if (!file) return;
      try {
        pendingCharAvatar = await compressPhoto(file, 480);
        paintAvatarBox($('charAvatarPreview'), '', pendingCharAvatar);
      } catch (err) { showToast('头像处理失败'); }
    });
    $('myAvatarFile').addEventListener('change', async (e) => {
      const file = e.target.files && e.target.files[0];
      e.target.value = '';
      if (!file) return;
      try {
        state.myAvatar = await compressPhoto(file, 480);
        saveState();
        paintAvatarBox($('myAvatarPreview'), '', state.myAvatar);
        if (activeTab === 'chat') renderMessages();
        if (activeTab === 'moments') renderMoments();
        showToast('头像已更新');
      } catch (err) { showToast('头像处理失败'); }
    });

    $('deskMe').addEventListener('click', () => $('deskMeAvatarFile').click());
    $('deskMeAvatarFile').addEventListener('change', async (e) => {
      const file = e.target.files && e.target.files[0];
      e.target.value = '';
      if (!file) return;
      try {
        state.myAvatar = await compressPhoto(file, 480);
        saveState();
        applyAvatar($('deskMeAvatar'), state.myAvatar, '我');
        paintAvatarBox($('myAvatarPreview'), '', state.myAvatar);
        if (activeTab === 'chat') renderMessages();
        if (activeTab === 'moments') renderMoments();
        showToast('头像已更新');
      } catch (err) { showToast('头像处理失败'); }
    });

    $('btnComposeMoment').addEventListener('click', openMomentCompose);
    document.querySelectorAll('#pageMe .me-row').forEach((row) => {
      row.addEventListener('click', () => meRowAction(row));
    });
    $('btnMeQr').addEventListener('click', () => showToast('该功能仅作展示'));
    $('btnMeStatus').addEventListener('click', openProfileEdit);
    $('btnMeFriends').addEventListener('click', () => switchTab('contacts'));
    $('meAvatar').addEventListener('click', openProfileEdit);
    $('meName').addEventListener('click', openProfileEdit);
    $('meId').addEventListener('click', openProfileEdit);
    $('profileClose').addEventListener('click', closeProfileEdit);
    $('profileCancel').addEventListener('click', closeProfileEdit);
    $('profileSave').addEventListener('click', saveProfile);
    $('profileMask').addEventListener('click', (e) => { if (e.target === $('profileMask')) closeProfileEdit(); });
    $('editMeAvatarFile').addEventListener('change', async (e) => {
      const file = e.target.files && e.target.files[0];
      e.target.value = '';
      if (!file) return;
      try {
        editAvatarData = await compressImage(file, 500, 0.8);
        setAvatar($('editMeAvatarPreview'), state.me, editAvatarData);
      } catch (err) {
        showToast('图片读取失败');
      }
    });
    $('btnWalletBack').addEventListener('click', () => switchTab('me'));
    $('btnWalletTopup').addEventListener('click', () => {
      state.walletBalance = (Number(state.walletBalance) || 0) + 100;
      saveState();
      renderWallet();
      showToast('已充值 100 元（模拟）');
    });
    $('btnWalletWithdraw').addEventListener('click', () => {
      if ((Number(state.walletBalance) || 0) < 100) { showToast('余额不足 100 元'); return; }
      state.walletBalance = (Number(state.walletBalance) || 0) - 100;
      saveState();
      renderWallet();
      showToast('已提现 100 元（模拟）');
    });
    document.querySelectorAll('.wallet-rows .me-row').forEach((row) => {
      row.addEventListener('click', () => showToast('该功能仅作展示'));
    });
    $('momentsCoverFile').addEventListener('change', async (e) => {
      const file = e.target.files && e.target.files[0];
      e.target.value = '';
      if (!file) return;
      try {
        const dataUrl = await compressImage(file, 1400, 0.72);
        state.momentsCover = dataUrl;
        saveState();
        renderMoments();
        showToast('封面已更换');
      } catch (err) {
        showToast('图片读取失败');
      }
    });
    $('momentClose').addEventListener('click', closeMomentCompose);
    $('momentCancel').addEventListener('click', closeMomentCompose);
    $('momentPublish').addEventListener('click', publishMoment);
    $('momentMask').addEventListener('click', (e) => { if (e.target === $('momentMask')) closeMomentCompose(); });
    $('momentImage').addEventListener('change', async (e) => {
      const file = e.target.files && e.target.files[0];
      e.target.value = '';
      if (!file) return;
      try {
        pendingMomentImage = await compressPhoto(file, 900);
        $('momentImg').src = pendingMomentImage;
        $('momentImgPreview').classList.remove('hidden');
      } catch (err) { showToast('图片处理失败'); }
    });
    $('btnRemoveMomentImg').addEventListener('click', () => {
      pendingMomentImage = '';
      $('momentImg').src = '';
      $('momentImgPreview').classList.add('hidden');
    });

    ['setDelayMin', 'setDelayMax', 'setDelayUnit'].forEach((id) => {
      const el = $(id);
      if (el) el.addEventListener('change', readInteractionSettings);
    });

    $('moreSettings').addEventListener('change', onAdvancedSettingChange);
    $('moreSettings').addEventListener('click', onAdvancedSettingClick);
    $('btnOpenCardsFromSettings').addEventListener('click', openCards);
    $('btnAddCharFromSettings').addEventListener('click', openAddChar);

    $('patClose').addEventListener('click', closePatEditor);
    $('patCancel').addEventListener('click', closePatEditor);
    $('patSave').addEventListener('click', savePatEditor);
    $('patMask').addEventListener('click', (e) => { if (e.target === $('patMask')) closePatEditor(); });

    $('tabbar').addEventListener('click', (e) => {
      const btn = e.target.closest('.tab-item');
      if (btn) switchTab(btn.dataset.tab);
    });
    $('btnWriteLetter').addEventListener('click', () => {
      cancelLetterReply();
      $('letterCompose').classList.remove('hidden');
      $('letterText').focus();
    });
    $('btnCancelLetter').addEventListener('click', () => {
      $('letterCompose').classList.add('hidden');
      cancelLetterReply();
    });
    $('btnCancelReply').addEventListener('click', cancelLetterReply);
    $('btnSendLetter').addEventListener('click', sendLetter);

    $('btnCallDecline').addEventListener('click', () => endCall(callState === 'outgoing' ? 'canceled' : 'declined'));
    $('btnCallAccept').addEventListener('click', connectCall);
    $('btnCallHangup').addEventListener('click', () => endCall('ended'));
    $('btnCallMute').addEventListener('click', toggleMute);
    $('btnCallMin').addEventListener('click', minimizeCall);
    $('btnCallMore').addEventListener('click', () => showToast('更多功能暂未开放'));
    $('miniCall').addEventListener('click', restoreCall);
    $('btnMiniEnd').addEventListener('click', (e) => { e.stopPropagation(); endCall('ended'); });

    $('bgFile').addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      e.target.value = '';
      changeBackground(file);
    });
    $('btnBgReset').addEventListener('click', () => {
      state.background = '';
      saveState();
      applyTheme();
      showToast('已恢复默认背景');
    });
    $('deskBgFile').addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      e.target.value = '';
      changeDeskWallpaper(file);
    });
    $('btnDeskBgReset').addEventListener('click', () => {
      state.deskWallpaper = '';
      saveState();
      applyDeskWallpaper();
      showToast('已恢复纯白桌面');
    });
    $('myBubbleColor').addEventListener('input', (e) => {
      if (!validHex(e.target.value)) return;
      state.myBubbleColor = e.target.value;
      applyTheme();
    });
    $('myBubbleColor').addEventListener('change', saveState);
    $('themBubbleColor').addEventListener('input', (e) => {
      if (!validHex(e.target.value)) return;
      state.themBubbleColor = e.target.value;
      applyTheme();
    });
    $('themBubbleColor').addEventListener('change', saveState);
    $('myTextColor').addEventListener('input', (e) => {
      if (!validHex(e.target.value)) return;
      state.myTextColor = e.target.value;
      applyTheme();
    });
    $('myTextColor').addEventListener('change', saveState);
    $('themTextColor').addEventListener('input', (e) => {
      if (!validHex(e.target.value)) return;
      state.themTextColor = e.target.value;
      applyTheme();
    });
    $('themTextColor').addEventListener('change', saveState);

    $('cardsClose').addEventListener('click', closeCards);
    $('cardsMask').addEventListener('click', (e) => { if (e.target === $('cardsMask')) closeCards(); });
    $('btnBatchAdd').addEventListener('click', batchAddCards);
    $('libSearch').addEventListener('input', (e) => {
      libQuery = e.target.value.trim();
      libSelected.clear();
      renderLibList();
    });
    $('libSelectAll').addEventListener('change', toggleSelectAll);
    $('libBatchDel').addEventListener('click', deleteSelectedCards);
    $('libMoveBtn').addEventListener('click', moveSelectedCards);

    $('groupCancel').addEventListener('click', closeGroupModal);
    $('groupOk').addEventListener('click', createGroup);
    $('groupMask').addEventListener('click', (e) => { if (e.target === $('groupMask')) closeGroupModal(); });
    $('groupName').addEventListener('keydown', (e) => { if (e.key === 'Enter') createGroup(); });

    $('stickersClose').addEventListener('click', closeStickers);
    $('stickersMask').addEventListener('click', (e) => { if (e.target === $('stickersMask')) closeStickers(); });
    $('stickerFiles').addEventListener('change', (e) => {
      const files = Array.from(e.target.files || []);
      e.target.value = '';
      addStickerFiles(files);
    });

    $('askCancel').addEventListener('click', closeAsk);
    $('askMask').addEventListener('click', (e) => { if (e.target === $('askMask')) closeAsk(); });
    $('btnAddOption').addEventListener('click', () => addAskOption());
    $('askSend').addEventListener('click', sendQuestion);
    $('askMask').addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' || e.isComposing) return;
      const inputs = [$('askQuestion'), ...Array.from($('askOptions').querySelectorAll('input'))];
      const i = inputs.indexOf(e.target);
      if (i === -1) return;
      e.preventDefault();
      if (i < inputs.length - 1) { inputs[i + 1].focus(); return; }
      if ($('askOptions').children.length < 6) {
        addAskOption();
        const opts = $('askOptions').querySelectorAll('input');
        opts[opts.length - 1].focus();
      } else {
        $('askSend').focus();
      }
    });
    $('askMode').addEventListener('click', (e) => {
      const btn = e.target.closest('button');
      if (!btn) return;
      askMode = btn.dataset.mode;
      $('askMode').querySelectorAll('button').forEach((b) => b.classList.toggle('is-active', b === btn));
    });

    $('btnRoll').addEventListener('click', rollDice);
    $('diceClose').addEventListener('click', closeDice);
    $('diceMask').addEventListener('click', (e) => { if (e.target === $('diceMask')) closeDice(); });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeCards(); closeStickers(); closeAsk(); closeDice(); closeGroupModal(); closePanels();
        closeAddChar(); closeCharProfile(); closeMomentCompose(); closePatEditor(); closePacketCompose();
      }
    });
  }

  // ---------- init ----------
  const initChar = activeChar();
  if (initChar) {
    state.activeCharId = initChar.id;
    state.messages = initChar.messages;
    state.them = initChar.name;
  }
  renderHeader();
  applyTheme();
  initDiceOptions();
  initEmojis();
  renderMessages();
  renderConvList();
  bindEvents();
  renderTabBadge();
  updateDesktop();
  setInterval(() => {
    if (!$('desktop').classList.contains('hidden')) updateDesktop();
  }, 30000);

  function syncViewport() {
    const vv = window.visualViewport;
    if (!vv) return;
    document.documentElement.style.setProperty('--app-vh', Math.round(vv.height) + 'px');
    document.documentElement.style.setProperty('--app-vt', Math.round(vv.offsetTop) + 'px');
    const kbOpen = window.innerWidth <= 560 && window.innerHeight - vv.height > 120;
    document.body.classList.toggle('kb-open', kbOpen);
    if ($('app').classList.contains('chat-open')) setTimeout(scrollToBottom, 80);
  }
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', syncViewport);
    window.visualViewport.addEventListener('scroll', syncViewport);
  }
  syncViewport();

  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    });
  }
  applyThemeMode();
  $('setKeepAlive').checked = !!state.settings.keepAlive;
  applyKeepAlive();
  document.addEventListener('pointerdown', () => {
    if (state.settings.keepAlive) applyKeepAlive();
  }, { once: true });
  setInterval(proactiveTick, 5000);
  setInterval(callTick, 5000);
  setInterval(momentTick, 30000);
  saveState();
})();
