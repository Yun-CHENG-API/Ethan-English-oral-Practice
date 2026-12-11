import type {
  CoachLanguageId,
  HskkLevelId,
  MembershipPlanId,
  WeakPhonemeCard,
} from "../types/learning";

export interface DiagnosticWordItem {
  id: string;
  word: string;
  phonetic: string;
  meaningZh: string;
  focusTag: string;
  tipZh: string;
}

export interface CoachLanguageConfig {
  id: CoachLanguageId;
  nameZh: string;
  nativeName: string;
  featuredLabel?: string;
  accentFocus: string;
  testWords: DiagnosticWordItem[];
}

export const COACH_LANGUAGES: CoachLanguageConfig[] = [
  {
    id: "zh",
    nameZh: "中文普通话",
    nativeName: "Mandarin · HSKK 重点",
    featuredLabel: "官网主推 · 声调 + HSKK",
    accentFocus: "四声调值 · 平翘舌 (zh/z) · 前后鼻音 (n/ng) · 轻声儿化",
    testWords: [
      {
        id: "zh_1",
        word: "知道",
        phonetic: "zhī dào",
        meaningZh: "知晓、明白（翘舌 + 1声/4声）",
        focusTag: "翘舌音 zh & 1/4声对比",
        tipZh: "zh 舌尖卷起抵硬腭，第一声高平 55，第四声干脆降到底 51。",
      },
      {
        id: "zh_2",
        word: "旅游",
        phonetic: "lǚ yóu",
        meaningZh: "旅行游玩（撮口呼 ü + 3声/2声）",
        focusTag: "撮口音 ü & 半三声",
        tipZh: "发 lǚ 时双唇收圆突出，遇到二声 yóu 时前半三声先降再顺势上扬。",
      },
      {
        id: "zh_3",
        word: "长城",
        phonetic: "cháng chéng",
        meaningZh: "万里长城（送气翘舌 + 后鼻音）",
        focusTag: "后鼻音 ng & 双二声",
        tipZh: "ch 强送气，ang/eng 舌根后缩抬起，两字均为中升调 35。",
      },
      {
        id: "zh_4",
        word: "谢谢",
        phonetic: "xiè xie",
        meaningZh: "表达感谢（舌面音 x + 轻声）",
        focusTag: "舌面音 x & 轻声时长",
        tipZh: "第一个 xiè 饱满降调，第二个 xie 轻短放松、不要拖长。",
      },
      {
        id: "zh_5",
        word: "认真",
        phonetic: "rèn zhēn",
        meaningZh: "专注用心（卷舌 r + 前鼻音）",
        focusTag: "卷舌音 r & 前鼻音 en",
        tipZh: "r 声带振动且舌尖轻卷不碰上腭，en 舌尖抵上齿龈收尾。",
      },
    ],
  },
  {
    id: "en",
    nameZh: "英语",
    nativeName: "English",
    featuredLabel: "校园同步 · 美/英音标",
    accentFocus: "咬舌音 /θ/ /ð/ · 长短元音 · 单词重音 · 尾音连读",
    testWords: [
      {
        id: "en_1",
        word: "think",
        phonetic: "/θɪŋk/",
        meaningZh: "思考、认为",
        focusTag: "清咬舌音 /θ/",
        tipZh: "舌尖轻轻放在上下门牙之间送气，避免发成 /s/。",
      },
      {
        id: "en_2",
        word: "world",
        phonetic: "/wɜːrld/",
        meaningZh: "世界",
        focusTag: "卷舌元音 /ɜːr/ + /l/",
        tipZh: "先圆唇发 /w/，紧接卷舌 /ɜːr/，舌尖再抵上齿龈过渡到 /ld/。",
      },
      {
        id: "en_3",
        word: "comfortable",
        phonetic: "/ˈkʌmftərbəl/",
        meaningZh: "舒适的",
        focusTag: "重音位置与弱读",
        tipZh: "重音在第一音节 COM，中间弱读合并为三音节，不逐字硬读。",
      },
      {
        id: "en_4",
        word: "weather",
        phonetic: "/ˈweðər/",
        meaningZh: "天气",
        focusTag: "浊咬舌音 /ð/",
        tipZh: "舌尖轻触齿间同时声带振动，区别于 /z/ 或 /d/。",
      },
      {
        id: "en_5",
        word: "squirrel",
        phonetic: "/ˈskwɜːrəl/",
        meaningZh: "松鼠",
        focusTag: "复辅音 /skw/ + 卷舌",
        tipZh: "s 后 k 不送气浊化，紧接圆唇 w 和卷舌 r。",
      },
    ],
  },
  {
    id: "fr",
    nameZh: "法语",
    nativeName: "Français",
    accentFocus: "小舌颤音 /ʁ/ · 鼻化元音 · 圆唇前元音 /y/",
    testWords: [
      { id: "fr_1", word: "bonjour", phonetic: "/bɔ̃.ʒuʁ/", meaningZh: "你好", focusTag: "鼻元音 /ɔ̃/ & 小舌音 /ʁ/", tipZh: "bon 从鼻腔共鸣，词尾 r 轻摩擦小舌。" },
      { id: "fr_2", word: "merci", phonetic: "/mɛʁ.si/", meaningZh: "谢谢", focusTag: "闭口前元音 /i/ & /ʁ/", tipZh: "mer 中 r 轻柔过渡，ci 清晰清脆。" },
      { id: "fr_3", word: "croissant", phonetic: "/kʁwa.sɑ̃/", meaningZh: "可颂面包", focusTag: "鼻化音 /ɑ̃/", tipZh: "尾音 t 不发音，an 口腔打开鼻腔共鸣。" },
      { id: "fr_4", word: "musique", phonetic: "/my.zik/", meaningZh: "音乐", focusTag: "圆唇音 /y/", tipZh: "嘴唇撮圆如 u，舌位保持 i。" },
      { id: "fr_5", word: "grenouille", phonetic: "/ɡʁə.nuj/", meaningZh: "青蛙", focusTag: "半元音 /j/ 尾音", tipZh: "ouille 读作柔和的 /uj/，结尾不加多余元音。" },
    ],
  },
  {
    id: "ja",
    nameZh: "日语",
    nativeName: "日本語",
    accentFocus: "高低音调 Pitch Accent · 促音 · 长音 · 弹舌 r 行",
    testWords: [
      { id: "ja_1", word: "ありがとう", phonetic: "a-RI-ga-to-u [2]", meaningZh: "谢谢", focusTag: "中高型音调", tipZh: "第 2 拍 ri 升高后平稳下降，尾音 ou 读长音 o。" },
      { id: "ja_2", word: "きって", phonetic: "ki-T-te [0]", meaningZh: "邮票", focusTag: "促音停顿", tipZh: "中间小 っ 停顿满一拍再清晰爆破 te。" },
      { id: "ja_3", word: "りょこう", phonetic: "ryo-ko-o [0]", meaningZh: "旅行", focusTag: "拗音 ryo & 长音", tipZh: "ryo 一拍连贯滑过，kou 发饱满长音。" },
      { id: "ja_4", word: "おはよう", phonetic: "o-HA-yo-u [0]", meaningZh: "早上好", focusTag: "平板型音调", tipZh: "首拍低、第二拍起平稳保持。" },
      { id: "ja_5", word: "しんかんせん", phonetic: "shi-n-ka-n-se-n [3]", meaningZh: "新干线", focusTag: "拨音 ん 时值", tipZh: "每个 ん 都占独立一拍，不要吞音。" },
    ],
  },
  {
    id: "es",
    nameZh: "西班牙语",
    nativeName: "Español",
    accentFocus: "大舌颤音 rr · 清晰单元音 · 倒数第二音节重音",
    testWords: [
      { id: "es_1", word: "perro", phonetic: "/ˈpe.ro/", meaningZh: "小狗", focusTag: "大舌颤音 rr", tipZh: "舌尖轻弹上齿龈连续振动 2-3 次。" },
      { id: "es_2", word: "gracias", phonetic: "/ˈɡɾa.sjas/", meaningZh: "谢谢", focusTag: "单颤音 r", tipZh: "gr 中 r 只需轻弹一次，元音短促饱满。" },
      { id: "es_3", word: "mañana", phonetic: "/maˈɲa.na/", meaningZh: "明天", focusTag: "硬腭鼻音 ñ", tipZh: "ñ 类似连贯的 /ɲ/，重音在 ña。" },
      { id: "es_4", word: "corazón", phonetic: "/ko.ɾaˈson/", meaningZh: "心", focusTag: "重音符号 ó", tipZh: "重音明确落在尾音节 zón。" },
      { id: "es_5", word: "naranja", phonetic: "/naˈɾan.xa/", meaningZh: "橙子", focusTag: "小舌擦音 j /x/", tipZh: "ja 用喉部轻擦气流，不要读成英文 j。" },
    ],
  },
  {
    id: "de",
    nameZh: "德语",
    nativeName: "Deutsch",
    accentFocus: "变元音 ü/ö · 擦音 ch · 词尾清化",
    testWords: [
      { id: "de_1", word: "danke", phonetic: "/ˈdaŋ.kə/", meaningZh: "谢谢", focusTag: "后鼻音 /ŋ/", tipZh: "重音在 dan，尾音 e 轻读 /ə/。" },
      { id: "de_2", word: "ich", phonetic: "/ɪç/", meaningZh: "我", focusTag: "硬腭擦音 /ç/", tipZh: "舌面抬向硬腭轻送气流，类似轻柔的 x。" },
      { id: "de_3", word: "schön", phonetic: "/ʃøːn/", meaningZh: "美好的", focusTag: "圆唇变元音 ö", tipZh: "发 e 的舌位配上圆唇口型，拉长读稳。" },
      { id: "de_4", word: "Frühling", phonetic: "/ˈfʁyː.lɪŋ/", meaningZh: "春天", focusTag: "长音 ü & 喉音 r", tipZh: "üh 为长圆唇前元音，尾音 ng 不发 g 爆破。" },
      { id: "de_5", word: "Brot", phonetic: "/bʁoːt/", meaningZh: "面包", focusTag: "清晰长 o & 词尾 t", tipZh: "o 发纯正长音，结尾 t 干净利落。" },
    ],
  },
  {
    id: "ko",
    nameZh: "韩语",
    nativeName: "한국어",
    accentFocus: "松音/紧音/送气音三分 · 收音韵尾",
    testWords: [
      { id: "ko_1", word: "안녕하세요", phonetic: "an-nyeong-ha-se-yo", meaningZh: "你好", focusTag: "连音与韵尾 ng", tipZh: "an 与 nyeong 自然衔接，尾音 yo 微微上扬。" },
      { id: "ko_2", word: "감사합니다", phonetic: "gam-sa-ham-ni-da", meaningZh: "谢谢", focusTag: "鼻音化 ㅂ->ㅁ", tipZh: "합니 发生鼻音同化，读作 ham-ni。" },
      { id: "ko_3", word: "사랑해", phonetic: "sa-rang-hae", meaningZh: "爱你", focusTag: "闪音 ㄹ & 后鼻音", tipZh: "元音间 ㄹ 轻弹一次，ang 饱满清晰。" },
      { id: "ko_4", word: "떡볶이", phonetic: "tteok-bok-kki", meaningZh: "炒年糕", focusTag: "紧音 ㄸ / ㄲ", tipZh: "紧音喉头收紧不送气，短促有力。" },
      { id: "ko_5", word: "도서관", phonetic: "do-seo-gwan", meaningZh: "图书馆", focusTag: "双元音 wa & 收音 n", tipZh: "seo 嘴唇自然放松不圆唇，gwan 舌尖收尾。" },
    ],
  },
  {
    id: "it",
    nameZh: "意大利语",
    nativeName: "Italiano",
    accentFocus: "双辅音停顿 · 弹舌 r · 饱满开放元音",
    testWords: [
      { id: "it_1", word: "grazie", phonetic: "/ˈɡrat.tsje/", meaningZh: "谢谢", focusTag: "双塞擦音 zz", tipZh: "zi 读清脆的 /tsj/，尾音 e 不要省略。" },
      { id: "it_2", word: "buongiorno", phonetic: "/bwɔnˈdʒor.no/", meaningZh: "早上好", focusTag: "软音 gi & 颤音 r", tipZh: "gio 读柔和的 /dʒo/，r 轻弹。" },
      { id: "it_3", word: "pizza", phonetic: "/ˈpit.tsa/", meaningZh: "披萨", focusTag: "双辅音 zz 时值", tipZh: "中间 zz 明显停顿蓄力再爆破。" },
      { id: "it_4", word: "famiglia", phonetic: "/faˈmiʎ.ʎa/", meaningZh: "家庭", focusTag: "边音 gli /ʎ/", tipZh: "gli 舌面贴硬腭发出柔和湿润的滑音。" },
      { id: "it_5", word: "bellissimo", phonetic: "/belˈlis.si.mo/", meaningZh: "美极了", focusTag: "双重辅音 ll & ss", tipZh: "ll 与 ss 都要拉满双倍辅音时值。" },
    ],
  },
];

