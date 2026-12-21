/**
 * OrthoROM Diary EBM — 多關節擬真骨架與雙引擎運動學（FK ＋ 2-Link IK）渲染模組
 * 1. 嚴格三層景深分層：背景環境 → 遠側健側肢體 (#cbd5e1) → 軀幹與頭部 (#475569) → 近側患側肢體 (PROM 藍 / AROM 綠＋微陰影)
 * 2. 全面使用 drawTaperedLimb(p1, p2, r1, r2) 解剖錐度圓角膠囊 <path>＋圓形關節帽（無火柴人 <line>）
 * 3. 鎖定真實比例：大腿 L1=78, 小腿 L2=72；上臂 L1=56, 前臂 L2=48；軀幹長度=92
 */
(function () {
  "use strict";

  const PROPORTIONS = {
    THIGH: 78,
    SHIN: 72,
    UARM: 56,
    FARM: 48,
    TORSO: 92
  };

  /**
   * 精確外公切圓解剖錐度膠囊肢段（起點寬 r1、終點窄 r2）
   */
  function drawTaperedLimb(p1, p2, r1, r2) {
    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    const d = Math.hypot(dx, dy);
    if (d < 0.05) return "";
    const base = Math.atan2(dy, dx);
    const ratio = Math.max(-0.98, Math.min(0.98, (r1 - r2) / d));
    const beta = Math.acos(ratio);
    const a1 = base + beta;
    const a2 = base - beta;
    const p1L = { x: p1.x + r1 * Math.cos(a1), y: p1.y + r1 * Math.sin(a1) };
    const p1R = { x: p1.x + r1 * Math.cos(a2), y: p1.y + r1 * Math.sin(a2) };
    const p2L = { x: p2.x + r2 * Math.cos(a1), y: p2.y + r2 * Math.sin(a1) };
    const p2R = { x: p2.x + r2 * Math.cos(a2), y: p2.y + r2 * Math.sin(a2) };
    const large2 = r1 < r2 ? 1 : 0;
    const large1 = r1 > r2 ? 1 : 0;
    return `M${p1L.x.toFixed(1)} ${p1L.y.toFixed(1)} L${p2L.x.toFixed(1)} ${p2L.y.toFixed(1)} A${r2} ${r2} 0 ${large2} 0 ${p2R.x.toFixed(1)} ${p2R.y.toFixed(1)} L${p1R.x.toFixed(1)} ${p1R.y.toFixed(1)} A${r1} ${r1} 0 ${large1} 0 ${p1L.x.toFixed(1)} ${p1L.y.toFixed(1)} Z`;
  }

  /**
   * 精準 2-Link IK 逆向運動學解算函式
   */
  function solveTwoLinkIK(root, target, L1, L2, bendDir = -1) {
    const dx = target.x - root.x;
    const dy = target.y - root.y;
    const rawDist = Math.hypot(dx, dy);
    const dist = Math.min(Math.max(rawDist, Math.abs(L1 - L2) + 0.01), L1 + L2 - 0.01);
    const baseAngle = Math.atan2(dy, dx);
    const cosAngle = Math.min(1, Math.max(-1, (L1 * L1 + dist * dist - L2 * L2) / (2 * L1 * dist)));
    const theta1 = baseAngle + bendDir * Math.acos(cosAngle);
    return {
      mid: { x: root.x + L1 * Math.cos(theta1), y: root.y + L1 * Math.sin(theta1) },
      end: { x: root.x + (dx / (rawDist || 1)) * dist, y: root.y + (dy / (rawDist || 1)) * dist }
    };
  }

  function svgDefs(uid) {
    return `
      <defs>
        <filter id="sh-${uid}" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="2.5" stdDeviation="2.2" flood-color="#0f172a" flood-opacity="0.18"/>
        </filter>
        <linearGradient id="prom-${uid}" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#3B82F6"/>
          <stop offset="100%" stop-color="#1D4ED8"/>
        </linearGradient>
        <linearGradient id="arom-${uid}" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#22C55E"/>
          <stop offset="100%" stop-color="#15803D"/>
        </linearGradient>
      </defs>
    `;
  }

  function q(root, sel) {
    return root ? root.querySelector(sel) : null;
  }

  function setD(root, sel, d) {
    const el = q(root, sel);
    if (el) el.setAttribute("d", d);
  }

  function setPos(root, sel, x, y) {
    const el = q(root, sel);
    if (!el) return;
    if (x !== null && x !== undefined) el.setAttribute("cx", x.toFixed(1));
    if (y !== null && y !== undefined) el.setAttribute("cy", y.toFixed(1));
  }

  /* ==================== 各動作骨架 SVG 模板（12 項） ==================== */
  function buildMarkup(key, uid, opts) {
    const defs = svgDefs(uid);
    const promFill = `url(#prom-${uid})`;
    const aromFill = `url(#arom-${uid})`;
    const shFilter = `url(#sh-${uid})`;

    switch (key) {
      /* 1. 五十肩：鐘擺運動 (PROM) */
      case "shoulder_pendulum":
        return `
          <svg viewBox="0 0 380 205" class="rig-svg" role="img" aria-label="鐘擺運動多關節骨架示範">
            ${defs}
            <!-- 背景環境：穩固桌面＋3D 橢圓軌跡 -->
            <rect x="232" y="96" width="124" height="10" rx="3" fill="#CBD5E1" stroke="#94A3B8" stroke-width="1.4"/>
            <rect x="246" y="106" width="8" height="84" fill="#94A3B8"/>
            <rect x="334" y="106" width="8" height="84" fill="#94A3B8"/>
            <ellipse cx="192" cy="172" rx="44" ry="13" fill="rgba(37,99,235,0.08)" stroke="#2563EB" stroke-width="1.8" stroke-dasharray="5 4"/>
            <!-- 15% 殘影 -->
            <path class="g-p1" fill="#2563EB" opacity="0.15"/>
            <!-- 遠側健側肢體 (#cbd5e1)：遠側支撐腿與撐桌健手 -->
            <g class="rig-far">
              <path class="far-leg" fill="#CBD5E1"/>
              <path class="far-arm1" fill="#CBD5E1"/>
              <path class="far-arm2" fill="#CBD5E1"/>
            </g>
            <!-- 軀幹與頭部 (#475569)：前傾 60°–90°（軀幹長度 92） -->
            <g class="rig-torso">
              <path class="near-leg" fill="#64748B"/>
              <path class="torso-body" fill="#475569"/>
              <circle class="head-cap" cx="222" cy="56" r="14" fill="#475569"/>
              <!-- PROM 藍色軀幹重心擺動箭頭 -->
              <path d="M120 42 L152 42" stroke="#2563EB" stroke-width="2.6" stroke-linecap="round"/>
              <polygon points="113,42 123,37 123,47" fill="#2563EB"/>
              <polygon points="159,42 149,37 149,47" fill="#2563EB"/>
              <text x="136" y="32" text-anchor="middle" font-size="10" font-weight="800" fill="#1D4ED8">軀幹墊步帶動 (PROM)</text>
            </g>
            <!-- 近側患側垂墜手臂（PROM 藍色錐度＋微陰影） -->
            <g filter="${shFilter}">
              <path class="near-uarm" fill="${promFill}"/>
              <path class="near-farm" fill="${promFill}"/>
              <circle class="cap-sh" r="9.5" fill="#2563EB"/>
              <circle class="cap-el" r="7.2" fill="#1D4ED8"/>
              <circle class="cap-wr" r="5.5" fill="#1E40AF"/>
              <circle class="piv-sh" r="2.8" fill="#FFFFFF"/>
              <circle class="piv-el" r="2.5" fill="#FFFFFF"/>
              <circle class="piv-wr" r="2.2" fill="#FFFFFF"/>
            </g>
            <text x="18" y="18" font-size="10.5" font-weight="800" fill="#1E40AF">前彎 60°–90°・患手完全垂墜不用力</text>
            <text x="242" y="188" font-size="10" font-weight="800" fill="#1D4ED8">3D 橢圓軌跡（可握輕量水瓶）</text>
          </svg>
        `;

      /* 2. 五十肩：手貼牆肩外轉伸展 (PROM / AAROM) */
      case "shoulder_wall_er":
        return `
          <svg viewBox="0 0 380 205" class="rig-svg" role="img" aria-label="手貼牆肩外轉伸展俯視多關節骨架示範">
            ${defs}
            <!-- 背景環境（俯視角牆面／門框＋角度扇形） -->
            <rect x="280" y="20" width="22" height="164" rx="3" fill="#E2E8F0" stroke="#94A3B8" stroke-width="1.5"/>
            <line x1="280" y1="20" x2="280" y2="184" stroke="#475569" stroke-width="2.4"/>
            <text x="332" y="106" text-anchor="middle" font-size="10.5" font-weight="800" fill="#475569">門框／牆面</text>
            <!-- 15% 起終點殘影 -->
            <path class="g-s" fill="#334155" opacity="0.15"/>
            <path class="g-e" fill="#2563EB" opacity="0.15"/>
            <path class="er-fan" fill="rgba(37,99,235,0.18)"/>
            <path class="er-arc" fill="none" stroke="#2563EB" stroke-width="2.6" stroke-linecap="round"/>
            <path class="er-pulse" fill="none" stroke="rgba(37,99,235,0.45)" stroke-width="2.2" stroke-dasharray="5 4" opacity="0"/>
            <!-- 遠側健側手臂 (#cbd5e1) -->
            <path class="far-arm" fill="#CBD5E1"/>
            <!-- 軀幹與頭部俯視 (#475569，隨轉身緩慢旋轉) -->
            <g class="er-torso">
              <ellipse cx="144" cy="112" rx="46" ry="22" fill="#475569"/>
              <circle cx="144" cy="112" r="15" fill="#334155" stroke="#64748B" stroke-width="1.5"/>
              <!-- 貼身夾毛巾示意 -->
              <rect x="184" y="106" width="12" height="20" rx="5" fill="#99F6E4" stroke="#0F766E" stroke-width="1.4"/>
            </g>
            <!-- 近側患側手臂（PROM 藍色錐度，肘彎 90° 手掌貼牆） -->
            <g filter="${shFilter}">
              <path class="near-uarm" fill="${promFill}"/>
              <path class="near-farm" fill="${promFill}"/>
              <circle class="cap-sh" r="9.5" fill="#2563EB"/>
              <circle class="cap-el" r="7.5" fill="#1D4ED8"/>
              <circle class="cap-wr" r="5.5" fill="#1E40AF"/>
              <circle class="piv-sh" r="2.8" fill="#FFFFFF"/>
              <circle class="piv-el" r="2.6" fill="#FFFFFF"/>
              <circle class="piv-wr" r="2.2" fill="#FFFFFF"/>
            </g>
            <line x1="186" y1="62" x2="186" y2="168" stroke="#DC2626" stroke-width="1.8" stroke-dasharray="5 4"/>
            <rect x="14" y="12" width="198" height="24" rx="12" fill="#DC2626"/>
            <text x="113" y="28" text-anchor="middle" font-size="10.5" font-weight="800" fill="#FFFFFF">⚠ 肘固定 90° 貼身・不聳肩</text>
            <text x="18" y="192" font-size="10.5" font-weight="800" fill="#1D4ED8">對側腳跨前緩慢轉身至緊繃點（不強求固定度數）</text>
          </svg>
        `;

      /* 3. 五十肩：正面與側面手指爬牆 (AAROM / AROM) */
      case "shoulder_wall_climb":
        return `
          <svg viewBox="0 0 380 205" class="rig-svg" role="img" aria-label="正面與側面手指爬牆多關節骨架示範">
            ${defs}
            <!-- 背景環境：右側垂直牆面＋爬升軌跡 -->
            <rect x="284" y="8" width="24" height="186" fill="#E2E8F0" stroke="#94A3B8" stroke-width="1.5"/>
            <line x1="284" y1="8" x2="284" y2="194" stroke="#475569" stroke-width="2.4"/>
            <line x1="278" y1="158" x2="278" y2="30" stroke="#16A34A" stroke-width="1.8" stroke-dasharray="4 4"/>
            <circle cx="278" cy="156" r="2.6" fill="#94A3B8"/><circle cx="278" cy="124" r="2.6" fill="#94A3B8"/>
            <circle cx="278" cy="92" r="2.6" fill="#86EFAC"/><circle cx="278" cy="60" r="2.6" fill="#4ADE80"/>
            <circle cx="278" cy="30" r="3.4" fill="#16A34A"/>
            <!-- 15% 殘影 -->
            <g opacity="0.15">
              <path class="g-s1" fill="#334155"/><path class="g-s2" fill="#334155"/>
              <path class="g-e1" fill="#16A34A"/><path class="g-e2" fill="#16A34A"/>
            </g>
            <!-- 遠側健側肢體 (#cbd5e1) -->
            <g class="wc-far">
              <path class="far-arm1" fill="#CBD5E1"/><path class="far-arm2" fill="#CBD5E1"/>
              <path class="far-leg" fill="#CBD5E1"/>
            </g>
            <!-- 軀幹與頭部 (#475569，軀幹長度=92) -->
            <g class="wc-body">
              <path class="stand-leg" fill="#64748B"/>
              <path d="M180 86 Q196 80 210 88 L208 178 Q196 184 182 178 Z" fill="#475569"/>
              <rect x="190" y="70" width="12" height="14" rx="4" fill="#475569"/>
              <circle cx="197" cy="58" r="14" fill="#475569"/>
            </g>
            <path class="wc-fan" fill="rgba(22,163,74,0.16)"/>
            <path class="wc-arc" fill="none" stroke="#16A34A" stroke-width="2.5"/>
            <path class="wc-pulse" fill="none" stroke="rgba(22,163,74,0.45)" stroke-width="2.2" stroke-dasharray="5 4" opacity="0"/>
            <!-- 近側患側手臂（AROM 綠色錐度＋2-Link IK 貼牆） -->
            <g filter="${shFilter}">
              <path class="near-uarm" fill="${aromFill}"/>
              <path class="near-farm" fill="${aromFill}"/>
              <circle class="cap-sh" r="9.5" fill="#16A34A"/>
              <circle class="cap-el" r="7.2" fill="#15803D"/>
              <circle class="cap-wr" r="5.2" fill="#15803D"/>
              <path class="near-hand" fill="#166534"/>
              <circle class="piv-sh" r="2.8" fill="#FFFFFF"/>
              <circle class="piv-el" r="2.5" fill="#FFFFFF"/>
              <circle class="piv-wr" r="2.2" fill="#FFFFFF"/>
            </g>
            <!-- 水平防聳肩紅線 -->
            <line x1="16" y1="82" x2="282" y2="82" stroke="#DC2626" stroke-width="2.2" stroke-dasharray="7 5"/>
            <rect x="16" y="52" width="144" height="24" rx="12" fill="#DC2626"/>
            <text x="88" y="68" text-anchor="middle" font-size="10.5" font-weight="800" fill="#FFFFFF">⚠ 水平防聳肩紅線</text>
            <text x="88" y="98" text-anchor="middle" font-size="10" font-weight="700" fill="#B91C1C">離牆 30cm・緊繃即停深呼吸</text>
          </svg>
        `;

      /* 4. 五十肩：背後毛巾操內轉牽拉 (AAROM) */
      case "shoulder_towel_ir":
        return `
          <svg viewBox="0 0 380 205" class="rig-svg" role="img" aria-label="背後毛巾操內轉牽拉多關節骨架示範">
            ${defs}
            <!-- 背景垂直直立參考線（防駝背後仰） -->
            <line x1="186" y1="18" x2="186" y2="192" stroke="#CBD5E1" stroke-width="1.8" stroke-dasharray="5 5"/>
            <!-- 遠側健側上方拉提手 (#cbd5e1＋藍色外力毛巾) -->
            <path class="towel-band" fill="#99F6E4" stroke="#0F766E" stroke-width="1.8"/>
            <!-- 軀幹與頭部背面 (#475569，軀幹=92) -->
            <circle cx="186" cy="42" r="15" fill="#475569"/>
            <path d="M142 74 Q186 64 230 74 L222 168 Q186 174 150 168 Z" fill="#475569"/>
            <!-- 15% 殘影 -->
            <path class="g-s1" fill="#334155" opacity="0.15"/><path class="g-s2" fill="#334155" opacity="0.15"/>
            <!-- 上方健側拉提手（PROM 藍色外力高亮） -->
            <g filter="${shFilter}">
              <path class="top-uarm" fill="#60A5FA"/><path class="top-farm" fill="#3B82F6"/>
              <circle class="cap-tsh" r="8.5" fill="#3B82F6"/><circle class="cap-tel" r="6.8" fill="#2563EB"/>
            </g>
            <!-- 下方患側內轉手臂（PROM/AAROM 藍綠錐度＋2-Link IK 沿脊椎上滑） -->
            <g filter="${shFilter}">
              <path class="near-uarm" fill="${promFill}"/><path class="near-farm" fill="${promFill}"/>
              <circle class="cap-sh" r="9.2" fill="#2563EB"/><circle class="cap-el" r="7" fill="#1D4ED8"/><circle class="cap-wr" r="5.2" fill="#1E40AF"/>
              <circle class="piv-sh" r="2.6" fill="#FFFFFF"/><circle class="piv-el" r="2.4" fill="#FFFFFF"/><circle class="piv-wr" r="2.2" fill="#FFFFFF"/>
            </g>
            <!-- 藍色向上拉提箭頭 -->
            <line x1="280" y1="138" x2="280" y2="66" stroke="#2563EB" stroke-width="3.2"/>
            <polygon points="280,54 273,68 287,68" fill="#2563EB"/>
            <text x="280" y="158" text-anchor="middle" font-size="10.5" font-weight="800" fill="#1D4ED8">健手向上輕提 (PROM)</text>
            <rect x="14" y="14" width="124" height="24" rx="12" fill="#DC2626"/>
            <text x="76" y="30" text-anchor="middle" font-size="10" font-weight="800" fill="#FFFFFF">⚠ 不可駝背或後仰</text>
          </svg>
        `;

      /* 5. 五十肩：趴姿肩胛後縮穩定控制（長安 3-8） */
      case "shoulder_scap_retract":
        return `
          <svg viewBox="0 0 380 205" class="rig-svg" role="img" aria-label="趴姿肩胛後縮多關節骨架示範">
            ${defs}
            <!-- 背景趴臥軟墊與額頭毛巾 -->
            <rect x="24" y="12" width="332" height="180" rx="12" fill="#E2E8F0" stroke="#CBD5E1"/>
            <rect x="156" y="20" width="68" height="20" rx="6" fill="#FFFFFF" stroke="#0F766E" stroke-width="1.6"/>
            <text x="190" y="34" text-anchor="middle" font-size="10" font-weight="800" fill="#0F766E">額頭墊毛巾</text>
            <!-- 軀幹與頭部俯視 (#475569，軀幹=92) -->
            <circle cx="190" cy="48" r="15" fill="#475569"/>
            <path d="M148 72 Q190 64 232 72 L224 166 Q190 172 156 166 Z" fill="#475569"/>
            <!-- 雙側肩胛主動發力綠光 -->
            <ellipse class="scap-glow-l" cx="170" cy="102" rx="16" ry="22" fill="rgba(34,197,94,0.48)" opacity="0.25"/>
            <ellipse class="scap-glow-r" cx="210" cy="102" rx="16" ry="22" fill="rgba(34,197,94,0.48)" opacity="0.25"/>
            <!-- 雙側外展 90° 錐度手臂 (AROM 綠＋微陰影) -->
            <g class="ret-arms" filter="${shFilter}">
              <path class="luarm" fill="${aromFill}"/><path class="lfarm" fill="${aromFill}"/>
              <path class="ruarm" fill="${aromFill}"/><path class="rfarm" fill="${aromFill}"/>
              <circle class="cap-lsh" r="9" fill="#16A34A"/><circle class="cap-lel" r="7" fill="#15803D"/>
              <circle class="cap-rsh" r="9" fill="#16A34A"/><circle class="cap-rel" r="7" fill="#15803D"/>
              <circle class="piv-lsh" r="2.6" fill="#FFFFFF"/><circle class="piv-rsh" r="2.6" fill="#FFFFFF"/>
            </g>
            <!-- 向脊椎中央內收綠色箭頭 -->
            <line x1="136" y1="102" x2="168" y2="102" stroke="#16A34A" stroke-width="3.2"/>
            <polygon points="175,102 165,97 165,107" fill="#16A34A"/>
            <line x1="244" y1="102" x2="212" y2="102" stroke="#16A34A" stroke-width="3.2"/>
            <polygon points="205,102 215,97 215,107" fill="#16A34A"/>
            <text x="190" y="184" text-anchor="middle" font-size="10.5" font-weight="800" fill="#15803D">雙肩外展 90° 朝天花板夾緊・不可瞬間抬放</text>
          </svg>
        `;

      /* 6. 五十肩：坐姿肩胛下壓撐起控制（長安 3-9） */
      case "shoulder_scap_depress":
        return `
          <svg viewBox="0 0 380 205" class="rig-svg" role="img" aria-label="坐姿肩胛下壓撐起多關節骨架示範">
            ${defs}
            <!-- 背景椅面與兩側等高硬物 -->
            <rect x="74" y="150" width="232" height="14" rx="4" fill="#94A3B8"/>
            <rect x="86" y="128" width="44" height="22" rx="4" fill="#CBD5E1" stroke="#64748B" stroke-width="1.5"/>
            <rect x="250" y="128" width="44" height="22" rx="4" fill="#CBD5E1" stroke="#64748B" stroke-width="1.5"/>
            <!-- 水平防聳肩紅線 -->
            <line x1="70" y1="68" x2="310" y2="68" stroke="#DC2626" stroke-width="1.8" stroke-dasharray="6 4"/>
            <!-- 軀幹與頭部 (#475569，隨下壓撐起微上移) -->
            <g class="dep-torso">
              <path d="M148 76 Q190 68 232 76 L224 150 Q190 154 156 150 Z" fill="#475569"/>
              <circle cx="190" cy="44" r="15" fill="#475569"/>
              <ellipse class="dep-glow" cx="190" cy="118" rx="30" ry="18" fill="rgba(34,197,94,0.48)" opacity="0.25"/>
              <line x1="164" y1="86" x2="164" y2="112" stroke="#22C55E" stroke-width="3"/>
              <polygon points="164,118 159,109 169,109" fill="#22C55E"/>
              <line x1="216" y1="86" x2="216" y2="112" stroke="#22C55E" stroke-width="3"/>
              <polygon points="216,118 211,109 221,109" fill="#22C55E"/>
            </g>
            <!-- 雙側手肘 0° 伸直下壓錐度手臂 (AROM 綠＋微陰影) -->
            <g filter="${shFilter}">
              <path class="luarm" fill="${aromFill}"/><path class="lfarm" fill="${aromFill}"/>
              <path class="ruarm" fill="${aromFill}"/><path class="rfarm" fill="${aromFill}"/>
              <circle class="cap-lsh" r="9" fill="#16A34A"/><circle class="cap-lel" r="7" fill="#15803D"/>
              <circle class="cap-rsh" r="9" fill="#16A34A"/><circle class="cap-rel" r="7" fill="#15803D"/>
            </g>
            <text x="190" y="186" text-anchor="middle" font-size="10.5" font-weight="800" fill="#15803D">手肘伸直 0° 下壓等高硬物撐起・出力在中下背</text>
          </svg>
        `;

      /* 7. TKR：足跟／腳踝墊高被動伸直 (PROM) */
      case "tkr_heel_prop":
        return `
          <svg viewBox="0 0 380 205" class="rig-svg" role="img" aria-label="足跟墊高被動伸直多關節骨架與禁墊膝窩對照">
            ${defs}
            <!-- 左側正確區：坐姿腳踝墊高、膝窩懸空 -->
            <rect x="6" y="8" width="248" height="188" rx="10" fill="#F0FDF4" stroke="#22C55E" stroke-width="1.8"/>
            <text x="16" y="26" font-size="10.5" font-weight="800" fill="#15803D">✅ 正確：墊腳踝／足跟・膝窩懸空</text>
            <!-- 椅子與前方墊腳凳／毛巾捲 -->
            <rect x="16" y="142" width="66" height="10" rx="3" fill="#94A3B8"/>
            <rect x="176" y="144" width="60" height="14" rx="4" fill="#CBD5E1"/>
            <rect x="196" y="130" width="28" height="14" rx="7" fill="#FFFFFF" stroke="#0F766E" stroke-width="1.6"/>
            <!-- 遠側健側腳 (#cbd5e1) -->
            <path class="far-leg" fill="#CBD5E1"/>
            <!-- 坐姿軀幹與頭部 (#475569) -->
            <path d="M26 70 Q44 64 56 72 L56 142 L28 142 Z" fill="#475569"/>
            <circle cx="42" cy="52" r="12" fill="#475569"/>
            <!-- 15% 10° 起始殘影 -->
            <path class="g-t" fill="#2563EB" opacity="0.16"/><path class="g-s" fill="#2563EB" opacity="0.16"/>
            <!-- 近側患腿（PROM 藍色錐度，由 10° 緩慢壓平至 0°） -->
            <g filter="${shFilter}">
              <path class="near-thigh" fill="${promFill}"/><path class="near-shin" fill="${promFill}"/>
              <circle class="cap-hip" r="11" fill="#2563EB"/><circle class="cap-knee" r="8.8" fill="#1D4ED8"/><circle class="cap-ank" r="6" fill="#1E40AF"/>
              <path class="near-foot" fill="#1E40AF"/>
              <circle class="piv-knee" r="2.8" fill="#FFFFFF"/>
            </g>
            <!-- 藍色向下重力／雙手輕壓箭頭 -->
            <line x1="134" y1="68" x2="134" y2="104" stroke="#2563EB" stroke-width="3.2"/>
            <polygon points="134,112 128,101 140,101" fill="#2563EB"/>
            <text class="hp-deg-txt" x="184" y="84" text-anchor="middle" font-size="11.5" font-weight="900" fill="#1D4ED8">10° → 0°</text>
            <text x="130" y="182" text-anchor="middle" font-size="10" font-weight="800" fill="#166534">重力／雙手輕壓達成 0° 完全伸直</text>

            <!-- 右側紅叉對照：禁墊膝窩 -->
            <rect x="260" y="8" width="114" height="188" rx="10" fill="#FEF2F2" stroke="#EF4444" stroke-width="1.8"/>
            <text x="317" y="28" text-anchor="middle" font-size="11" font-weight="800" fill="#DC2626">❌ 禁墊膝窩</text>
            <text x="317" y="44" text-anchor="middle" font-size="10" font-weight="700" fill="#991B1B">防屈曲攣縮</text>
            <rect x="268" y="144" width="98" height="12" rx="3" fill="#E2E8F0"/>
            <ellipse cx="317" cy="134" rx="22" ry="11" fill="#FFFFFF" stroke="#EF4444" stroke-width="1.6"/>
            <path d="M274 132 L317 108 L360 134" stroke="#DC2626" stroke-width="11" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
            <text x="317" y="178" text-anchor="middle" font-size="9.5" font-weight="700" fill="#991B1B">膝微彎將致跛行</text>
          </svg>
        `;

      /* 8. TKR：腳踝幫浦運動 (AROM) */
      case "tkr_ankle_pump":
        return `
          <svg viewBox="0 0 380 205" class="rig-svg" role="img" aria-label="腳踝幫浦運動多關節骨架示範">
            ${defs}
            <!-- 背景床墊與抬高患肢楔形枕 -->
            <rect x="16" y="156" width="348" height="22" rx="5" fill="#E2E8F0" stroke="#94A3B8" stroke-width="1.4"/>
            <polygon points="108,156 266,156 266,112" fill="#FFFFFF" stroke="#94A3B8" stroke-width="1.5"/>
            <text x="210" y="148" text-anchor="middle" font-size="10" font-weight="700" fill="#475569">患肢墊高高於心臟</text>
            <!-- 遠側健側腳 (#cbd5e1) -->
            <path class="far-shin" fill="#CBD5E1"/>
            <!-- 近側患側小腿與小腿肌群綠光（AROM 綠錐度＋微陰影） -->
            <g filter="${shFilter}">
              <path class="near-thigh" fill="#475569"/>
              <path class="near-shin" fill="${aromFill}"/>
              <ellipse class="calf-glow" cx="186" cy="118" rx="36" ry="12" transform="rotate(-12 186 118)" fill="rgba(34,197,94,0.45)" opacity="0.3"/>
              <path class="near-foot" fill="#15803D"/>
              <circle class="cap-ank" cx="256" cy="100" r="7" fill="#16A34A"/>
              <circle cx="256" cy="100" r="2.6" fill="#FFFFFF"/>
            </g>
            <!-- 靜脈向上回流綠色虛線箭頭 -->
            <path d="M226 80 L132 100" stroke="#16A34A" stroke-width="3" stroke-dasharray="6 4"/>
            <polygon points="122,102 135,94 137,105" fill="#16A34A"/>
            <text x="174" y="68" text-anchor="middle" font-size="11" font-weight="800" fill="#15803D">靜脈向上回流・預防深層靜脈栓塞</text>
            <text class="ap-dir-txt" x="316" y="114" text-anchor="middle" font-size="11.5" font-weight="900" fill="#0F766E">背屈勾腳</text>
          </svg>
        `;

      /* 9. TKR：股四頭肌等長收縮 (AROM) */
      case "tkr_quad_set":
        return `
          <svg viewBox="0 0 380 205" class="rig-svg" role="img" aria-label="股四頭肌等長收縮多關節骨架示範">
            ${defs}
            <rect x="16" y="152" width="348" height="22" rx="5" fill="#E2E8F0" stroke="#94A3B8" stroke-width="1.4"/>
            <ellipse class="qs-towel" cx="216" cy="147" rx="22" ry="7" fill="#BFDBFE" stroke="#2563EB" stroke-width="1.6"/>
            <!-- 遠側健側腳 (#cbd5e1) -->
            <path class="far-thigh" fill="#CBD5E1"/><path class="far-shin" fill="#CBD5E1"/>
            <!-- 軀幹 (#475569) -->
            <path d="M22 122 L134 126 L134 150 L22 150 Z" fill="#475569"/>
            <!-- 近側患腿（AROM 綠錐度，股四頭肌鼓起發光下壓薄毛巾） -->
            <g filter="${shFilter}">
              <path class="near-thigh" fill="${aromFill}"/><path class="near-shin" fill="${aromFill}"/>
              <ellipse class="quad-glow" cx="176" cy="128" rx="34" ry="14" fill="rgba(34,197,94,0.55)" opacity="0.25"/>
              <circle class="cap-hip" cx="136" cy="138" r="12" fill="#16A34A"/>
              <circle class="cap-knee" cx="214" cy="138" r="9.2" fill="#15803D"/>
              <circle class="cap-ank" cx="286" cy="138" r="6.2" fill="#15803D"/>
              <path class="near-foot" fill="#166534"/>
              <circle cx="214" cy="138" r="3" fill="#FFFFFF"/>
            </g>
            <!-- 下壓伸直 0° 箭頭 -->
            <line x1="214" y1="78" x2="214" y2="112" stroke="#15803D" stroke-width="3.2"/>
            <polygon points="214,120 207,108 221,108" fill="#15803D"/>
            <text x="214" y="68" text-anchor="middle" font-size="11.5" font-weight="800" fill="#15803D">膝窩下壓薄毛巾・伸直 0°</text>
            <rect x="16" y="14" width="184" height="24" rx="12" fill="#DC2626"/>
            <text x="108" y="30" text-anchor="middle" font-size="10.5" font-weight="800" fill="#FFFFFF">⚠ 保持自然呼吸・切勿憋氣</text>
          </svg>
        `;

      /* 10. TKR：躺姿足跟滑行屈伸 (PROM / AROM — 2-Link IK) */
      case "tkr_heel_slide":
        return `
          <svg viewBox="0 0 380 205" class="rig-svg" role="img" aria-label="躺姿足跟滑行屈伸 2-Link IK 多關節骨架示範">
            ${defs}
            <!-- 背景床墊與枕頭 -->
            <rect x="14" y="154" width="352" height="24" rx="6" fill="#E2E8F0" stroke="#94A3B8" stroke-width="1.5"/>
            <path d="M24 154 Q30 130 58 128 Q86 128 92 154 Z" fill="#FFFFFF" stroke="#94A3B8" stroke-width="1.4"/>
            <!-- 15% 起終點殘影 -->
            <g opacity="0.15">
              <path class="g-s1" fill="#334155"/><path class="g-s2" fill="#334155"/>
              <path class="g-e1" fill="#2563EB"/><path class="g-e2" fill="#2563EB"/>
            </g>
            <line class="hs-track" x1="254" y1="146" x2="329" y2="146" stroke="#0F766E" stroke-width="2" stroke-dasharray="5 4"/>
            <!-- 遠側健側腿 (#cbd5e1 靜音淺灰景深) -->
            <g class="hs-far">
              <path class="far-thigh" fill="#CBD5E1"/><path class="far-shin" fill="#CBD5E1"/>
              <circle cx="256" cy="144" r="8.5" fill="#CBD5E1"/>
              <path d="M326 144 L336 123 Q341 121 344 128 L338 149 Z" fill="#CBD5E1"/>
            </g>
            <!-- 軀幹與頭部 (#475569，軀幹=92) -->
            <circle cx="66" cy="128" r="15" fill="#475569"/>
            <path d="M88 132 Q134 124 180 132 Q190 134 190 144 Q190 154 180 154 L88 154 Q78 152 80 141 Q81 133 88 132 Z" fill="#475569"/>
            <path class="torso-arm1" fill="#64748B"/><path class="torso-arm2" fill="#64748B"/>
            <!-- 動態角度扇形與呼吸脈動 -->
            <path class="hs-fan" fill="rgba(37,99,235,0.18)"/>
            <path class="hs-arc" fill="none" stroke="#2563EB" stroke-width="2.6" stroke-linecap="round"/>
            <path class="hs-pulse" fill="none" stroke="rgba(37,99,235,0.45)" stroke-width="2.2" stroke-dasharray="5 4" opacity="0"/>
            <!-- 近側患腿（PROM 藍錐度＋微陰影＋2-Link IK 貼床滑行） -->
            <g filter="${shFilter}">
              <path class="near-thigh" fill="${promFill}"/><path class="near-shin" fill="${promFill}"/>
              <circle class="cap-hip" cx="180" cy="144" r="12" fill="#2563EB"/>
              <circle class="cap-knee" cx="258" cy="144" r="9.2" fill="#1D4ED8"/>
              <circle class="cap-ank" cx="330" cy="144" r="6.5" fill="#1D4ED8"/>
              <path class="near-foot" fill="#1E40AF"/>
              <circle cx="180" cy="144" r="3" fill="#FFFFFF"/>
              <circle class="piv-knee" cx="258" cy="144" r="3" fill="#FFFFFF"/>
              <circle class="piv-ank" cx="330" cy="144" r="2.5" fill="#FFFFFF"/>
            </g>
            <text class="hs-kdeg" x="258" y="120" text-anchor="middle" font-size="12" font-weight="900" fill="#1D4ED8">0°</text>
            <text class="hs-ref-lbl" x="190" y="194" text-anchor="middle" font-size="10" font-weight="800" fill="#0F766E">腳跟全程貼床滑行・骨盆平貼床面不歪斜</text>
          </svg>
        `;

      /* 11. TKR：坐姿膝關節屈伸與健腳輔助壓彎 (AAROM / PROM) */
      case "tkr_seated_flex":
        return `
          <svg viewBox="0 0 380 205" class="rig-svg" role="img" aria-label="坐姿膝關節屈伸與健腳輔助壓彎多關節骨架示範">
            ${defs}
            <!-- 背景穩固高椅 -->
            <line x1="20" y1="188" x2="360" y2="188" stroke="#CBD5E1" stroke-width="2"/>
            <rect x="108" y="42" width="10" height="146" rx="3" fill="#94A3B8"/>
            <rect x="108" y="114" width="96" height="10" rx="3" fill="#94A3B8"/>
            <rect x="190" y="124" width="8" height="64" fill="#94A3B8"/>
            <!-- 15% 殘影 (90° & 115°) -->
            <path class="g-s" fill="#334155" opacity="0.15"/><path class="g-e" fill="#2563EB" opacity="0.15"/>
            <!-- 遠側健側腳 (#cbd5e1，於前方微推輔助) -->
            <path class="far-thigh" fill="#CBD5E1"/><path class="far-shin" fill="#CBD5E1"/>
            <!-- 軀幹與頭部 (#475569，軀幹=92) -->
            <circle cx="138" cy="36" r="14" fill="#475569"/>
            <path d="M122 54 Q138 48 152 56 L150 114 L124 114 Z" fill="#475569"/>
            <!-- 動態角度扇形 -->
            <path class="sf-fan" fill="rgba(37,99,235,0.18)"/>
            <path class="sf-arc" fill="none" stroke="#2563EB" stroke-width="2.5"/>
            <path class="sf-pulse" fill="none" stroke="rgba(37,99,235,0.45)" stroke-width="2.2" stroke-dasharray="5 4" opacity="0"/>
            <!-- 近側患腿（PROM 藍錐度，大腿平貼椅面、小腿向椅下內勾 90°→115°） -->
            <g filter="${shFilter}">
              <path class="near-thigh" fill="${promFill}"/><path class="near-shin" fill="${promFill}"/>
              <circle class="cap-hip" cx="138" cy="108" r="12" fill="#2563EB"/>
              <circle class="cap-knee" cx="216" cy="108" r="9.2" fill="#1D4ED8"/>
              <circle class="cap-ank" cx="216" cy="180" r="6.2" fill="#1E40AF"/>
              <path class="near-foot" fill="#1E40AF"/>
              <circle cx="216" cy="108" r="3" fill="#FFFFFF"/>
            </g>
            <!-- 藍色健腳輔助推力箭頭 -->
            <path d="M266 154 Q244 166 218 158" fill="none" stroke="#2563EB" stroke-width="3"/>
            <polygon points="210,156 222,151 220,164" fill="#2563EB"/>
            <text x="272" y="158" font-size="10.5" font-weight="800" fill="#1D4ED8">健腳輕壓內勾</text>
            <rect x="206" y="14" width="160" height="24" rx="12" fill="#DC2626"/>
            <text x="286" y="30" text-anchor="middle" font-size="10" font-weight="800" fill="#FFFFFF">⚠ 臀部穩貼椅面不離座</text>
          </svg>
        `;

      /* 12. TKR：直膝抬腿 SLR（30° 兩段式啟動，健膝彎曲踩床） */
      case "tkr_slr":
        return `
          <svg viewBox="0 0 380 205" class="rig-svg" role="img" aria-label="直膝抬腿 SLR 30度多關節骨架示範">
            ${defs}
            <rect x="14" y="156" width="352" height="22" rx="5" fill="#E2E8F0" stroke="#94A3B8" stroke-width="1.5"/>
            <path d="M24 156 Q30 132 58 130 Q86 130 92 156 Z" fill="#FFFFFF" stroke="#94A3B8" stroke-width="1.4"/>
            <!-- 15% 30° 目標殘影 -->
            <path class="g-e1" fill="#16A34A" opacity="0.15"/><path class="g-e2" fill="#16A34A" opacity="0.15"/>
            <!-- 遠側健側腿 (#cbd5e1，屈膝踩床護腰) -->
            <g class="slr-far">
              <path class="far-thigh" fill="#CBD5E1"/><path class="far-shin" fill="#CBD5E1"/>
              <circle class="far-knee-cap" r="8.5" fill="#CBD5E1"/>
              <text x="242" y="80" text-anchor="middle" font-size="9.5" font-weight="700" fill="#64748B">健膝彎曲踩床護腰</text>
            </g>
            <!-- 軀幹與頭部 (#475569，軀幹=92) -->
            <circle cx="66" cy="130" r="15" fill="#475569"/>
            <path d="M88 134 Q134 126 180 134 Q190 136 190 146 Q190 156 180 156 L88 156 Q78 154 80 143 Q81 135 88 134 Z" fill="#475569"/>
            <!-- 30° 角度扇形 -->
            <path class="slr-fan" fill="rgba(22,163,74,0.16)"/>
            <path class="slr-arc" fill="none" stroke="#16A34A" stroke-width="2.5"/>
            <!-- 近側患腿（AROM 綠錐度，先鎖直 0° 再整條腿抬高 30°） -->
            <g filter="${shFilter}">
              <path class="near-thigh" fill="${aromFill}"/><path class="near-shin" fill="${aromFill}"/>
              <ellipse class="slr-quad" cx="218" cy="138" rx="32" ry="12" fill="rgba(34,197,94,0.55)" opacity="0.2"/>
              <circle class="slr-lock-ring" cx="258" cy="146" r="13" fill="rgba(34,197,94,0.22)" stroke="#16A34A" stroke-width="2.2" opacity="0.2"/>
              <circle class="cap-hip" cx="180" cy="146" r="12" fill="#16A34A"/>
              <circle class="cap-knee" cx="258" cy="146" r="9.2" fill="#15803D"/>
              <circle class="cap-ank" cx="330" cy="146" r="6.2" fill="#15803D"/>
              <path class="near-foot" fill="#166534"/>
              <circle cx="180" cy="146" r="3" fill="#FFFFFF"/>
              <circle class="piv-knee" cx="258" cy="146" r="3" fill="#FFFFFF"/>
            </g>
            <rect x="16" y="12" width="218" height="36" rx="8" fill="#FEF2F2" stroke="#DC2626" stroke-width="1.5"/>
            <text x="125" y="27" text-anchor="middle" font-size="10.5" font-weight="800" fill="#B91C1C">⚠ 抬高上限 30°・檢視伸直遲滯</text>
            <text x="125" y="42" text-anchor="middle" font-size="9.5" font-weight="700" fill="#991B1B">初期無力者膝蓋鎖直抬離床面即可</text>
          </svg>
        `;

      default:
        return `<svg viewBox="0 0 380 205"><text x="140" y="105">動作骨架區</text></svg>`;
    }
  }

  /* ==================== 掛載靜態殘影與遠側肢體 ==================== */
  function mount(container, ex, opts) {
    const uid = `${ex.id}_${Math.random().toString(36).slice(2, 7)}`;
    container.innerHTML = buildMarkup(ex.rigKey, uid, opts);
    const svg = container.querySelector("svg");
    if (!svg) return;

    const L_THIGH = PROPORTIONS.THIGH;
    const L_SHIN = PROPORTIONS.SHIN;
    const L_UARM = PROPORTIONS.UARM;
    const L_FARM = PROPORTIONS.FARM;

    if (ex.rigKey === "shoulder_pendulum") {
      setD(svg, ".far-leg", drawTaperedLimb({ x: 112, y: 98 }, { x: 102, y: 192 }, 12, 8.5));
      setD(svg, ".near-leg", drawTaperedLimb({ x: 120, y: 98 }, { x: 116, y: 192 }, 13, 9));
      setD(svg, ".torso-body", drawTaperedLimb({ x: 120, y: 96 }, { x: 204, y: 66 }, 16, 15));
      const farArm = solveTwoLinkIK({ x: 198, y: 72 }, { x: 266, y: 95 }, L_UARM, L_FARM, 1);
      setD(svg, ".far-arm1", drawTaperedLimb({ x: 198, y: 72 }, farArm.mid, 8.5, 6.5));
      setD(svg, ".far-arm2", drawTaperedLimb(farArm.mid, farArm.end, 6.5, 5));
      setD(svg, ".g-p1", drawTaperedLimb({ x: 192, y: 74 }, { x: 192, y: 172 }, 9, 5.5));
    } else if (ex.rigKey === "shoulder_wall_er") {
      setD(svg, ".far-arm", drawTaperedLimb({ x: 102, y: 112 }, { x: 76, y: 152 }, 9, 6.5));
      setD(svg, ".g-s", drawTaperedLimb({ x: 190, y: 114 }, { x: 278, y: 114 }, 7.5, 5.5));
      setD(svg, ".g-e", drawTaperedLimb({ x: 190, y: 114 }, { x: 256, y: 54 }, 7.5, 5.5));
    } else if (ex.rigKey === "shoulder_wall_climb") {
      setD(svg, ".far-arm1", drawTaperedLimb({ x: 186, y: 98 }, { x: 178, y: 144 }, 8.5, 6.5));
      setD(svg, ".far-arm2", drawTaperedLimb({ x: 178, y: 144 }, { x: 176, y: 186 }, 6.5, 5));
      setD(svg, ".far-leg", drawTaperedLimb({ x: 188, y: 174 }, { x: 186, y: 204 }, 11, 9));
      setD(svg, ".stand-leg", drawTaperedLimb({ x: 196, y: 174 }, { x: 196, y: 204 }, 12, 9.5));
      const sIK = solveTwoLinkIK({ x: 196, y: 98 }, { x: 278, y: 156 }, L_UARM, L_FARM, 1);
      const eIK = solveTwoLinkIK({ x: 204, y: 98 }, { x: 278, y: 30 }, L_UARM, L_FARM, 1);
      setD(svg, ".g-s1", drawTaperedLimb({ x: 196, y: 98 }, sIK.mid, 9.5, 7.2));
      setD(svg, ".g-s2", drawTaperedLimb(sIK.mid, sIK.end, 7.2, 5.2));
      setD(svg, ".g-e1", drawTaperedLimb({ x: 204, y: 98 }, eIK.mid, 9.5, 7.2));
      setD(svg, ".g-e2", drawTaperedLimb(eIK.mid, eIK.end, 7.2, 5.2));
    } else if (ex.rigKey === "shoulder_towel_ir") {
      const sIK = solveTwoLinkIK({ x: 150, y: 80 }, { x: 186, y: 158 }, L_UARM, L_FARM, 1);
      setD(svg, ".g-s1", drawTaperedLimb({ x: 150, y: 80 }, sIK.mid, 9, 7));
      setD(svg, ".g-s2", drawTaperedLimb(sIK.mid, sIK.end, 7, 5.2));
    } else if (ex.rigKey === "tkr_heel_prop") {
      setD(svg, ".far-leg", drawTaperedLimb({ x: 52, y: 138 }, { x: 96, y: 172 }, 11, 8));
      const gKnee = { x: 132, y: 118 };
      setD(svg, ".g-t", drawTaperedLimb({ x: 56, y: 134 }, gKnee, 11.5, 8.5));
      setD(svg, ".g-s", drawTaperedLimb(gKnee, { x: 206, y: 128 }, 8.5, 6));
    } else if (ex.rigKey === "tkr_ankle_pump") {
      setD(svg, ".far-shin", drawTaperedLimb({ x: 102, y: 146 }, { x: 256, y: 146 }, 10, 6.5));
      setD(svg, ".near-thigh", drawTaperedLimb({ x: 34, y: 142 }, { x: 114, y: 132 }, 13, 10));
      setD(svg, ".near-shin", drawTaperedLimb({ x: 114, y: 132 }, { x: 256, y: 100 }, 10, 6.8));
    } else if (ex.rigKey === "tkr_quad_set") {
      setD(svg, ".far-thigh", drawTaperedLimb({ x: 134, y: 140 }, { x: 212, y: 140 }, 11.5, 8.5));
      setD(svg, ".far-shin", drawTaperedLimb({ x: 212, y: 140 }, { x: 284, y: 140 }, 8.5, 6));
      setD(svg, ".near-thigh", drawTaperedLimb({ x: 136, y: 138 }, { x: 214, y: 138 }, 12.5, 9.2));
      setD(svg, ".near-shin", drawTaperedLimb({ x: 214, y: 138 }, { x: 286, y: 138 }, 9.2, 6.2));
      setD(svg, ".near-foot", "M284 142 L294 142 L302 114 Q297 110 292 116 L282 136 Z");
    } else if (ex.rigKey === "tkr_heel_slide") {
      const HIP = { x: 180, y: 144 };
      setD(svg, ".far-thigh", drawTaperedLimb({ x: 178, y: 144 }, { x: 256, y: 144 }, 11.5, 8.5));
      setD(svg, ".far-shin", drawTaperedLimb({ x: 256, y: 144 }, { x: 328, y: 144 }, 8.5, 6));
      setD(svg, ".torso-arm1", drawTaperedLimb({ x: 102, y: 142 }, { x: 146, y: 148 }, 8, 6.2));
      setD(svg, ".torso-arm2", drawTaperedLimb({ x: 146, y: 148 }, { x: 182, y: 148 }, 6.2, 4.8));

      const refDeg = (opts && opts.heelSlideRefDeg) || 110;
      const startIK = solveTwoLinkIK(HIP, { x: HIP.x + L_THIGH + L_SHIN - 1, y: HIP.y }, L_THIGH, L_SHIN, -1);
      // 透過餘弦定理反推目標角度對應之髖-踝距離
      const rad = ((180 - refDeg) * Math.PI) / 180;
      const targetDist = Math.sqrt(L_THIGH * L_THIGH + L_SHIN * L_SHIN - 2 * L_THIGH * L_SHIN * Math.cos(rad));
      const endIK = solveTwoLinkIK(HIP, { x: HIP.x + targetDist, y: HIP.y }, L_THIGH, L_SHIN, -1);
      setD(svg, ".g-s1", drawTaperedLimb(HIP, startIK.mid, 12.5, 9.2));
      setD(svg, ".g-s2", drawTaperedLimb(startIK.mid, startIK.end, 9.2, 6.2));
      setD(svg, ".g-e1", drawTaperedLimb(HIP, endIK.mid, 12.5, 9.2));
      setD(svg, ".g-e2", drawTaperedLimb(endIK.mid, endIK.end, 9.2, 6.2));
      const track = q(svg, ".hs-track");
      if (track) {
        track.setAttribute("x1", endIK.end.x.toFixed(1));
        track.setAttribute("x2", startIK.end.x.toFixed(1));
      }
    } else if (ex.rigKey === "tkr_seated_flex") {
      setD(svg, ".far-thigh", drawTaperedLimb({ x: 136, y: 106 }, { x: 214, y: 106 }, 11.5, 8.5));
      setD(svg, ".far-shin", drawTaperedLimb({ x: 214, y: 106 }, { x: 236, y: 176 }, 8.5, 6));
      setD(svg, ".near-thigh", drawTaperedLimb({ x: 138, y: 108 }, { x: 216, y: 108 }, 12.5, 9.2));
      setD(svg, ".g-s", drawTaperedLimb({ x: 216, y: 108 }, { x: 216, y: 180 }, 9.2, 6.2));
      setD(svg, ".g-e", drawTaperedLimb({ x: 216, y: 108 }, { x: 186, y: 173 }, 9.2, 6.2));
    } else if (ex.rigKey === "tkr_slr") {
      const HIP = { x: 180, y: 146 };
      // 遠側健腳彎曲踩床護腰（2-Link IK）
      const farIK = solveTwoLinkIK({ x: 178, y: 146 }, { x: 278, y: 146 }, L_THIGH, L_SHIN, -1);
      setD(svg, ".far-thigh", drawTaperedLimb({ x: 178, y: 146 }, farIK.mid, 11.5, 8.5));
      setD(svg, ".far-shin", drawTaperedLimb(farIK.mid, farIK.end, 8.5, 6));
      setPos(svg, ".far-knee-cap", farIK.mid.x, farIK.mid.y);
      // 30° 目標殘影
      const rad30 = (30 * Math.PI) / 180;
      const gKnee = { x: HIP.x + L_THIGH * Math.cos(rad30), y: HIP.y - L_THIGH * Math.sin(rad30) };
      const gAnk = { x: HIP.x + (L_THIGH + L_SHIN) * Math.cos(rad30), y: HIP.y - (L_THIGH + L_SHIN) * Math.sin(rad30) };
      setD(svg, ".g-e1", drawTaperedLimb(HIP, gKnee, 12.5, 9.2));
      setD(svg, ".g-e2", drawTaperedLimb(gKnee, gAnk, 9.2, 6.2));
    }
  }

  /* ==================== 每幀動態骨架更新 ==================== */
  function renderFrame(container, ex, st) {
    const svg = container.querySelector("svg");
    if (!svg) return "";
    const { prog, phase, holdRatio, elapsedSec, heelSlideRefDeg } = st;
    const L_THIGH = PROPORTIONS.THIGH;
    const L_SHIN = PROPORTIONS.SHIN;
    const L_UARM = PROPORTIONS.UARM;
    const L_FARM = PROPORTIONS.FARM;

    switch (ex.rigKey) {
      case "shoulder_pendulum": {
        const isRest = phase === "rest";
        const isStatic = phase === "static";
        const theta = isStatic ? 0.55 : 0;
        const shift = isRest ? 0 : Math.cos(theta) * 4.5;
        const sh = { x: 192 + shift, y: 74 };
        const hand = isRest ? { x: 192, y: 172 } : { x: 192 + Math.cos(theta) * 40, y: 172 + Math.sin(theta) * 12 };
        const mid = { x: (sh.x + hand.x) / 2, y: (sh.y + hand.y) / 2 };
        q(svg, ".rig-torso").setAttribute("transform", `translate(${shift.toFixed(1)},0)`);
        setD(svg, ".near-uarm", drawTaperedLimb(sh, mid, 9.5, 7.2));
        setD(svg, ".near-farm", drawTaperedLimb(mid, hand, 7.2, 5.2));
        setPos(svg, ".cap-sh", sh.x, sh.y); setPos(svg, ".piv-sh", sh.x, sh.y);
        setPos(svg, ".cap-el", mid.x, mid.y); setPos(svg, ".piv-el", mid.x, mid.y);
        setPos(svg, ".cap-wr", hand.x, hand.y); setPos(svg, ".piv-wr", hand.x, hand.y);
        return isRest ? "自然垂墜放鬆（0°）" : "前傾 60°～90°・重心帶動畫圈";
      }

      case "shoulder_wall_er": {
        const rotDeg = prog * 40;
        q(svg, ".er-torso").setAttribute("transform", `rotate(${(-rotDeg * 0.45).toFixed(1)} 144 112)`);
        const sh = { x: 186, y: 112 };
        const el = { x: 190, y: 114 };
        const rad = (-rotDeg * Math.PI) / 180;
        const wr = { x: el.x + 86 * Math.cos(rad), y: el.y + 86 * Math.sin(rad) };
        setD(svg, ".near-uarm", drawTaperedLimb(sh, el, 9.5, 7.5));
        setD(svg, ".near-farm", drawTaperedLimb(el, wr, 7.5, 5.5));
        setPos(svg, ".cap-sh", sh.x, sh.y); setPos(svg, ".piv-sh", sh.x, sh.y);
        setPos(svg, ".cap-el", el.x, el.y); setPos(svg, ".piv-el", el.x, el.y);
        setPos(svg, ".cap-wr", wr.x, wr.y); setPos(svg, ".piv-wr", wr.x, wr.y);
        if (rotDeg > 2) {
          const r = 64, ax = el.x + r * Math.cos(rad), ay = el.y + r * Math.sin(rad);
          setD(svg, ".er-fan", `M${el.x} ${el.y} L${el.x + r} ${el.y} A${r} ${r} 0 0 0 ${ax.toFixed(1)} ${ay.toFixed(1)} Z`);
          setD(svg, ".er-arc", `M${el.x + r} ${el.y} A${r} ${r} 0 0 0 ${ax.toFixed(1)} ${ay.toFixed(1)}`);
          const pulse = q(svg, ".er-pulse");
          if (phase === "hold") {
            const pr = r + 6 + Math.sin(holdRatio * Math.PI * 6) * 3;
            setD(svg, ".er-pulse", `M${el.x + pr} ${el.y} A${pr.toFixed(1)} ${pr.toFixed(1)} 0 0 0 ${(el.x + pr * Math.cos(rad)).toFixed(1)} ${(el.y + pr * Math.sin(rad)).toFixed(1)}`);
            pulse.setAttribute("opacity", "0.75");
          } else pulse.setAttribute("opacity", "0");
        } else {
          setD(svg, ".er-fan", ""); setD(svg, ".er-arc", ""); q(svg, ".er-pulse").setAttribute("opacity", "0");
        }
        return "當期參考：至緊繃不聳肩處";
      }

      case "shoulder_wall_climb": {
        const stepped = phase === "in" ? Math.min(1, prog + Math.sin(prog * Math.PI * 10) * 0.016) : prog;
        const leanX = Math.max(0, (stepped - 0.45) * 1.8) * 8;
        q(svg, ".wc-body").setAttribute("transform", `translate(${leanX.toFixed(1)},0)`);
        q(svg, ".wc-far").setAttribute("transform", `translate(${(leanX * 0.7).toFixed(1)},0)`);
        const sh = { x: 196 + leanX, y: 98 };
        const handY = 156 - stepped * 126;
        const ik = solveTwoLinkIK(sh, { x: 278, y: handY }, L_UARM, L_FARM, 1);
        setD(svg, ".near-uarm", drawTaperedLimb(sh, ik.mid, 9.5, 7.2));
        setD(svg, ".near-farm", drawTaperedLimb(ik.mid, ik.end, 7.2, 5.2));
        setPos(svg, ".cap-sh", sh.x, sh.y); setPos(svg, ".piv-sh", sh.x, sh.y);
        setPos(svg, ".cap-el", ik.mid.x, ik.mid.y); setPos(svg, ".piv-el", ik.mid.x, ik.mid.y);
        setPos(svg, ".cap-wr", ik.end.x, ik.end.y); setPos(svg, ".piv-wr", ik.end.x, ik.end.y);
        setD(svg, ".near-hand", `M${ik.end.x - 2} ${ik.end.y + 3} L${ik.end.x + 5} ${ik.end.y - 14} Q${ik.end.x + 8} ${ik.end.y - 15} ${ik.end.x + 8} ${ik.end.y - 8} L${ik.end.x + 5} ${ik.end.y + 5} Z`);
        const armRad = Math.atan2(ik.end.x - sh.x, ik.end.y - sh.y);
        const deg = Math.round((armRad * 180) / Math.PI);
        const r = 42, ax = sh.x + r * Math.sin(armRad), ay = sh.y + r * Math.cos(armRad);
        setD(svg, ".wc-fan", `M${sh.x.toFixed(1)} ${sh.y} L${sh.x.toFixed(1)} ${sh.y + r} A${r} ${r} 0 0 0 ${ax.toFixed(1)} ${ay.toFixed(1)} Z`);
        setD(svg, ".wc-arc", `M${sh.x.toFixed(1)} ${sh.y + r} A${r} ${r} 0 0 0 ${ax.toFixed(1)} ${ay.toFixed(1)}`);
        const pulse = q(svg, ".wc-pulse");
        if (phase === "hold") {
          const pr = r + 5 + Math.sin(holdRatio * Math.PI * 6) * 3;
          setD(svg, ".wc-pulse", `M${sh.x.toFixed(1)} ${(sh.y + pr).toFixed(1)} A${pr.toFixed(1)} ${pr.toFixed(1)} 0 0 0 ${(sh.x + pr * Math.sin(armRad)).toFixed(1)} ${(sh.y + pr * Math.cos(armRad)).toFixed(1)}`);
          pulse.setAttribute("opacity", "0.78");
        } else pulse.setAttribute("opacity", "0");
        return `當期參考：${deg}°（不聳肩）`;
      }

      case "shoulder_towel_ir": {
        const pull = prog * 34;
        const lowHand = { x: 186, y: 158 - pull };
        const topHand = { x: 196, y: 72 - pull * 0.45 };
        const lowIK = solveTwoLinkIK({ x: 150, y: 80 }, lowHand, L_UARM, L_FARM, 1);
        const topIK = solveTwoLinkIK({ x: 222, y: 80 }, topHand, L_UARM, L_FARM, -1);
        setD(svg, ".towel-band", `M${topHand.x - 6} ${topHand.y - 4} L${topHand.x + 8} ${topHand.y - 4} L${lowHand.x + 6} ${lowHand.y + 10} L${lowHand.x - 8} ${lowHand.y + 10} Z`);
        setD(svg, ".top-uarm", drawTaperedLimb({ x: 222, y: 80 }, topIK.mid, 8.5, 6.8));
        setD(svg, ".top-farm", drawTaperedLimb(topIK.mid, topIK.end, 6.8, 5.2));
        setPos(svg, ".cap-tsh", 222, 80); setPos(svg, ".cap-tel", topIK.mid.x, topIK.mid.y);
        setD(svg, ".near-uarm", drawTaperedLimb({ x: 150, y: 80 }, lowIK.mid, 9.2, 7));
        setD(svg, ".near-farm", drawTaperedLimb(lowIK.mid, lowIK.end, 7, 5.2));
        setPos(svg, ".cap-sh", 150, 80); setPos(svg, ".piv-sh", 150, 80);
        setPos(svg, ".cap-el", lowIK.mid.x, lowIK.mid.y); setPos(svg, ".piv-el", lowIK.mid.x, lowIK.mid.y);
        setPos(svg, ".cap-wr", lowIK.end.x, lowIK.end.y); setPos(svg, ".piv-wr", lowIK.end.x, lowIK.end.y);
        return `當期參考：上滑 ${Math.round(prog * 100)}%`;
      }

      case "shoulder_scap_retract": {
        const pull = prog * 8;
        const lsh = { x: 154 + pull * 0.5, y: 84 }, lel = { x: 98 + pull, y: 84 - pull * 0.6 }, lwr = { x: 98 + pull, y: 38 - pull * 0.6 };
        const rsh = { x: 226 - pull * 0.5, y: 84 }, rel = { x: 282 - pull, y: 84 - pull * 0.6 }, rwr = { x: 282 - pull, y: 38 - pull * 0.6 };
        setD(svg, ".luarm", drawTaperedLimb(lsh, lel, 9.5, 7.2));
        setD(svg, ".lfarm", drawTaperedLimb(lel, lwr, 7.2, 5.2));
        setD(svg, ".ruarm", drawTaperedLimb(rsh, rel, 9.5, 7.2));
        setD(svg, ".rfarm", drawTaperedLimb(rel, rwr, 7.2, 5.2));
        setPos(svg, ".cap-lsh", lsh.x, lsh.y); setPos(svg, ".piv-lsh", lsh.x, lsh.y); setPos(svg, ".cap-lel", lel.x, lel.y);
        setPos(svg, ".cap-rsh", rsh.x, rsh.y); setPos(svg, ".piv-rsh", rsh.x, rsh.y); setPos(svg, ".cap-rel", rel.x, rel.y);
        q(svg, ".scap-glow-l").setAttribute("opacity", (0.18 + prog * 0.72).toFixed(2));
        q(svg, ".scap-glow-r").setAttribute("opacity", (0.18 + prog * 0.72).toFixed(2));
        return "雙肩外展 90°・夾緊維持";
      }

      case "shoulder_scap_depress": {
        const lift = prog * 10;
        q(svg, ".dep-torso").setAttribute("transform", `translate(0, ${(-lift).toFixed(1)})`);
        q(svg, ".dep-glow").setAttribute("opacity", (0.2 + prog * 0.75).toFixed(2));
        const lsh = { x: 152, y: 82 - lift }, lwr = { x: 108, y: 128 }, lel = { x: (lsh.x + lwr.x) / 2, y: (lsh.y + lwr.y) / 2 };
        const rsh = { x: 228, y: 82 - lift }, rwr = { x: 272, y: 128 }, rel = { x: (rsh.x + rwr.x) / 2, y: (rsh.y + rwr.y) / 2 };
        setD(svg, ".luarm", drawTaperedLimb(lsh, lel, 9.2, 7)); setD(svg, ".lfarm", drawTaperedLimb(lel, lwr, 7, 5.2));
        setD(svg, ".ruarm", drawTaperedLimb(rsh, rel, 9.2, 7)); setD(svg, ".rfarm", drawTaperedLimb(rel, rwr, 7, 5.2));
        setPos(svg, ".cap-lsh", lsh.x, lsh.y); setPos(svg, ".cap-lel", lel.x, lel.y);
        setPos(svg, ".cap-rsh", rsh.x, rsh.y); setPos(svg, ".cap-rel", rel.x, rel.y);
        return "手肘 0° 撐起・中下背發力";
      }

      case "tkr_heel_prop": {
        const hip = { x: 56, y: 134 }, ank = { x: 206, y: 128 };
        const flexDeg = 10 * (1 - prog);
        const kneeY = 118 + prog * 13; // 10° (118) → 0° (131)
        const knee = { x: 132, y: kneeY };
        setD(svg, ".near-thigh", drawTaperedLimb(hip, knee, 12, 8.8));
        setD(svg, ".near-shin", drawTaperedLimb(knee, ank, 8.8, 6));
        setPos(svg, ".cap-hip", hip.x, hip.y);
        setPos(svg, ".cap-knee", knee.x, knee.y); setPos(svg, ".piv-knee", knee.x, knee.y);
        setPos(svg, ".cap-ank", ank.x, ank.y);
        setD(svg, ".near-foot", `M${ank.x - 2} ${ank.y + 4} L${ank.x + 8} ${ank.y + 4} L${ank.x + 14} ${ank.y - 18} Q${ank.x + 9} ${ank.y - 21} ${ank.x + 5} ${ank.y - 15} L${ank.x - 3} ${ank.y} Z`);
        q(svg, ".hp-deg-txt").textContent = phase === "static" ? "目標 0° 完全伸直" : `${Math.round(flexDeg)}° → 0°`;
        return `伸直參考：${Math.round(flexDeg)}° → 0°`;
      }

      case "tkr_ankle_pump": {
        // 0 = 蹠屈下踩, 1 = 背屈勾腳
        const deg = -20 + prog * 44; // -20° ↔ +24°
        const ank = { x: 256, y: 100 };
        const rad = ((-90 - deg) * Math.PI) / 180;
        const toe = { x: ank.x + 34 * Math.cos(rad), y: ank.y + 34 * Math.sin(rad) };
        setD(svg, ".near-foot", drawTaperedLimb(ank, toe, 7.5, 5));
        q(svg, ".calf-glow").setAttribute("opacity", (0.2 + prog * 0.7).toFixed(2));
        q(svg, ".ap-dir-txt").textContent = phase === "static" ? "背屈 ↔ 蹠屈來回" : phase === "in" ? "背屈勾腳" : phase === "out" ? "蹠屈下踩" : "流暢換向";
        return phase === "static" ? "背屈 ↔ 蹠屈流暢來回" : phase === "in" ? "勾腳背屈" : "下踩蹠屈";
      }

      case "tkr_quad_set": {
        q(svg, ".quad-glow").setAttribute("opacity", (0.18 + prog * 0.8).toFixed(2));
        const ry = 7 - prog * 2.5;
        q(svg, ".qs-towel").setAttribute("ry", ry.toFixed(1));
        return prog > 0.5 ? "股四頭肌收縮・伸直 0°" : "放鬆自然呼吸";
      }

      case "tkr_heel_slide": {
        const HIP = { x: 180, y: 144 };
        const refDeg = heelSlideRefDeg || 110;
        const radMax = ((180 - refDeg) * Math.PI) / 180;
        const minDist = Math.sqrt(L_THIGH * L_THIGH + L_SHIN * L_SHIN - 2 * L_THIGH * L_SHIN * Math.cos(radMax));
        const maxDist = L_THIGH + L_SHIN - 1;
        const curDist = maxDist - prog * (maxDist - minDist);
        const ik = solveTwoLinkIK(HIP, { x: HIP.x + curDist, y: HIP.y }, L_THIGH, L_SHIN, -1);

        setD(svg, ".near-thigh", drawTaperedLimb(HIP, ik.mid, 12.5, 9.2));
        setD(svg, ".near-shin", drawTaperedLimb(ik.mid, ik.end, 9.2, 6.2));
        setPos(svg, ".cap-knee", ik.mid.x, ik.mid.y); setPos(svg, ".piv-knee", ik.mid.x, ik.mid.y);
        setPos(svg, ".cap-ank", ik.end.x, ik.end.y); setPos(svg, ".piv-ank", ik.end.x, ik.end.y);

        const v1x = HIP.x - ik.mid.x, v1y = HIP.y - ik.mid.y;
        const v2x = ik.end.x - ik.mid.x, v2y = ik.end.y - ik.mid.y;
        const cosK = Math.max(-1, Math.min(1, (v1x * v2x + v1y * v2y) / (Math.hypot(v1x, v1y) * Math.hypot(v2x, v2y))));
        const kneeDeg = Math.round(180 - (Math.acos(cosK) * 180) / Math.PI);

        const ex2 = ik.end.x, ey2 = ik.end.y;
        setD(
          svg,
          ".near-foot",
          kneeDeg < 16
            ? `M${ex2 - 3} ${ey2 + 5} L${ex2 + 5} ${ey2 + 5} L${ex2 + 14} ${ey2 - 14} Q${ex2 + 10} ${ey2 - 17} ${ex2 + 6} ${ey2 - 12} L${ex2 - 4} ${ey2 + 1} Z`
            : `M${ex2 - 5} ${ey2 - 2} L${ex2 + 6} ${ey2 - 4} L${ex2 + 24} ${ey2 + 4} Q${ex2 + 27} ${ey2 + 8} ${ex2 + 22} ${ey2 + 9} L${ex2 - 5} ${ey2 + 9} Z`
        );

        const pulse = q(svg, ".hs-pulse");
        if (kneeDeg > 5) {
          const r = 30, a1 = Math.atan2(v1y, v1x), a2 = Math.atan2(v2y, v2x);
          const x1 = ik.mid.x + r * Math.cos(a1), y1 = ik.mid.y + r * Math.sin(a1);
          const x2 = ik.mid.x + r * Math.cos(a2), y2 = ik.mid.y + r * Math.sin(a2);
          setD(svg, ".hs-fan", `M${ik.mid.x.toFixed(1)} ${ik.mid.y.toFixed(1)} L${x1.toFixed(1)} ${y1.toFixed(1)} A${r} ${r} 0 0 0 ${x2.toFixed(1)} ${y2.toFixed(1)} Z`);
          setD(svg, ".hs-arc", `M${x1.toFixed(1)} ${y1.toFixed(1)} A${r} ${r} 0 0 0 ${x2.toFixed(1)} ${y2.toFixed(1)}`);
          if (phase === "hold") {
            const pr = 36 + Math.sin(holdRatio * Math.PI * 6) * 3;
            setD(svg, ".hs-pulse", `M${(ik.mid.x + pr * Math.cos(a1)).toFixed(1)} ${(ik.mid.y + pr * Math.sin(a1)).toFixed(1)} A${pr.toFixed(1)} ${pr.toFixed(1)} 0 0 0 ${(ik.mid.x + pr * Math.cos(a2)).toFixed(1)} ${(ik.mid.y + pr * Math.sin(a2)).toFixed(1)}`);
            pulse.setAttribute("opacity", "0.75");
          } else pulse.setAttribute("opacity", "0");
        } else {
          setD(svg, ".hs-fan", ""); setD(svg, ".hs-arc", ""); pulse.setAttribute("opacity", "0");
        }
        const kTxt = q(svg, ".hs-kdeg");
        kTxt.setAttribute("x", ik.mid.x.toFixed(1));
        kTxt.setAttribute("y", (ik.mid.y - 16).toFixed(1));
        kTxt.textContent = `${kneeDeg}°`;
        return `當期參考 0°～${refDeg}°（${kneeDeg}°）`;
      }

      case "tkr_seated_flex": {
        const knee = { x: 216, y: 108 };
        const extra = prog * 25; // 90° → 115°
        const rad = (extra * Math.PI) / 180;
        const ank = { x: knee.x - L_SHIN * Math.sin(rad), y: knee.y + L_SHIN * Math.cos(rad) };
        setD(svg, ".near-shin", drawTaperedLimb(knee, ank, 9.2, 6.2));
        setPos(svg, ".cap-ank", ank.x, ank.y);
        setD(svg, ".near-foot", `M${ank.x - 4} ${ank.y - 2} L${ank.x + 20} ${ank.y + 4} Q${ank.x + 22} ${ank.y + 9} ${ank.x + 16} ${ank.y + 10} L${ank.x - 6} ${ank.y + 6} Z`);
        const pulse = q(svg, ".sf-pulse");
        if (extra > 2) {
          const r = 46, x2 = knee.x - r * Math.sin(rad), y2 = knee.y + r * Math.cos(rad);
          setD(svg, ".sf-fan", `M${knee.x} ${knee.y} L${knee.x} ${knee.y + r} A${r} ${r} 0 0 1 ${x2.toFixed(1)} ${y2.toFixed(1)} Z`);
          setD(svg, ".sf-arc", `M${knee.x} ${knee.y + r} A${r} ${r} 0 0 1 ${x2.toFixed(1)} ${y2.toFixed(1)}`);
          if (phase === "hold") {
            const pr = r + 6 + Math.sin(holdRatio * Math.PI * 6) * 3;
            setD(svg, ".sf-pulse", `M${knee.x} ${(knee.y + pr).toFixed(1)} A${pr.toFixed(1)} ${pr.toFixed(1)} 0 0 1 ${(knee.x - pr * Math.sin(rad)).toFixed(1)} ${(knee.y + pr * Math.cos(rad)).toFixed(1)}`);
            pulse.setAttribute("opacity", "0.75");
          } else pulse.setAttribute("opacity", "0");
        } else {
          setD(svg, ".sf-fan", ""); setD(svg, ".sf-arc", ""); pulse.setAttribute("opacity", "0");
        }
        return `當期參考：90° → ${Math.round(90 + extra)}°`;
      }

      case "tkr_slr": {
        const HIP = { x: 180, y: 146 };
        const liftDeg = prog * 30; // 上限 30°
        const rad = (liftDeg * Math.PI) / 180;
        const knee = { x: HIP.x + L_THIGH * Math.cos(rad), y: HIP.y - L_THIGH * Math.sin(rad) };
        const ank = { x: HIP.x + (L_THIGH + L_SHIN) * Math.cos(rad), y: HIP.y - (L_THIGH + L_SHIN) * Math.sin(rad) };
        setD(svg, ".near-thigh", drawTaperedLimb(HIP, knee, 12.5, 9.2));
        setD(svg, ".near-shin", drawTaperedLimb(knee, ank, 9.2, 6.2));
        setPos(svg, ".cap-knee", knee.x, knee.y); setPos(svg, ".piv-knee", knee.x, knee.y);
        setPos(svg, ".cap-ank", ank.x, ank.y);
        setPos(svg, ".slr-lock-ring", knee.x, knee.y);
        const mx = (HIP.x + knee.x) / 2, my = (HIP.y + knee.y) / 2 - 4;
        const qg = q(svg, ".slr-quad");
        qg.setAttribute("cx", mx.toFixed(1)); qg.setAttribute("cy", my.toFixed(1));
        qg.setAttribute("transform", `rotate(${(-liftDeg).toFixed(1)} ${mx.toFixed(1)} ${my.toFixed(1)})`);
        const quadOn = phase === "static" || phase === "lock" || phase === "in" || phase === "hold" ? 0.9 : phase === "out" ? 0.65 : 0.15;
        qg.setAttribute("opacity", quadOn);
        q(svg, ".slr-lock-ring").setAttribute("opacity", quadOn);
        const fx = ank.x - 16 * Math.sin(rad), fy = ank.y - 16 * Math.cos(rad);
        setD(svg, ".near-foot", drawTaperedLimb(ank, { x: fx, y: fy }, 6.5, 4.8));
        if (liftDeg > 2) {
          const r = 82, ax = HIP.x + r * Math.cos(rad), ay = HIP.y - r * Math.sin(rad);
          setD(svg, ".slr-fan", `M${HIP.x} ${HIP.y} L${HIP.x + r} ${HIP.y} A${r} ${r} 0 0 0 ${ax.toFixed(1)} ${ay.toFixed(1)} Z`);
          setD(svg, ".slr-arc", `M${HIP.x + r} ${HIP.y} A${r} ${r} 0 0 0 ${ax.toFixed(1)} ${ay.toFixed(1)}`);
        } else {
          setD(svg, ".slr-fan", ""); setD(svg, ".slr-arc", "");
        }
        return `抬高參考：${Math.round(liftDeg)}°（上限 30°）`;
      }

      default:
        return "";
    }
  }

  /**
   * 獨立雙視角手貼牆肩外轉伸展渲染器（無縫整合自 wall_external_rotation.html）
   * - 視角一：俯視圖（Top-Down 橫切面，剛體前臂貼牆＋對側腳跨前＋軀幹遠離牆面旋轉，純座標鏡像不反字）
   * - 視角二：正面 90° 姿勢檢核圖（肩峰水平防聳肩紅線＋上臂貼身基準線＋代償錯誤對照）
   */
  function renderWallErDualView(topSvg, frontSvg, opts) {
    if (!topSvg || !frontSvg) return { curDeg: 0 };
    const { side, sensitivity, compensationError, prog, phase, holdRatio } = opts;
    const isLeft = side === "left";
    const isErr = !!compensationError;
    const W = 420;
    const mx = (x) => (isLeft ? W - x : x);
    const rotSign = isLeft ? 1 : -1;
    const affSign = isLeft ? -1 : 1;

    const maxDegMap = { high: 8, moderate: 28, low: 42 };
    const maxDeg = maxDegMap[sensitivity] || 28;
    const curDeg = prog * maxDeg;
    const rad = (rotSign * curDeg * Math.PI) / 180;

    /* ---- 視角一：俯視圖 Top-Down ---- */
    const wallX = isLeft ? 54 : 308;
    const wallFaceX = isLeft ? 112 : 308;
    const cx = mx(204);
    const cy = 154;

    const rotPt = (dx, dy) => ({
      x: cx + dx * Math.cos(rad) - dy * Math.sin(rad),
      y: cy + dx * Math.sin(rad) + dy * Math.cos(rad)
    });

    const shAff = rotPt(affSign * 52, 0);
    const shCon = rotPt(-affSign * 52, 0);

    const errAmt = isErr ? prog : 0;
    const wallAnchorX = mx(298);
    const elbowTop = isErr
      ? { x: shAff.x + affSign * (24 + errAmt * 18), y: shAff.y + 18 + errAmt * 16 }
      : { x: wallAnchorX, y: Math.max(114, shAff.y + 8) };
    const palmTop = isErr
      ? { x: wallAnchorX - affSign * (errAmt * 26), y: 72 + errAmt * 14 }
      : { x: wallAnchorX, y: 66 };

    const stepForward = prog * 38;
    const footCon = { x: mx(170), y: 152 - stepForward };
    const footAff = { x: mx(234), y: 162 };

    const axisLen = 92;
    const startAxisEnd = { x: cx, y: cy - axisLen };
    const curAxisEnd = { x: cx + axisLen * Math.sin(rad), y: cy - axisLen * Math.cos(rad) };
    const arcSweep = isLeft ? 1 : 0;
    const angleFanD =
      curDeg > 1.2
        ? `M${cx} ${cy} L${startAxisEnd.x} ${startAxisEnd.y} A${axisLen} ${axisLen} 0 0 ${arcSweep} ${curAxisEnd.x.toFixed(1)} ${curAxisEnd.y.toFixed(1)} Z`
        : "";
    const angleArcD =
      curDeg > 1.2
        ? `M${startAxisEnd.x} ${startAxisEnd.y} A${axisLen} ${axisLen} 0 0 ${arcSweep} ${curAxisEnd.x.toFixed(1)} ${curAxisEnd.y.toFixed(1)}`
        : "";
    const breathR = phase === "hold" ? 102 + Math.sin(holdRatio * Math.PI * 6) * 4 : 0;
    const breathArcD =
      phase === "hold" && curDeg > 1.2
        ? `M${cx} ${(cy - breathR).toFixed(1)} A${breathR.toFixed(1)} ${breathR.toFixed(1)} 0 0 ${arcSweep} ${(cx + breathR * Math.sin(rad)).toFixed(1)} ${(cy - breathR * Math.cos(rad)).toFixed(1)}`
        : "";

    const limbMain = isErr ? "#DC2626" : "#2563EB";
    const limbDark = isErr ? "#B91C1C" : "#1D4ED8";
    const limbTip = isErr ? "#991B1B" : "#1E40AF";
    const ghostShAff = { x: mx(256), y: 154 };
    const ghostShCon = { x: mx(152), y: 154 };

    topSvg.innerHTML = `
      <defs>
        <filter id="wer-top-sh" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="2.5" stdDeviation="2.2" flood-color="#0f172a" flood-opacity="0.18"/>
        </filter>
      </defs>
      <rect width="420" height="260" fill="#F8FAFC"/>
      <path d="M${wallX} 26 L${wallX + 58} 26 L${wallX + 58} 214 L${wallX} 214 Z" fill="#CBD5E1" stroke="#475569" stroke-width="2"/>
      <path d="M${isLeft ? 20 : 308} 26 L${isLeft ? 112 : 400} 26 L${isLeft ? 112 : 400} 48 L${isLeft ? 20 : 308} 48 Z" fill="#94A3B8" stroke="#475569" stroke-width="1.8"/>
      <line x1="${wallFaceX}" y1="26" x2="${wallFaceX}" y2="214" stroke="#334155" stroke-width="3.2"/>
      <circle cx="${wallFaceX}" cy="66" r="5" fill="#0F766E" stroke="#FFFFFF" stroke-width="1.8"/>
      <text x="${mx(344)}" y="70" text-anchor="middle" font-size="11.5" font-weight="800" fill="#334155">牆角固定點</text>
      <g opacity="0.15">
        <path d="${drawTaperedLimb(ghostShCon, ghostShAff, 18, 18)}" fill="#334155"/>
        <path d="${drawTaperedLimb(ghostShAff, { x: wallAnchorX, y: 158 }, 11, 8.5)}" fill="#2563EB"/>
        <path d="${drawTaperedLimb({ x: wallAnchorX, y: 158 }, { x: wallAnchorX, y: 66 }, 8.5, 6.2)}" fill="#2563EB"/>
      </g>
      <line x1="${cx}" y1="${cy}" x2="${startAxisEnd.x}" y2="${startAxisEnd.y}" stroke="#64748B" stroke-width="1.8" stroke-dasharray="5 5"/>
      <text x="${cx}" y="${startAxisEnd.y - 8}" text-anchor="middle" font-size="10.5" font-weight="700" fill="#64748B">起始正面朝向</text>
      <path d="${angleFanD}" fill="${isErr ? "rgba(220,38,38,0.16)" : "rgba(37,99,235,0.18)"}"/>
      <path d="${angleArcD}" fill="none" stroke="${limbMain}" stroke-width="2.8" stroke-linecap="round"/>
      ${breathArcD ? `<path d="${breathArcD}" fill="none" stroke="rgba(37,99,235,0.45)" stroke-width="2.6" stroke-dasharray="6 5"/>` : ""}
      <line x1="${cx}" y1="${cy}" x2="${curAxisEnd.x.toFixed(1)}" y2="${curAxisEnd.y.toFixed(1)}" stroke="${limbMain}" stroke-width="2.6" stroke-linecap="round"/>
      <ellipse cx="${footCon.x}" cy="${footCon.y.toFixed(1)}" rx="11" ry="22" fill="#CBD5E1" stroke="#94A3B8" stroke-width="1.6"/>
      <ellipse cx="${footAff.x}" cy="${footAff.y}" rx="11" ry="19" fill="#E2E8F0" stroke="#94A3B8" stroke-width="1.4"/>
      <text x="${mx(114)}" y="${(footCon.y - 6).toFixed(1)}" text-anchor="middle" font-size="11.5" font-weight="800" fill="#475569">對側腳跨前</text>
      <line x1="${mx(142)}" y1="${(footCon.y - 6).toFixed(1)}" x2="${mx(158)}" y2="${(footCon.y - 2).toFixed(1)}" stroke="#64748B" stroke-width="1.4"/>
      <path d="${drawTaperedLimb(shCon, { x: shCon.x - affSign * 16, y: shCon.y + 24 }, 10, 7.2)}" fill="#CBD5E1"/>
      <circle cx="${shCon.x.toFixed(1)}" cy="${shCon.y.toFixed(1)}" r="9" fill="#CBD5E1"/>
      <path d="${drawTaperedLimb(shCon, shAff, 19, 19)}" fill="#475569"/>
      <circle cx="${cx}" cy="${cy}" r="18" fill="#334155" stroke="#64748B" stroke-width="1.8"/>
      <polygon points="${(cx + 22 * Math.sin(rad)).toFixed(1)},${(cy - 22 * Math.cos(rad)).toFixed(1)} ${(cx + 15 * Math.sin(rad - 0.36)).toFixed(1)},${(cy - 15 * Math.cos(rad - 0.36)).toFixed(1)} ${(cx + 15 * Math.sin(rad + 0.36)).toFixed(1)},${(cy - 15 * Math.cos(rad + 0.36)).toFixed(1)}" fill="#94A3B8"/>
      <g filter="url(#wer-top-sh)">
        <path d="${drawTaperedLimb(shAff, elbowTop, 11.5, 8.8)}" fill="${limbMain}"/>
        <path d="${drawTaperedLimb(elbowTop, palmTop, 8.8, 6.4)}" fill="${limbDark}"/>
        <circle cx="${shAff.x.toFixed(1)}" cy="${shAff.y.toFixed(1)}" r="10.2" fill="${limbDark}"/>
        <circle cx="${elbowTop.x.toFixed(1)}" cy="${elbowTop.y.toFixed(1)}" r="8.2" fill="${limbDark}"/>
        <circle cx="${palmTop.x.toFixed(1)}" cy="${palmTop.y.toFixed(1)}" r="6.4" fill="${limbTip}"/>
        <circle cx="${shAff.x.toFixed(1)}" cy="${shAff.y.toFixed(1)}" r="3" fill="#FFFFFF"/>
        <circle cx="${elbowTop.x.toFixed(1)}" cy="${elbowTop.y.toFixed(1)}" r="2.8" fill="#FFFFFF"/>
        <circle cx="${palmTop.x.toFixed(1)}" cy="${palmTop.y.toFixed(1)}" r="2.4" fill="#FFFFFF"/>
      </g>
      ${
        isErr
          ? `<line x1="${palmTop.x.toFixed(1)}" y1="${palmTop.y.toFixed(1)}" x2="${wallFaceX}" y2="${palmTop.y.toFixed(1)}" stroke="#DC2626" stroke-width="2.4" stroke-dasharray="4 3"/>
             <rect x="16" y="216" width="388" height="34" rx="8" fill="#FEF2F2" stroke="#DC2626" stroke-width="1.8"/>
             <text x="210" y="238" text-anchor="middle" font-size="11.5" font-weight="800" fill="#B91C1C">❌ 常見錯誤：手肘離身外張、前臂歪斜離牆，失去關節囊牽拉效果</text>`
          : `<text x="${mx(354)}" y="142" text-anchor="middle" font-size="11.5" font-weight="800" fill="#1D4ED8">患側前臂</text>
             <text x="${mx(354)}" y="158" text-anchor="middle" font-size="11.5" font-weight="800" fill="#1D4ED8">剛體貼牆</text>
             <rect x="28" y="220" width="364" height="28" rx="14" fill="#EFF6FF" stroke="#BFDBFE"/>
             <text x="210" y="239" text-anchor="middle" font-size="11.5" font-weight="800" fill="#1E40AF">${isLeft ? "左肩患側：右腳跨前 → 軀幹順時針右轉（遠離左側牆）" : "右肩患側：左腳跨前 → 軀幹逆時針左轉（遠離右側牆）"}</text>`
      }
    `;

    /* ---- 視角二：正面 90° 姿勢檢核圖 ---- */
    const fCx = 210;
    const redLineY = 82;
    const baseShY = 98;
    const hikePx = isErr ? prog * 26 : 0;
    const flarePx = isErr ? prog * 34 : 0;
    const fAffSh = { x: mx(254), y: baseShY - hikePx };
    const fConSh = { x: mx(166), y: baseShY };
    const ribLineX = mx(256);
    const fAffEl = { x: mx(258) + affSign * flarePx, y: 164 - hikePx * 0.72 };
    const forearmProj = 44 + prog * 14;
    const fAffWr = { x: fAffEl.x + affSign * forearmProj, y: fAffEl.y - (isErr ? 10 * prog : 2) };
    const fConEl = { x: mx(154), y: 164 };
    const fConWr = { x: mx(148), y: 214 };

    const sq = 13;
    const sqX = fAffEl.x + affSign * sq;
    const sqY = fAffEl.y - sq;
    const square90D = !isErr ? `M${fAffEl.x.toFixed(1)} ${sqY.toFixed(1)} L${sqX.toFixed(1)} ${sqY.toFixed(1)} L${sqX.toFixed(1)} ${fAffEl.y.toFixed(1)}` : "";

    frontSvg.innerHTML = `
      <defs>
        <filter id="wer-fr-sh" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="2.5" stdDeviation="2.2" flood-color="#0f172a" flood-opacity="0.18"/>
        </filter>
      </defs>
      <rect width="420" height="260" fill="${isErr ? "#FFF7F7" : "#F8FAFC"}"/>
      <line x1="20" y1="${redLineY}" x2="400" y2="${redLineY}" stroke="#DC2626" stroke-width="2.6" stroke-dasharray="8 6"/>
      <rect x="18" y="48" width="142" height="26" rx="13" fill="#DC2626"/>
      <text x="89" y="65" text-anchor="middle" font-size="11.5" font-weight="800" fill="#FFFFFF">水平防聳肩紅線</text>
      <line x1="${ribLineX}" y1="88" x2="${ribLineX}" y2="210" stroke="${isErr ? "#DC2626" : "#0F766E"}" stroke-width="2.2" stroke-dasharray="5 4"/>
      <path d="${drawTaperedLimb(fConSh, fConEl, 10.5, 8)}" fill="#CBD5E1"/>
      <path d="${drawTaperedLimb(fConEl, fConWr, 8, 6)}" fill="#CBD5E1"/>
      <circle cx="${fConSh.x}" cy="${fConSh.y}" r="9.5" fill="#CBD5E1"/>
      <circle cx="${fConEl.x}" cy="${fConEl.y}" r="7.5" fill="#CBD5E1"/>
      <circle cx="${fCx}" cy="46" r="19" fill="#475569"/>
      <rect x="${fCx - 7}" y="63" width="14" height="16" rx="5" fill="#475569"/>
      <path d="M164 88 Q210 78 256 88 L248 214 Q210 222 172 214 Z" fill="#475569"/>
      ${!isErr ? `<ellipse cx="${mx(252)}" cy="144" rx="7" ry="14" fill="#99F6E4" stroke="#0F766E" stroke-width="1.5"/>` : ""}
      ${square90D ? `<path d="${square90D}" fill="none" stroke="#2563EB" stroke-width="2"/>` : ""}
      <g filter="url(#wer-fr-sh)">
        <path d="${drawTaperedLimb(fAffSh, fAffEl, 12, 9)}" fill="${limbMain}"/>
        <path d="${drawTaperedLimb(fAffEl, fAffWr, 9, 6.8)}" fill="${limbDark}"/>
        <circle cx="${fAffSh.x.toFixed(1)}" cy="${fAffSh.y.toFixed(1)}" r="10.8" fill="${limbDark}"/>
        <circle cx="${fAffEl.x.toFixed(1)}" cy="${fAffEl.y.toFixed(1)}" r="8.6" fill="${limbDark}"/>
        <circle cx="${fAffWr.x.toFixed(1)}" cy="${fAffWr.y.toFixed(1)}" r="6.8" fill="${limbTip}"/>
        <circle cx="${fAffSh.x.toFixed(1)}" cy="${fAffSh.y.toFixed(1)}" r="3.2" fill="#FFFFFF"/>
        <circle cx="${fAffEl.x.toFixed(1)}" cy="${fAffEl.y.toFixed(1)}" r="2.8" fill="#FFFFFF"/>
        <circle cx="${fAffWr.x.toFixed(1)}" cy="${fAffWr.y.toFixed(1)}" r="2.4" fill="#FFFFFF"/>
      </g>
      <text x="${(fAffEl.x + affSign * 22).toFixed(1)}" y="${(fAffEl.y + 22).toFixed(1)}" text-anchor="middle" font-size="13" font-weight="900" fill="${limbDark}">90°</text>
      ${
        isErr
          ? `<line x1="${fAffSh.x}" y1="${baseShY}" x2="${fAffSh.x}" y2="${(fAffSh.y - 16).toFixed(1)}" stroke="#DC2626" stroke-width="2.8"/>
             <polygon points="${fAffSh.x},${(fAffSh.y - 22).toFixed(1)} ${fAffSh.x - 5},${(fAffSh.y - 12).toFixed(1)} ${fAffSh.x + 5},${(fAffSh.y - 12).toFixed(1)}" fill="#DC2626"/>
             <rect x="${mx(318) - 68}" y="22" width="136" height="26" rx="13" fill="#DC2626"/>
             <text x="${mx(318)}" y="39" text-anchor="middle" font-size="11.5" font-weight="800" fill="#FFFFFF">❌ 聳肩頂破紅線！</text>
             <line x1="${ribLineX}" y1="162" x2="${(fAffEl.x - affSign * 8).toFixed(1)}" y2="162" stroke="#DC2626" stroke-width="3"/>
             <text x="${mx(332)}" y="206" text-anchor="middle" font-size="11.5" font-weight="800" fill="#B91C1C">❌ 手肘外張離開肋骨</text>
             <rect x="20" y="222" width="380" height="28" rx="8" fill="#FEF2F2" stroke="#DC2626" stroke-width="1.6"/>
             <text x="210" y="240" text-anchor="middle" font-size="11" font-weight="800" fill="#B91C1C">請放鬆肩膀低於紅線，並將手肘收緊貼回肋骨側邊</text>`
          : `<rect x="${mx(322) - 68}" y="44" width="136" height="26" rx="13" fill="#DCFCE7" stroke="#16A34A" stroke-width="1.5"/>
             <text x="${mx(322)}" y="61" text-anchor="middle" font-size="11.5" font-weight="800" fill="#166534">✓ 肩低於紅線・無聳肩</text>
             <text x="${mx(332)}" y="128" text-anchor="middle" font-size="11.5" font-weight="800" fill="#0F766E">上臂貼身基準線 ✓</text>
             <rect x="34" y="222" width="352" height="28" rx="14" fill="#F0FDF4" stroke="#86EFAC"/>
             <text x="210" y="240" text-anchor="middle" font-size="11.5" font-weight="800" fill="#166534">✓ 標準檢核通過：手肘 90° 緊貼胸廓・有效伸展關節囊</text>`
      }
    `;

    return { curDeg: Math.round(curDeg) };
  }

  /**
   * 參考 Magee 骨科物理治療評估（第七版）圖 5.33（肩關節）與圖 12.30（膝關節）
   * 繪製兩張並排靜態示意圖：分別代表「屈曲（Flexion）」與「伸直（Extension）」角度
   */
  function buildMageeDualDiagramHtml(condition) {
    if (condition === "shoulder") {
      // 肩關節：參考 Magee 第七版 圖 5.33（p. 300, 302）側面站姿前屈曲 160°–180° 與伸直 50°–60°
      const sh = { x: 176, y: 112 };
      const rArc = 62;
      // 前屈曲 170° (從正下方 0° 往前上方逆時針劃至頭頂 160°–180°)
      const flexRad = (170 * Math.PI) / 180; // 0° = 向下 (+y), 前方為 +x
      const flexEnd = { x: sh.x + 86 * Math.sin(flexRad), y: sh.y + 86 * Math.cos(flexRad) };
      const flexMid = { x: sh.x + 46 * Math.sin(flexRad), y: sh.y + 46 * Math.cos(flexRad) };
      const flexArcEnd = { x: sh.x + rArc * Math.sin(flexRad), y: sh.y + rArc * Math.cos(flexRad) };
      // 120° 日常自理參考線
      const funcRad = (120 * Math.PI) / 180;
      const funcEnd = { x: sh.x + 76 * Math.sin(funcRad), y: sh.y + 76 * Math.cos(funcRad) };

      // 伸直 55° (從正下方 0° 往後方 -x 劃至 50°–60°)
      const extRad = (55 * Math.PI) / 180;
      const extEnd = { x: sh.x - 84 * Math.sin(extRad), y: sh.y + 84 * Math.cos(extRad) };
      const extMid = { x: sh.x - 45 * Math.sin(extRad), y: sh.y + 45 * Math.cos(extRad) };
      const extArcEnd = { x: sh.x - rArc * Math.sin(extRad), y: sh.y + rArc * Math.cos(extRad) };

      const baseBody = `
        <line x1="34" y1="234" x2="346" y2="234" stroke="#CBD5E1" stroke-width="2"/>
        <!-- 側面站姿軀幹與頭部（朝右） -->
        <circle cx="178" cy="64" r="18" fill="#475569"/>
        <path d="M194 60 L201 66 L195 70 Z" fill="#475569"/>
        <rect x="171" y="80" width="13" height="14" rx="4" fill="#475569"/>
        <path d="M158 96 Q178 90 194 98 L192 184 Q176 190 160 184 Z" fill="#475569"/>
        <path d="${drawTaperedLimb({ x: 170, y: 184 }, { x: 168, y: 232 }, 12, 9)}" fill="#CBD5E1"/>
        <path d="${drawTaperedLimb({ x: 182, y: 184 }, { x: 184, y: 232 }, 12.5, 9.5)}" fill="#64748B"/>
        <!-- 0° 垂直基準虛線與起始垂放手臂殘影 -->
        <line x1="${sh.x}" y1="22" x2="${sh.x}" y2="212" stroke="#64748B" stroke-width="1.6" stroke-dasharray="5 4"/>
        <path d="${drawTaperedLimb(sh, { x: sh.x, y: sh.y + 84 }, 9.5, 6)}" fill="#94A3B8" opacity="0.28"/>
        <text x="${sh.x}" y="226" text-anchor="middle" font-size="11.5" font-weight="800" fill="#475569">0° 起始自然垂放</text>
      `;

      return {
        leftTitle: "圖一｜肩關節前屈曲（Flexion）",
        leftBadge: "正常參考：160°～180°",
        leftBadgeClass: "badge-arom",
        leftSvg: `
          <svg viewBox="0 0 380 245" role="img" aria-label="肩關節前屈曲角度靜態示意圖：0度至160至180度">
            <rect width="380" height="245" fill="#F8FAFC"/>
            ${baseBody}
            <!-- 前屈曲扇形 (0° → 170° 向前上舉) -->
            <path d="M${sh.x} ${sh.y} L${sh.x} ${sh.y + rArc} A${rArc} ${rArc} 0 0 0 ${flexArcEnd.x.toFixed(1)} ${flexArcEnd.y.toFixed(1)} Z" fill="rgba(22,163,74,0.18)"/>
            <path d="M${sh.x} ${sh.y + rArc} A${rArc} ${rArc} 0 0 0 ${flexArcEnd.x.toFixed(1)} ${flexArcEnd.y.toFixed(1)}" fill="none" stroke="#16A34A" stroke-width="3" stroke-linecap="round"/>
            <!-- 120° 日常自理虛線 -->
            <line x1="${sh.x}" y1="${sh.y}" x2="${funcEnd.x.toFixed(1)}" y2="${funcEnd.y.toFixed(1)}" stroke="#0F766E" stroke-width="1.8" stroke-dasharray="4 3"/>
            <text x="${(funcEnd.x + 8).toFixed(1)}" y="${(funcEnd.y + 4).toFixed(1)}" font-size="10.5" font-weight="800" fill="#0F766E">118°～120° 日常自理</text>
            <!-- 目標高舉手臂 -->
            <path d="${drawTaperedLimb(sh, flexMid, 10, 7.6)}" fill="#16A34A"/>
            <path d="${drawTaperedLimb(flexMid, flexEnd, 7.6, 5.6)}" fill="#15803D"/>
            <circle cx="${sh.x}" cy="${sh.y}" r="9.5" fill="#15803D"/>
            <circle cx="${flexMid.x.toFixed(1)}" cy="${flexMid.y.toFixed(1)}" r="7.4" fill="#15803D"/>
            <circle cx="${sh.x}" cy="${sh.y}" r="3" fill="#FFFFFF"/>
            <!-- 標註 -->
            <rect x="218" y="14" width="148" height="36" rx="9" fill="#DCFCE7" stroke="#16A34A" stroke-width="1.6"/>
            <text x="292" y="30" text-anchor="middle" font-size="11.5" font-weight="900" fill="#166534">前屈曲（往前高舉）</text>
            <text x="292" y="44" text-anchor="middle" font-size="11" font-weight="800" fill="#15803D">正常參考 160°～180°</text>
            <text x="256" y="138" font-size="11" font-weight="800" fill="#15803D">↗ 往前上舉方向</text>
          </svg>
        `,
        rightTitle: "圖二｜肩關節伸直（Extension）",
        rightBadge: "正常參考：50°～60°",
        rightBadgeClass: "badge-prom",
        rightSvg: `
          <svg viewBox="0 0 380 245" role="img" aria-label="肩關節伸直角度靜態示意圖：0度至50至60度">
            <rect width="380" height="245" fill="#F8FAFC"/>
            ${baseBody}
            <!-- 伸直扇形 (0° → 55° 向後伸展) -->
            <path d="M${sh.x} ${sh.y} L${sh.x} ${sh.y + rArc} A${rArc} ${rArc} 0 0 1 ${extArcEnd.x.toFixed(1)} ${extArcEnd.y.toFixed(1)} Z" fill="rgba(37,99,235,0.2)"/>
            <path d="M${sh.x} ${sh.y + rArc} A${rArc} ${rArc} 0 0 1 ${extArcEnd.x.toFixed(1)} ${extArcEnd.y.toFixed(1)}" fill="none" stroke="#2563EB" stroke-width="3" stroke-linecap="round"/>
            <!-- 目標向後伸展手臂 -->
            <path d="${drawTaperedLimb(sh, extMid, 10, 7.6)}" fill="#2563EB"/>
            <path d="${drawTaperedLimb(extMid, extEnd, 7.6, 5.6)}" fill="#1D4ED8"/>
            <circle cx="${sh.x}" cy="${sh.y}" r="9.5" fill="#1D4ED8"/>
            <circle cx="${extMid.x.toFixed(1)}" cy="${extMid.y.toFixed(1)}" r="7.4" fill="#1D4ED8"/>
            <circle cx="${sh.x}" cy="${sh.y}" r="3" fill="#FFFFFF"/>
            <!-- 標註 -->
            <rect x="16" y="14" width="144" height="36" rx="9" fill="#DBEAFE" stroke="#2563EB" stroke-width="1.6"/>
            <text x="88" y="30" text-anchor="middle" font-size="11.5" font-weight="900" fill="#1E40AF">伸直（手臂後伸）</text>
            <text x="88" y="44" text-anchor="middle" font-size="11" font-weight="800" fill="#1D4ED8">正常參考 50°～60°</text>
            <text x="58" y="168" font-size="11" font-weight="800" fill="#1D4ED8">↙ 往後伸展</text>
            <text x="278" y="114" text-anchor="middle" font-size="10.5" font-weight="700" fill="#64748B">軀幹保持直立</text>
            <text x="278" y="130" text-anchor="middle" font-size="10.5" font-weight="700" fill="#64748B">不前傾、不圓肩</text>
          </svg>
        `
      };
    }

    // 膝關節：參考 Magee 第七版 圖 12.30 (A) 伸直、(B) 彎曲（p. 888–889）仰躺平放 0° 與屈膝 0°–135°
    const HIP = { x: 152, y: 150 };
    const L1 = 84;
    const L2 = 78;
    const extKnee = { x: HIP.x + L1, y: HIP.y };
    const extAnk = { x: HIP.x + L1 + L2, y: HIP.y };

    // 屈曲 135° (透過餘弦定理計算 2-Link IK 腳跟貼床彎曲至 135°)
    const rad135 = ((180 - 135) * Math.PI) / 180;
    const dist135 = Math.sqrt(L1 * L1 + L2 * L2 - 2 * L1 * L2 * Math.cos(rad135));
    const flexIK = solveTwoLinkIK(HIP, { x: HIP.x + dist135, y: HIP.y }, L1, L2, -1);

    const v1x = HIP.x - flexIK.mid.x, v1y = HIP.y - flexIK.mid.y;
    const v2x = flexIK.end.x - flexIK.mid.x, v2y = flexIK.end.y - flexIK.mid.y;
    const a1 = Math.atan2(v1y, v1x);
    const a2 = Math.atan2(v2y, v2x);
    const rK = 34;
    const arcX1 = flexIK.mid.x + rK * Math.cos(a1);
    const arcY1 = flexIK.mid.y + rK * Math.sin(a1);
    const arcX2 = flexIK.mid.x + rK * Math.cos(a2);
    const arcY2 = flexIK.mid.y + rK * Math.sin(a2);

    const supineBed = `
      <!-- 檢查床與枕頭（對齊 Magee 圖 12.30 仰躺姿勢） -->
      <rect x="14" y="164" width="352" height="24" rx="5" fill="#E2E8F0" stroke="#94A3B8" stroke-width="1.6"/>
      <path d="M22 164 Q28 138 56 136 Q82 136 88 164 Z" fill="#FFFFFF" stroke="#94A3B8" stroke-width="1.5"/>
      <!-- 遠側健腿平放 -->
      <path d="${drawTaperedLimb({ x: 150, y: 152 }, { x: 234, y: 152 }, 12, 8.8)}" fill="#CBD5E1"/>
      <path d="${drawTaperedLimb({ x: 234, y: 152 }, { x: 312, y: 152 }, 8.8, 6.2)}" fill="#CBD5E1"/>
      <!-- 軀幹與頭部 -->
      <circle cx="58" cy="134" r="16" fill="#475569"/>
      <path d="M80 138 Q116 130 152 138 Q162 140 162 150 Q162 162 152 162 L80 162 Q70 160 72 148 Q73 140 80 138 Z" fill="#475569"/>
    `;

    return {
      leftTitle: "圖一｜膝關節伸直（Extension）",
      leftBadge: "目標完全伸直：0°（過伸 0°～15°）",
      leftBadgeClass: "badge-prom",
      leftSvg: `
        <svg viewBox="0 0 380 245" role="img" aria-label="膝關節伸直角度靜態示意圖：0度完全伸直">
          <rect width="380" height="245" fill="#F8FAFC"/>
          ${supineBed}
          <!-- 0° 水平完全伸直基準線 -->
          <line x1="142" y1="150" x2="342" y2="150" stroke="#0F766E" stroke-width="2" stroke-dasharray="6 4"/>
          <!-- 完全伸直患腿 -->
          <path d="${drawTaperedLimb(HIP, extKnee, 13.5, 9.8)}" fill="#2563EB"/>
          <path d="${drawTaperedLimb(extKnee, extAnk, 9.8, 6.8)}" fill="#1D4ED8"/>
          <path d="M${extAnk.x - 3} ${extAnk.y + 6} L${extAnk.x + 6} ${extAnk.y + 6} L${extAnk.x + 14} ${extAnk.y - 20} Q${extAnk.x + 9} ${extAnk.y - 24} ${extAnk.x + 5} ${extAnk.y - 16} L${extAnk.x - 4} ${extAnk.y + 2} Z" fill="#1E40AF"/>
          <circle cx="${HIP.x}" cy="${HIP.y}" r="12" fill="#2563EB"/>
          <circle cx="${extKnee.x}" cy="${extKnee.y}" r="9.6" fill="#1D4ED8"/>
          <circle cx="${extAnk.x}" cy="${extAnk.y}" r="6.8" fill="#1D4ED8"/>
          <circle cx="${extKnee.x}" cy="${extKnee.y}" r="3" fill="#FFFFFF"/>
          <!-- 向上勾腳伸直指示箭頭（呼應圖 12.30 A） -->
          <path d="M276 126 Q284 114 294 108" fill="none" stroke="#1D4ED8" stroke-width="2.4" stroke-linecap="round"/>
          <polygon points="300,104 289,105 294,114" fill="#1D4ED8"/>
          <text x="236" y="128" text-anchor="middle" font-size="13" font-weight="900" fill="#0F766E">0° 完全打直</text>
          <rect x="16" y="14" width="234" height="40" rx="9" fill="#DBEAFE" stroke="#2563EB" stroke-width="1.6"/>
          <text x="133" y="31" text-anchor="middle" font-size="11.5" font-weight="900" fill="#1E40AF">膝關節伸直（0° 最優先）</text>
          <text x="133" y="46" text-anchor="middle" font-size="10.5" font-weight="700" fill="#1D4ED8">正常接近 0°（部分可達 -15° 過度伸直）</text>
          <text x="190" y="216" text-anchor="middle" font-size="11" font-weight="800" fill="#0F766E">✓ 達到 0° 完全伸直，站立與走路最省力不跛行</text>
        </svg>
      `,
      rightTitle: "圖二｜膝關節屈曲／彎曲（Flexion）",
      rightBadge: "正常完全彎曲：0°～135°",
      rightBadgeClass: "badge-arom",
      rightSvg: `
        <svg viewBox="0 0 380 245" role="img" aria-label="膝關節屈曲角度靜態示意圖：0度至135度">
          <rect width="380" height="245" fill="#F8FAFC"/>
          ${supineBed}
          <!-- 0° 起始平放殘影 -->
          <path d="${drawTaperedLimb(HIP, extKnee, 13, 9.5)}" fill="#16A34A" opacity="0.14"/>
          <path d="${drawTaperedLimb(extKnee, extAnk, 9.5, 6.5)}" fill="#16A34A" opacity="0.14"/>
          <!-- 腳跟貼床滑動方向虛線 -->
          <line x1="${flexIK.end.x.toFixed(1)}" y1="158" x2="${extAnk.x}" y2="158" stroke="#16A34A" stroke-width="2" stroke-dasharray="5 4"/>
          <!-- 角度扇形 (135°) -->
          <path d="M${flexIK.mid.x.toFixed(1)} ${flexIK.mid.y.toFixed(1)} L${arcX1.toFixed(1)} ${arcY1.toFixed(1)} A${rK} ${rK} 0 0 0 ${arcX2.toFixed(1)} ${arcY2.toFixed(1)} Z" fill="rgba(22,163,74,0.2)"/>
          <path d="M${arcX1.toFixed(1)} ${arcY1.toFixed(1)} A${rK} ${rK} 0 0 0 ${arcX2.toFixed(1)} ${arcY2.toFixed(1)}" fill="none" stroke="#16A34A" stroke-width="2.8"/>
          <!-- 屈曲目標患腿（呼應圖 12.30 B 腳跟滑向臀部彎曲） -->
          <path d="${drawTaperedLimb(HIP, flexIK.mid, 13.5, 9.8)}" fill="#16A34A"/>
          <path d="${drawTaperedLimb(flexIK.mid, flexIK.end, 9.8, 6.8)}" fill="#15803D"/>
          <path d="M${(flexIK.end.x - 4).toFixed(1)} ${(flexIK.end.y - 2).toFixed(1)} L${(flexIK.end.x + 8).toFixed(1)} ${(flexIK.end.y - 3).toFixed(1)} L${(flexIK.end.x + 26).toFixed(1)} ${(flexIK.end.y + 5).toFixed(1)} Q${(flexIK.end.x + 28).toFixed(1)} ${(flexIK.end.y + 10).toFixed(1)} ${(flexIK.end.x + 22).toFixed(1)} ${(flexIK.end.y + 11).toFixed(1)} L${(flexIK.end.x - 5).toFixed(1)} ${(flexIK.end.y + 10).toFixed(1)} Z" fill="#166534"/>
          <circle cx="${HIP.x}" cy="${HIP.y}" r="12" fill="#16A34A"/>
          <circle cx="${flexIK.mid.x.toFixed(1)}" cy="${flexIK.mid.y.toFixed(1)}" r="9.6" fill="#15803D"/>
          <circle cx="${flexIK.end.x.toFixed(1)}" cy="${flexIK.end.y.toFixed(1)}" r="6.8" fill="#15803D"/>
          <circle cx="${flexIK.mid.x.toFixed(1)}" cy="${flexIK.mid.y.toFixed(1)}" r="3" fill="#FFFFFF"/>
          <text x="${flexIK.mid.x.toFixed(1)}" y="${(flexIK.mid.y - 16).toFixed(1)}" text-anchor="middle" font-size="13" font-weight="900" fill="#15803D">最高 135°</text>
          <rect x="206" y="14" width="160" height="54" rx="9" fill="#DCFCE7" stroke="#16A34A" stroke-width="1.6"/>
          <text x="286" y="30" text-anchor="middle" font-size="11.5" font-weight="900" fill="#166534">屈曲／彎曲（0°～135°）</text>
          <text x="286" y="45" text-anchor="middle" font-size="10.2" font-weight="700" fill="#15803D">80° 爬樓梯｜90° 坐椅</text>
          <text x="286" y="59" text-anchor="middle" font-size="10.2" font-weight="700" fill="#15803D">117° 綁鞋帶／穿襪子</text>
          <text x="190" y="216" text-anchor="middle" font-size="11" font-weight="800" fill="#15803D">← 腳跟貼床滑向臀部（日常不需強求滿角 135°）</text>
        </svg>
      `
    };
  }

  window.ORTHO_RIG = {
    PROPORTIONS,
    drawTaperedLimb,
    solveTwoLinkIK,
    mount,
    renderFrame,
    renderWallErDualView,
    buildMageeDualDiagramHtml
  };
})();
