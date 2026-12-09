import type {
  Companion,
  DialectProfile,
  DifficultyLevel,
  GoalTrackId,
  GrammarRecord,
  MasteryWord,
  PersonalityId,
  QuestStage,
  TargetLanguage,
  TextbookPack,
  ThemeId,
} from "../types/learning";

export const HERO_ISLAND_IMAGE = "/src/assets/images/hero_lingospark_island_1796788864237.jpg";

export const THEME_OPTIONS: Array<{
  id: ThemeId;
  name: string;
  group: "男生推荐" | "女生推荐";
  tagline: string;
  swatches: [string, string, string];
}> = [
  {
    id: "mecha",
    name: "星际机甲",
    group: "男生推荐",
    tagline: "深空钴蓝与火箭橙",
    swatches: ["#F3F7FC", "#2563EB", "#EA580C"],
  },
  {
    id: "dino",
    name: "恐龙探险",
    group: "男生推荐",
    tagline: "丛林翠绿与化石金",
    swatches: ["#F5F8F2", "#15803D", "#B45309"],
  },
  {
    id: "patisserie",
    name: "星梦甜点",
    group: "女生推荐",
    tagline: "樱桃粉与焦糖蜂蜜",
    swatches: ["#FDF6F8", "#BE185D", "#B45309"],
  },
  {
    id: "forest",
    name: "奇幻森林",
    group: "女生推荐",
    tagline: "薄荷松绿与丁香紫",
    swatches: ["#F3FAF8", "#0F766E", "#6D28D9"],
  },
];

export const LANGUAGE_OPTIONS: Array<{
  id: TargetLanguage;
  label: string;
  nativeLabel: string;
  statusNote: string;
}> = [
  { id: "en", label: "英语（主修）", nativeLabel: "English", statusNote: "完整课本/考级/读写闭环" },
  { id: "fr", label: "法语（扩展预览）", nativeLabel: "Français", statusNote: "多语种同步架构已就绪" },
  { id: "ja", label: "日语（扩展预览）", nativeLabel: "日本語", statusNote: "多语种同步架构已就绪" },
];

export const GOAL_TRACK_OPTIONS: Array<{
  id: GoalTrackId;
  title: string;
  levelTag: string;
  summary: string;
  vocabTarget: number;
  grammarTarget: number;
  speakingTarget: number;
  readingTargetWords: number;
  milestoneLabel: string;
}> = [
  {
    id: "textbook_mastery",
    title: "校内课本吃透计划",
    levelTag: "同步巩固 · 零压力",
    summary: "把拍进来的学校课本单词与句型真正用进真实口语对话与拓展阅读，学一页通一页。",
    vocabTarget: 60,
    grammarTarget: 12,
    speakingTarget: 24,
    readingTargetWords: 800,
    milestoneLabel: "学期课本活学活用达标",
  },
  {
    id: "daily_starter",
    title: "日常大胆开口启蒙",
    levelTag: "入门 A1 · 趣味交流",
    summary: "围绕交朋友、零食点餐、周末游玩等高频生活话题，告别哑巴外语，轻松连说 5 轮。",
    vocabTarget: 150,
    grammarTarget: 18,
    speakingTarget: 40,
    readingTargetWords: 1200,
    milestoneLabel: "30 个生活主题无冷场通关",
  },
  {
    id: "ket_a2",
    title: "剑桥 KET 认证冲刺",
    levelTag: "进阶 A2 · 国际认证",
    summary: "对标剑桥 KET 核心词汇、必考时态句型与口语 Part 1/2 情景问答，稳步迈向考级达标。",
    vocabTarget: 300,
    grammarTarget: 30,
    speakingTarget: 60,
    readingTargetWords: 2000,
    milestoneLabel: "KET A2 听说读写全维达标",
  },
  {
    id: "pet_b1",
    title: "剑桥 PET 进阶突破",
    levelTag: "高阶 B1 · 深度表达",
    summary: "强化复合句、原因观点表达与 150+ 词短篇微阅读微写作，冲刺中级流利应用。",
    vocabTarget: 500,
    grammarTarget: 45,
    speakingTarget: 80,
    readingTargetWords: 3500,
    milestoneLabel: "PET B1 观点表达与读写突破",
  },
];