export interface ToneGameQuestion {
  id: string;
  languageId: CoachLanguageId;
  promptZh: string;
  spokenText: string;
  displayWord: string;
  pinyinOrIpa: string;
  options: Array<{ label: string; detail: string }>;
  answerIndex: number;
  explanationZh: string;
}

export const TONE_GAME_BANK: ToneGameQuestion[] = [
  {
    id: "tg_1",
    languageId: "zh",
    promptZh: "听发音，选出「知道」正确的声调组合",
    spokenText: "知道",
    displayWord: "知 道",
    pinyinOrIpa: "zhi dao",
    options: [
      { label: "1声 + 4声", detail: "zhī dào（高平 + 全降）" },
      { label: "2声 + 4声", detail: "zhí dào（中升 + 全降）" },
      { label: "1声 + 3声", detail: "zhī dǎo（高平 + 曲折）" },
      { label: "4声 + 4声", detail: "zhì dào（双降调）" },
    ],
    answerIndex: 0,
    explanationZh: "「知」是一声 zhī（55高平），「道」是四声 dào（51全降）。",
  },
  {
    id: "tg_2",
    languageId: "zh",
    promptZh: "听辨最小对立词：刚才念的是哪一个词？",
    spokenText: "买东西",
    displayWord: "？东西",
    pinyinOrIpa: "mǎi vs mài",
    options: [
      { label: "买 (mǎi · 3声)", detail: "低降曲折，表示购买" },
      { label: "卖 (mài · 4声)", detail: "干脆下降，表示出售" },
      { label: "埋 (mái · 2声)", detail: "中升上扬，表示埋藏" },
      { label: "妈 (mā · 1声)", detail: "高平调" },
    ],
    answerIndex: 0,
    explanationZh: "买 mǎi 是三声先降，卖 mài 是四声干脆急降，是 HSKK 高频易混声调对！",
  },
  {
    id: "tg_3",
    languageId: "zh",
    promptZh: "听发音，判断「旅游」的声调变化",
    spokenText: "旅游",
    displayWord: "旅 游",
    pinyinOrIpa: "lü you",
    options: [
      { label: "3声 + 2声", detail: "lǚ yóu（半三声接上扬）" },
      { label: "2声 + 2声", detail: "lǘ yóu（双升调）" },
      { label: "3声 + 3声", detail: "lǚ yǒu（变调为 2+3）" },
      { label: "4声 + 2声", detail: "lǜ yóu（全降接上扬）" },
    ],
    answerIndex: 0,
    explanationZh: "「旅」三声后接二声「游」，读成“半三声”只降不升，过渡更自然！",
  },
  {
    id: "tg_4",
    languageId: "en",
    promptZh: "听英文单词，选出正确的重音位置",
    spokenText: "comfortable",
    displayWord: "com·for·ta·ble",
    pinyinOrIpa: "Stress Challenge",
    options: [
      { label: "COM-ftər-bəl", detail: "重音在第 1 音节" },
      { label: "com-FOR-ta-ble", detail: "重音在第 2 音节" },
      { label: "com-for-TA-ble", detail: "重音在第 3 音节" },
      { label: "com-for-ta-BLE", detail: "重音在第 4 音节" },
    ],
    answerIndex: 0,
    explanationZh: "comfortable 重音永远在第 1 音节 COM，中间弱读合并为 3 音节更地道。",
  },
  {
    id: "tg_5",
    languageId: "zh",
    promptZh: "平翘舌大挑战：刚才念的是哪一组？",
    spokenText: "四十",
    displayWord: "40 (sì shí)",
    pinyinOrIpa: "平舌 s + 翘舌 sh",
    options: [
      { label: "四十 sì shí", detail: "先平舌 4声，后翘舌 2声" },
      { label: "十四 shí sì", detail: "先翘舌 2声，后平舌 4声" },
      { label: "十十 shí shí", detail: "双翘舌 2声" },
      { label: "四四 sì sì", detail: "双平舌 4声" },
    ],
    answerIndex: 0,
    explanationZh: "「四」平舌四声 sì，「十」翘舌二声 shí，舌尖一平一卷是核心区分点！",
  },
];

