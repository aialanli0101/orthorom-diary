/**
 * OrthoROM Diary EBM — 12 項台灣醫院真人影片實測參數資料庫（預先寫死審核）
 * 嚴格遵守台灣物理治療用語：敏感度、牽拉／伸展、膿液、復健、旋轉肌袖、關節囊受限模式、伸直遲滯（Extensor lag）、屈曲攣縮
 */
window.ORTHO_DATA = {
  globalClinicalPrinciple: "推進至微緊繃或些微疼痛的可忍受範圍即可，不聳肩、不憋氣、不施加強壓",

  presets: {
    shoulder: {
      defaultCaseCode: "虛構個案-S01",
      conditionCode: "FROZEN_SHOULDER",
      conditionLabel: "五十肩（沾黏性關節囊炎）",
      guideline: "JOSPT 臨床實證指引",
      stages: [
        {
          id: "high",
          label: "高敏感度（痛 ≥ 7/10、頻繁夜間痛、痛先於緊）",
          shortLabel: "高敏感度（保護期）",
          goalMilestoneIndex: 0,
          painScale: "痛 ≥ 7/10",
          painVsStiff: "痛先於緊（休息／夜間易痛）",
          romGoalLabel: "無痛保護區（不硬拉角度）",
          lifeGoalNote: "目前疼痛敏感度偏高，先以減輕發炎與夜間痛為主，在無痛範圍輕鬆活動即可，切勿硬拉角度。",
          barLeftPct: 0,
          barWidthPct: 34,
          barColorClass: "zone-high",
          barCallout: "高敏感度（痛 ≥ 7/10）：無痛放鬆保護，不強求角度",
          summary: "僅開放無痛 PROM 鐘擺減壓，自動鎖定外轉、爬牆、毛巾操與肩胛肌力訓練",
          bannerType: "info",
          bannerText: "🛡️ 高敏感度保護期：目前關節處於發炎較痛階段，先以溫和鐘擺放鬆為主，已自動鎖定較強的牽拉動作，避免加重夜間痛。"
        },
        {
          id: "moderate",
          label: "中敏感度（痛 4～6/10、間歇夜間痛）",
          shortLabel: "中敏感度（沾黏介入期）",
          goalMilestoneIndex: 1,
          painScale: "痛 4～6/10",
          painVsStiff: "痛與緊同時出現",
          romGoalLabel: "漸進推進約 90°～110°",
          lifeGoalNote: "疼痛已較穩定，可於微緊可忍受範圍溫和伸展，循序恢復穿脫上衣與日常抬手高度。",
          barLeftPct: 50,
          barWidthPct: 12,
          barColorClass: "zone-moderate",
          barCallout: "中敏感度（痛 4～6/10）：循序推進 90°～110° 微緊不聳肩",
          summary: "解鎖推薦手貼牆肩外轉（關節囊受限模式）與手指爬牆，建議運動前熱敷 15 分鐘",
          bannerType: "info",
          bannerText: "🔥 中敏感度期：已開放「手貼牆肩外轉伸展」與「正面／側面手指爬牆」，建議運動前先熱敷 15 分鐘（若關節發熱紅腫請改冰敷）。"
        },
        {
          id: "low",
          label: "低敏感度（痛 ≤ 3/10、AROM ≈ PROM｜全面解鎖）",
          shortLabel: "低敏感度（全面解鎖）",
          goalMilestoneIndex: 2,
          painScale: "痛 ≤ 3/10",
          painVsStiff: "緊大於痛（無夜間痛）",
          romGoalLabel: "日常自理 118°～130°",
          lifeGoalNote: "敏感度已大幅下降，可朝洗頭、梳頭、穿衣等自理角度（118°～130°）穩定推進，無需強求 180°。",
          barLeftPct: 62.2,
          barWidthPct: 10.5,
          barColorClass: "zone-low",
          barCallout: "低敏感度（痛 ≤ 3/10）：118°～130° 日常自理達標線",
          summary: "全面解鎖背後毛巾操內轉牽拉、趴姿肩胛後縮（3-8）與坐姿肩胛下壓（3-9）",
          bannerType: "info",
          bannerText: "🔓 低敏感度期（全面開放）：全部肩部伸展與穩定動作皆已解鎖，可依個人舒適度循序練習並修正聳肩代償。"
        }
      ],
      milestones: [
        {
          stageId: "high",
          title: "高敏感度",
          pain: "痛 ≥ 7/10・痛先於緊",
          deg: "無痛保護（不硬拉）",
          life: "優先減輕夜間痛與發炎"
        },
        {
          stageId: "moderate",
          title: "中敏感度",
          pain: "痛 4～6/10・痛緊同時",
          deg: "漸進 90°～110°",
          life: "穿脫上衣、平舉拿物"
        },
        {
          stageId: "low",
          title: "低敏感度",
          pain: "痛 ≤ 3/10・緊大於痛",
          deg: "自理 118°～130°",
          life: "洗頭梳頭、日常自理達標"
        }
      ],
      homeCarePillars: [
        {
          icon: "🔥",
          title: "運動前熱敷 15 分鐘",
          desc: "溫熱敷有助軟化關節囊與提升牽拉舒適度；若關節局部發熱紅腫或抽痛，請改採冰敷 15 分鐘。"
        },
        {
          icon: "🛏️",
          title: "睡眠擺位減痛",
          desc: "側躺健側時雙手抱枕支撐患側，或仰躺於上臂下方墊折疊小毛巾，有效預防夜間痛醒。"
        },
        {
          icon: "⏱️",
          title: "遵守 2 小時痠痛法則",
          desc: "若復健後疼痛持續超過 2 小時未緩解或夜間痛加劇，代表負荷過強，下次須降階減量。"
        }
      ],
      mageeRef: {
        title: "肩關節標準角度示意圖（屈曲 vs. 伸直）",
        subtitle: "側面站姿對照：正常完整角度供認識方向用，五十肩復健依目前敏感度循序推進，無需強求滿角",
        chips: [
          "前屈曲：160°～180°",
          "伸直（後伸）：50°～60°",
          "外展：170°～180°",
          "外轉：80°～90°",
          "內轉：60°～100°"
        ]
      }
    },
    tkr: {
      defaultCaseCode: "虛構個案-K01",
      conditionCode: "TKR",
      conditionLabel: "全人工膝關節置換（TKR）",
      guideline: "APTA 臨床實證指引",
      weightBearingOptions: [
        { id: "WBAT", label: "WBAT 可忍受承重" },
        { id: "PWB", label: "PWB 部分承重" },
        { id: "NWB", label: "NWB 不承重" }
      ],
      stages: [
        {
          id: "week_0_2",
          label: "第 0～2 週（急性消腫保護期｜參考伸直 0°～5°、彎曲 85°～95°）",
          shortLabel: "術後第 0～2 週",
          goalMilestoneIndex: 2,
          heelSlideRefDeg: 90,
          summary: "置頂腳踝幫浦、坐姿腳踝墊高伸直與股四頭肌等長收縮，鎖定進階坐姿壓彎與直膝抬腿",
          bannerType: "danger",
          bannerText: "🚫 急性期重要警示：嚴禁在膝窩下方墊枕頭，以防發生屈曲攣縮（Flexion Contracture）！請將毛巾墊於腳踝／足跟下方優先達成 0° 完全伸直。"
        },
        {
          id: "week_2_6",
          label: "第 2～6 週（角度突破黃金期｜參考伸直 0°、彎曲 100°～115°）",
          shortLabel: "術後第 2～6 週",
          goalMilestoneIndex: 3,
          heelSlideRefDeg: 110,
          summary: "全面解鎖坐姿膝屈伸壓彎（20s／60s）與直膝抬腿 SLR（30°），持續檢視伸直遲滯",
          bannerType: "info",
          bannerText: "🎯 第 2～6 週（角度進步黃金期）：已開放「坐姿膝關節屈伸」與「直膝抬腿」，請做到微緊可忍受範圍即可，切勿用力硬壓。"
        },
        {
          id: "week_6_12",
          label: "第 6～12 週（功能強化期｜參考伸直 0°、彎曲 115°～120°）",
          shortLabel: "術後第 6～12 週",
          goalMilestoneIndex: 4,
          heelSlideRefDeg: 120,
          summary: "維持 0° 無跛行伸直，朝 115°～120° 低椅起身與腳踏車日常功能邁進",
          bannerType: "info",
          bannerText: "💪 第 6～12 週（功能強化期）：全部動作維持開放，持續練習大腿肌力與完全伸直，讓日常上下樓梯與走路更穩健。"
        }
      ],
      milestones: [
        { deg: "0°", label: "完全伸直（站立走路最優先）" },
        { deg: "80°", label: "爬樓梯（一般高度）" },
        { deg: "90°", label: "穩坐椅子" },
        { deg: "117°", label: "綁鞋帶與穿襪子" },
        { deg: "135°", label: "正常完全彎曲（日常非必須）" }
      ],
      mageeRef: {
        title: "膝關節標準角度示意圖（伸直 vs. 屈曲）",
        subtitle: "仰躺姿勢對照：完全伸直 0° 對站立走路最優先，日常功能多在 80°～117° 即可應付",
        chips: [
          "伸直：0°（生理過伸 0°～15°）",
          "屈曲（彎曲）：0°～135°",
          "爬樓梯：約 80°",
          "坐椅子：約 90°",
          "綁鞋帶／穿襪：約 117°"
        ]
      },
      tkrCare: {
        blueTitle: "🧊 TKR 居家消腫照護：",
        blueText: "每次復健後冰敷膝關節 15～20 分鐘（隔乾毛巾防凍傷）；平躺消腫時將患肢整條墊高高於心臟且維持膝蓋伸直，嚴禁只墊膝窩下。",
        redTitle: "🔴 緊急回診紅燈警訊：",
        redText: "發燒 > 38°C、傷口滲出黃綠色膿液或紅腫熱痛擴大、單側小腿肚劇烈脹痛發燙 → 請立即停止運動並儘速回診就醫！"
      }
    }
  },

  exercises: [
    /* ===================== 五十肩（6 項） ===================== */
    {
      id: "shoulder_pendulum",
      condition: "shoulder",
      name: "鐘擺運動（PROM）",
      romType: "PROM",
      romBadgeText: "PROM 被動關節活動",
      badgeClass: "badge-prom",
      forceColor: "prom",
      angleNote: "軀幹前傾 60°–90°，患手完全垂墜（非主動用力）",
      dosage: "連續平緩畫圈（不硬停）｜每次 5～10 分鐘｜每天 3 回",
      diaryHint: "連續平緩畫圈 5～10 分鐘｜每天 3 回",
      targetSets: 3,
      medicalCenterName: "中國醫藥大學附設醫院（醫學中心）",
      holdDisplay: "連續畫圈（不硬停）",
      freqDisplay: "每次 5～10 分鐘｜每天 3 回",
      cautionPoints: [
        "健手扶穩桌面、上半身前傾 60°～90°，患側手臂完全垂墜放鬆。",
        "由身體重心帶動前後、左右及畫圈，患手不可主動甩動或聳肩。",
        "每練習約 1 分鐘可先直立休息 15 秒，避免腰部痠痛或頭暈。"
      ],
      moveInSec: 2.5,
      holdSec: 0,
      holdOptions: [0],
      moveOutSec: 0,
      repRestSec: 0,
      cycleNote: "連續平緩畫圈（每 60 秒建議直立休息 15 秒）",
      setRestLabel: "每 60 秒建議直立休息 15 秒",
      tabooNote: "動作禁忌：患側手臂不可主動甩動或聳肩，由身體重心帶動前後、左右與畫圈。",
      unlockedIn: ["high", "moderate", "low"],
      recommendedIn: ["high"],
      priorityIn: ["high"],
      lockTitle: "",
      lockReason: "",
      lockFooter: "",
      rigKey: "shoulder_pendulum",
      illustrationSrc: "images/shoulder_pendulum.jpg",
      panelLabels: { left: "左圖｜前傾自然垂墜放鬆", right: "右圖｜身體前後左右晃動帶動畫圈" },
      defaultMode: "svg",
      videos: [
        {
          label: "安德復示範（主推）",
          source: "安德復復健醫療團隊",
          videoId: "irpEPoffrbY",
          chapterBadge: "安德復實證示範",
          durationLabel: "鐘擺示範",
          embedUrl: "https://www.youtube.com/embed/irpEPoffrbY?rel=0",
          watchUrl: "https://www.youtube.com/watch?v=irpEPoffrbY"
        },
        {
          label: "祥明診所（備選）",
          source: "祥明診所復健衛教",
          videoId: "vVey-xjF7vc",
          chapterBadge: "祥明診所參考",
          durationLabel: "備選參考",
          embedUrl: "https://www.youtube.com/embed/vVey-xjF7vc?rel=0",
          watchUrl: "https://www.youtube.com/watch?v=vVey-xjF7vc"
        }
      ]
    },
    {
      id: "shoulder_wall_er",
      condition: "shoulder",
      name: "手貼牆肩外轉伸展",
      romType: "PROM / AAROM",
      romBadgeText: "PROM / AAROM",
      badgeClass: "badge-mixed",
      forceColor: "prom",
      angleNote: "上臂垂直緊貼肋骨、手肘屈曲 90°、前臂水平朝前平貼門框（拇指朝上、手腕不反折），對側腳跨前並將胸口轉離牆面",
      dosage: "每次停留 20 秒｜每回 5 下｜每天 3 回",
      diaryHint: "每次停 20 秒｜每回 5 下｜每天 3 回",
      targetSets: 3,
      medicalCenterName: "中國醫藥大學附設醫院（醫學中心）",
      holdDisplay: "每次停留 20 秒",
      freqDisplay: "每回 5 下｜每天 3 回",
      cautionPoints: [
        "上臂垂直夾緊身體肋骨（不可外展離身）、手肘固定彎曲 90°，前臂水平朝前、手掌平貼門框邊緣（拇指朝上、手腕保持正中不反折）。",
        "前臂與手掌固定貼在門框不動，對側腳向前跨一步，再將整個胸口與骨盆平穩轉離牆面，帶出肩關節外轉伸展。",
        "轉到「微緊繃且雙肩低於防聳肩紅線」處即可（不強求固定外轉角度），停留 20 秒期間保持自然深呼吸、勿憋氣。"
      ],
      moveInSec: 3.0,
      holdSec: 20,
      holdOptions: [20],
      moveOutSec: 3.0,
      repRestSec: 3.0,
      setRestLabel: "每回間隔休息 30–60 秒",
      tabooNote: "動作禁忌：針對「關節囊受限模式」至緊繃不聳肩處即可，不可手肘離身外張、不可手腕向後反折推牆或強壓至劇痛。",
      unlockedIn: ["moderate", "low"],
      recommendedIn: ["moderate"],
      priorityIn: ["moderate"],
      lockTitle: "高敏感度期自動鎖定（中敏感度解鎖）",
      lockReason: "高敏感度期暫停關節囊外轉牽拉，待疼痛下降至中敏感度（痛 4～6/10）後自動解鎖。",
      lockFooter: "鎖定中（中敏感度解鎖）",
      rigKey: "shoulder_wall_er",
      illustrationSrc: "images/shoulder_wall_er.svg",
      panelLabels: { left: "左圖｜肘屈 90° 貼身・前臂水平朝前貼門框", right: "右圖｜前臂不動・對側腳跨前・胸口轉離牆面" },
      defaultMode: "svg",
      videos: [
        {
          label: "長安醫院 3-5",
          source: "長安醫院復健科（3-5）",
          videoId: "IYkM2WXtVPk",
          chapterBadge: "長安醫院 3-5",
          durationLabel: "肩外轉伸展",
          embedUrl: "https://www.youtube.com/embed/IYkM2WXtVPk?rel=0",
          watchUrl: "https://www.youtube.com/watch?v=IYkM2WXtVPk"
        }
      ]
    },
    {
      id: "shoulder_wall_climb",
      condition: "shoulder",
      name: "正面與側面手指爬牆",
      romType: "AAROM / AROM",
      romBadgeText: "AAROM / AROM",
      badgeClass: "badge-arom",
      forceColor: "arom",
      angleNote: "離牆約 30 公分，手指輕爬至緊繃且不聳肩處（正／側面皆同）",
      dosage: "每次停留 30 秒｜每回 5 下｜每天 3 回",
      diaryHint: "緊繃點深呼吸停 30 秒｜每回 5 下｜每天 3 回",
      targetSets: 3,
      medicalCenterName: "中國醫藥大學附設醫院（醫學中心）",
      holdDisplay: "每次停留 30 秒",
      freqDisplay: "每回 5 下｜每天 3 回",
      cautionPoints: [
        "站立離牆約一隻手臂距離（約 30 公分），手指沿牆面緩慢向上輕爬。",
        "肩膀高度不可超過圖中「水平防聳肩紅線」，感覺微緊繃即停住深呼吸 30 秒。",
        "不可腰部後仰代償或憋氣，結束時請讓手指慢慢往下走回原位。"
      ],
      moveInSec: 4.0,
      holdSec: 30,
      holdOptions: [30],
      moveOutSec: 4.0,
      repRestSec: 3.0,
      setRestLabel: "每回間隔休息 30–60 秒",
      tabooNote: "動作禁忌：肩峰嚴禁越過水平防聳肩紅線，不可腰部後仰或憋氣；下放須緩慢控制。",
      unlockedIn: ["moderate", "low"],
      recommendedIn: ["moderate"],
      priorityIn: ["moderate"],
      lockTitle: "高敏感度期自動鎖定（中敏感度解鎖）",
      lockReason: "高敏感度期暫停高角度爬牆伸展，避免誘發夜間痛，待進入中敏感度期後自動解鎖。",
      lockFooter: "鎖定中（中敏感度解鎖）",
      rigKey: "shoulder_wall_climb",
      illustrationSrc: "images/shoulder_wall_climb.jpg",
      panelLabels: { left: "左圖｜離牆站姿預備", right: "右圖｜手指上爬前屈（正常參考 160°～180°・不聳肩）" },
      defaultMode: "svg",
      videos: [
        {
          label: "安德復示範",
          source: "安德復復健醫療團隊",
          videoId: "B2Z-SShqPqU",
          chapterBadge: "安德復爬牆教學",
          durationLabel: "手指爬牆",
          embedUrl: "https://www.youtube.com/embed/B2Z-SShqPqU?rel=0",
          watchUrl: "https://www.youtube.com/watch?v=B2Z-SShqPqU"
        }
      ]
    },
    {
      id: "shoulder_towel_ir",
      condition: "shoulder",
      name: "背後毛巾操內轉牽拉",
      romType: "AAROM",
      romBadgeText: "AAROM 主動輔助",
      badgeClass: "badge-arom",
      forceColor: "prom",
      angleNote: "身體直立，上方非牽拉手向上拉至緊繃（不可駝背或後仰）",
      dosage: "每次停留 20 秒｜每回 5 下｜每天 3 回（僅低敏感度解鎖）",
      diaryHint: "每次停 20 秒｜每回 5 下｜每天 3 回",
      targetSets: 3,
      medicalCenterName: "中國醫藥大學附設醫院（醫學中心）",
      holdDisplay: "每次停留 20 秒",
      freqDisplay: "每回 5 下｜每天 3 回",
      cautionPoints: [
        "患側手在下方握住毛巾尾端，上方健手輕拉毛巾帶動患側手背沿脊椎上滑。",
        "拉至微緊繃感時停留 20 秒，過程中保持身體直立、不可駝背或後仰。",
        "上方健手切勿猛力拉扯；若出現刺痛或夜間痛加劇請立即減量。"
      ],
      moveInSec: 3.0,
      holdSec: 20,
      holdOptions: [20],
      moveOutSec: 3.0,
      repRestSec: 3.0,
      setRestLabel: "每回間隔休息 30–60 秒",
      tabooNote: "動作禁忌：不可駝背、不可身體後仰或圓肩代償，上方健手切勿猛力拉扯。",
      unlockedIn: ["low"],
      recommendedIn: ["low"],
      priorityIn: [],
      lockTitle: "僅低敏感度期解鎖（目前鎖定）",
      lockReason: "中／高敏感度期強制鎖定背後內轉牽拉，避免過度拉扯關節囊，待低敏感度期自動解鎖。",
      lockFooter: "鎖定中（低敏感度解鎖）",
      rigKey: "shoulder_towel_ir",
      illustrationSrc: "images/shoulder_towel_ir.jpg",
      panelLabels: { left: "左圖｜背後握巾預備", right: "右圖｜上方健手輕拉內轉（正常參考 60°～100°）" },
      defaultMode: "svg",
      videos: [
        {
          label: "長安醫院 3-3",
          source: "長安醫院復健科（3-3）",
          videoId: "oTKylUooq6g",
          chapterBadge: "長安醫院 3-3",
          durationLabel: "背後毛巾操",
          embedUrl: "https://www.youtube.com/embed/oTKylUooq6g?rel=0",
          watchUrl: "https://www.youtube.com/watch?v=oTKylUooq6g"
        }
      ]
    },
    {
      id: "shoulder_scap_retract",
      condition: "shoulder",
      name: "趴姿肩胛後縮穩定控制",
      romType: "AROM",
      romBadgeText: "AROM 主動肌力",
      badgeClass: "badge-arom",
      forceColor: "arom",
      angleNote: "趴姿額頭墊毛巾收下巴，雙肩外展 90° 朝天花板夾緊（不可瞬間抬放）",
      dosage: "每次停留 5 秒｜每組 10 下｜2～3 組／回｜每天 3 回",
      diaryHint: "停 5 秒｜10 下／組｜2～3 組／回｜每天 3 回",
      targetSets: 3,
      medicalCenterName: "中國醫藥大學附設醫院（醫學中心）",
      holdDisplay: "每次停留 5 秒",
      freqDisplay: "10 下／組｜2～3 組／回｜每天 3 回",
      cautionPoints: [
        "趴姿額頭墊薄毛巾輕收下巴，雙肩外展 90° 將兩側肩胛骨往中間夾緊。",
        "維持 5 秒後再緩慢控制放下，不可瞬間抬高或猛然落下。",
        "全程避免聳肩或憋氣，專注感受中背部穩定旋轉肌袖發力。"
      ],
      moveInSec: 2.0,
      holdSec: 5,
      holdOptions: [5],
      moveOutSec: 2.5,
      repRestSec: 3.0,
      setRestLabel: "組間休息 45–60 秒",
      tabooNote: "動作禁忌：不可瞬間抬高或猛然放下，保持收下巴、不聳肩、自然呼吸以穩定旋轉肌袖。",
      unlockedIn: ["low"],
      recommendedIn: ["low"],
      priorityIn: [],
      lockTitle: "僅低敏感度期解鎖（目前鎖定）",
      lockReason: "待進入低敏感度期（痛 ≤ 3/10、AROM ≈ PROM）後自動解鎖，強化肩胛後縮與旋轉肌袖控制。",
      lockFooter: "鎖定中（低敏感度解鎖）",
      rigKey: "shoulder_scap_retract",
      illustrationSrc: "images/shoulder_scap_retract.jpg",
      panelLabels: { left: "左圖｜趴姿雙肩外展 90° 預備", right: "右圖｜肩胛向中線夾緊停留 5 秒" },
      defaultMode: "svg",
      videos: [
        {
          label: "長安醫院 3-8",
          source: "長安醫院復健科（3-8）",
          videoId: "s-EXCUUn8lU",
          chapterBadge: "長安醫院 3-8",
          durationLabel: "趴姿肩胛後縮",
          embedUrl: "https://www.youtube.com/embed/s-EXCUUn8lU?rel=0",
          watchUrl: "https://www.youtube.com/watch?v=s-EXCUUn8lU"
        }
      ]
    },
    {
      id: "shoulder_scap_depress",
      condition: "shoulder",
      name: "坐姿肩胛下壓撐起控制",
      romType: "AROM",
      romBadgeText: "AROM 主動肌力",
      badgeClass: "badge-arom",
      forceColor: "arom",
      angleNote: "坐與膝同高、手指朝外壓兩側等高硬物，伸直手肘 0° 下壓撐起（出力在中下背）",
      dosage: "每次停留 5 秒｜每組 10 下｜2～3 組／回｜每天 3 回",
      diaryHint: "停 5 秒｜10 下／組｜2～3 組／回｜每天 3 回",
      targetSets: 3,
      medicalCenterName: "中國醫藥大學附設醫院（醫學中心）",
      holdDisplay: "每次停留 5 秒",
      freqDisplay: "10 下／組｜2～3 組／回｜每天 3 回",
      cautionPoints: [
        "坐於與膝蓋同高的穩固椅面，雙手伸直 0° 按壓兩側等高硬物。",
        "將肩膀向下沉並微撐起軀幹停留 5 秒，感受中下背出力而非脖子緊繃。",
        "不可瞬間放掉或聳肩，保持自然呼吸、組間休息 45～60 秒。"
      ],
      moveInSec: 2.0,
      holdSec: 5,
      holdOptions: [5],
      moveOutSec: 2.5,
      repRestSec: 3.0,
      setRestLabel: "組間休息 45–60 秒",
      tabooNote: "動作禁忌：不可瞬間抬放或聳肩，手肘維持 0° 伸直，感受中下背發力下沉肩胛。",
      unlockedIn: ["low"],
      recommendedIn: ["low"],
      priorityIn: [],
      lockTitle: "僅低敏感度期解鎖（目前鎖定）",
      lockReason: "待進入低敏感度期後自動解鎖，訓練中下背肌群修正聳肩代償。",
      lockFooter: "鎖定中（低敏感度解鎖）",
      rigKey: "shoulder_scap_depress",
      illustrationSrc: "images/shoulder_scap_depress.jpg",
      panelLabels: { left: "左圖｜坐姿手肘打直 0° 撐物", right: "右圖｜肩膀下壓沉肩停留 5 秒" },
      defaultMode: "svg",
      videos: [
        {
          label: "長安醫院 3-9",
          source: "長安醫院復健科（3-9）",
          videoId: "M-ukc_FHST4",
          chapterBadge: "長安醫院 3-9",
          durationLabel: "坐姿肩胛下壓",
          embedUrl: "https://www.youtube.com/embed/M-ukc_FHST4?rel=0",
          watchUrl: "https://www.youtube.com/watch?v=M-ukc_FHST4"
        }
      ]
    },

    /* ===================== TKR（6 項） ===================== */
    {
      id: "tkr_heel_prop",
      condition: "tkr",
      name: "足跟／腳踝墊高被動伸直",
      romType: "PROM",
      romBadgeText: "PROM 被動伸直",
      badgeClass: "badge-prom",
      forceColor: "prom",
      angleNote: "坐姿腳踝墊高推進伸直 0°（禁墊膝窩防屈曲攣縮），雙手輕壓或砂袋輔助",
      dosage: "每次停留 60 秒（1 分鐘）｜每回 5 次｜每天 3 回",
      diaryHint: "每次停留 60 秒｜每回 5 次｜每天 3 回",
      targetSets: 5,
      medicalCenterName: "中山醫學大學附設醫院（醫學中心）",
      holdDisplay: "每次停留 60 秒（1 分鐘）",
      freqDisplay: "每回 5 次｜每天 3 回",
      cautionPoints: [
        "✅ 正確墊法：毛巾捲墊在「腳踝／足跟下方」，讓膝窩懸空自然下沉至 0° 完全伸直。",
        "❌ 嚴禁錯誤：絕對不可在膝窩下方墊枕頭或棉被，以免造成「屈曲攣縮」影響走路。",
        "停留 60 秒期間請放鬆大腿、自然呼吸，切勿用力硬壓至劇痛；每次結束放鬆 10～15 秒。"
      ],
      moveInSec: 3.0,
      holdSec: 60,
      holdOptions: [60],
      moveOutSec: 3.0,
      repRestSec: 10.0,
      setRestLabel: "每次結束放鬆膝蓋 10–15 秒",
      tabooNote: "動作禁忌：✅ 墊腳踝／足跟讓膝窩懸空；❌ 嚴禁墊枕頭在膝窩下方以防屈曲攣縮，不可強壓至劇痛。",
      unlockedIn: ["week_0_2", "week_2_6", "week_6_12"],
      recommendedIn: ["week_0_2", "week_2_6"],
      priorityIn: ["week_0_2"],
      lockTitle: "",
      lockReason: "",
      lockFooter: "",
      rigKey: "tkr_heel_prop",
      illustrationSrc: "images/tkr_heel_prop.jpg",
      panelLabels: { left: "左圖｜毛巾墊足跟（微彎・膝窩懸空）", right: "右圖｜自然放平目標 0°（正常 0°～15°）" },
      defaultMode: "svg",
      videos: [
        {
          label: "中山附醫示範",
          source: "中山醫學大學附設醫院",
          videoId: "Z_HbgWBS_o4",
          chapterBadge: "中山附醫示範",
          durationLabel: "墊高伸直",
          embedUrl: "https://www.youtube.com/embed/Z_HbgWBS_o4?rel=0",
          watchUrl: "https://www.youtube.com/watch?v=Z_HbgWBS_o4"
        },
        {
          label: "臺北榮總參考",
          source: "臺北榮民總醫院衛教",
          videoId: "jr--lPTuZGA",
          chapterBadge: "北榮完整教學",
          durationLabel: "北榮參考",
          embedUrl: "https://www.youtube.com/embed/jr--lPTuZGA?rel=0",
          watchUrl: "https://www.youtube.com/watch?v=jr--lPTuZGA"
        }
      ]
    },
    {
      id: "tkr_ankle_pump",
      condition: "tkr",
      name: "腳踝幫浦運動",
      romType: "AROM",
      romBadgeText: "AROM 主動活動",
      badgeClass: "badge-arom",
      forceColor: "arom",
      angleNote: "平躺患肢墊高高於心臟，腳板緩慢背屈↔蹠屈",
      dosage: "連續緩慢來回（不停留）｜每回 20 次｜每天 5 回",
      diaryHint: "連續緩慢來回 20 次／回｜每天 5 回",
      targetSets: 5,
      medicalCenterName: "中國醫藥大學附設醫院（醫學中心）",
      holdDisplay: "連續來回（不停留）",
      freqDisplay: "每回 20 次｜每天 5 回",
      cautionPoints: [
        "平躺時可將整條患肢（含小腿與足跟）墊高高於心臟，幫助下肢消腫。",
        "腳板大幅度緩慢往上勾起（背屈）再往下踩（蹠屈），不需刻意硬停。",
        "可有效促進靜脈回流、預防深層靜脈栓塞；若單側小腿肚劇烈脹痛發燙請立即就醫。"
      ],
      moveInSec: 1.5,
      holdSec: 0,
      holdOptions: [0],
      moveOutSec: 1.5,
      repRestSec: 0.5,
      setRestLabel: "每回 20 次，全天分散 5 回",
      tabooNote: "動作禁忌：流暢大幅度勾腳與下踩即可（無須硬停），促進靜脈回流消腫與預防深層靜脈栓塞。",
      unlockedIn: ["week_0_2", "week_2_6", "week_6_12"],
      recommendedIn: ["week_0_2"],
      priorityIn: ["week_0_2"],
      lockTitle: "",
      lockReason: "",
      lockFooter: "",
      rigKey: "tkr_ankle_pump",
      illustrationSrc: "images/tkr_ankle_pump.svg",
      panelLabels: { left: "左圖｜蹠屈緩慢下踩（正常參考 50°・走路至少 20°～25°）", right: "右圖｜背屈緩慢勾腳（正常參考 20°・走路至少 10°）" },
      defaultMode: "svg",
      videos: [
        {
          label: "中國附醫（1:41）",
          source: "中國附醫復健教學（自動跳轉 1:41）",
          videoId: "Q7kkXphcUYI",
          chapterBadge: "⏱ 章節自動跳轉 1:41",
          durationLabel: "01:41 起",
          embedUrl: "https://www.youtube.com/embed/Q7kkXphcUYI?start=101&rel=0",
          watchUrl: "https://www.youtube.com/watch?v=Q7kkXphcUYI&t=101s"
        },
        {
          label: "中山附醫參考",
          source: "中山醫學大學附設醫院",
          videoId: "Z_HbgWBS_o4",
          chapterBadge: "中山附醫參考",
          durationLabel: "進階參考",
          embedUrl: "https://www.youtube.com/embed/Z_HbgWBS_o4?rel=0",
          watchUrl: "https://www.youtube.com/watch?v=Z_HbgWBS_o4"
        }
      ]
    },
    {
      id: "tkr_quad_set",
      condition: "tkr",
      name: "膝關節下壓／股四頭肌等長收縮",
      romType: "AROM",
      romBadgeText: "AROM 主動肌力",
      badgeClass: "badge-arom",
      forceColor: "arom",
      angleNote: "膝窩墊薄毛巾用力下壓伸直 0°，大腿前側鼓起（自然呼吸勿憋氣）",
      dosage: "每次停留 10 秒｜每回 10～15 下｜每天 3～5 回",
      diaryHint: "每次停 10 秒｜10～15 下／回｜每天 3～5 回",
      targetSets: 3,
      medicalCenterName: "中國醫藥大學附設醫院（醫學中心）",
      holdDisplay: "每次停留 10 秒",
      freqDisplay: "10～15 下／回｜每天 3～5 回",
      cautionPoints: [
        "於膝窩下方墊一條折疊薄毛巾，將膝蓋用力往下壓緊並維持 10 秒，感受大腿前側鼓起。",
        "用力期間請出聲數「1、2、3…到 10」，嚴禁憋氣以免血壓升高。",
        "薄毛巾僅供本運動練習回饋使用，睡覺休息時嚴禁墊在膝窩下以防屈曲攣縮。"
      ],
      moveInSec: 1.5,
      holdSec: 10,
      holdOptions: [10],
      moveOutSec: 1.5,
      repRestSec: 3.0,
      setRestLabel: "回間休息 30–60 秒",
      tabooNote: "動作禁忌：用力收縮大腿前側時請出聲數數，嚴禁憋氣造成血壓飆升；薄毛巾僅供下壓回饋，睡覺時不可墊於膝窩。",
      unlockedIn: ["week_0_2", "week_2_6", "week_6_12"],
      recommendedIn: ["week_0_2"],
      priorityIn: ["week_0_2"],
      lockTitle: "",
      lockReason: "",
      lockFooter: "",
      rigKey: "tkr_quad_set",
      illustrationSrc: "images/tkr_quad_set.jpg",
      panelLabels: { left: "左圖｜膝下墊薄毛巾預備", right: "右圖｜膝蓋下壓伸直 0°（大腿繃緊）" },
      defaultMode: "svg",
      videos: [
        {
          label: "中國附醫（2:06）",
          source: "中國附醫復健教學（自動跳轉 2:06）",
          videoId: "Q7kkXphcUYI",
          chapterBadge: "⏱ 章節自動跳轉 2:06",
          durationLabel: "02:06 起",
          embedUrl: "https://www.youtube.com/embed/Q7kkXphcUYI?start=126&rel=0",
          watchUrl: "https://www.youtube.com/watch?v=Q7kkXphcUYI&t=126s"
        }
      ]
    },
    {
      id: "tkr_heel_slide",
      condition: "tkr",
      name: "躺姿足跟滑行屈伸",
      romType: "PROM / AROM",
      romBadgeText: "PROM / AROM",
      badgeClass: "badge-prom",
      forceColor: "prom",
      angleNote: "腳跟全程貼著床面平順滑動，依術後週數漸進增加彎曲幅度",
      dosage: "微緊處停留 20 秒｜每回 10～15 次｜每天 3～5 回",
      diaryHint: "微緊停 20 秒｜10～15 次／回｜每天 3～5 回",
      targetSets: 3,
      medicalCenterName: "中國醫藥大學附設醫院（醫學中心）",
      holdDisplay: "微緊處停留 20 秒",
      freqDisplay: "10～15 次／回｜每天 3～5 回",
      cautionPoints: [
        "腳跟全程緊貼床面往臀部方向平順滑動，骨盆平貼床面不可歪斜。",
        "滑到「微緊繃或些微痠痛的可忍受處」即止動停留 20 秒，絕不可再施加強壓。",
        "滑回伸直時請確認膝蓋能完全平放伸直 0°，維持自然呼吸勿憋氣。"
      ],
      moveInSec: 3.0,
      holdSec: 20,
      holdOptions: [20],
      moveOutSec: 3.0,
      repRestSec: 2.0,
      setRestLabel: "回間休息 30–60 秒",
      tabooNote: "動作禁忌：腳跟全程貼床滑動、骨盆平貼床面不歪斜；微痛止動處絕不可施加強壓。",
      unlockedIn: ["week_0_2", "week_2_6", "week_6_12"],
      recommendedIn: ["week_2_6"],
      priorityIn: [],
      lockTitle: "",
      lockReason: "",
      lockFooter: "",
      rigKey: "tkr_heel_slide",
      illustrationSrc: "images/tkr_heel_slide.jpg",
      panelLabels: { left: "左圖｜平躺自然放平（0°）", right: "右圖｜腳跟貼床屈曲（正常參考 0°～135°）" },
      defaultMode: "svg",
      videos: [
        {
          label: "中國附醫（2:51）",
          source: "中國附醫復健教學（自動跳轉 2:51）",
          videoId: "Q7kkXphcUYI",
          chapterBadge: "⏱ 章節自動跳轉 2:51",
          durationLabel: "02:51 起",
          embedUrl: "https://www.youtube.com/embed/Q7kkXphcUYI?start=171&rel=0",
          watchUrl: "https://www.youtube.com/watch?v=Q7kkXphcUYI&t=171s"
        }
      ]
    },
    {
      id: "tkr_seated_flex",
      condition: "tkr",
      name: "坐姿膝關節屈伸與健腳輔助壓彎",
      romType: "AAROM / PROM",
      romBadgeText: "AAROM / PROM",
      badgeClass: "badge-mixed",
      forceColor: "prom",
      angleNote: "坐穩高椅由 90° 往椅下漸進內勾至微緊微痛忍受範圍",
      dosage: "每次停留 20 秒｜每回 15 次｜每天 3～5 回",
      diaryHint: "踩地停留 20 秒｜15 次／回｜每天 3～5 回",
      targetSets: 3,
      medicalCenterName: "中國醫藥大學附設醫院（醫學中心）",
      holdDisplay: "每次停留 20 秒",
      freqDisplay: "15 次／回｜每天 3～5 回",
      cautionPoints: [
        "坐穩於穩固高椅上，臀部與大腿平貼椅面不可離座或身體前傾代償。",
        "由 90° 慢慢往椅下內勾（可由健腳輕推輔助），至微緊微痛可忍受處腳板踩地停留 20 秒。",
        "絕不可對微痛處施加強壓硬折，停留時自然呼吸、每回間隔休息約 60 秒。"
      ],
      moveInSec: 3.0,
      holdSec: 20,
      holdOptions: [20],
      moveOutSec: 3.0,
      repRestSec: 5.0,
      setRestLabel: "回間休息 60 秒",
      tabooNote: "動作禁忌：臀部與大腿穩貼高椅面不可離座，推進至微緊微痛可忍受範圍即可，絕不對微痛處施加強壓。",
      unlockedIn: ["week_2_6", "week_6_12"],
      recommendedIn: ["week_2_6", "week_6_12"],
      priorityIn: [],
      lockTitle: "第 0～2 週急性期鎖定（第 2～6 週解鎖）",
      lockReason: "術後前 2 週優先消腫與達成 0° 完全伸直，暫停高張力坐姿壓彎。",
      lockFooter: "鎖定中（滿 14 天解鎖）",
      rigKey: "tkr_seated_flex",
      illustrationSrc: "images/tkr_seated_flex.jpg",
      panelLabels: { left: "左圖｜坐姿預備（90°）", right: "右圖｜向後屈曲內勾（正常參考 0°～135°）" },
      defaultMode: "svg",
      videos: [
        {
          label: "中國附醫（3:26）",
          source: "中國附醫復健教學（自動跳轉 3:26）",
          videoId: "Q7kkXphcUYI",
          chapterBadge: "⏱ 章節跳轉 3:26",
          durationLabel: "03:26 起",
          embedUrl: "https://www.youtube.com/embed/Q7kkXphcUYI?start=206&rel=0",
          watchUrl: "https://www.youtube.com/watch?v=Q7kkXphcUYI&t=206s"
        },
        {
          label: "中山附醫完整版",
          source: "中山醫學大學附設醫院",
          videoId: "Z_HbgWBS_o4",
          chapterBadge: "中山附醫 60s 示範",
          durationLabel: "完整教學",
          embedUrl: "https://www.youtube.com/embed/Z_HbgWBS_o4?rel=0",
          watchUrl: "https://www.youtube.com/watch?v=Z_HbgWBS_o4"
        }
      ]
    },
    {
      id: "tkr_slr",
      condition: "tkr",
      name: "直膝抬腿（SLR）",
      romType: "AROM",
      romBadgeText: "AROM 主動肌力",
      badgeClass: "badge-arom",
      forceColor: "arom",
      angleNote: "健膝彎曲踩床，患膝先鎖直 0° 再抬高 30°（初期有抬離床面即可）",
      dosage: "空中停留 5 秒｜每回 10～15 下｜每天 3～5 回",
      diaryHint: "抬高 30° 停 5 秒｜10～15 下／回｜每天 3～5 回",
      targetSets: 3,
      medicalCenterName: "中國醫藥大學附設醫院（醫學中心）",
      holdDisplay: "空中停留 5 秒",
      freqDisplay: "10～15 下／回｜每天 3～5 回",
      cautionPoints: [
        "健側膝蓋先彎曲踩床保護腰椎；患側先緊繃大腿鎖直膝蓋 0° 後再平穩抬高至 30°。",
        "不可瞬間抬高或猛然放下，停留 5 秒期間請自然呼吸切勿憋氣。",
        "若抬起時膝蓋微彎下垂即為「伸直遲滯（Extensor lag）」，請退回加強股四頭肌等長收縮。"
      ],
      lockKneeSec: 1.5,
      moveInSec: 2.0,
      holdSec: 5,
      holdOptions: [5],
      moveOutSec: 2.5,
      repRestSec: 3.0,
      setRestLabel: "回間休息 45–60 秒",
      tabooNote: "動作禁忌：不可瞬間抬高或猛然放下；若抬起時膝蓋微彎下垂即為「伸直遲滯（Extensor lag）」，需退回加強股四頭肌等長收縮。",
      unlockedIn: ["week_2_6", "week_6_12"],
      recommendedIn: ["week_2_6", "week_6_12"],
      priorityIn: [],
      lockTitle: "第 0～2 週急性期鎖定（第 2～6 週解鎖）",
      lockReason: "術後前 2 週先以等長收縮與 0° 伸直打底，滿 2 週後自動解鎖直膝抬腿訓練。",
      lockFooter: "鎖定中（滿 14 天解鎖）",
      rigKey: "tkr_slr",
      illustrationSrc: "images/tkr_slr.svg",
      panelLabels: { left: "左圖｜先鎖直膝蓋 0°（健膝彎曲護腰）", right: "右圖｜直膝平穩抬高 30° 停留 5 秒" },
      defaultMode: "svg",
      videos: [
        {
          label: "中國附醫（2:32）",
          source: "中國附醫復健教學（自動跳轉 2:32）",
          videoId: "Q7kkXphcUYI",
          chapterBadge: "⏱ 章節自動跳轉 2:32",
          durationLabel: "02:32 起",
          embedUrl: "https://www.youtube.com/embed/Q7kkXphcUYI?start=152&rel=0",
          watchUrl: "https://www.youtube.com/watch?v=Q7kkXphcUYI&t=152s"
        }
      ]
    }
  ]
};
