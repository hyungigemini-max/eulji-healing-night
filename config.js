// ============================================================
// The Healing of Night EULJI — 공통 설정 & 셋리스트 (v2)
// ============================================================

const APP_CONFIG = {
  EVENT_TITLE: "The Healing of Night EULJI",
  PD_PASSWORD: "eulji2026!", // PD 콘솔 접속 비밀번호 (원하는 값으로 변경 가능)
  MOBILE_URL: "",            // 비워두면 display.html 주소 기준으로 mobile.html 자동 연결

  GAS_WEB_APP_URL: "https://script.google.com/macros/s/AKfycbwKrlh6DrxiWPcgeZWnxHdEvbyZr88p64jgKq1yieE4T_OfW56QpuoOPFCpjy1bWzsd2g/exec"
};

// 기본 10곡 셋리스트
const DEFAULT_SETLIST = [
  { id: "set_1", artist: "Ariana Grande", title: "Santa Tell Me", tag: "팝송 · 2010년대", intro: "호불호 없는 연말 필수 팝송! 설레는 겨울 밤의 시작을 함께해요." },
  { id: "set_2", artist: "Kelly Clarkson", title: "Underneath the Tree", tag: "팝송 · 2010년대", intro: "시원한 고음과 풍성한 사운드의 연말 팝! 강당 분위기를 한껏 띄워볼까요?" },
  { id: "set_3", artist: "TWICE (트와이스)", title: "Merry & Happy", tag: "가요 · 2010년대", intro: "밝고 따뜻한 에너지의 연말송, 을지 가족 모두 메리 & 해피!" },
  { id: "set_4", artist: "핑클 (Fin.K.L)", title: "화이트 (White)", tag: "가요 · 1990년대", intro: "포근하고 기분 좋게 따라 부르는 대표 겨울송, 추억 속으로 함께 떠나요." },
  { id: "set_5", artist: "캔 (Can)", title: "겨울이야기", tag: "가요 · 2000년대", intro: "시원한 가창력과 묵직한 겨울 감성! 올겨울 가장 뜨거운 떼창 타임." },
  { id: "set_6", artist: "별", title: "12월 32일", tag: "가요 · 2000년대", intro: "애절하고 아련한 연말 대표 감성 발라드, 지나가는 한 해를 천천히 음미해 보세요." },
  { id: "set_7", artist: "토이 (Toy)", title: "여전히 아름다운지", tag: "가요 · 1990년대", intro: "세대를 넘어 사랑받는 담담하고 깊은 감성의 발라드." },
  { id: "set_8", artist: "박효신", title: "눈의 꽃", tag: "가요 · 2000년대", intro: "겨울이면 빠지지 않는 웅장하고 애절한 명곡, 잠시 눈을 감고 감상해 보세요." },
  { id: "set_9", artist: "정승환", title: "눈사람", tag: "가요 · 2010년대", intro: "차분한 피아노 선율과 먹먹한 겨울 감성의 발라드, 따뜻한 위로가 되길 바랍니다." },
  { id: "set_10", artist: "김동률", title: "감사", tag: "가요 · 2000년대", intro: "올 한 해 곁에서 함께해 준 모든 을지 가족에게 전하는 진심 어린 고마움." }
];

// 즉석 신청곡용 원클릭 멘트 템플릿
const INTRO_PRESETS = [
  { label: "🎵 신청곡", text: "현장에서 방금 도착한 을지 가족의 따끈한 신청곡!" },
  { label: "✨ 감성 힐링", text: "올 한 해 고생한 마음을 따뜻하게 녹여주는 힐링 멜로디" },
  { label: "🔥 분위기 UP", text: "지금부터 박수 준비! 강당 분위기를 끌어올릴 신나는 무대" },
  { label: "💛 연말 응원", text: "수고한 우리 모두에게 건네는 따뜻한 연말 응원가" }
];

// 긴급 공지 배너 프리셋
const ANNOUNCE_PRESETS = [
  { label: "🎁 경품 추첨", text: "잠시 후 사연 참여자 대상 깜짝 경품 추첨이 시작됩니다! QR로 참여해 보세요!" },
  { label: "⏰ 신청곡 마감", text: "신청곡 접수 마감 5분 전입니다! 듣고 싶은 노래를 지금 바로 보내주세요!" },
  { label: "📸 포토타임", text: "오늘 밤의 추억을 남겨보세요! 잠시 후 단체 사진 촬영이 진행됩니다." }
];