export interface HskkMockPrompt {
  id: string;
  level: HskkLevelId;
  levelLabel: string;
  partLabel: string;
  titleZh: string;
  promptText: string;
  pinyinHint: string;
  targetSeconds: number;
  tipsZh: string;
  sampleAnswer: string;
}

export const HSKK_MOCK_PROMPTS: HskkMockPrompt[] = [
  {
    id: "hskk_beg_1",
    level: "beginner",
    levelLabel: "HSKK 初级",
    partLabel: "第一部分 · 听后重复",
    titleZh: "周末天气与出行计划",
    promptText: "今天天气非常暖和，我想和朋友一起去公园骑自行车。",
    pinyinHint: "Jīntiān tiānqì fēicháng nuǎnhuo, wǒ xiǎng hé péngyou yìqǐ qù gōngyuán qí zìxíngchē.",
    targetSeconds: 15,
    tipsZh: "注意「非常 fēicháng」翘舌 + 后鼻音，「暖和 nuǎnhuo」轻声自然收尾。",
    sampleAnswer: "今天天气非常暖和，我想和朋友一起去公园骑自行车。",
  },
  {
    id: "hskk_mid_1",
    level: "intermediate",
    levelLabel: "HSKK 中级",
    partLabel: "第三部分 · 回答问题",
    titleZh: "你最喜欢的一道中国菜是什么？为什么？",
    promptText: "请用 3-4 句普通话介绍你最喜欢的一道中国菜，说说它的味道和推荐理由。",
    pinyinHint: "可用句式：我最喜欢……因为它的味道……每次吃的时候我都觉得……",
    targetSeconds: 45,
    tipsZh: "中级重在声调连贯与逻辑连接词（首先、而且、所以），避免一字一顿。",
    sampleAnswer: "我最喜欢的中国菜是西红柿炒鸡蛋。它酸酸甜甜的，颜色也很好看，而且做起来非常方便。每次放学回家闻到香味，我都觉得特别幸福。",
  },
  {
    id: "hskk_adv_1",
    level: "advanced",
    levelLabel: "HSKK 高级",
    partLabel: "第二部分 · 朗读与观点阐述",
    titleZh: "每天坚持 5 分钟刻意练习的价值",
    promptText: "有人说学习语言靠的是天赋，也有人说每天坚持五分钟刻意纠音更有效。你怎么看？",
    pinyinHint: "建议结构：亮明观点 -> 举例说明 -> 总结收尾，注意停顿与重音层次。",
    targetSeconds: 60,
    tipsZh: "高级考察长句语流音变（一/不 变调、三声连读）与成段表达的自信度。",
    sampleAnswer: "我认为每天坚持五分钟刻意练习比天赋更重要。因为发音是一种肌肉记忆，只要针对自己的错音每天及时反馈并间隔复习，几周后声调和语感就会有明显突破。",
  },
];