export const DIFFICULTY_OPTIONS: Array<{
  id: DifficultyLevel;
  label: string;
  desc: string;
}> = [
  { id: "easy", label: "轻松跟说", desc: "短句慢速 · 句型支架更详细" },
  { id: "standard", label: "标准互动", desc: "自然语速 · 鼓励补充 1 个细节" },
  { id: "challenge", label: "深度挑战", desc: "追问原因 · 锻炼长句与观点表达" },
];

export const PERSONALITY_OPTIONS: Array<{
  id: PersonalityId;
  label: string;
  desc: string;
  voiceStyle: string;
}> = [
  {
    id: "sassy",
    label: "傲娇拽姐",
    desc: "嘴硬心软冷幽默，像多邻国拽姐一样酷酷地逼你开口",
    voiceStyle: "Cool, slightly deadpan, witty older sister with playful dry humor",
  },
  {
    id: "coach",
    label: "热血教练",
    desc: "充满活力和击掌鼓励，把每次开口变成球场闯关",
    voiceStyle: "Energetic, cheerful youth sports coach with encouraging upbeat tone",
  },
  {
    id: "scholar",
    label: "星际学霸",
    desc: "冷静聪明爱科普，擅长一步步启发清晰逻辑",
    voiceStyle: "Calm, bright, curious young space explorer who speaks clearly",
  },
  {
    id: "warm",
    label: "暖心伙伴",
    desc: "温柔耐心爱讲故事，最适合刚起步怕犯错的小朋友",
    voiceStyle: "Warm, gentle, friendly best friend with a cozy storytelling voice",
  },
];

export const DEFAULT_COMPANIONS: Companion[] = [
  {
    id: "comp_zoe",
    name: "Zoe 拽姐",
    titleZh: "独立摇滚少女 · 明星原型",
    personality: "sassy",
    voiceName: "Kore",
    catchphrase: "Ugh, fine... impress me with one real sentence today.",
    catchphraseZh: "行吧行吧……今天说一句像样的英文让我看看。",
    avatarMode: "portrait",
    portraitUrl: "/src/assets/images/star_sassy_rocker_1796788863839.jpg",
    recipe: {
      skinTone: "#FDE1CD",
      hairStyle: "bob",
      hairColor: "#7C74C8",
      eyeStyle: "deadpan",
      outfitStyle: "hoodie",
      outfitColor: "#475569",
      accessory: "headphones",
      bgTint: "#DCE5FF",
    },
  },
  {
    id: "comp_leo",
    name: "Leo 球王",
    titleZh: "灌篮小巨星 · 明星原型",
    personality: "coach",
    voiceName: "Puck",
    catchphrase: "Pass the mic! Let's score three clean sentences!",
    catchphraseZh: "麦克风传给你！今天一口气拿下三句漂亮表达！",
    avatarMode: "portrait",
    portraitUrl: "/src/assets/images/star_hoops_champ_1796788864637.jpg",
    recipe: {
      skinTone: "#D99B72",
      hairStyle: "curly",
      hairColor: "#3B2820",
      eyeStyle: "starry",
      outfitStyle: "mecha",
      outfitColor: "#2563EB",
      accessory: "headband",
      bgTint: "#DEF2FF",
    },
  },
  {
    id: "comp_nova",
    name: "Nova 宇航员",
    titleZh: "星际探索家 · 明星原型",
    personality: "scholar",
    voiceName: "Zephyr",
    catchphrase: "Mission check! Ready to launch your new textbook words?",
    catchphraseZh: "任务确认！准备好把今天课本新词发射到太空了吗？",
    avatarMode: "portrait",
    portraitUrl: "/src/assets/images/star_space_ranger_1796788864908.jpg",
    recipe: {
      skinTone: "#FDE1CD",
      hairStyle: "cap",
      hairColor: "#4A3428",
      eyeStyle: "starry",
      outfitStyle: "mecha",
      outfitColor: "#EA580C",
      accessory: "visor",
      bgTint: "#E2EBF5",
    },
  },
  {
    id: "comp_mia",
    name: "Mia 元气星",
    titleZh: "舞台甜歌偶像 · 明星原型",
    personality: "warm",
    voiceName: "Kore",
    catchphrase: "Yay! Pick a fun story and let's chat like stage stars!",
    catchphraseZh: "太棒啦！选个好玩的话题，像舞台明星一样畅聊吧！",
    avatarMode: "portrait",
    portraitUrl: "/src/assets/images/star_pop_idol_1796788864772.jpg",
    recipe: {
      skinTone: "#FDE1CD",
      hairStyle: "buns",
      hairColor: "#6B4226",
      eyeStyle: "wink",
      outfitStyle: "cardigan",
      outfitColor: "#BE185D",
      accessory: "stars",
      bgTint: "#FBE9E7",
    },
  },
];