function escapeHtml(str) {
  if (!str) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function openYouTubeMusic(artist, title) {
  const q = encodeURIComponent(`${artist || ""} ${title || ""}`.trim());
  window.open(`https://music.youtube.com/search?q=${q}`, "_blank");
}

// ============================================================
// 실시간 저장소 (Google Apps Script 연동 / 미설정 시 로컬 모드)
// ============================================================
const LiveStore = (() => {
  const GAS_URL = (APP_CONFIG.GAS_WEB_APP_URL || "").trim();
  const isGas = Boolean(GAS_URL);
  const STORAGE_KEY = "eulji_healing_night_state_v2";
  const channel = typeof BroadcastChannel !== "undefined" ? new BroadcastChannel("eulji_live_sync") : null;

  let activeCallback = null;
  let lastStateJson = "";
  let isFetching = false;
  let pollTimer = null;

  const isMobilePage = window.location.pathname.toLowerCase().includes("mobile");

  function getDefaultState() {
    return {
      nowPlaying: {
        title: DEFAULT_SETLIST[0].title,
        artist: DEFAULT_SETLIST[0].artist,
        tag: DEFAULT_SETLIST[0].tag,
        intro: DEFAULT_SETLIST[0].intro,
        requester: "",
        sourceId: DEFAULT_SETLIST[0].id
      },
      announcement: "",
      luckyDraw: null,
      messages: {}
    };
  }

  function loadLocal() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : getDefaultState();
    } catch {
      return getDefaultState();
    }
  }

  function saveLocal(state) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    if (channel) channel.postMessage({ type: "update" });
  }

  function emitIfChanged(state) {
    if (!activeCallback || !state) return;
    const normalized = {
      nowPlaying: state.nowPlaying || {},
      announcement: state.announcement || "",
      luckyDraw: state.luckyDraw || null,
      messages: state.messages || {}
    };
    const nextJson = JSON.stringify(normalized);
    if (nextJson !== lastStateJson) {
      lastStateJson = nextJson;
      activeCallback(normalized);
    }
  }

  async function fetchGasState() {
    if (!isGas || isFetching || document.hidden) return;
    isFetching = true;
    try {
      const res = await fetch(`${GAS_URL}?t=${Date.now()}`, {
        method: "GET",
        redirect: "follow",
        cache: "no-store"
      });
      if (!res.ok) return;
      const text = await res.text();
      try {
        emitIfChanged(JSON.parse(text));
      } catch {
        console.error("GAS 응답 파싱 실패(배포 권한 확인 필요):", text.slice(0, 150));
      }
    } catch (err) {
      console.warn("GAS 조회 재시도 대기:", err);
    } finally {
      isFetching = false;
    }
  }

  async function postGas(action, payload) {
    const res = await fetch(GAS_URL, {
      method: "POST",
      redirect: "follow",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ action, ...payload })
    });
    const text = await res.text();
    let data;
    try {
      data = JSON.parse(text);
    } catch {
      throw new Error("구글 시트 연동 오류: Apps Script 배포 상태를 확인해 주세요.");
    }
    if (!data.ok) throw new Error(data.error || "요청 실패");
    if (data.state) emitIfChanged(data.state);
    return data;
  }

  return {
    mode: isGas ? "GAS" : "LOCAL",

    subscribe(callback) {
      activeCallback = callback;
      if (isGas) {
        emitIfChanged(getDefaultState());
        fetchGasState();
        const intervalMs = isMobilePage
          ? 10000 + Math.floor(Math.random() * 2000)
          : 2500;
        if (pollTimer) clearInterval(pollTimer);
        pollTimer = setInterval(fetchGasState, intervalMs);
        document.addEventListener("visibilitychange", () => {
          if (!document.hidden) fetchGasState();
        });
      } else {
        callback(loadLocal());
        if (channel) channel.onmessage = () => callback(loadLocal());
        window.addEventListener("storage", (e) => {
          if (e.key === STORAGE_KEY) callback(loadLocal());
        });
      }
    },

    async addMessage(msg) {
      if (isGas) {
        const res = await postGas("addMessage", { msg });
        return res.id;
      }
      const id = "m_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6);
      const state = loadLocal();
      state.messages[id] = {
        id,
        type: msg.type || "chat",
        nickname: msg.nickname.trim(),
        text: msg.text.trim(),
        songTitle: (msg.songTitle || "").trim(),
        songArtist: (msg.songArtist || "").trim(),
        status: "pending",
        playStatus: "waiting",
        highlighted: false,
        pdReply: "",
        createdAt: Date.now()
      };
      saveLocal(state);
      emitIfChanged(state);
      return id;
    },

    async updateMessage(id, patch) {
      if (isGas) return postGas("updateMessage", { id, patch });
      const state = loadLocal();
      if (state.messages[id]) {
        state.messages[id] = { ...state.messages[id], ...patch };
        saveLocal(state);
        emitIfChanged(state);
      }
    },

    async replyAndPick(id, pdReply) {
      if (isGas) return postGas("replyAndPick", { id, pdReply });
      const state = loadLocal();
      Object.keys(state.messages).forEach((k) => {
        state.messages[k].highlighted = (k === id);
      });
      if (state.messages[id]) state.messages[id].pdReply = pdReply;
      saveLocal(state);
      emitIfChanged(state);
    },

    async setHighlight(targetId) {
      if (isGas) return postGas("setHighlight", { targetId: targetId || "" });
      const state = loadLocal();
      Object.keys(state.messages).forEach((k) => {
        state.messages[k].highlighted = (k === targetId);
      });
      saveLocal(state);
      emitIfChanged(state);
    },

    async deleteMessage(id) {
      if (isGas) return postGas("deleteMessage", { id });
      const state = loadLocal();
      delete state.messages[id];
      saveLocal(state);
      emitIfChanged(state);
    },

    async setNowPlaying(track) {
      const payload = {
        title: track.title || "",
        artist: track.artist || "",
        tag: track.tag || "LIVE MUSIC",
        intro: track.intro || "",
        requester: track.requester || "",
        sourceId: track.sourceId || "",
        updatedAt: Date.now()
      };
      if (isGas) return postGas("setNowPlaying", { track: payload });
      const state = loadLocal();
      state.nowPlaying = payload;
      saveLocal(state);
      emitIfChanged(state);
    },

    async setAnnouncement(text) {
      if (isGas) return postGas("setAnnouncement", { text: text || "" });
      const state = loadLocal();
      state.announcement = text || "";
      saveLocal(state);
      emitIfChanged(state);
    },

    async setLuckyDraw(winner) {
      if (isGas) return postGas("setLuckyDraw", { winner: winner || null });
      const state = loadLocal();
      state.luckyDraw = winner || null;
      saveLocal(state);
      emitIfChanged(state);
    }
  };
})();