export const CHINESE_TOOL_SAMPLES: Array<{ label: string; text: string }> = [
  { label: "经典绕口令", text: "四是四，十是十，十四是十四，四十是四十。" },
  { label: "HSKK 高频句", text: "请问去长城坐地铁方便，还是打车更快？" },
  { label: "三声连读", text: "我也很想买水果和绿茶。" },
  { label: "轻声儿化", text: "咱们一会儿去公园遛弯儿吧，天气真暖和。" },
];

export const MEMBERSHIP_PLANS: Array<{
  id: Exclude<MembershipPlanId, "free">;
  nameZh: string;
  priceLabel: string;
  subLabel: string;
  badge?: string;
  perks: string[];
}> = [
  {
    id: "monthly",
    nameZh: "月付会员",
    priceLabel: "¥38 / 月",
    subLabel: "随时取消 · 灵活备考",
    perks: ["无限次 AI 逐音/逐声调打分", "完整间隔复习（SRS）计划", "自定义文本纠音与进阶分析"],
  },
  {
    id: "annual",
    nameZh: "年付会员",
    priceLabel: "¥228 / 年",
    subLabel: "折合 ¥19/月 · 立省 50%",
    badge: "最受欢迎",
    perks: ["解锁全部 8 种语言无限练习", "HSKK 初/中/高级无限模拟考", "错音热力图 + 间隔复习自动排期"],
  },
  {
    id: "lifetime",
    nameZh: "终身买断",
    priceLabel: "¥498 一次付清",
    subLabel: "永久解锁 · 无续费压力",
    badge: "一次解锁",
    perks: ["永久畅享 8 语种 AI 发音教练", "永久包含 HSKK 口语模拟与后续题库", "全部自定义文本 & 进阶声调诊断"],
  },
];