export const SAMPLE_TEXTBOOKS: TextbookPack[] = [
  {
    id: "tb_picnic",
    unitTitle: "小学英语同步 · Unit 4 Weekend Picnic",
    sourceLabel: "内置课本样例（校内同步）",
    targetLanguage: "en",
    sceneSummary: "明天班里要举办公园野餐，你需要和伙伴商量带什么食物、几点集合以及玩什么游戏。",
    openingLine:
      "Wait—I totally forgot to pack lunch for tomorrow's picnic! Should we bring cheese sandwiches or fruit salad?",
    openingLineZh: "等等——我居然忘了准备明天野餐的午饭！我们带芝士三明治还是水果沙拉比较好？",
    vocabulary: [
      { word: "picnic", phonetic: "/ˈpɪknɪk/", meaningZh: "野餐", example: "We are going to have a picnic on Sunday." },
      { word: "delicious", phonetic: "/dɪˈlɪʃəs/", meaningZh: "美味的", example: "The strawberry cake looks delicious." },
      { word: "prepare", phonetic: "/prɪˈpeə/", meaningZh: "准备", example: "I will prepare some juice and snacks." },
      { word: "share", phonetic: "/ʃeə/", meaningZh: "分享", example: "Let's share our favorite cookies." },
      { word: "sunny", phonetic: "/ˈsʌni/", meaningZh: "晴朗的", example: "I hope it will be sunny tomorrow." },
    ],
    grammarPatterns: [
      {
        pattern: "We are going to + 动词原形",
        explanationZh: "表达计划打算要做某事（一般将来时）",
        example: "We are going to fly kites in the park.",
      },
      {
        pattern: "Why don't we + 动词原形...?",
        explanationZh: "礼貌又地道地提出建议",
        example: "Why don't we bring some fresh juice?",
      },
    ],
    missions: [
      {
        id: "m_picnic_1",
        titleZh: "用 delicious 或 prepare 说明你想带的野餐食物",
        targetPhrase: "delicious / prepare",
        hintEn: "I want to prepare fruit salad because it is delicious!",
      },
      {
        id: "m_picnic_2",
        titleZh: "用 We are going to... 说出野餐时打算玩的活动",
        targetPhrase: "going to",
        hintEn: "We are going to fly a kite and share snacks.",
      },
      {
        id: "m_picnic_3",
        titleZh: "用 Why don't we... 给伙伴提一个小建议",
        targetPhrase: "Why don't we",
        hintEn: "Why don't we meet at the park gate at nine?",
      },
    ],
    createdAt: "2026-12-07",
  },
  {
    id: "tb_ket_club",
    unitTitle: "KET A2 话题 · After-School Clubs",
    sourceLabel: "内置课本样例（KET 考级）",
    targetLanguage: "en",
    sceneSummary: "学校社团招新日到了，AI 伙伴拉着你对比机器人社团和篮球社团，并练习 KET 口语高频句型。",
    openingLine:
      "School club sign-up closes in ten minutes! Are you more interested in the Robotics Club or the Drama Club?",
    openingLineZh: "学校社团报名还有十分钟就截止了！你对机器人社团还是戏剧社更感兴趣？",
    vocabulary: [
      { word: "interested", phonetic: "/ˈɪntrəstɪd/", meaningZh: "感兴趣的", example: "I am interested in building robots." },
      { word: "schedule", phonetic: "/ˈʃedjuːl/", meaningZh: "时间表", example: "Let me check my Friday schedule." },
      { word: "practice", phonetic: "/ˈpræktɪs/", meaningZh: "练习", example: "We practice twice a week after school." },
      { word: "teammate", phonetic: "/ˈtiːmmeɪt/", meaningZh: "队友", example: "My best friend is my teammate." },
      { word: "improve", phonetic: "/ɪmˈpruːv/", meaningZh: "提升；进步", example: "I want to improve my coding skills." },
    ],
    grammarPatterns: [
      {
        pattern: "be interested in + 名词 / 动词-ing",
        explanationZh: "KET 必考固定搭配，表达对某事感兴趣",
        example: "I am interested in playing chess.",
      },
      {
        pattern: "prefer A to B",
        explanationZh: "表达比起 B 更喜欢 A",
        example: "I prefer painting to running.",
      },
    ],
    missions: [
      {
        id: "m_ket_1",
        titleZh: "用 interested in 说明你最想报的社团",
        targetPhrase: "interested in",
        hintEn: "I am interested in the Robotics Club because I love science.",
      },
      {
        id: "m_ket_2",
        titleZh: "用 practice 或 improve 说说社团能带来的收获",
        targetPhrase: "practice / improve",
        hintEn: "If I practice every week, I can improve quickly.",
      },
      {
        id: "m_ket_3",
        titleZh: "用 prefer... to... 比较两个课后活动",
        targetPhrase: "prefer",
        hintEn: "I prefer basketball to swimming.",
      },
    ],
    createdAt: "2026-12-06",
  },
  {
    id: "tb_pet_travel",
    unitTitle: "PET B1 进阶 · Packing for a Mystery Trip",
    sourceLabel: "内置课本样例（PET 进阶）",
    targetLanguage: "en",
    sceneSummary: "你们抽中了一张神秘周末车票，需要讨论目的地天气、必带物品并陈述理由。",
    openingLine:
      "Our mystery ticket says we're heading to a mountain village where it might rain. If you can only pack three things, what's first?",
    openingLineZh: "我们的神秘车票显示要去一个可能下雨的山村！如果只能带三样东西，你第一个装什么？",
    vocabulary: [
      { word: "essential", phonetic: "/ɪˈsenʃl/", meaningZh: "必不可少的", example: "A light raincoat is essential in the mountains." },
      { word: "backpack", phonetic: "/ˈbækpæk/", meaningZh: "双肩包", example: "My backpack is already full of books." },
      { word: "recommend", phonetic: "/ˌrekəˈmend/", meaningZh: "推荐；建议", example: "I recommend bringing warm socks." },
      { word: "adventure", phonetic: "/ədˈventʃə/", meaningZh: "冒险；探险", example: "This weekend will be an exciting adventure." },
      { word: "comfortable", phonetic: "/ˈkʌmftəbl/", meaningZh: "舒适的", example: "Wear comfortable shoes for hiking." },
    ],
    grammarPatterns: [
      {
        pattern: "If + 一般现在时, ... will / should ...",
        explanationZh: "PET 必考第一条件句，用来讨论可能发生的情况",
        example: "If it rains, we will stay in a cozy cabin.",
      },
      {
        pattern: "I recommend + 动词-ing",
        explanationZh: "提出有说服力的建议",
        example: "I recommend packing a flashlight.",
      },
    ],
    missions: [
      {
        id: "m_pet_1",
        titleZh: "用 essential 或 comfortable 解释你必带的一件物品",
        targetPhrase: "essential / comfortable",
        hintEn: "Comfortable shoes are essential for walking in the village.",
      },
      {
        id: "m_pet_2",
        titleZh: "用 If it rains... 造一个应对下雨的计划",
        targetPhrase: "If it",
        hintEn: "If it rains, we can play board games indoors.",
      },
      {
        id: "m_pet_3",
        titleZh: "用 recommend 给伙伴推荐一件装备或食物",
        targetPhrase: "recommend",
        hintEn: "I recommend bringing hot chocolate for the cold night.",
      },
    ],
    createdAt: "2026-12-05",
  },
];

