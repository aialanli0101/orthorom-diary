/**
 * OrthoROM Diary EBM — 動作目錄點進詳情 ＋ 靜態解剖示意圖 ＋ 單一醫學中心秒數與旁側注意事項
 * 1. 頁籤一預設呈現清爽「動作名稱總覽清單」，點選開放項目進入「左側靜態示意圖＋右側醫學中心秒數與注意事項」
 * 2. shoulder_wall_er（手貼牆肩外轉伸展）採俯視圖＋正面 90° 雙視角靜態示意圖（支援左右患側與標準／代償對照）
 * 3. 完整保留 12 項單一醫學中心秒數基準、去識別化隱私攔截、防呆追蹤日記、紅綠燈判讀、院所模擬匯出與「4. 資料來源」專區
 */
(function () {
  "use strict";

  const STORAGE_KEY = "orthorom_diary_ebm_records_v1";

  const state = {
    condition: "tkr", // 'shoulder' | 'tkr'
    caseCode: "虛構個案-K01",
    shoulderStage: "moderate", // 'high' | 'moderate' | 'low'
    tkrStage: "week_0_2", // 'week_0_2' | 'week_2_6' | 'week_6_12'
    tkrWeightBearing: "WBAT",
    activeTab: "guide",
    selectedExerciseId: null, // null = 動作名稱總覽清單；string = 單一動作詳細頁
    cardModes: {}, // { [exId]: 'svg' | 'video' }
    cardVideoIdx: {},
    cardVideoPlaying: {},
    wallErOpts: {
      side: "right", // 'right' | 'left'
      compensationError: false
    },
    diaryVasMap: {},    // { [exId]: 0..1 } 每項 AROM／PROM 動作各自獨立的 VAS 位置比例
    activeVasExId: null, // 目前在 VAS 彈窗中點選的動作 ID
    tempVasRatio: null,  // VAS 彈窗內暫存之點選位置（未回傳前不顯示等分刻度與數字）
    records: []
  };

  /* ==================== 工具函式 ==================== */
  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function getTodayString() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }

  function formatTimeShort() {
    const d = new Date();
    return `今日 ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  }

  function highlightJson(jsonStr) {
    const safe = escapeHtml(jsonStr);
    return safe.replace(
      /(&quot;(\\u[a-zA-Z0-9]{4}|\\[^u]|[^\\&])*?&quot;(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+-]?\d+)?)/g,
      (match) => {
        let cls = "json-num";
        if (/^&quot;/.test(match)) cls = /:$/.test(match) ? "json-key" : "json-str";
        else if (/true|false|null/.test(match)) cls = "json-bool";
        return `<span class="${cls}">${match}</span>`;
      }
    );
  }

  let toastTimer = null;
  function showToast(msg) {
    const el = document.getElementById("toast");
    el.textContent = msg;
    el.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add("hidden"), 3400);
  }

  /* ==================== localStorage 管理 ==================== */
  function loadRecords() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      state.records = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(state.records)) state.records = [];
    } catch (_) {
      state.records = [];
    }
  }

  function saveRecords() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.records));
    } catch (_) {
      showToast("無法寫入瀏覽器暫存空間，請確認隱私設定。");
    }
  }

  /* ==================== 隱私防呆偵測引擎 ==================== */
  function validateCaseCodePrivacy(rawValue) {
    const val = rawValue.trim();
    const safeDefault = window.ORTHO_DATA.presets[state.condition].defaultCaseCode;
    const msgEl = document.getElementById("privacy-guard-msg");
    if (!val) return { valid: false, resetTo: safeDefault };

    const hasSixPlusDigits = /\d{6,}/.test(val);
    const hasTaiwanId = /[A-Za-z][12]\d{8}/.test(val);
    const hasPhoneLike = /09\d{2}[-\s]?\d{3}[-\s]?\d{3}/.test(val);
    const safeKeywords = /(虛構|個案|測試|範例|代號|示範|模擬|Case|Demo|Test|S0|K0)/i;
    const looksLikeChineseName = /^[\u4e00-\u9fff]{2,4}$/.test(val) && !safeKeywords.test(val);

    if (hasSixPlusDigits || hasTaiwanId || hasPhoneLike || looksLikeChineseName) {
      msgEl.textContent = looksLikeChineseName
        ? "🛡️ 隱私防呆攔截：偵測到疑似真實中文姓名！本系統嚴守零真實個資規範，已自動重置為安全虛構代號。"
        : "🛡️ 隱私防呆攔截：偵測到 6 碼以上連續數字（疑似病歷號／電話／身分證）！已自動清除並重置為安全虛構代號。";
      msgEl.classList.remove("hidden");
      return { valid: false, resetTo: safeDefault };
    }
    msgEl.classList.add("hidden");
    return { valid: true, value: val };
  }

  /* ==================== 當前分期與動作取得 ==================== */
  function getCurrentStageId() {
    return state.condition === "shoulder" ? state.shoulderStage : state.tkrStage;
  }

  function getCurrentStageObj() {
    const preset = window.ORTHO_DATA.presets[state.condition];
    const id = getCurrentStageId();
    return preset.stages.find((s) => s.id === id) || preset.stages[0];
  }

  function getHeelSlideRefDeg() {
    const tkrStages = window.ORTHO_DATA.presets.tkr.stages;
    const st = tkrStages.find((s) => s.id === state.tkrStage) || tkrStages[0];
    return st.heelSlideRefDeg || 110;
  }

  function getConditionExercises() {
    const stageId = getCurrentStageId();
    const list = window.ORTHO_DATA.exercises.filter((ex) => ex.condition === state.condition);
    if (state.condition === "tkr" && stageId === "week_0_2") {
      const order = ["tkr_heel_prop", "tkr_ankle_pump", "tkr_quad_set", "tkr_heel_slide", "tkr_seated_flex", "tkr_slr"];
      return list.slice().sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
    }
    if (state.condition === "tkr") {
      const order = ["tkr_heel_slide", "tkr_seated_flex", "tkr_slr", "tkr_heel_prop", "tkr_quad_set", "tkr_ankle_pump"];
      return list.slice().sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
    }
    if (state.condition === "shoulder" && stageId === "moderate") {
      const order = ["shoulder_wall_er", "shoulder_wall_climb", "shoulder_pendulum", "shoulder_towel_ir", "shoulder_scap_retract", "shoulder_scap_depress"];
      return list.slice().sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
    }
    if (state.condition === "shoulder" && stageId === "low") {
      const order = ["shoulder_wall_er", "shoulder_wall_climb", "shoulder_pendulum", "shoulder_towel_ir", "shoulder_scap_retract", "shoulder_scap_depress"];
      return list.slice().sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
    }
    return list.slice().sort((a, b) => {
      const aUnl = a.unlockedIn.includes(stageId) ? 0 : 1;
      const bUnl = b.unlockedIn.includes(stageId) ? 0 : 1;
      return aUnl - bUnl;
    });
  }

  function getUnlockedExercises() {
    const stageId = getCurrentStageId();
    return getConditionExercises().filter((ex) => ex.unlockedIn.includes(stageId));
  }

  /* ==================== 渲染模組一：頂部同步列與 ROM 里程碑條 ==================== */
  function renderSyncControls() {
    const preset = window.ORTHO_DATA.presets[state.condition];
    const container = document.getElementById("stage-controls-row");

    document.getElementById("btn-preset-shoulder").classList.toggle("active", state.condition === "shoulder");
    document.getElementById("btn-preset-tkr").classList.toggle("active", state.condition === "tkr");
    document.getElementById("input-case-code").value = state.caseCode;
    document.getElementById("header-sync-time").textContent = `本機同步：${formatTimeShort()}`;

    if (state.condition === "shoulder") {
      container.innerHTML = `
        <select id="select-stage" class="select-input stage-select-main" aria-label="五十肩組織敏感度分級">
          ${preset.stages
            .map((st) => `<option value="${st.id}" ${st.id === state.shoulderStage ? "selected" : ""}>${escapeHtml(st.label)}</option>`)
            .join("")}
        </select>
      `;
    } else {
      container.innerHTML = `
        <select id="select-stage" class="select-input stage-select-main" aria-label="TKR 術後週數">
          ${preset.stages
            .map((st) => `<option value="${st.id}" ${st.id === state.tkrStage ? "selected" : ""}>${escapeHtml(st.label)}</option>`)
            .join("")}
        </select>
        <select id="select-wb" class="select-input wb-select" aria-label="承重醫囑">
          ${preset.weightBearingOptions
            .map((wb) => `<option value="${wb.id}" ${wb.id === state.tkrWeightBearing ? "selected" : ""}>${escapeHtml(wb.label)}</option>`)
            .join("")}
        </select>
      `;
    }

    document.getElementById("select-stage").addEventListener("change", (e) => {
      if (state.condition === "shoulder") state.shoulderStage = e.target.value;
      else state.tkrStage = e.target.value;
      state.cardVideoPlaying = {};
      // 若正在檢視的動作在新分期被鎖定，自動返回總覽清單
      if (state.selectedExerciseId) {
        const curEx = window.ORTHO_DATA.exercises.find((x) => x.id === state.selectedExerciseId);
        if (!curEx || !curEx.unlockedIn.includes(getCurrentStageId())) {
          state.selectedExerciseId = null;
        }
      }
      renderAll();
    });

    const wbSel = document.getElementById("select-wb");
    if (wbSel) {
      wbSel.addEventListener("change", (e) => {
        state.tkrWeightBearing = e.target.value;
        renderExportTab();
      });
    }

    renderMilestoneBar();
    renderTabBarMeta();
  }

  function renderMilestoneBar() {
    const el = document.getElementById("rom-milestone-bar");
    if (state.condition === "shoulder") {
      const stageObj = getCurrentStageObj();
      const goalIdx = stageObj.goalMilestoneIndex;
      const calloutLeft = Math.min(78, Math.max(22, stageObj.barLeftPct + stageObj.barWidthPct / 2));
      el.innerHTML = `
        <div class="milestone-header">
          <span class="milestone-title">肩膀活動角度與敏感度目標（五十肩｜目前：${escapeHtml(stageObj.shortLabel)}・${escapeHtml(stageObj.painScale)}）</span>
          <span class="milestone-note">${escapeHtml(stageObj.lifeGoalNote)}</span>
        </div>
        <div class="shoulder-sens-grid" role="list" aria-label="五十肩三級敏感度與角度目標對照">
          ${window.ORTHO_DATA.presets.shoulder.milestones
            .map((m, idx) => {
              const isCur = idx === goalIdx;
              const isPassed = idx < goalIdx;
              const cls = isCur
                ? `is-current sens-${m.stageId}`
                : isPassed
                ? "is-passed"
                : "";
              const tagText = isCur ? "目前階段" : isPassed ? "已度過" : "下一階段";
              return `
                <div class="shoulder-sens-node ${cls}" role="listitem">
                  <div class="shoulder-sens-top">
                    <span class="shoulder-sens-title">${escapeHtml(m.title)}</span>
                    <span class="shoulder-sens-tag">${tagText}</span>
                  </div>
                  <span class="shoulder-sens-pain">${escapeHtml(m.pain)}</span>
                  <span class="shoulder-sens-deg">${escapeHtml(m.deg)}</span>
                  <span class="shoulder-sens-life">${escapeHtml(m.life)}</span>
                </div>
              `;
            })
            .join("")}
        </div>
        <div class="shoulder-rom-track" role="img" aria-label="${escapeHtml(stageObj.barCallout)}">
          <div class="shoulder-rom-zone-active ${stageObj.barColorClass}" style="left:${stageObj.barLeftPct}%;width:${stageObj.barWidthPct}%;"></div>
          <div class="shoulder-rom-callout ${stageObj.barColorClass}" style="left:${calloutLeft}%;">${escapeHtml(stageObj.barCallout)}</div>
        </div>
        <div class="shoulder-rom-ticks">
          <span>0°</span>
          <span>60°（高敏感保護）</span>
          <span>90°～110°（中敏感漸進）</span>
          <span>118°～130°（低敏感自理達標）</span>
          <span>180°（無需強求）</span>
        </div>
      `;
    } else {
      const stageObj = getCurrentStageObj();
      const goalIdx = stageObj.goalMilestoneIndex;
      const fillPct = (goalIdx / 4) * 100;
      el.innerHTML = `
        <div class="milestone-header">
          <span class="milestone-title">膝蓋彎曲角度生活目標（人工膝關節）</span>
          <span class="milestone-note">0° 完全伸直（走路不跛行）最優先，再依術後週數循序漸進增加彎曲角度</span>
        </div>
        <div class="tkr-track-wrap">
          <div class="tkr-track-line" aria-hidden="true"><div class="tkr-track-line-fill" style="width:${fillPct}%"></div></div>
          <div class="tkr-milestone-nodes">
            ${window.ORTHO_DATA.presets.tkr.milestones
              .map((m, idx) => {
                const cls = idx < goalIdx ? "reached" : idx === goalIdx ? "current-goal" : "";
                return `<div class="tkr-node ${cls}"><span class="tkr-dot"></span><span class="tkr-node-deg">${escapeHtml(m.deg)}</span><span class="tkr-node-label">${escapeHtml(m.label)}</span></div>`;
              })
              .join("")}
          </div>
        </div>
      `;
    }
  }

  function renderTabBarMeta() {
    const metaEl = document.getElementById("tab-bar-meta");
    if (state.activeTab === "guide") {
      if (state.selectedExerciseId) {
        metaEl.innerHTML = `<button type="button" class="global-mode-btn" id="btn-meta-back">← 返回動作目錄清單</button>`;
        document.getElementById("btn-meta-back").addEventListener("click", () => {
          state.selectedExerciseId = null;
          state.cardVideoPlaying = {};
          renderGuideTab();
          renderTabBarMeta();
        });
      } else {
        const unlockedCount = getUnlockedExercises().length;
        const totalCount = getConditionExercises().length;
        metaEl.innerHTML = `<span style="font-size:0.82rem;color:var(--teal-primary);font-weight:800;">開放 ${unlockedCount} / ${totalCount} 項動作（點選名稱進入詳情）</span>`;
      }
    } else if (state.activeTab === "sources") {
      metaEl.innerHTML = `<span style="font-size:0.82rem;color:var(--teal-primary);font-weight:800;">完整臨床實證指引與台灣醫院影片出處</span>`;
    } else {
      metaEl.innerHTML = `<span style="font-size:0.82rem;color:var(--text-muted);font-weight:700;">目前個案：${escapeHtml(state.caseCode)}</span>`;
    }
  }

  /* ==================== 頁籤一：動作名稱總覽清單 ↔ 單一動作詳細頁 ==================== */
  function buildStatusBadge(ex, stageId) {
    const isUnlocked = ex.unlockedIn.includes(stageId);
    if (!isUnlocked) return `<span class="badge badge-locked">🔒 目前分期鎖定</span>`;
    if (ex.priorityIn.includes(stageId)) return `<span class="badge badge-priority">★ 急性期置頂必做</span>`;
    if (state.condition === "tkr" && (ex.id === "tkr_seated_flex" || ex.id === "tkr_slr")) {
      return `<span class="badge badge-unlocked">🔓 第 2～6 週已解鎖</span>`;
    }
    if (
      state.condition === "shoulder" &&
      (ex.id === "shoulder_towel_ir" || ex.id === "shoulder_scap_retract" || ex.id === "shoulder_scap_depress")
    ) {
      return `<span class="badge badge-unlocked">🔓 低敏感度期已解鎖</span>`;
    }
    if (ex.recommendedIn.includes(stageId)) return `<span class="badge badge-unlocked">✓ 本期推薦</span>`;
    return `<span class="badge badge-unlocked">🔓 已解鎖</span>`;
  }

  function renderVideoSectionHtml(ex, activeVideo, videoIdx, isVideoPlaying) {
    const thumbUrl = `https://img.youtube.com/vi/${activeVideo.videoId}/hqdefault.jpg`;
    const autoplayJoin = activeVideo.embedUrl.includes("?") ? "&" : "?";
    const liveEmbedSrc = `${activeVideo.embedUrl}${autoplayJoin}autoplay=1`;
    const chapterBadgeCls = activeVideo.chapterBadge.includes("跳轉")
      ? "video-chapter-badge"
      : "video-chapter-badge badge-dark";

    const altTabsHtml =
      ex.videos.length > 1
        ? `<div class="video-alt-tabs">
            ${ex.videos
              .map(
                (v, idx) =>
                  `<button type="button" class="video-alt-btn ${idx === videoIdx ? "active" : ""}" data-action="switch-video-idx" data-ex="${ex.id}" data-idx="${idx}">${escapeHtml(v.label)}</button>`
              )
              .join("")}
          </div>`
        : "";

    const playerInner = isVideoPlaying
      ? `<iframe src="${escapeHtml(liveEmbedSrc)}" title="${escapeHtml(ex.name)} — ${escapeHtml(activeVideo.source)}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>`
      : `<button type="button" class="video-poster-btn" data-action="play-video" data-ex="${ex.id}" aria-label="播放 ${escapeHtml(ex.name)} 醫院真人示範影片">
          <div class="video-poster-fallback" id="vid-fallback-${ex.id}">
            <img src="${escapeHtml(ex.illustrationSrc || "")}" alt="" style="width:100%;height:100%;object-fit:cover;opacity:0.45;" />
          </div>
          <img class="video-poster-img" src="${escapeHtml(thumbUrl)}" alt="${escapeHtml(ex.name)} 示範縮圖" loading="lazy" onerror="this.style.display='none'" />
          <span class="${chapterBadgeCls}">${escapeHtml(activeVideo.chapterBadge)}</span>
          <span class="video-play-circle" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="26" height="26" fill="#FFFFFF"><polygon points="8,5 19,12 8,19"/></svg>
          </span>
          <div class="video-scrubber-bar">
            <div class="scrubber-track"><div class="scrubber-fill"></div></div>
            <span class="video-duration-pill">${escapeHtml(activeVideo.durationLabel)}</span>
          </div>
        </button>`;

    return `
      <div class="video-stage">
        <div class="video-player-box" style="height:360px;">${playerInner}</div>
        ${altTabsHtml}
        <div class="video-meta-row">
          <span class="video-source-text">示範來源：${escapeHtml(activeVideo.source)}（實際強度請遵醫囑）</span>
          <div style="display:flex;gap:6px;align-items:center;">
            ${isVideoPlaying ? `<button type="button" class="btn btn-sm btn-outline" data-action="stop-video" data-ex="${ex.id}">返回預覽</button>` : ""}
            <a href="${escapeHtml(activeVideo.watchUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-sm btn-outline">原影片連結 ↗</a>
          </div>
        </div>
      </div>
    `;
  }

  /**
   * 旁側固定資訊欄：單一醫學中心建議秒數 ＋ 注意事項提醒
   */
  function renderSideGuidanceHtml(ex) {
    const points = Array.isArray(ex.cautionPoints) && ex.cautionPoints.length > 0
      ? ex.cautionPoints
      : [ex.angleNote, ex.tabooNote];

    return `
      <aside class="static-guidance-sidebar" aria-label="${escapeHtml(ex.name)} 秒數與注意事項">
        <div class="mc-timing-card">
          <div class="mc-timing-top">
            <span class="mc-timing-label">⏱️ 醫學中心建議秒數</span>
            <span class="mc-center-badge">${escapeHtml(ex.medicalCenterName || "中國醫藥大學附設醫院（醫學中心）")}</span>
          </div>
          <div class="mc-timing-hero">${escapeHtml(ex.holdDisplay || `${ex.holdSec} 秒`)}</div>
          <div class="mc-timing-meta">
            <span>📋 建議次數：${escapeHtml(ex.freqDisplay || ex.dosage)}</span>
            <span>🌬️ 休息提醒：${escapeHtml(ex.setRestLabel)}</span>
          </div>
        </div>

        <div class="mc-caution-card">
          <h4 class="mc-caution-title">⚠️ 動作重點與注意事項</h4>
          <ul class="mc-caution-list">
            ${points.map((pt) => `<li>${escapeHtml(pt)}</li>`).join("")}
          </ul>
          <div class="mc-caution-stop">
            <strong>🛑 安全提醒：</strong>${escapeHtml(ex.tabooNote)}
          </div>
        </div>
      </aside>
    `;
  }

  /**
   * 專屬雙視角靜態示意圖：手貼牆肩外轉伸展（shoulder_wall_er）
   */
  function renderWallErStaticStageHtml(ex) {
    const opts = state.wallErOpts;
    const errBanner = opts.compensationError
      ? `<div class="alert alert-danger compact-alert" style="margin:0;">
          <strong>⚠ 常見代償錯誤警示：</strong>聳肩頂破紅線與手肘離身外張，會失去真正關節囊牽拉效果（關節囊受限模式無法有效伸展）！
        </div>`
      : "";

    return `
      <div class="wall-er-subtoolbar">
        <div style="display:flex;flex-wrap:wrap;align-items:center;gap:8px;">
          <span class="field-label-inline">患側切換：</span>
          <div class="wall-er-seg" role="group" aria-label="左右患側切換">
            <button type="button" class="wall-er-seg-btn ${opts.side === "right" ? "act-blue" : ""}" data-action="wer-side" data-ex="${ex.id}" data-val="right">右肩患側</button>
            <button type="button" class="wall-er-seg-btn ${opts.side === "left" ? "act-blue" : ""}" data-action="wer-side" data-ex="${ex.id}" data-val="left">左肩患側</button>
          </div>
        </div>
        <div style="display:flex;flex-wrap:wrap;align-items:center;gap:8px;">
          <span class="field-label-inline">靜態姿勢對照：</span>
          <div class="wall-er-seg" role="group" aria-label="標準姿勢與代償錯誤切換">
            <button type="button" class="wall-er-seg-btn ${!opts.compensationError ? "act-green" : ""}" data-action="wer-err" data-ex="${ex.id}" data-val="0">✓ 標準正確姿勢</button>
            <button type="button" class="wall-er-seg-btn ${opts.compensationError ? "act-red" : ""}" data-action="wer-err" data-ex="${ex.id}" data-val="1">⚠ 常見代償錯誤</button>
          </div>
        </div>
      </div>

      ${errBanner}

      <div class="static-guide-layout">
        <div class="static-diagram-pane">
          <div class="static-diagram-header">
            <span class="static-diagram-title">🖼️ 雙視角靜態姿勢檢核圖（俯視＋正面 90°）</span>
            <div class="static-legend-pills">
              <span class="legend-pill-ghost">淡灰：起始正面向前</span>
              <span class="legend-pill-target">實色：轉身停留姿勢</span>
            </div>
          </div>

          <div class="dual-svg-grid">
            <div class="dual-pane ${opts.compensationError ? "is-error-pane" : ""}" id="wer-pane-top">
              <div class="dual-pane-head">
                <span>視角一｜俯視圖（橫切面）</span>
                <span class="badge ${opts.compensationError ? "badge-locked" : "badge-prom"}" id="wer-top-badge">相對轉身參考</span>
              </div>
              <div class="dual-pane-svg">
                <svg id="wer-svg-top" viewBox="0 0 420 260" role="img" aria-label="手貼牆肩外轉俯視靜態示意圖"></svg>
              </div>
            </div>

            <div class="dual-pane ${opts.compensationError ? "is-error-pane" : ""}" id="wer-pane-front">
              <div class="dual-pane-head">
                <span>視角二｜正面 90° 姿勢檢核</span>
                <span class="badge ${opts.compensationError ? "badge-locked" : "badge-unlocked"}" id="wer-front-badge">✓ 肩低於紅線・肘 90° 貼身</span>
              </div>
              <div class="dual-pane-svg">
                <svg id="wer-svg-front" viewBox="0 0 420 260" role="img" aria-label="手貼牆肩外轉正面 90 度靜態示意圖"></svg>
              </div>
            </div>
          </div>

          <div class="static-diagram-caption" id="wer-static-caption">
            📌 ${escapeHtml(ex.angleNote)}
          </div>
        </div>

        ${renderSideGuidanceHtml(ex)}
      </div>
    `;
  }

  function renderGuideTab() {
    const stageObj = getCurrentStageObj();
    const stageId = getCurrentStageId();
    const exercises = getConditionExercises();
    const unlocked = exercises.filter((ex) => ex.unlockedIn.includes(stageId));
    const heelRefDeg = getHeelSlideRefDeg();

    // 檢查目前選取的動作是否仍屬於當前病況且解鎖
    if (state.selectedExerciseId) {
      const stillValid = unlocked.some((x) => x.id === state.selectedExerciseId);
      if (!stillValid) state.selectedExerciseId = null;
    }

    const bannerEl = document.getElementById("guide-stage-banner");
    const bannerClass = stageObj.bannerType === "danger" ? "alert alert-danger" : "alert alert-info";
    bannerEl.innerHTML = `<div class="${bannerClass}"><strong>${escapeHtml(stageObj.bannerText)}</strong></div>`;

    const grid = document.getElementById("exercise-cards-grid");

    if (!state.selectedExerciseId) {
      /* ==================== 模式 A：清爽「動作名稱總覽清單」（直接點進看大尺寸示意圖） ==================== */
      const lockedCount = exercises.length - unlocked.length;

      grid.innerHTML = `
        <div class="exercise-list-header">
          <h2 class="exercise-list-title">📋 本階段復健動作目錄（共 ${exercises.length} 項｜已開放 ${unlocked.length} 項${lockedCount > 0 ? `・安全鎖定 ${lockedCount} 項` : ""}）</h2>
          <span class="exercise-list-hint">請點選下方任一開放動作名稱，檢視擬真動作示意圖、秒數與注意事項</span>
        </div>
        <div class="exercise-directory-grid">
          ${exercises
            .map((ex) => {
              const isUnlocked = ex.unlockedIn.includes(stageId);
              const isRec = isUnlocked && ex.recommendedIn.includes(stageId);
              const dualTag =
                ex.id === "shoulder_wall_er" && isUnlocked
                  ? `<span class="badge badge-teal">🖼️ 雙視角姿勢對照</span>`
                  : "";
              const cardCls = !isUnlocked
                ? "exercise-list-card is-locked"
                : isRec
                ? "exercise-list-card is-recommended"
                : "exercise-list-card";

              return `
                <button
                  type="button"
                  class="${cardCls}"
                  data-action="${isUnlocked ? "open-detail" : "locked-noop"}"
                  data-ex="${ex.id}"
                  ${!isUnlocked ? "disabled" : ""}
                >
                  <div class="list-card-top">
                    <div class="card-badges-row">
                      <span class="badge ${isUnlocked ? ex.badgeClass : "badge-neutral"}">${escapeHtml(ex.romBadgeText)}</span>
                      ${buildStatusBadge(ex, stageId)}
                      ${dualTag}
                    </div>
                  </div>
                  <div class="list-card-name-row">
                    <h3 class="list-card-name">${escapeHtml(ex.name)}</h3>
                    ${isUnlocked ? `<span class="list-card-cta">查看示意圖 →</span>` : ""}
                  </div>
                  <p class="list-card-dosage">${escapeHtml(ex.dosage)}</p>
                  ${!isUnlocked ? `<p class="list-card-lock-note">🔒 ${escapeHtml(ex.lockTitle || ex.lockReason)}</p>` : ""}
                </button>
              `;
            })
            .join("")}
        </div>
      `;
    } else {
      /* ==================== 模式 B：單一動作詳細指南（靜態示意圖＋旁側秒數與注意事項） ==================== */
      const ex = unlocked.find((x) => x.id === state.selectedExerciseId);
      const curIdx = unlocked.findIndex((x) => x.id === ex.id);
      const prevEx = curIdx > 0 ? unlocked[curIdx - 1] : null;
      const nextEx = curIdx < unlocked.length - 1 ? unlocked[curIdx + 1] : null;

      const mode = state.cardModes[ex.id] || "svg";
      const videoIdx = state.cardVideoIdx[ex.id] || 0;
      const activeVideo = ex.videos[videoIdx] || ex.videos[0];
      const isVideoPlaying = !!state.cardVideoPlaying[ex.id];
      const isAromColor = ex.forceColor === "arom";

      let stageHtml = "";
      if (mode === "video") {
        stageHtml = `
          <div class="static-guide-layout">
            <div>${renderVideoSectionHtml(ex, activeVideo, videoIdx, isVideoPlaying)}</div>
            ${renderSideGuidanceHtml(ex)}
          </div>
        `;
      } else {
        const pl = ex.panelLabels || { left: "左圖｜預備姿勢", right: "右圖｜目標動作" };
        const rightTag =
          ex.id === "tkr_heel_slide"
            ? `右圖｜腳跟貼床屈曲（本週參考 ${heelRefDeg}°・正常 0°～135°）`
            : pl.right;
        const targetCls = isAromColor ? "is-target" : "is-prom-target";

        stageHtml = `
          <div class="static-guide-layout">
            <div class="static-diagram-pane">
              <div class="static-diagram-header">
                <span class="static-diagram-title">🖼️ ${escapeHtml(ex.name)} — 動作示意圖</span>
              </div>

              <div class="illus-hero-wrap">
                <img
                  class="illus-hero-img"
                  src="${escapeHtml(ex.illustrationSrc)}"
                  alt="${escapeHtml(ex.name)} 靜態醫療動作示意圖：${escapeHtml(pl.left)} 至 ${escapeHtml(rightTag)}"
                />
                <div class="illus-panel-labels">
                  <div class="illus-panel-tag">${escapeHtml(pl.left)}</div>
                  <div class="illus-panel-tag ${targetCls}">${escapeHtml(rightTag)}</div>
                </div>
              </div>

              <div class="static-diagram-caption">
                📌 動作要領：${escapeHtml(ex.angleNote)}
              </div>
            </div>

            ${renderSideGuidanceHtml(ex)}
          </div>
        `;
      }

      grid.innerHTML = `
        <div class="detail-single-wrap">
          <div class="detail-nav-bar">
            <button type="button" class="btn btn-outline" data-action="close-detail" data-ex="${ex.id}">
              ← 返回動作總覽清單
            </button>
            <div class="detail-step-nav">
              ${prevEx ? `<button type="button" class="btn btn-sm btn-outline" data-action="open-detail" data-ex="${prevEx.id}">‹ 上一項：${escapeHtml(prevEx.name)}</button>` : ""}
              ${nextEx ? `<button type="button" class="btn btn-sm btn-outline" data-action="open-detail" data-ex="${nextEx.id}">下一項：${escapeHtml(nextEx.name)} ›</button>` : ""}
            </div>
          </div>

          <article class="exercise-card card-recommended" data-exercise-id="${ex.id}">
            <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;">
              <div>
                <div class="card-badges-row" style="margin-bottom:4px;">
                  <span class="badge ${ex.badgeClass}">${escapeHtml(ex.romBadgeText)}</span>
                  ${buildStatusBadge(ex, stageId)}
                </div>
                <h3 class="exercise-title" style="font-size:1.24rem;">${escapeHtml(ex.name)}</h3>
              </div>
              <div class="mode-switch" role="group" aria-label="${escapeHtml(ex.name)} 顯示模式切換" style="min-width:280px;">
                <button type="button" class="mode-btn ${mode === "svg" ? "active" : ""}" data-action="set-mode" data-ex="${ex.id}" data-mode="svg">
                  🖼️ 動作示意圖
                </button>
                <button type="button" class="mode-btn ${mode === "video" ? "active" : ""}" data-action="set-mode" data-ex="${ex.id}" data-mode="video">
                  🎬 真人示範影片
                </button>
              </div>
            </div>

            ${stageHtml}
          </article>
        </div>
      `;
    }

    renderTabBarMeta();

    // 底部居家照護橫幅
    const careSection = document.getElementById("home-care-section");
    if (state.condition === "shoulder") {
      careSection.innerHTML = `
        <div class="shoulder-care-banner">
          <h3 class="shoulder-care-title">📘 五十肩居家照護小叮嚀</h3>
          <div class="shoulder-care-pillars">
            ${window.ORTHO_DATA.presets.shoulder.homeCarePillars
              .map((p) => `<div class="care-pillar"><strong>${p.icon} ${escapeHtml(p.title)}</strong><p>${escapeHtml(p.desc)}</p></div>`)
              .join("")}
          </div>
        </div>
      `;
    } else {
      const c = window.ORTHO_DATA.presets.tkr.tkrCare;
      careSection.innerHTML = `
        <div class="tkr-care-grid">
          <div class="tkr-care-card tkr-care-blue"><strong>${escapeHtml(c.blueTitle)}</strong>${escapeHtml(c.blueText)}</div>
          <div class="tkr-care-card tkr-care-red"><strong>${escapeHtml(c.redTitle)}</strong>${escapeHtml(c.redText)}</div>
        </div>
      `;
    }
  }

  /* ==================== 手貼牆肩外轉雙視角靜態繪製 ==================== */
  function renderWallErStaticPose() {
    const topSvg = document.getElementById("wer-svg-top");
    const frontSvg = document.getElementById("wer-svg-front");
    if (!topSvg || !frontSvg) return;

    const { curDeg } = window.ORTHO_RIG.renderWallErDualView(topSvg, frontSvg, {
      side: state.wallErOpts.side,
      sensitivity: state.shoulderStage,
      compensationError: state.wallErOpts.compensationError,
      prog: 1,
      phase: "static",
      holdRatio: 0
    });

    const topBadge = document.getElementById("wer-top-badge");
    const frontBadge = document.getElementById("wer-front-badge");
    if (topBadge) {
      topBadge.textContent = state.wallErOpts.compensationError
        ? "⚠ 手肘離身＋前臂離牆"
        : `相對轉身參考 ${curDeg}°`;
    }
    if (frontBadge) {
      frontBadge.textContent = state.wallErOpts.compensationError
        ? "❌ 聳肩頂破紅線＋肘外張"
        : "✓ 肩低於紅線・肘 90° 貼身";
    }
  }

  function handleGuideClick(e) {
    const btn = e.target.closest("[data-action]");
    if (!btn) return;
    const action = btn.dataset.action;
    const exId = btn.dataset.ex;

    if (action === "open-detail") {
      state.selectedExerciseId = exId;
      state.cardVideoPlaying = {};
      renderGuideTab();
      document.getElementById("panel-guide").scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    if (action === "close-detail") {
      state.selectedExerciseId = null;
      state.cardVideoPlaying = {};
      renderGuideTab();
      return;
    }

    const ex = window.ORTHO_DATA.exercises.find((x) => x.id === exId);
    if (!ex) return;

    if (action === "set-mode") {
      state.cardModes[exId] = btn.dataset.mode;
      state.cardVideoPlaying[exId] = false;
      renderGuideTab();
    } else if (action === "switch-video-idx") {
      state.cardVideoIdx[exId] = Number(btn.dataset.idx) || 0;
      state.cardVideoPlaying[exId] = false;
      renderGuideTab();
    } else if (action === "play-video") {
      state.cardVideoPlaying[exId] = true;
      renderGuideTab();
    } else if (action === "stop-video") {
      state.cardVideoPlaying[exId] = false;
      renderGuideTab();
    } else if (action === "wer-side") {
      state.wallErOpts.side = btn.dataset.val;
      renderGuideTab();
    } else if (action === "wer-err") {
      state.wallErOpts.compensationError = btn.dataset.val === "1";
      renderGuideTab();
    }
  }

  /* ==================== 頁籤二：防呆復健追蹤日記 ==================== */
  function updateDiaryHeaderDesc() {
    const unlocked = getUnlockedExercises();
    const stageObj = getCurrentStageObj();
    const preset = window.ORTHO_DATA.presets[state.condition];
    document.getElementById("diary-stage-desc").textContent =
      `目前個案：${state.caseCode}｜${preset.conditionLabel}｜${stageObj.shortLabel}（已為您挑出本階段 ${unlocked.length} 項安全動作；勾選完成後請填入實際組數，並為每一項完成的動作點擊填寫 VAS 疼痛指數）。`;
  }

  function renderDiaryTab() {
    const unlocked = getUnlockedExercises();
    updateDiaryHeaderDesc();

    const dateInput = document.getElementById("input-diary-date");
    if (!dateInput.value) dateInput.value = getTodayString();

    document.getElementById("diary-checklist").innerHTML = unlocked
      .map(
        (ex) => `
      <div class="diary-row" data-diary-row="${ex.id}" data-ex-name="${escapeHtml(ex.name)}">
        <div class="diary-checkbox-wrap">
          <input type="checkbox" class="big-checkbox" id="chk-${ex.id}" data-diary-chk="${ex.id}" aria-label="勾選完成 ${escapeHtml(ex.name)}" />
        </div>
        <label class="diary-ex-info" for="chk-${ex.id}" style="cursor:pointer;">
          <div class="diary-ex-title-line">
            <span>${escapeHtml(ex.name)}</span>
            <span class="badge ${ex.badgeClass}">${escapeHtml(ex.romType)}</span>
          </div>
          <div class="diary-ex-sub">建議次數：${escapeHtml(ex.diaryHint)}</div>
        </label>
        <div class="sets-control-group">
          <button type="button" class="stepper-btn" data-step="dec" data-target="${ex.id}" disabled aria-label="減少組數">－</button>
          <div class="sets-input-wrap">
            <span class="required-pill hidden" id="req-pill-${ex.id}">必填</span>
            <input type="number" min="1" max="30" step="1" inputmode="numeric" id="sets-${ex.id}" class="sets-input" placeholder="🔒 勾選後方可填寫" value="" disabled aria-label="${escapeHtml(ex.name)} 實際完成組數" />
          </div>
          <button type="button" class="stepper-btn" data-step="inc" data-target="${ex.id}" disabled aria-label="增加組數">＋</button>
        </div>
        <div class="sensation-group" role="group" aria-label="${escapeHtml(ex.name)} 當下體感">
          <button type="button" class="sensation-btn" data-sens="順暢" data-target="${ex.id}" disabled>順暢</button>
          <button type="button" class="sensation-btn" data-sens="微緊繃" data-target="${ex.id}" disabled>微緊繃</button>
          <button type="button" class="sensation-btn" data-sens="刺痛" data-target="${ex.id}" disabled>刺痛</button>
        </div>
        <div class="diary-row-vas" id="vas-row-wrap-${ex.id}">
          <div class="diary-row-vas-bar">
            <div class="diary-row-vas-left">
              <span class="diary-row-vas-label">📏 運動時疼痛指數（VAS）：</span>
              <span class="diary-row-vas-status" id="vas-status-${ex.id}">🔒 勾選此動作後方可點選</span>
            </div>
            <button type="button" class="btn-vas-row" data-open-vas="${ex.id}" id="vas-btn-${ex.id}" disabled>
              📏 點擊進入直線點選 →
            </button>
          </div>
          <div class="vas-returned-result vas-returned-compact hidden" id="vas-res-${ex.id}" aria-live="polite"></div>
        </div>
        <div class="row-inline-error hidden" id="err-${ex.id}" role="alert"></div>
      </div>
    `
      )
      .join("");

    const isTkr = state.condition === "tkr";
    document.getElementById("box-tkr-extensor-lag").classList.toggle("hidden", !isTkr);
    document.getElementById("box-tkr-red-flags").classList.toggle("hidden", !isTkr);

    document.getElementById("diary-form-error-summary").classList.add("hidden");
    document.querySelectorAll('input[name="twoHourPain"]').forEach((r) => (r.checked = false));
    document.querySelectorAll('input[name="tkrStraight"]').forEach((r) => (r.checked = false));
    document.querySelectorAll('input[name="tkrRedFlag"]').forEach((c) => (c.checked = false));
    document.getElementById("alert-two-hour-yellow").classList.add("hidden");
    document.getElementById("alert-extensor-lag-yellow").classList.add("hidden");
    document.getElementById("alert-tkr-red-inline").classList.add("hidden");
    state.diaryVasMap = {};
    state.activeVasExId = null;
  }

  /* ==================== VAS 視覺類比疼痛量表（無等分線點選 → 回傳顯示等分線與指數） ==================== */
  function getVasMetaFromRatio(ratio) {
    const score = Math.round(Math.max(0, Math.min(1, ratio)) * 100) / 10; // 0.0 ~ 10.0（對應 0~100mm）
    const scoreText = score.toFixed(1);
    if (score === 0) {
      return {
        score,
        scoreText,
        level: "無痛（0 分）",
        badgeClass: "vas-level-none",
        advice: "完全沒有疼痛感，表示目前關節耐受度良好，可依本階段建議穩定練習。"
      };
    }
    if (score <= 3.4) {
      return {
        score,
        scoreText,
        level: "輕度疼痛（1～3 分）",
        badgeClass: "vas-level-mild",
        advice: "屬輕微痠痛或不適，不影響日常活動與睡眠；維持微緊可忍受範圍，運動後可搭配適當冰／熱敷放鬆。"
      };
    }
    if (score <= 6.4) {
      return {
        score,
        scoreText,
        level: "中度疼痛（4～6 分）",
        badgeClass: "vas-level-moderate",
        advice: "疼痛感較明顯，建議放慢動作速度、避免過度牽拉或強壓，並留意是否觸發「2 小時痠痛法則」。"
      };
    }
    return {
      score,
      scoreText,
      level: "重度疼痛（7～10 分）",
      badgeClass: "vas-level-severe",
      advice: "⚠️ 疼痛程度偏高（7～10 分），建議今日先暫停高強度伸展、改採溫和放鬆或冰敷休息，若持續不適請儘速回診評估。"
    };
  }

  function renderRowVasResult(exId) {
    const chk = document.getElementById(`chk-${exId}`);
    const statusEl = document.getElementById(`vas-status-${exId}`);
    const btn = document.getElementById(`vas-btn-${exId}`);
    const resBox = document.getElementById(`vas-res-${exId}`);
    if (!chk || !statusEl || !btn || !resBox) return;

    if (!chk.checked) {
      delete state.diaryVasMap[exId];
      btn.disabled = true;
      btn.className = "btn-vas-row";
      btn.textContent = "📏 點擊進入直線點選 →";
      statusEl.className = "diary-row-vas-status";
      statusEl.textContent = "🔒 勾選此動作後方可點選";
      resBox.classList.add("hidden");
      resBox.innerHTML = "";
      return;
    }

    btn.disabled = false;
    const ratio = state.diaryVasMap[exId];
    if (typeof ratio !== "number") {
      btn.className = "btn-vas-row needs-vas";
      btn.textContent = "📏 點擊進入填寫 VAS（必填） →";
      statusEl.className = "diary-row-vas-status is-required";
      statusEl.textContent = "尚未填寫（必填）";
      resBox.classList.add("hidden");
      resBox.innerHTML = "";
      return;
    }

    const meta = getVasMetaFromRatio(ratio);
    const pct = (ratio * 100).toFixed(1);
    const ticksHtml = Array.from({ length: 11 }, (_, i) => {
      const isMajor = i === 0 || i === 5 || i === 10;
      return `
        <div class="vas-tick-item ${isMajor ? "is-major" : ""}" style="left:${i * 10}%;">
          <span class="vas-tick-bar"></span>
          <span class="vas-tick-num">${i}</span>
        </div>
      `;
    }).join("");

    btn.className = "btn-vas-row has-vas";
    btn.textContent = "↺ 重新點選 VAS";
    statusEl.className = "diary-row-vas-status is-done";
    statusEl.textContent = `✓ 已回傳 ${meta.scoreText} / 10 分`;
    resBox.classList.remove("hidden");
    resBox.innerHTML = `
      <div class="vas-score-summary">
        <div class="vas-score-main">
          <span style="font-size:0.84rem;font-weight:800;color:var(--text-secondary);">疼痛指數：</span>
          <span class="vas-score-number">${meta.scoreText} <small style="font-size:0.84rem;font-weight:700;color:var(--text-muted);">/ 10 分</small></span>
          <span class="vas-level-badge ${meta.badgeClass}">${escapeHtml(meta.level)}</span>
        </div>
      </div>

      <!-- 回傳後展開 0～10 等分線刻度尺 -->
      <div class="vas-ruler-wrap" role="img" aria-label="VAS 疼痛量表等分刻度顯示：${meta.scoreText} 分，屬於${meta.level}">
        <div class="vas-ruler-track">
          <div class="vas-returned-pin" style="left:${pct}%;">
            <span class="vas-returned-pin-tag">${meta.scoreText} 分</span>
          </div>
        </div>
        <div class="vas-ruler-ticks" aria-hidden="true">${ticksHtml}</div>
        <div class="vas-ruler-endlabels">
          <span>0 完全不痛</span>
          <span>1～3 輕度</span>
          <span>4～6 中度</span>
          <span>7～10 重度劇痛</span>
        </div>
      </div>

      <p class="vas-advice-note">${escapeHtml(meta.advice)}</p>
    `;
  }

  function openVasModalForExercise(exId) {
    const ex = window.ORTHO_DATA.exercises.find((x) => x.id === exId);
    if (!ex) return;
    const modal = document.getElementById("vas-modal");
    const marker = document.getElementById("vas-blank-marker");
    const status = document.getElementById("vas-modal-status");
    const confirmBtn = document.getElementById("btn-confirm-vas");
    const titleEl = document.getElementById("vas-modal-title");
    const exNameEl = document.getElementById("vas-modal-ex-name");

    state.activeVasExId = exId;
    // 每次進入皆呈現全新無等分線、無預先標記的純淨直線，避免錨定偏誤
    state.tempVasRatio = null;
    if (titleEl) titleEl.textContent = `📏 【${ex.name}（${ex.romType}）】運動時疼痛指數（VAS）`;
    if (exNameEl) exNameEl.textContent = `${ex.name}（${ex.romType}）`;
    marker.classList.add("hidden");
    status.textContent = "👆 請直接點擊上方直線中的任一位置標記此動作的疼痛程度";
    status.classList.remove("is-marked");
    confirmBtn.disabled = true;
    modal.classList.remove("hidden");
  }

  function updateVasBlankSelection(clientX) {
    const hitArea = document.getElementById("vas-blank-hit-area");
    const marker = document.getElementById("vas-blank-marker");
    const status = document.getElementById("vas-modal-status");
    const confirmBtn = document.getElementById("btn-confirm-vas");
    const rect = hitArea.getBoundingClientRect();
    if (!rect.width) return;

    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    state.tempVasRatio = ratio;
    marker.style.left = `${(ratio * 100).toFixed(2)}%`;
    marker.classList.remove("hidden");
    hitArea.setAttribute("aria-valuenow", (ratio * 10).toFixed(1));
    status.textContent = "✓ 已標記您的疼痛位置（可再點選調整，確認後請按「確認並回傳疼痛指數」）";
    status.classList.add("is-marked");
    confirmBtn.disabled = false;
  }

  function updateDiaryRowState(exId) {
    const row = document.querySelector(`[data-diary-row="${exId}"]`);
    if (!row) return;
    const chk = document.getElementById(`chk-${exId}`);
    const input = document.getElementById(`sets-${exId}`);
    const reqPill = document.getElementById(`req-pill-${exId}`);
    const errEl = document.getElementById(`err-${exId}`);
    const steppers = row.querySelectorAll(".stepper-btn");
    const sensBtns = row.querySelectorAll(".sensation-btn");

    if (!chk.checked) {
      input.disabled = true;
      input.required = false;
      input.value = "";
      input.placeholder = "🔒 勾選後方可填寫";
      reqPill.classList.add("hidden");
      errEl.classList.add("hidden");
      errEl.textContent = "";
      steppers.forEach((b) => (b.disabled = true));
      sensBtns.forEach((b) => {
        b.disabled = true;
        b.classList.remove("active-smooth", "active-tight", "active-sharp");
      });
      row.dataset.sensation = "";
      row.classList.remove("row-checked", "row-needs-input", "row-error");
      renderRowVasResult(exId);
    } else {
      input.disabled = false;
      input.required = true;
      input.placeholder = "請輸入組數（不可留空）";
      reqPill.classList.remove("hidden");
      steppers.forEach((b) => (b.disabled = false));
      sensBtns.forEach((b) => (b.disabled = false));
      row.classList.add("row-checked");
      renderRowVasResult(exId);
      const hasValidNum = input.value.trim() !== "" && Number(input.value) > 0;
      const hasVas = typeof state.diaryVasMap[exId] === "number";
      row.classList.toggle("row-needs-input", !hasValidNum || !hasVas);
      if (hasValidNum && hasVas) {
        row.classList.remove("row-error");
        errEl.classList.add("hidden");
      }
    }
  }

  function handleDiaryInteraction(e) {
    const vasBtn = e.target.closest("[data-open-vas]");
    if (vasBtn && !vasBtn.disabled) {
      openVasModalForExercise(vasBtn.dataset.openVas);
      return;
    }

    const stepBtn = e.target.closest("[data-step]");
    if (stepBtn && !stepBtn.disabled) {
      const exId = stepBtn.dataset.target;
      const input = document.getElementById(`sets-${exId}`);
      const cur = parseInt(input.value, 10);
      input.value = stepBtn.dataset.step === "inc" ? (isNaN(cur) ? 1 : Math.min(30, cur + 1)) : !isNaN(cur) && cur > 1 ? cur - 1 : "";
      updateDiaryRowState(exId);
      return;
    }

    const sensBtn = e.target.closest("[data-sens]");
    if (sensBtn && !sensBtn.disabled) {
      const exId = sensBtn.dataset.target;
      const row = document.querySelector(`[data-diary-row="${exId}"]`);
      const val = sensBtn.dataset.sens;
      row.dataset.sensation = val;
      row.querySelectorAll(".sensation-btn").forEach((b) => b.classList.remove("active-smooth", "active-tight", "active-sharp"));
      if (val === "順暢") sensBtn.classList.add("active-smooth");
      if (val === "微緊繃") sensBtn.classList.add("active-tight");
      if (val === "刺痛") sensBtn.classList.add("active-sharp");
    }
  }

  function handleDiaryInput(e) {
    if (e.target.classList.contains("sets-input")) {
      updateDiaryRowState(e.target.id.replace("sets-", ""));
    }
  }

  function handleDiaryChange(e) {
    if (e.target.matches("[data-diary-chk]")) {
      const exId = e.target.dataset.diaryChk;
      updateDiaryRowState(exId);
      if (e.target.checked) {
        const inp = document.getElementById(`sets-${exId}`);
        if (inp) inp.focus();
      }
      return;
    }
    if (e.target.name === "twoHourPain") {
      document.getElementById("alert-two-hour-yellow").classList.toggle("hidden", e.target.value !== "yes");
    }
    if (e.target.name === "tkrStraight") {
      document.getElementById("alert-extensor-lag-yellow").classList.toggle("hidden", e.target.value !== "no");
    }
    if (e.target.name === "tkrRedFlag") {
      const flags = Array.from(document.querySelectorAll('input[name="tkrRedFlag"]:checked')).map((c) => c.value);
      const hasRed = flags.length > 0;
      document.getElementById("alert-tkr-red-inline").classList.toggle("hidden", !hasRed);
      const bar = document.getElementById("global-red-alert");
      if (hasRed) {
        document.getElementById("global-red-alert-msg").textContent = `已勾選【${flags.join("、")}】，請立即停止運動並儘速回診就醫！`;
        bar.classList.remove("hidden");
      } else {
        bar.classList.add("hidden");
      }
    }
  }

  function handleDiarySubmit(e) {
    e.preventDefault();
    const errorSummary = document.getElementById("diary-form-error-summary");
    errorSummary.classList.add("hidden");
    errorSummary.innerHTML = "";

    const rows = Array.from(document.querySelectorAll("[data-diary-row]"));
    const checkedRows = rows.filter((r) => r.querySelector("[data-diary-chk]").checked);
    const errors = [];
    let firstErrorEl = null;

    if (checkedRows.length === 0) {
      errors.push("請至少勾選一項今日完成的復健動作，並填寫實際完成組數。");
      firstErrorEl = document.getElementById("diary-checklist");
    }

    const completedItems = [];
    checkedRows.forEach((row) => {
      const exId = row.dataset.diaryRow;
      const exName = row.dataset.exName;
      const input = document.getElementById(`sets-${exId}`);
      const errEl = document.getElementById(`err-${exId}`);
      const raw = input.value.trim();
      const num = Number(raw);
      const vasRatio = state.diaryVasMap[exId];
      const rowErrs = [];

      if (raw === "" || isNaN(num) || num <= 0 || !Number.isInteger(num)) {
        rowErrs.push(`請填寫【${exName}】的實際完成組數（須大於 0）`);
      }
      if (typeof vasRatio !== "number") {
        rowErrs.push(`請點擊填寫【${exName}】的運動時疼痛指數（VAS）`);
      }

      if (rowErrs.length > 0) {
        const msg = `⚠ ${rowErrs.join("；")}`;
        row.classList.add("row-error");
        errEl.textContent = msg;
        errEl.classList.remove("hidden");
        rowErrs.forEach((re) => errors.push(`⚠ ${re}`));
        if (!firstErrorEl) firstErrorEl = row;
      } else {
        row.classList.remove("row-error");
        errEl.classList.add("hidden");
        const exObj = window.ORTHO_DATA.exercises.find((x) => x.id === exId);
        const vasMeta = getVasMetaFromRatio(vasRatio);
        completedItems.push({
          exerciseId: exId,
          exerciseName: exName,
          romType: exObj ? exObj.romType : "",
          targetSets: exObj ? exObj.targetSets : 3,
          setsCompleted: num,
          sensation: row.dataset.sensation || "順暢",
          vasScore: vasMeta.score,
          vasSeverity: vasMeta.level
        });
      }
    });

    const twoHourChoice = document.querySelector('input[name="twoHourPain"]:checked');
    if (!twoHourChoice) {
      errors.push("請完成必選題「2 小時痠痛法則（肩、膝共用）」。");
      if (!firstErrorEl) firstErrorEl = document.getElementById("box-two-hour-rule");
    }

    let tkrStraightChoice = null;
    let tkrRedFlags = [];
    if (state.condition === "tkr") {
      tkrStraightChoice = document.querySelector('input[name="tkrStraight"]:checked');
      if (!tkrStraightChoice) {
        errors.push("請完成必選題「TKR 伸直遲滯（Extensor lag）檢核」。");
        if (!firstErrorEl) firstErrorEl = document.getElementById("box-tkr-extensor-lag");
      }
      tkrRedFlags = Array.from(document.querySelectorAll('input[name="tkrRedFlag"]:checked')).map((c) => c.value);
    }

    if (errors.length > 0) {
      errorSummary.innerHTML = `<strong>⛔ 無法儲存，請修正以下項目：</strong><ul style="margin:6px 0 0;padding-left:20px;">${errors
        .map((er) => `<li>${escapeHtml(er)}</li>`)
        .join("")}</ul>`;
      errorSummary.classList.remove("hidden");
      if (firstErrorEl) firstErrorEl.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    const clinicalAlerts = [];
    completedItems.forEach((it) => {
      if (typeof it.vasScore === "number" && it.vasScore >= 7.0) {
        clinicalAlerts.push({
          level: "yellow",
          code: "vas_severe_pain_alert",
          text: `黃燈：【${it.exerciseName}】運動時 VAS 達 ${it.vasScore.toFixed(1)} / 10（重度疼痛），建議該動作減量休息或回診評估`
        });
      }
    });
    if (twoHourChoice.value === "yes") {
      clinicalAlerts.push({
        level: "yellow",
        code: "two_hour_pain_rule_exceeded",
        text: "黃燈：訓練後疼痛逾 2 小時／夜間痛加劇（建議降階減量或冰敷）"
      });
    }
    if (state.condition === "tkr" && tkrStraightChoice && tkrStraightChoice.value === "no") {
      clinicalAlerts.push({
        level: "yellow",
        code: "extensor_lag_warning",
        text: "黃燈：疑似伸直遲滯（Extensor lag），建議加強股四頭肌等長收縮"
      });
    }
    tkrRedFlags.forEach((flag) => {
      clinicalAlerts.push({ level: "red", code: "urgent_red_flag_alert", text: `紅燈緊急警訊：${flag}` });
    });

    const dateStr = document.getElementById("input-diary-date").value || getTodayString();
    const stageObj = getCurrentStageObj();
    const maxVasScore = completedItems.reduce((mx, it) => (typeof it.vasScore === "number" && it.vasScore > mx ? it.vasScore : mx), 0);
    const maxVasMeta = getVasMetaFromRatio(maxVasScore / 10);
    state.records.unshift({
      id: `rec_${Date.now()}`,
      date: dateStr,
      savedAt: new Date().toISOString(),
      caseCode: state.caseCode,
      condition: state.condition,
      conditionCode: window.ORTHO_DATA.presets[state.condition].conditionCode,
      stageId: getCurrentStageId(),
      stageLabel:
        state.condition === "shoulder"
          ? stageObj.shortLabel
          : `${stageObj.shortLabel}（${state.tkrWeightBearing}）`,
      stageSensitivity:
        state.condition === "shoulder"
          ? `${state.shoulderStage}_sensitivity`
          : `${state.tkrStage}_${state.tkrWeightBearing}`,
      vasScore: maxVasScore,
      vasSeverity: maxVasMeta.level,
      items: completedItems,
      clinicalAlerts
    });
    saveRecords();
    showToast(`✅ 已儲存 ${dateStr} 復健日記（共 ${completedItems.length} 項動作，已記錄逐項 VAS 疼痛指數）！`);
    renderDiaryTab();
    renderExportTab();
    switchTab("export");
  }

  /* ==================== 頁籤三：統計、摘要卡、CSV 與 JSON ==================== */
  function getCaseRecords() {
    return state.records.filter((r) => r.condition === state.condition);
  }

  function buildSimulatedJsonPayload() {
    const preset = window.ORTHO_DATA.presets[state.condition];
    const stageId = getCurrentStageId();
    const caseRecs = getCaseRecords();
    const flatItems = [];
    const alertCodes = new Set();

    caseRecs.forEach((rec) => {
      rec.clinicalAlerts.forEach((a) => alertCodes.add(a.code));
      rec.items.forEach((it) => {
        flatItems.push({
          date: rec.date,
          exercise_name: it.exerciseName,
          rom_type: it.romType,
          sets_completed: it.setsCompleted,
          target_sets: it.targetSets,
          sensation: it.sensation,
          vas_pain_score: typeof it.vasScore === "number" ? it.vasScore : typeof rec.vasScore === "number" ? rec.vasScore : null,
          vas_severity: it.vasSeverity || rec.vasSeverity || null
        });
      });
    });

    const totalSets = flatItems.reduce((sum, x) => sum + x.setsCompleted, 0);
    const uniqueRomTypes = Array.from(new Set(flatItems.map((x) => x.romType)));
    const latestRec = caseRecs[0];
    return {
      schema_version: "1.3-tw-hospital-ebm",
      disclaimer: "僅為教學展示，未連線至真實醫療伺服器（HIS）",
      generated_at: new Date().toISOString(),
      case_code: state.caseCode,
      condition: preset.conditionCode,
      stage_sensitivity:
        state.condition === "shoulder"
          ? `${stageId}_sensitivity`
          : `${stageId}_${state.tkrWeightBearing}`,
      latest_vas_pain_score: latestRec && typeof latestRec.vasScore === "number" ? latestRec.vasScore : null,
      latest_vas_severity: latestRec && latestRec.vasSeverity ? latestRec.vasSeverity : null,
      rom_type: uniqueRomTypes.length > 0 ? uniqueRomTypes.join(" / ") : "PROM / AROM",
      sets_completed: totalSets,
      clinical_alerts: Array.from(alertCodes),
      recent_entries: flatItems.slice(0, 10)
    };
  }

  let rawJsonString = "";

  function renderExportTab() {
    const preset = window.ORTHO_DATA.presets[state.condition];
    const stageObj = getCurrentStageObj();
    const caseRecs = getCaseRecords();
    const conditionExs = window.ORTHO_DATA.exercises.filter((x) => x.condition === state.condition);

    document.getElementById("progress-case-label").textContent = `${state.caseCode}｜${preset.conditionLabel}`;

    const latestSetsMap = {};
    caseRecs
      .slice()
      .reverse()
      .forEach((rec) => rec.items.forEach((it) => (latestSetsMap[it.exerciseId] = it.setsCompleted)));

    let totalDoneRatio = 0;
    document.getElementById("progress-bars-container").innerHTML = conditionExs
      .map((ex) => {
        const done = latestSetsMap[ex.id] || 0;
        const pct = Math.min(100, Math.round((done / ex.targetSets) * 100));
        totalDoneRatio += pct;
        const fillCls = ex.romType === "PROM" ? "fill-blue" : ex.romType === "AROM" ? "fill-green" : "";
        return `
          <div>
            <div class="progress-item-head">
              <span>${escapeHtml(ex.name)} <small style="color:var(--text-muted);">(${escapeHtml(ex.romType)})</small></span>
              <span>${done} / ${ex.targetSets} 組</span>
            </div>
            <div class="progress-track"><div class="progress-fill ${fillCls}" style="width:${pct}%"></div></div>
          </div>
        `;
      })
      .join("");

    const tbody = document.getElementById("history-table-body");
    const rowsHtml = [];
    caseRecs.forEach((rec) => {
      const alertBadges =
        rec.clinicalAlerts.length === 0
          ? `<span class="badge badge-neutral">無</span>`
          : rec.clinicalAlerts
              .map((a) => (a.level === "red" ? `<span class="badge badge-locked">🔴 紅燈警訊</span>` : `<span class="badge badge-priority">🟡 黃燈提醒</span>`))
              .join(" ");
      rec.items.forEach((it) => {
        const itemVas = typeof it.vasScore === "number" ? it.vasScore : typeof rec.vasScore === "number" ? rec.vasScore : null;
        const vasDisplay =
          typeof itemVas === "number"
            ? `<span class="badge ${itemVas >= 7 ? "badge-locked" : itemVas >= 4 ? "badge-priority" : "badge-unlocked"}">${itemVas.toFixed(1)} / 10</span>`
            : `<span class="badge badge-neutral">--</span>`;
        const sensBadge = it.sensation === "刺痛" ? "badge-locked" : it.sensation === "微緊繃" ? "badge-priority" : "badge-unlocked";
        rowsHtml.push(`
          <tr>
            <td style="white-space:nowrap;">${escapeHtml(rec.date)}</td>
            <td><strong>${escapeHtml(it.exerciseName)}</strong></td>
            <td><span class="badge badge-neutral">${escapeHtml(it.romType)}</span></td>
            <td><strong>${it.setsCompleted}</strong> / ${it.targetSets}</td>
            <td><span class="badge ${sensBadge}">${escapeHtml(it.sensation)}</span></td>
            <td>${vasDisplay}</td>
            <td>${alertBadges}</td>
          </tr>
        `);
      });
    });

    tbody.innerHTML =
      rowsHtml.length === 0
        ? `<tr><td colspan="7" class="empty-state-cell">目前本機尚無「${escapeHtml(preset.conditionLabel)}」紀錄。<br/>請至【2. 每日追蹤日記】儲存紀錄，或點擊上方「＋ 載入範例紀錄」。</td></tr>`
        : rowsHtml.join("");

    const now = new Date();
    document.getElementById("summary-generated-at").textContent =
      `產生時間：${now.getFullYear()}/${String(now.getMonth() + 1).padStart(2, "0")}/${String(now.getDate()).padStart(2, "0")} ${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;

    const totalCompletedSets = caseRecs.reduce((acc, r) => acc + r.items.reduce((s, i) => s + i.setsCompleted, 0), 0);
    const avgRate = conditionExs.length ? Math.round(totalDoneRatio / conditionExs.length) : 0;

    document.getElementById("summary-kpi-grid").innerHTML = `
      <div class="kpi-box"><span class="kpi-label">個案代號</span><span class="kpi-value">${escapeHtml(state.caseCode)}</span></div>
      <div class="kpi-box"><span class="kpi-label">目前階段</span><span class="kpi-value">${escapeHtml(state.condition === "shoulder" ? stageObj.shortLabel : `${stageObj.shortLabel}（${state.tkrWeightBearing}）`)}</span></div>
      <div class="kpi-box"><span class="kpi-label">累計天次／總組數</span><span class="kpi-value">${caseRecs.length} 次 ／ ${totalCompletedSets} 組</span></div>
      <div class="kpi-box"><span class="kpi-label">目標完成率</span><span class="kpi-value" style="color:var(--teal-primary);">${avgRate}%</span></div>
    `;

    const allAlerts = [];
    caseRecs.forEach((r) => r.clinicalAlerts.forEach((a) => allAlerts.push({ date: r.date, ...a })));

    const alertsArea = document.getElementById("summary-alerts-area");
    if (allAlerts.length === 0) {
      alertsArea.innerHTML = `<div class="alert alert-info compact-alert"><strong>🟢 臨床紅綠燈狀態：</strong>目前無黃燈負荷提醒或紅燈緊急警訊。</div>`;
    } else {
      const hasRed = allAlerts.some((a) => a.level === "red");
      alertsArea.innerHTML = `
        <div class="alert ${hasRed ? "alert-danger" : "alert-warning"} compact-alert">
          <strong>${hasRed ? "🔴 警示摘要（含紅燈緊急警訊）：" : "🟡 警示摘要："}</strong>
          <ul style="margin:6px 0 0;padding-left:20px;">
            ${allAlerts.slice(0, 6).map((a) => `<li>[${escapeHtml(a.date)}] ${escapeHtml(a.text)}</li>`).join("")}
          </ul>
        </div>
      `;
    }

    const breakdownEl = document.getElementById("summary-exercise-breakdown");
    if (caseRecs.length === 0) {
      breakdownEl.innerHTML = `<span style="color:var(--text-muted);">尚無動作完成明細，新增追蹤日記後將自動彙整於此。</span>`;
    } else {
      const latest = caseRecs[0];
      breakdownEl.innerHTML = `
        <strong>最近一次訓練明細（${escapeHtml(latest.date)}｜${escapeHtml(latest.stageLabel)}）：</strong>
        <ul style="margin:6px 0 0;padding-left:20px;">
          ${latest.items
            .map((it) => {
              const itemVas = typeof it.vasScore === "number" ? it.vasScore : typeof latest.vasScore === "number" ? latest.vasScore : null;
              const vasStr = typeof itemVas === "number" ? `｜VAS：<strong>${itemVas.toFixed(1)} / 10 分</strong>（${escapeHtml(it.vasSeverity || latest.vasSeverity || "")}）` : "";
              return `<li>${escapeHtml(it.exerciseName)}（${escapeHtml(it.romType)}）：完成 <strong>${it.setsCompleted} 組</strong>（建議 ${it.targetSets} 組）｜體感：${escapeHtml(it.sensation)}${vasStr}</li>`;
            })
            .join("")}
        </ul>
      `;
    }

    rawJsonString = JSON.stringify(buildSimulatedJsonPayload(), null, 2);
    const highlighted = highlightJson(rawJsonString);
    document.getElementById("inline-json-preview").innerHTML = highlighted;
    document.getElementById("modal-json-content").innerHTML = highlighted;
  }

  function exportCsvWithBom() {
    const caseRecs = getCaseRecords();
    if (caseRecs.length === 0) {
      showToast("目前尚無本機紀錄可匯出，請先儲存日記或載入示範紀錄。");
      return;
    }
    const headers = ["紀錄日期", "去識別化代號", "病況分類", "臨床分期與敏感度", "動作名稱", "ROM類型", "實際完成組數", "建議目標組數", "當下體感", "運動時疼痛指數(VAS)", "臨床紅綠燈警示"];
    const csvEscape = (v) => `"${String(v).replace(/"/g, '""')}"`;
    const lines = [headers.map(csvEscape).join(",")];
    caseRecs.forEach((rec) => {
      const alertText = rec.clinicalAlerts.length > 0 ? rec.clinicalAlerts.map((a) => a.text).join(" ; ") : "無異常";
      rec.items.forEach((it) => {
        const itemVas = typeof it.vasScore === "number" ? it.vasScore : typeof rec.vasScore === "number" ? rec.vasScore : null;
        const vasText = typeof itemVas === "number" ? `${itemVas.toFixed(1)} (${it.vasSeverity || rec.vasSeverity || ""})` : "未填寫";
        lines.push([rec.date, rec.caseCode, rec.conditionCode, rec.stageLabel, it.exerciseName, it.romType, it.setsCompleted, it.targetSets, it.sensation, vasText, alertText].map(csvEscape).join(","));
      });
    });
    const blob = new Blob(["\uFEFF" + lines.join("\r\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `OrthoROM_${state.caseCode}_${getTodayString()}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast("📥 已下載去識別化 CSV（含 UTF-8 BOM，Excel 開啟不亂碼）！");
  }

  function seedDemoRecords() {
    const today = getTodayString();
    if (state.condition === "shoulder") {
      state.records.unshift({
        id: `demo_sh_${Date.now()}`,
        date: today,
        savedAt: new Date().toISOString(),
        caseCode: state.caseCode,
        condition: "shoulder",
        conditionCode: "FROZEN_SHOULDER",
        stageId: "low",
        stageLabel: "低敏感度（全面解鎖）",
        stageSensitivity: "low_sensitivity",
        vasScore: 3.2,
        vasSeverity: "輕度疼痛（1～3 分）",
        items: [
          { exerciseId: "shoulder_wall_er", exerciseName: "手貼牆肩外轉伸展", romType: "PROM / AAROM", targetSets: 3, setsCompleted: 3, sensation: "微緊繃", vasScore: 3.4, vasSeverity: "輕度疼痛（1～3 分）" },
          { exerciseId: "shoulder_scap_retract", exerciseName: "趴姿肩胛後縮穩定控制", romType: "AROM", targetSets: 3, setsCompleted: 3, sensation: "順暢", vasScore: 1.8, vasSeverity: "輕度疼痛（1～3 分）" }
        ],
        clinicalAlerts: [{ level: "yellow", code: "two_hour_pain_rule_exceeded", text: "黃燈：訓練後疼痛逾 2 小時／夜間痛加劇（建議降階減量或冰敷）" }]
      });
    } else {
      state.records.unshift({
        id: `demo_tkr_${Date.now()}`,
        date: today,
        savedAt: new Date().toISOString(),
        caseCode: state.caseCode,
        condition: "tkr",
        conditionCode: "TKR",
        stageId: "week_2_6",
        stageLabel: "術後第 2～6 週（WBAT）",
        stageSensitivity: "week_2_6_WBAT",
        vasScore: 4.5,
        vasSeverity: "中度疼痛（4～6 分）",
        items: [
          { exerciseId: "tkr_heel_prop", exerciseName: "足跟／腳踝墊高被動伸直", romType: "PROM", targetSets: 5, setsCompleted: 5, sensation: "順暢", vasScore: 2.1, vasSeverity: "輕度疼痛（1～3 分）" },
          { exerciseId: "tkr_heel_slide", exerciseName: "躺姿足跟滑行屈伸", romType: "PROM / AROM", targetSets: 3, setsCompleted: 3, sensation: "微緊繃", vasScore: 4.5, vasSeverity: "中度疼痛（4～6 分）" },
          { exerciseId: "tkr_slr", exerciseName: "直膝抬腿（SLR）", romType: "AROM", targetSets: 3, setsCompleted: 3, sensation: "微緊繃", vasScore: 3.2, vasSeverity: "輕度疼痛（1～3 分）" }
        ],
        clinicalAlerts: [{ level: "yellow", code: "extensor_lag_warning", text: "黃燈：疑似伸直遲滯（Extensor lag），建議加強股四頭肌等長收縮" }]
      });
    }
    saveRecords();
    renderExportTab();
    showToast("已載入一筆去識別化範例紀錄（僅暫存於本機）。");
  }

  /* ==================== 頁籤四：完整臨床實證與醫院資料來源 ==================== */
  function renderSourcesTab() {
    const container = document.getElementById("sources-container");
    if (!container) return;

    const allExs = window.ORTHO_DATA.exercises;
    const shoulderExs = allExs.filter((x) => x.condition === "shoulder");
    const tkrExs = allExs.filter((x) => x.condition === "tkr");

    const buildVideoListHtml = (list) =>
      list
        .map((ex) => {
          const linksHtml = ex.videos
            .map(
              (v) => `
              <a href="${escapeHtml(v.watchUrl)}" target="_blank" rel="noopener noreferrer" class="source-link-pill">
                <span>🎬 ${escapeHtml(v.source)}</span>
                <span style="color:var(--text-muted);font-weight:600;">（${escapeHtml(v.chapterBadge)}）</span>
                <span>↗</span>
              </a>
            `
            )
            .join("");

          return `
            <div class="source-video-item">
              <div class="source-video-head">
                <span class="source-video-title">${escapeHtml(ex.name)}</span>
                <span class="badge ${ex.badgeClass}">${escapeHtml(ex.romType)}</span>
              </div>
              <div class="source-video-params">
                <div><strong>採用醫學中心秒數標準：</strong>${escapeHtml(ex.medicalCenterName || "中國醫藥大學附設醫院（醫學中心）")} — ${escapeHtml(ex.holdDisplay)}（${escapeHtml(ex.freqDisplay)}）</div>
                <div><strong>休息提醒：</strong>${escapeHtml(ex.setRestLabel)}</div>
              </div>
              <div class="source-video-links">${linksHtml}</div>
            </div>
          `;
        })
        .join("");

    container.innerHTML = `
      <div class="card sources-hero">
        <h2 class="section-title">📚 全部臨床實證指引與台灣醫院資料來源</h2>
        <p class="section-desc" style="margin-bottom:0;">
          為了讓患者端畫面清爽易讀，所有國際物理治療臨床指引、台灣各醫院復健科真人示範影片出處、以及動作停留秒數與換氣緩衝的參考依據，均完整彙整於本專區，供患者家屬、臨床人員與教學查核使用。
        </p>
      </div>

      <div class="card">
        <h2 class="section-title">一、國際骨科物理治療臨床實證指引</h2>
        <div class="sources-guideline-grid">
          <div class="source-guideline-card">
            <span class="badge badge-teal" style="align-self:flex-start;">五十肩分期與敏感度基準</span>
            <h3>JOSPT 沾黏性關節囊炎臨床指引</h3>
            <p>
              依據 Journal of Orthopaedic &amp; Sports Physical Therapy（JOSPT）沾黏性關節囊炎（Adhesive Capsulitis）臨床實踐指引，採三級組織<strong>敏感度</strong>（高／中／低敏感度）決定動作開放與鎖定順序，並以日常自理功能角度（前屈 118°～120°、外展 112°～130°）與 2 小時痠痛法則作為負荷調控依據。
            </p>
          </div>
          <div class="source-guideline-card">
            <span class="badge badge-prom" style="align-self:flex-start;">人工膝關節置換分期基準</span>
            <h3>APTA 全人工膝關節置換（TKR）臨床指引</h3>
            <p>
              依據美國物理治療學會（APTA）TKR 臨床實踐指引，依術後週數（第 0～2 週、第 2～6 週、第 6～12 週）與承重醫囑分期推進；強調 0° 完全伸直防<strong>屈曲攣縮</strong>、股四頭肌活化防<strong>伸直遲滯（Extensor lag）</strong>，以及深層靜脈栓塞與感染紅燈警訊檢核。
            </p>
          </div>
          <div class="source-guideline-card">
            <span class="badge badge-arom" style="align-self:flex-start;">居家運動漸進原則</span>
            <h3>AAOS OrthoInfo 膝關節置換居家運動指南</h3>
            <p>
              參考美國骨科醫學會（AAOS OrthoInfo）全膝置換術後居家運動衛教基準，以「可忍受之微緊繃感、不施加強壓」為居家伸展與屈曲安全原則。
            </p>
          </div>
          <div class="source-guideline-card">
            <span class="badge badge-mixed" style="align-self:flex-start;">關節標準角度與雙圖參考教科書</span>
            <h3>Magee 骨科物理治療評估（第七版）</h3>
            <p>
              依據 David J. Magee &amp; Robert C. Manske 著（合記圖書出版社發行）之標準關節活動角度與圖示：<strong>第 5 章肩關節（p. 300、p. 302 圖 5.33）</strong>前屈曲 160°～180°、伸直 50°～60°、外展 170°～180°、外轉 80°～90°、內轉 60°～100°；<strong>第 12 章膝關節（p. 888–889 圖 12.30）</strong>伸直 0°（過伸 0°～15°）、彎曲 0°～135° 及日常功能需求（爬樓梯 80°、坐椅 90°、綁鞋帶穿襪 117°）；<strong>第 13 章踝關節（p. 1019–1021 圖 13.52）</strong>非承重主動蹠屈 50°、背屈 20°。
            </p>
          </div>
        </div>
      </div>

      <div class="card">
        <h2 class="section-title">二、台灣醫院與物理治療團隊真人示範影片出處（全 12 項完整對照）</h2>
        <p class="section-desc">以下影片均採 YouTube 官方嵌入與原始連結導覽，所有版權歸原製作醫院與醫療團隊所有。</p>

        <h3 class="source-group-heading">五十肩（沾黏性關節囊炎）動作來源（共 ${shoulderExs.length} 項）</h3>
        <div class="source-video-list">${buildVideoListHtml(shoulderExs)}</div>

        <h3 class="source-group-heading">全人工膝關節置換（TKR）動作來源（共 ${tkrExs.length} 項）</h3>
        <div class="source-video-list">${buildVideoListHtml(tkrExs)}</div>
      </div>

      <div class="card">
        <h2 class="section-title">三、時間軸參數設定說明與臨床使用聲明</h2>
        <div class="source-notes-grid">
          <div class="source-note-box">
            <h3>⏱️ 單一醫學中心秒數選用與靜態示意圖原則</h3>
            <ul>
              <li><strong>單一醫學中心秒數標準：</strong>為避免多種停留秒數造成患者混淆，全站統一採<strong>中國醫藥大學附設醫院（醫學中心）</strong>衛教秒數（五十肩爬牆 30 秒、外轉與毛巾操 20 秒、肩胛控制 5 秒；TKR 股四頭肌 10 秒、足跟滑行與坐姿屈伸 20 秒、直膝抬腿 5 秒、腳踝幫浦連續來回不停留）；足跟墊高被動伸直採<strong>中山醫學大學附設醫院（醫學中心）</strong> 60 秒標準。</li>
              <li><strong>靜態示意圖與旁側注意事項：</strong>所有動作採靜態解剖示意圖（呈現起始淡灰殘影與目標實色姿勢），並於圖旁固定並列秒數、姿勢要領與安全禁忌提醒。</li>
              <li><strong>角度顯示原則：</strong>畫面中之相對角度皆標註為「當期參考角度範圍」，非硬性及格標準，請以微緊繃、無刺痛之可忍受範圍為準。</li>
              <li><strong>VAS 視覺類比疼痛量表基準：</strong>依台灣各大醫院（臺北榮總、中國附醫、馬偕醫院及衛福部）疼痛評估衛教通則，採 0～10 分分級（0 無痛、1～3 輕度、4～6 中度、7～10 重度）；點選時採無等分純淨直線防數字錨定偏誤，回傳後展開 10 等分刻度尺與分數。</li>
            </ul>
          </div>
          <div class="source-note-box">
            <h3>🛡️ 隱私防護、用語規範與免責聲明</h3>
            <ul>
              <li><strong>零真實個資純前端架構：</strong>本工具採無後端資料庫設計，所有追蹤紀錄僅暫存於本機瀏覽器，絕不連線至任何醫院資訊系統（HIS）或外部伺服器。</li>
              <li><strong>台灣物理治療專業用語：</strong>全站統一採用「敏感度」、「牽拉／伸展」、「關節囊受限模式」、「伸直遲滯（Extensor lag）」、「屈曲攣縮」、「旋轉肌袖」、「膿液」等台灣臨床標準術語。</li>
              <li><strong>醫療免責聲明：</strong>本系統內容僅供居家衛教與非商業教學輔助，無法取代醫師與物理治療師之現場評估；若出現紅燈警訊或劇烈不適，請立即停止運動並儘速就醫。</li>
            </ul>
          </div>
        </div>
      </div>
    `;
  }

  /* ==================== 頁籤切換與初始化 ==================== */
  function switchTab(tabName) {
    state.activeTab = tabName;
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      const isAct = btn.dataset.tab === tabName;
      btn.classList.toggle("active", isAct);
      btn.setAttribute("aria-selected", String(isAct));
    });
    document.querySelectorAll(".tab-panel").forEach((panel) => {
      panel.classList.toggle("active", panel.id === `panel-${tabName}`);
    });
    renderTabBarMeta();
    if (tabName === "export") renderExportTab();
    if (tabName === "sources") renderSourcesTab();
  }

  function renderAll() {
    renderSyncControls();
    renderGuideTab();
    renderDiaryTab();
    renderExportTab();
    renderSourcesTab();
  }

  function init() {
    loadRecords();
    renderAll();

    document.getElementById("btn-preset-shoulder").addEventListener("click", () => {
      state.condition = "shoulder";
      state.caseCode = window.ORTHO_DATA.presets.shoulder.defaultCaseCode;
      state.selectedExerciseId = null;
      state.cardVideoPlaying = {};
      document.getElementById("privacy-guard-msg").classList.add("hidden");
      document.getElementById("global-red-alert").classList.add("hidden");
      renderAll();
    });

    document.getElementById("btn-preset-tkr").addEventListener("click", () => {
      state.condition = "tkr";
      state.caseCode = window.ORTHO_DATA.presets.tkr.defaultCaseCode;
      state.selectedExerciseId = null;
      state.cardVideoPlaying = {};
      document.getElementById("privacy-guard-msg").classList.add("hidden");
      renderAll();
    });

    const caseCodeInput = document.getElementById("input-case-code");
    caseCodeInput.addEventListener("change", () => {
      const check = validateCaseCodePrivacy(caseCodeInput.value);
      if (!check.valid) {
        state.caseCode = check.resetTo;
        caseCodeInput.value = check.resetTo;
      } else {
        state.caseCode = check.value;
      }
      updateDiaryHeaderDesc();
      renderTabBarMeta();
      renderExportTab();
    });

    document.getElementById("btn-clear-storage").addEventListener("click", () => {
      localStorage.removeItem(STORAGE_KEY);
      state.records = [];
      document.getElementById("global-red-alert").classList.add("hidden");
      renderExportTab();
      showToast("🗑️ 已徹底清空本機瀏覽器所有測試復健紀錄。");
    });

    document.getElementById("btn-dismiss-red-alert").addEventListener("click", () => {
      document.getElementById("global-red-alert").classList.add("hidden");
    });

    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => switchTab(btn.dataset.tab));
    });

    const footerSourcesBtn = document.getElementById("btn-footer-sources");
    if (footerSourcesBtn) {
      footerSourcesBtn.addEventListener("click", () => {
        switchTab("sources");
        document.getElementById("panel-sources").scrollIntoView({ behavior: "smooth", block: "start" });
      });
    }

    document.getElementById("exercise-cards-grid").addEventListener("click", handleGuideClick);

    const diaryForm = document.getElementById("rehab-diary-form");
    diaryForm.addEventListener("click", handleDiaryInteraction);
    diaryForm.addEventListener("input", handleDiaryInput);
    diaryForm.addEventListener("change", handleDiaryChange);
    diaryForm.addEventListener("submit", handleDiarySubmit);

    // VAS 視覺類比疼痛量表互動事件（每項 AROM／PROM 獨立點擊進入無等分直線 → 回傳顯示等分線與疼痛指數）
    const vasModal = document.getElementById("vas-modal");
    const closeVasModal = () => vasModal.classList.add("hidden");
    document.getElementById("btn-close-vas-modal").addEventListener("click", closeVasModal);
    document.getElementById("btn-cancel-vas").addEventListener("click", closeVasModal);
    vasModal.addEventListener("click", (ev) => {
      if (ev.target === vasModal) closeVasModal();
    });

    const vasHitArea = document.getElementById("vas-blank-hit-area");
    let isVasDragging = false;
    vasHitArea.addEventListener("pointerdown", (ev) => {
      isVasDragging = true;
      if (vasHitArea.setPointerCapture) vasHitArea.setPointerCapture(ev.pointerId);
      updateVasBlankSelection(ev.clientX);
    });
    vasHitArea.addEventListener("pointermove", (ev) => {
      if (!isVasDragging) return;
      updateVasBlankSelection(ev.clientX);
    });
    vasHitArea.addEventListener("pointerup", () => {
      isVasDragging = false;
    });
    vasHitArea.addEventListener("keydown", (ev) => {
      const step = 0.05;
      const cur = state.tempVasRatio === null ? 0.5 : state.tempVasRatio;
      if (ev.key === "ArrowLeft" || ev.key === "ArrowDown") {
        ev.preventDefault();
        const rect = vasHitArea.getBoundingClientRect();
        updateVasBlankSelection(rect.left + Math.max(0, cur - step) * rect.width);
      } else if (ev.key === "ArrowRight" || ev.key === "ArrowUp") {
        ev.preventDefault();
        const rect = vasHitArea.getBoundingClientRect();
        updateVasBlankSelection(rect.left + Math.min(1, cur + step) * rect.width);
      }
    });

    document.getElementById("btn-confirm-vas").addEventListener("click", () => {
      if (state.tempVasRatio === null || !state.activeVasExId) return;
      const exId = state.activeVasExId;
      state.diaryVasMap[exId] = state.tempVasRatio;
      closeVasModal();
      updateDiaryRowState(exId);
      const exObj = window.ORTHO_DATA.exercises.find((x) => x.id === exId);
      const meta = getVasMetaFromRatio(state.diaryVasMap[exId]);
      showToast(`📏 已回傳【${exObj ? exObj.name : ""}】VAS 疼痛指數：${meta.scoreText} / 10 分（${meta.level}）`);
    });

    document.getElementById("btn-seed-demo").addEventListener("click", seedDemoRecords);
    document.getElementById("btn-print-summary").addEventListener("click", () => window.print());
    document.getElementById("btn-export-csv").addEventListener("click", exportCsvWithBom);

    const copyJson = () => {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(rawJsonString).then(() => {
          document.getElementById("copy-json-status").textContent = "✓ 已複製到剪貼簿";
          showToast("📋 已複製去識別化 JSON 封包！");
          setTimeout(() => (document.getElementById("copy-json-status").textContent = ""), 2500);
        });
      }
    };
    document.getElementById("btn-copy-json").addEventListener("click", copyJson);
    document.getElementById("btn-modal-copy-json").addEventListener("click", copyJson);

    const modal = document.getElementById("json-modal");
    const closeModal = () => modal.classList.add("hidden");
    document.getElementById("btn-open-json-modal").addEventListener("click", () => modal.classList.remove("hidden"));
    document.getElementById("btn-close-json-modal").addEventListener("click", closeModal);
    document.getElementById("btn-modal-close-footer").addEventListener("click", closeModal);
    modal.addEventListener("click", (e) => {
      if (e.target === modal) closeModal();
    });
  }

  document.addEventListener("DOMContentLoaded", init);
})();