export function createSeedWeakPhonemes(todayIso: string): WeakPhonemeCard[] {
  return [
    {
      id: "wp_seed_1",
      languageId: "zh",
      word: "知道",
      phonetic: "zhī dào",
      meaningZh: "翘舌 zh + 1/4 声区分",
      focusTag: "翘舌音 zh & 声调",
      tipZh: "zh 舌尖卷起，第一声高平不滑落，第四声干脆降到底。",
      lastScore: 76,
      intervalDays: 1,
      dueDate: todayIso,
      reviewCount: 1,
    },
    {
      id: "wp_seed_2",
      languageId: "zh",
      word: "长城",
      phonetic: "cháng chéng",
      meaningZh: "送气翘舌 + 后鼻音 ng",
      focusTag: "后鼻音 ng",
      tipZh: "ang/eng 舌根抬起收后鼻音，避免读成前鼻音 an/en。",
      lastScore: 72,
      intervalDays: 1,
      dueDate: todayIso,
      reviewCount: 0,
    },
    {
      id: "wp_seed_3",
      languageId: "en",
      word: "think",
      phonetic: "/θɪŋk/",
      meaningZh: "清咬舌音 /θ/",
      focusTag: "咬舌音 /θ/",
      tipZh: "舌尖轻夹在上下门牙间送气，不要读成 sink。",
      lastScore: 78,
      intervalDays: 2,
      dueDate: todayIso,
      reviewCount: 1,
    },
  ];
}