export const INITIAL_MASTERY_WORDS: MasteryWord[] = [
  { word: "delicious", phonetic: "/dɪˈlɪʃəs/", meaningZh: "美味的", source: "textbook", spokenCount: 3, status: "mastered", lastPracticedAt: "2026-12-07" },
  { word: "picnic", phonetic: "/ˈpɪknɪk/", meaningZh: "野餐", source: "textbook", spokenCount: 2, status: "practicing", lastPracticedAt: "2026-12-07" },
  { word: "prepare", phonetic: "/prɪˈpeə/", meaningZh: "准备", source: "textbook", spokenCount: 1, status: "practicing", lastPracticedAt: "2026-12-07" },
  { word: "interested", phonetic: "/ˈɪntrəstɪd/", meaningZh: "感兴趣的", source: "speaking", spokenCount: 3, status: "mastered", lastPracticedAt: "2026-12-06" },
  { word: "adventure", phonetic: "/ədˈventʃə/", meaningZh: "探险", source: "reading", spokenCount: 1, status: "new", lastPracticedAt: "2026-12-05" },
];

export const INITIAL_GRAMMAR_RECORDS: GrammarRecord[] = [
  { pattern: "We are going to + 动词原形", explanationZh: "表达计划与打算", usedCount: 2, lastUsedAt: "2026-12-07" },
  { pattern: "be interested in + V-ing", explanationZh: "表达兴趣爱好", usedCount: 3, lastUsedAt: "2026-12-06" },
];

export const QUEST_STAGES: QuestStage[] = [
  {
    id: "q_tb_1",
    goalTrack: "textbook_mastery",
    order: 1,
    title: "课本活学活用 · 野餐计划关",
    subtitleZh: "把 Unit 4 的词汇和将来时用进真实对话",
    xpReward: 40,
    questions: [
      {
        promptZh: "你想建议大家一起带点水果沙拉去野餐，哪句最地道？",
        questionEn: "___ bring some fruit salad to the picnic?",
        options: ["Why don't we", "Why we don't", "How about we to"],
        answerIndex: 0,
        explanationZh: "Why don't we + 动词原形 是提建议的超级地道句型。",
      },
      {
        promptZh: "表达“明天我打算准备三明治”，空格里填什么？",
        questionEn: "I am going to ___ some cheese sandwiches tomorrow.",
        options: ["preparing", "prepare", "prepared"],
        answerIndex: 1,
        explanationZh: "be going to 后面永远接动词原形 prepare！",
      },
    ],
  },
  {
    id: "q_starter_1",
    goalTrack: "daily_starter",
    order: 1,
    title: "破冰交朋友 · 课间闲聊关",
    subtitleZh: "A1 级日常自我介绍与兴趣问答",
    xpReward: 40,
    questions: [
      {
        promptZh: "新同学问你周末最喜欢做什么，怎样回答最自然？",
        questionEn: "What do you usually do on weekends?",
        options: ["I like riding my bike in the park.", "I am bike in park.", "Yes, weekend is good."],
        answerIndex: 0,
        explanationZh: "like + 动词-ing（riding）可以非常流畅地描述兴趣。",
      },
      {
        promptZh: "你想礼貌询问对方要不要一起玩，应该说？",
        questionEn: "___ like to play soccer with us?",
        options: ["Would you", "Are you", "Do you can"],
        answerIndex: 0,
        explanationZh: "Would you like to...? 礼貌又自然，口语高频必会。",
      },
    ],
  },
  {
    id: "q_ket_1",
    goalTrack: "ket_a2",
    order: 1,
    title: "KET 冲刺 · 社团与爱好语法关",
    subtitleZh: "攻克 A2 高频固定搭配与过去时",
    xpReward: 50,
    questions: [
      {
        promptZh: "KET 必考固定搭配：“我对画漫画很感兴趣”",
        questionEn: "My sister is very interested ___ drawing comics.",
        options: ["at", "in", "on"],
        answerIndex: 1,
        explanationZh: "be interested in + 名词/动名词 是 KET 考场送分点。",
      },
      {
        promptZh: "描述昨天放学去过的社团（注意动词过去式）",
        questionEn: "Yesterday I ___ a cool robot with my teammate.",
        options: ["build", "built", "building"],
        answerIndex: 1,
        explanationZh: "看到 Yesterday 要立刻切换过去式，build 的过去式是 built。",
      },
    ],
  },
  {
    id: "q_pet_1",
    goalTrack: "pet_b1",
    order: 1,
    title: "PET 进阶 · 条件句与建议表达关",
    subtitleZh: "掌握 B1 观点衔接与条件推理",
    xpReward: 60,
    questions: [
      {
        promptZh: "PET 重点第一条件句（主将从现）：“如果明天下雨，我们就去博物馆。”",
        questionEn: "If it ___ tomorrow, we will visit the science museum.",
        options: ["will rain", "rains", "rained"],
        answerIndex: 1,
        explanationZh: "If 引导的条件状语从句用一般现在时（rains），主句用 will。",
      },
      {
        promptZh: "用 recommend 推荐做某事时，后面动词怎么变？",
        questionEn: "I recommend ___ a light jacket for the mountain trip.",
        options: ["pack", "to packing", "packing"],
        answerIndex: 2,
        explanationZh: "recommend doing sth. 是 PET 写作和口语加分句型！",
      },
    ],
  },
];

export const DIALECT_PROFILES: DialectProfile[] = [
  {
    id: "cantonese",
    name: "粤语",
    region: "广东 / 香港",
    voiceStyle: "Warm, cheerful Cantonese speaker from Guangzhou speaking playfully to a child",
    voiceName: "Kore",
    greetingDialect: "早晨呀小朋友！今日想饮茶食虾饺定系叉烧包呀？",
    greetingPhonetic: "zau2 san4 aa3! gam1 jat6 soeng2 jam2 caa4 sik6 haa1 gaau2?",
    greetingMandarin: "早上好呀小朋友！今天想喝早茶吃虾饺还是叉烧包呀？",
    quickHints: ["我想食虾饺！（我想吃虾饺）", "多谢晒！好好味呀！（谢谢，真好吃）"],
    quizzes: [
      {
        id: "dq_yue_1",
        dialectText: "唔该晒，呢个菠萝包真系好好味呀！",
        phoneticHint: "m4 goi1 saai3, nei1 go3 bo1 lo4 baau1 zan1 hai6 hou2 hou2 mei6!",
        mandarinMeaning: "太感谢了，这个菠萝包真的太好吃了！",
        options: ["这个菠萝包太好吃了", "这个菠萝包有点烫", "我想再买两个面包"],
        answerIndex: 0,
        cultureNote: "“唔该”用来表示感谢别人帮忙，“好味”就是真好吃！",
      },
      {
        id: "dq_yue_2",
        dialectText: "落雨啦，记得带遮出门呀！",
        phoneticHint: "lok6 jyu5 laa1, gei3 dak1 daai3 ze1 ceot1 mun4!",
        mandarinMeaning: "下雨啦，记得带伞出门呀！",
        options: ["记得带帽子", "记得带雨伞", "记得穿外套"],
        answerIndex: 1,
        cultureNote: "粤语里雨伞叫“遮（ze1）”，因为它可以帮你遮风挡雨。",
      },
    ],
  },
  {
    id: "sichuan",
    name: "四川话",
    region: "四川 / 重庆",
    voiceStyle: "Lively, humorous Sichuan accent Mandarin speaker chatting warmly with a child",
    voiceName: "Puck",
    greetingDialect: "小娃儿，学完外语安逸不？走，克看大熊猫吃竹子嘛！",
    greetingPhonetic: "xiǎo wá ér, xué wán wài yǔ ān yì bù? zǒu, kè kàn dà xióng māo!",
    greetingMandarin: "小朋友，学完外语舒坦不？走，去看大熊猫吃竹子吧！",
    quickHints: ["巴适得很！（舒服极了）", "要得，走嘛！（好的，走吧）"],
    quizzes: [
      {
        id: "dq_sc_1",
        dialectText: "今天这个冰粉吃起巴适得板！",
        phoneticHint: "bā shì dé bǎn",
        mandarinMeaning: "今天这碗冰粉吃起来太爽、太舒服了！",
        options: ["太甜了吃不下", "吃起来特别爽特别棒", "冰粉太凉了"],
        answerIndex: 1,
        cultureNote: "“巴适”是川渝最高赞美，加上“得板”就是超级无敌棒！",
      },
      {
        id: "dq_sc_2",
        dialectText: "你莫慌，慢慢讲，摆哈龙门阵嘛。",
        phoneticHint: "mò huāng, bǎi hā lóng mén zhèn",
        mandarinMeaning: "你别着急，慢慢说，聊聊天嘛。",
        options: ["别着急，一起聊聊天", "快点去排队", "去爬山看风景"],
        answerIndex: 0,
        cultureNote: "“摆龙门阵”在四川就是大家围坐在一起快乐聊天的意思。",
      },
    ],
  },
  {
    id: "shanghainese",
    name: "上海话",
    region: "上海 / 吴语区",
    voiceStyle: "Gentle, friendly Shanghainese grandpa/auntie tone speaking clearly to a child",
    voiceName: "Zephyr",
    greetingDialect: "侬好呀小朋友！今朝学英文老灵额，歇一歇吃只小笼包伐？",
    greetingPhonetic: "nong ho ya! jin zao xue ying wen lao ling e!",
    greetingMandarin: "你好呀小朋友！今天学英语太棒啦，歇一歇吃个小笼包吗？",
    quickHints: ["好额，谢谢侬！（好的，谢谢你）", "老嗲额！（超级赞）"],
    quizzes: [
      {
        id: "dq_sh_1",
        dialectText: "侬今朝讲英文真额老结棍额！",
        phoneticHint: "nong jin zao jiang ying wen lao jie gun e",
        mandarinMeaning: "你今天说英语真的非常厉害！",
        options: ["你今天说得真厉害", "你今天起得很早", "你今天走得很快"],
        answerIndex: 0,
        cultureNote: "上海话里“结棍”就是特别厉害、超级强！",
      },
      {
        id: "dq_sh_2",
        dialectText: "白相一歇再去做功课好伐？",
        phoneticHint: "ba xiang yi xie",
        mandarinMeaning: "玩一会儿再去做作业好不好？",
        options: ["看一会儿书", "玩一会儿", "睡一会儿午觉"],
        answerIndex: 1,
        cultureNote: "“白相”是吴语里的经典词，意思是开心地玩耍。",
      },
    ],
  },
  {
    id: "hokkien",
    name: "闽南语",
    region: "福建 / 台湾",
    voiceStyle: "Warm, sunny Hokkien speaker talking playfully to a kid",
    voiceName: "Kore",
    greetingDialect: "呷饱未呀？学完英语来吃一碗烧仙草，足赞喔！",
    greetingPhonetic: "jia ba bue a? zu zan o!",
    greetingMandarin: "吃饱了吗？学完英语来吃一碗烧仙草，超赞哦！",
    quickHints: ["呷饱啦，多谢！（吃饱了，谢谢）", "足好呷！（超好吃）"],
    quizzes: [
      {
        id: "dq_mn_1",
        dialectText: "小朋友，你今仔日足gau喔！",
        phoneticHint: "jin a rit zu gau o",
        mandarinMeaning: "小朋友，你今天超级厉害哦！",
        options: ["你今天超级厉害", "你今天很早就到了", "你今天穿得很暖和"],
        answerIndex: 0,
        cultureNote: "闽南语夸人厉害常说“足 gâu（超能干）”，暖心又亲切！",
      },
    ],
  },
  {
    id: "dongbei",
    name: "东北话",
    region: "黑吉辽",
    voiceStyle: "Cheerful, super friendly Northeastern Chinese speaker with energetic warmth",
    voiceName: "Fenrir",
    greetingDialect: "哎呀妈呀，大宝贝学外语老带劲了！歇会儿吃口锅包肉不？",
    greetingPhonetic: "lǎo dài jìn le! chī kǒu guō bāo ròu bù?",
    greetingMandarin: "哎呀，宝贝学外语真厉害！歇一会儿吃口锅包肉吗？",
    quickHints: ["妥妥的，必须吃！（没问题，必须吃）", "贼拉好吃！（超级好吃）"],
    quizzes: [
      {
        id: "dq_db_1",
        dialectText: "外头贼拉冷，出门可得穿厚实点儿！",
        phoneticHint: "zéi lā lěng",
        mandarinMeaning: "外面特别冷，出门一定要穿暖和点！",
        options: ["外面特别热", "外面特别冷", "外面起大风了"],
        answerIndex: 1,
        cultureNote: "“贼拉”在东北话里就是“非常、超级”的意思。",
      },
    ],
  },
  {
    id: "shaanxi",
    name: "陕西话",
    region: "关中 / 西安",
    voiceStyle: "Friendly, warm Shaanxi dialect speaker chatting with a curious kid",
    voiceName: "Charon",
    greetingDialect: "娃呀，英文念得嘹咋咧！课间休息吃个肉夹馍美得很！",
    greetingPhonetic: "wá ya, liáo zǎ liě!",
    greetingMandarin: "孩子呀，英语念得太棒啦！课间休息吃个肉夹馍美极了！",
    quickHints: ["嘹咋咧！（好极了）", "美滴很！（太棒了）"],
    quizzes: [
      {
        id: "dq_sx_1",
        dialectText: "这碗油泼面香得很，吃着嘹咋咧！",
        phoneticHint: "liáo zǎ liě",
        mandarinMeaning: "这碗油泼面太香了，吃着好极了！",
        options: ["太辣了受不了", "好极了非常棒", "面条太多吃不完"],
        answerIndex: 1,
        cultureNote: "“嘹咋咧”是关中地区最具代表性的赞美词，意思是好到爆！",
      },
    ],
  },
];
