import dollKaiImg from "../assets/images/doll_kai_skate_1796970370376.jpg";
import dollLunaImg from "../assets/images/doll_luna_beret_1796970371699.jpg";
import origBoboImg from "../assets/images/orig_bobo_dino_1796977371095.jpg";
import origChloeImg from "../assets/images/orig_chloe_glasses_1796977370096.jpg";
import origFinnImg from "../assets/images/orig_finn_astro_1796977373573.jpg";
import origMomoImg from "../assets/images/orig_momo_beanie_1796977366815.jpg";
import origTheoImg from "../assets/images/orig_theo_camera_1796977368154.jpg";
import origYumiImg from "../assets/images/orig_yumi_pastry_1796977370771.jpg";
import heroIslandImg from "../assets/images/hero_lingospark_island_1796788864237.jpg";
import storyDinoMuseumImg from "../assets/images/story_dino_museum_1796953654385.jpg";
import storyStarlightCampImg from "../assets/images/story_starlight_camp_1796953653080.jpg";
import storySunnyPicnicImg from "../assets/images/story_sunny_picnic_1796953650975.jpg";
import type {
  AdaptiveStory,
  Companion,
  DialectProfile,
  DifficultyLevel,
  DollMoodId,
  GoalTrackId,
  GrammarRecord,
  MasteryWord,
  PersonalityId,
  QuestStage,
  StudioBackdropId,
  TargetLanguage,
  TextbookPack,
  ThemeId,
  VoiceName,
} from "../types/learning";

export const HERO_ISLAND_IMAGE = heroIslandImg;

export interface StorybookGalleryPreset {
  id: string;
  shortTitle: string;
  lexile: string;
  wordsCaption: string;
  imageUrl: string;
  imageAlt: string;
  story: AdaptiveStory;
}

export const STORYBOOK_GALLERY_PRESETS: StorybookGalleryPreset[] = [
  {
    id: "picnic",
    shortTitle: "Sunny Picnic",
    lexile: "320L",
    wordsCaption: "含 picnic · delicious",
    imageUrl: storySunnyPicnicImg,
    imageAlt: "阳光野餐绘本插画",
    story: {
      id: "preset_story_picnic",
      title: "Sunny Picnic at the Park",
      titleZh: "阳光公园里的周末野餐",
      levelLabel: "蓝思 320L",
      targetLanguage: "en",
      focusWords: ["blanket", "delicious", "picnic", "share"],
      paragraphs: [
        'Zoe spreads a bright blanket on the soft grass. "Let\'s share these delicious sandwiches at our picnic!" she says with a grin.',
        "A playful puppy trots over and sniffs the fruit basket. Leo laughs and prepares a crispy apple slice for everyone to enjoy under the sunny oak tree.",
      ],
      translationZh:
        "Zoe 在柔软的草地上铺开明亮的野餐毯，笑着说：‘野餐时间到，我们一起分享这些美味的三明治吧！’一只调皮的小狗跑来闻水果篮，大家在阳光明媚的大橡树下开心野餐。",
      glossary: [
        { word: "blanket", phonetic: "/ˈblæŋkɪt/", meaningZh: "n. 毯子；野餐垫" },
        { word: "delicious", phonetic: "/dɪˈlɪʃəs/", meaningZh: "adj. 美味的；可口的" },
        { word: "picnic", phonetic: "/ˈpɪknɪk/", meaningZh: "n. 野餐" },
        { word: "share", phonetic: "/ʃeər/", meaningZh: "v. 分享；合用" },
      ],
      quizQuestion: "What does Zoe spread on the grass first?",
      quizOptions: ["A bright picnic blanket", "A winter umbrella", "A heavy backpack"],
      quizAnswerIndex: 0,
      writingPromptZh: "写 1–2 句英文：如果明天去公园野餐，你想带什么美味食物和伙伴分享？",
      writingStarter: "At our sunny picnic, I want to share delicious...",
      createdAt: "2026-12-10",
    },
  },
  {
    id: "island",
    shortTitle: "Spark Island",
    lexile: "300L",
    wordsCaption: "含 bridge · lantern",
    imageUrl: heroIslandImg,
    imageAlt: "星语岛冒险绘本插画",
    story: {
      id: "preset_story_island",
      title: "Secret of Spark Island",
      titleZh: "星语岛的发光树屋秘密",
      levelLabel: "蓝思 300L",
      targetLanguage: "en",
      focusWords: ["bridge", "lantern", "adventure", "glow"],
      paragraphs: [
        'Leo crosses the wooden bridge holding a warm lantern. "Look! Every tree house on Spark Island glows with new English words!"',
        "Near the rocket pad, a cheerful friend waves from a colorful hot-air balloon. Today's language adventure is just getting started.",
      ],
      translationZh:
        "Leo 提着温暖的小灯笼走过木桥，惊呼道：‘快看！星语岛上每一座树屋都在闪耀着新单词的光芒！’火箭发射台旁，伙伴从彩色热气球上朝他挥手，今天的冒险正式开始。",
      glossary: [
        { word: "bridge", phonetic: "/brɪdʒ/", meaningZh: "n. 桥梁；木桥" },
        { word: "lantern", phonetic: "/ˈlæntən/", meaningZh: "n. 灯笼；提灯" },
        { word: "adventure", phonetic: "/ədˈventʃə/", meaningZh: "n. 冒险；奇遇" },
        { word: "glow", phonetic: "/ɡləʊ/", meaningZh: "v. 发出柔和的光" },
      ],
      quizQuestion: "What is Leo holding when he crosses the wooden bridge?",
      quizOptions: ["A basketball", "A warm lantern", "A paper kite"],
      quizAnswerIndex: 1,
      writingPromptZh: "写 1–2 句英文：登上星语岛后，你最想去树屋图书馆还是火箭基地探险？",
      writingStarter: "On Spark Island, I want to cross the bridge and visit...",
      createdAt: "2026-12-10",
    },
  },
  {
    id: "space",
    shortTitle: "Starlight Camp",
    lexile: "340L",
    wordsCaption: "含 telescope · tent",
    imageUrl: storyStarlightCampImg,
    imageAlt: "星空露营绘本插画",
    story: {
      id: "preset_story_space",
      title: "Starlight Telescope Camp",
      titleZh: "星光露营与望远镜之夜",
      levelLabel: "蓝思 340L",
      targetLanguage: "en",
      focusWords: ["telescope", "tent", "constellation", "peaceful"],
      paragraphs: [
        'Nova sets up her brass telescope beside the glowing tent. "I can count five bright constellations in the quiet sky tonight!"',
        "Golden fireflies dance around the pine trees while a warm campfire crackles softly. Camping under the stars feels peaceful and magical.",
      ],
      translationZh:
        "Nova 在暖黄发光的帐篷旁架起黄铜望远镜，开心地说：‘今晚安静的夜空里我数出了五个明亮的星座！’金色萤火虫在松树旁飞舞，星空露营宁静又神奇。",
      glossary: [
        { word: "telescope", phonetic: "/ˈtelɪskəʊp/", meaningZh: "n. 望远镜" },
        { word: "tent", phonetic: "/tent/", meaningZh: "n. 帐篷" },
        { word: "constellation", phonetic: "/ˌkɒnstəˈleɪʃn/", meaningZh: "n. 星座" },
        { word: "peaceful", phonetic: "/ˈpiːsfl/", meaningZh: "adj. 宁静的；安详的" },
      ],
      quizQuestion: "What does Nova use to watch the constellations?",
      quizOptions: ["A brass telescope", "A blue compass", "A small flashlight"],
      quizAnswerIndex: 0,
      writingPromptZh: "写 1–2 句英文：如果今晚去星空露营，你在帐篷外最想看见什么？",
      writingStarter: "Beside the warm tent, I look through the telescope and see...",
      createdAt: "2026-12-10",
    },
  },
  {
    id: "dino",
    shortTitle: "Dino Museum",
    lexile: "360L",
    wordsCaption: "含 fossil · giant",
    imageUrl: storyDinoMuseumImg,
    imageAlt: "恐龙博物馆绘本插画",
    story: {
      id: "preset_story_dino",
      title: "Morning at Dino Museum",
      titleZh: "阳光恐龙博物馆探秘",
      levelLabel: "蓝思 360L",
      targetLanguage: "en",
      focusWords: ["giant", "fossil", "museum", "discover"],
      paragraphs: [
        'Mia looks up at the giant dinosaur fossil under the sunny glass roof. "Did it really walk across this valley millions of years ago?"',
        "Her friends point at the tall skeleton and write fun facts in their notebooks. Every corner of the museum has a new secret to discover.",
      ],
      translationZh:
        "Mia 在洒满阳光的玻璃穹顶下仰望巨大的恐龙化石，好奇地问：‘几百万年前它真的走过这片山谷吗？’小伙伴们指着高大的骨架记笔记，博物馆的每个角落都有新秘密等待发现。",
      glossary: [
        { word: "giant", phonetic: "/ˈdʒaɪənt/", meaningZh: "adj. 巨大的；庞大的" },
        { word: "fossil", phonetic: "/ˈfɒsl/", meaningZh: "n. 化石" },
        { word: "museum", phonetic: "/mjuˈziːəm/", meaningZh: "n. 博物馆" },
        { word: "discover", phonetic: "/dɪˈskʌvə/", meaningZh: "v. 发现；探索" },
      ],
      quizQuestion: "Where do Mia and her friends see the giant fossil?",
      quizOptions: ["At the swimming pool", "At the dinosaur museum", "On a rainy bus"],
      quizAnswerIndex: 1,
      writingPromptZh: "用 1 句英文说说：如果你参观恐龙博物馆，最想问恐龙一个什么问题？",
      writingStarter: "At the museum, I look at the giant fossil and ask...",
      createdAt: "2026-12-10",
    },
  },
  {
    id: "bakery",
    shortTitle: "Sweet Bakery",
    lexile: "290L",
    wordsCaption: "含 pancake · honey",
    imageUrl: storySunnyPicnicImg,
    imageAlt: "阳光甜点烘焙绘本插画",
    story: {
      id: "preset_story_bakery",
      title: "Sunday Morning Bakery",
      titleZh: "周日早上的香甜烘焙屋",
      levelLabel: "蓝思 290L",
      targetLanguage: "en",
      focusWords: ["pancake", "honey", "warm", "cheerful"],
      paragraphs: [
        'Yumi ties on her yellow apron and flips a fluffy pancake in the sunny kitchen. "Pour a spoon of golden honey on top!" she giggles.',
        "The warm smell drifts out the open window. Soon three cheerful neighbors knock on the door to taste the fresh morning treat.",
      ],
      translationZh:
        "Yumi 系上黄色围裙，在洒满阳光的厨房里翻出一块松软的松饼，笑着说：‘浇上一勺金色蜂蜜吧！’香甜的暖意飘出窗外，三位开心的邻居很快敲门来品尝早餐。",
      glossary: [
        { word: "pancake", phonetic: "/ˈpænkeɪk/", meaningZh: "n. 松饼；薄煎饼" },
        { word: "honey", phonetic: "/ˈhʌni/", meaningZh: "n. 蜂蜜" },
        { word: "warm", phonetic: "/wɔːm/", meaningZh: "adj. 温暖的；刚出炉的" },
        { word: "cheerful", phonetic: "/ˈtʃɪəfl/", meaningZh: "adj. 开朗的；欢快的" },
      ],
      quizQuestion: "What does Yumi pour on top of the fluffy pancake?",
      quizOptions: ["Golden honey", "Cold soup", "Blue paint"],
      quizAnswerIndex: 0,
      writingPromptZh: "用 1 句英文复述：Yumi 做了什么美味早餐，你想加什么配料？",
      writingStarter: "In the bakery, I want to make a warm pancake with...",
      createdAt: "2026-12-11",
    },
  },
  {
    id: "rocket",
    shortTitle: "Rocket Club",
    lexile: "330L",
    wordsCaption: "含 rocket · countdown",
    imageUrl: heroIslandImg,
    imageAlt: "火箭探险绘本插画",
    story: {
      id: "preset_story_rocket",
      title: "Paper Rocket Countdown",
      titleZh: "操场上的纸火箭倒计时",
      levelLabel: "蓝思 330L",
      targetLanguage: "en",
      focusWords: ["rocket", "countdown", "launch", "brave"],
      paragraphs: [
        'Finn tapes two shiny fins onto his cardboard rocket on the school field. "Ready for the countdown? Three, two, one, launch!"',
        "The little rocket zooms above the oak tree like a brave explorer. Everyone claps and races to catch it before it lands on the grass.",
      ],
      translationZh:
        "Finn 在学校操场上给纸板火箭贴上亮闪闪的尾翼，喊道：‘准备倒计时了吗？三、二、一，发射！’小火箭像勇敢的探险家一样飞过大橡树，大家鼓掌跑去接住它。",
      glossary: [
        { word: "rocket", phonetic: "/ˈrɒkɪt/", meaningZh: "n. 火箭" },
        { word: "countdown", phonetic: "/ˈkaʊntdaʊn/", meaningZh: "n. 倒计时" },
        { word: "launch", phonetic: "/lɔːntʃ/", meaningZh: "v. 发射；起飞" },
        { word: "brave", phonetic: "/breɪv/", meaningZh: "adj. 勇敢的" },
      ],
      quizQuestion: "What does Finn launch on the school field?",
      quizOptions: ["A cardboard rocket", "A heavy submarine", "A winter sled"],
      quizAnswerIndex: 0,
      writingPromptZh: "用 1 句英文复述：Finn 的小火箭飞到了哪里？",
      writingStarter: "After the countdown, Finn's brave rocket launches above...",
      createdAt: "2026-12-11",
    },
  },
  {
    id: "firefly",
    shortTitle: "Night Forest",
    lexile: "310L",
    wordsCaption: "含 firefly · whisper",
    imageUrl: storyStarlightCampImg,
    imageAlt: "萤火虫森林夜话绘本插画",
    story: {
      id: "preset_story_firefly",
      title: "Follow the Little Firefly",
      titleZh: "跟着小小萤火虫找路",
      levelLabel: "蓝思 310L",
      targetLanguage: "en",
      focusWords: ["firefly", "whisper", "path", "bright"],
      paragraphs: [
        'Chloe hears the evening wind whisper through the tall pines. Suddenly, a bright little firefly hovers right above the forest path.',
        '"Thank you for showing us the way back to camp!" Chloe smiles as ten more fireflies blink like tiny golden stars.',
      ],
      translationZh:
        "Chloe 听见晚风穿过高大的松树轻轻低语。突然，一只明亮的小萤火虫停在森林小路上方。‘谢谢你带我们回营地！’Chloe 笑着看更多萤火虫像金色小星星一样闪烁。",
      glossary: [
        { word: "firefly", phonetic: "/ˈfaɪəflaɪ/", meaningZh: "n. 萤火虫" },
        { word: "whisper", phonetic: "/ˈwɪspə/", meaningZh: "v. 轻声低语" },
        { word: "path", phonetic: "/pɑːθ/", meaningZh: "n. 小路；林间道" },
        { word: "bright", phonetic: "/braɪt/", meaningZh: "adj. 明亮的" },
      ],
      quizQuestion: "Who shows Chloe the path back to camp?",
      quizOptions: ["A sleepy polar bear", "A bright little firefly", "A noisy robot"],
      quizAnswerIndex: 1,
      writingPromptZh: "用 1 句英文复述：是谁照亮了森林小路？",
      writingStarter: "In the quiet forest, a bright firefly shows Chloe...",
      createdAt: "2026-12-11",
    },
  },
  {
    id: "treasure",
    shortTitle: "Fossil Hunt",
    lexile: "350L",
    wordsCaption: "含 compass · footprint",
    imageUrl: storyDinoMuseumImg,
    imageAlt: "恐龙足迹探秘绘本插画",
    story: {
      id: "preset_story_treasure",
      title: "The Secret Footprint",
      titleZh: "神秘的古代足迹",
      levelLabel: "蓝思 350L",
      targetLanguage: "en",
      focusWords: ["compass", "footprint", "ancient", "excited"],
      paragraphs: [
        'Bobo checks his pocket compass and kneels beside a smooth rock. "Look closely! I found an ancient dinosaur footprint!" he shouts.',
        "His teammates feel super excited and sketch the three-toed mark in their field journal before heading back to tell the guide.",
      ],
      translationZh:
        "Bobo 看了看口袋里的指南针，蹲在一块光滑石头旁喊道：‘仔细看！我发现了一个远古恐龙脚印！’小伙伴们兴奋极了，在野外笔记本里画下三趾脚印再跑去告诉讲解员。",
      glossary: [
        { word: "compass", phonetic: "/ˈkʌmpəs/", meaningZh: "n. 指南针" },
        { word: "footprint", phonetic: "/ˈfʊtprɪnt/", meaningZh: "n. 脚印；足迹" },
        { word: "ancient", phonetic: "/ˈeɪnʃənt/", meaningZh: "adj. 远古的；古老的" },
        { word: "excited", phonetic: "/ɪkˈsaɪtɪd/", meaningZh: "adj. 兴奋的" },
      ],
      quizQuestion: "What does Bobo find beside the smooth rock?",
      quizOptions: ["An ancient dinosaur footprint", "A lost skateboard", "A picnic blanket"],
      quizAnswerIndex: 0,
      writingPromptZh: "用 1 句英文复述：Bobo 和伙伴在石头旁发现了什么？",
      writingStarter: "Bobo checks his compass and finds an ancient...",
      createdAt: "2026-12-11",
    },
  },
];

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
    tagline: "晴空钴蓝与暖象牙白",
    swatches: ["#FAF8F5", "#0B4F9C", "#B82952"],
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

export interface BlindBoxDollMold {
  id: string;
  editionCode: string;
  name: string;
  shortLabel: string;
  titleZh: string;
  outfitNoteZh: string;
  imageUrl: string;
  defaultPersonality: PersonalityId;
  defaultVoice: VoiceName;
  defaultMood: DollMoodId;
  defaultBackdrop: StudioBackdropId;
  catchphrase: string;
  catchphraseZh: string;
}

export const BLIND_BOX_DOLL_MOLDS: BlindBoxDollMold[] = [
  {
    id: "mold_momo",
    editionCode: "NO.01",
    name: "Momo 酷音妹",
    shortLabel: "蓝针织帽随身听",
    titleZh: "复古磁带潮玩少女 · 原创限定",
    outfitNoteZh: "钴蓝针织冷帽 · 双丸子碎发 · 薄荷叠穿卫衣 · 银色磁带随身听",
    imageUrl: origMomoImg,
    defaultPersonality: "sassy",
    defaultVoice: "Kore",
    defaultMood: "DETERMINED",
    defaultBackdrop: "sky_mist",
    catchphrase: "Press play! Give me one bold English sentence right now.",
    catchphraseZh: "按下播放键！现在来一句超有态度的英文让我听听。",
  },
  {
    id: "mold_theo",
    editionCode: "NO.02",
    name: "Theo 胶片仔",
    shortLabel: "焦糖马甲胶片机",
    titleZh: "街头胶片摄影少年 · 原创限定",
    outfitNoteZh: "沙金色蓬松卷发 · 焦糖菱格工装马甲 · 炭灰灯芯绒裤 · 复古胶片相机",
    imageUrl: origTheoImg,
    defaultPersonality: "coach",
    defaultVoice: "Puck",
    defaultMood: "DETERMINED",
    defaultBackdrop: "warm_sand",
    catchphrase: "Smile for the lens! Let's capture three super clear sentences!",
    catchphraseZh: "看镜头！今天一口气拍下三句超地道的好表达！",
  },
  {
    id: "mold_chloe",
    editionCode: "NO.03",
    name: "Chloe 星图学霸",
    shortLabel: "八角眼镜双麻花",
    titleZh: "天文手账酷学霸 · 原创限定",
    outfitNoteZh: "灰棕双麻花辫 · 八角金丝眼镜 · 丁香紫星星针织背心 · 天文手账本",
    imageUrl: origChloeImg,
    defaultPersonality: "scholar",
    defaultVoice: "Zephyr",
    defaultMood: "CALM",
    defaultBackdrop: "lilac_soft",
    catchphrase: "Notebook open! Ready to map out today's new textbook words?",
    catchphraseZh: "笔记摊开啦！准备好把今天的课本新词画进星图了吗？",
  },
  {
    id: "mold_bobo",
    editionCode: "NO.04",
    name: "Bobo 恐龙崽",
    shortLabel: "姜黄马甲小恐龙",
    titleZh: "元气自然探险家 · 原创限定",
    outfitNoteZh: "蓬松小黑卷毛 · 萌系创可贴 · 姜黄羽绒马甲 · 绿色小恐龙挂件",
    imageUrl: origBoboImg,
    defaultPersonality: "warm",
    defaultVoice: "Puck",
    defaultMood: "CURIOUS",
    defaultBackdrop: "sage_clay",
    catchphrase: "Roar! Tell me one fun adventure from your day in English!",
    catchphraseZh: "嗷呜！快用英语跟我讲一件你今天的小冒险吧！",
  },
  {
    id: "mold_luna",
    editionCode: "NO.05",
    name: "Luna 贝雷画手",
    shortLabel: "法式贝雷针织风",
    titleZh: "插画系文艺少女 · 原创限定",
    outfitNoteZh: "焦糖羊毛贝雷帽 · 麻花针织开衫 · 百褶牛仔裙 · 随身手绘本",
    imageUrl: dollLunaImg,
    defaultPersonality: "warm",
    defaultVoice: "Zephyr",
    defaultMood: "RELAXED",
    defaultBackdrop: "gallery",
    catchphrase: "Let's paint a little story together with your new words!",
    catchphraseZh: "用你刚学的新单词，一起画一个可爱的小故事吧！",
  },
  {
    id: "mold_kai",
    editionCode: "NO.06",
    name: "Kai 滑板少年",
    shortLabel: "反戴鸭舌帽滑板风",
    titleZh: "复古街头滑板手 · 原创限定",
    outfitNoteZh: "反戴姜黄灯芯绒帽 · 墨绿复古棒球服 · 工装卡其裤 · 迷你枫木滑板",
    imageUrl: dollKaiImg,
    defaultPersonality: "coach",
    defaultVoice: "Fenrir",
    defaultMood: "SILLY",
    defaultBackdrop: "warm_sand",
    catchphrase: "Hop on! Smooth pronunciation rides just like a clean kickflip!",
    catchphraseZh: "上板出发！把发音练顺，就像稳稳落地一个帅气滑板动作！",
  },
  {
    id: "mold_yumi",
    editionCode: "NO.07",
    name: "Yumi 甜点妹",
    shortLabel: "黄油围裙可颂包",
    titleZh: "烘焙工坊小甜心 · 原创限定",
    outfitNoteZh: "可可微卷短发 · 星星小发夹 · 奶油黄亚麻围裙 · 迷你可颂斜挎包",
    imageUrl: origYumiImg,
    defaultPersonality: "warm",
    defaultVoice: "Kore",
    defaultMood: "RELAXED",
    defaultBackdrop: "peach_studio",
    catchphrase: "Fresh out of the oven! Let's bake a sweet sentence together!",
    catchphraseZh: "刚出炉的灵感！我们一起烘焙一句香喷喷的新句子吧！",
  },
  {
    id: "mold_finn",
    editionCode: "NO.08",
    name: "Finn 星际电波",
    shortLabel: "橘色护目镜飞行服",
    titleZh: "太空电波探险少年 · 原创限定",
    outfitNoteZh: "暖铜色蓬松卷发 · 透明橘飞行护目镜 · 晴空星球夹克 · 小火箭挂饰",
    imageUrl: origFinnImg,
    defaultPersonality: "scholar",
    defaultVoice: "Puck",
    defaultMood: "SURPRISED",
    defaultBackdrop: "sky_mist",
    catchphrase: "Copy that! Launching your speaking mission in three, two, one!",
    catchphraseZh: "收到信号！三、二、一，发射今天的口语太空任务！",
  },
];

export const DOLL_MOOD_OPTIONS: Array<{
  id: DollMoodId;
  labelZh: string;
  cueZh: string;
}> = [
  { id: "CALM", labelZh: "平静", cueZh: "平和微笑 · 日常慢聊" },
  { id: "CURIOUS", labelZh: "好奇", cueZh: "挑眉歪头 · 爱追问细节" },
  { id: "DETERMINED", labelZh: "坚定", cueZh: "酷酷傲娇 · 督促你开口" },
  { id: "RELAXED", labelZh: "放松", cueZh: "眯眼悠闲 · 轻松陪读" },
  { id: "SURPRISED", labelZh: "惊讶", cueZh: "瞪大眼睛 · 夸张捧场" },
  { id: "NERVOUS", labelZh: "紧张", cueZh: "小声嘀咕 · 一起闯关" },
  { id: "SAD", labelZh: "委屈", cueZh: "撇嘴求夸 · 哄娃练口语" },
  { id: "SILLY", labelZh: "搞怪", cueZh: "鬼马幽默 · 爱讲冷笑话" },
];

export const STUDIO_BACKDROP_OPTIONS: Array<{
  id: StudioBackdropId;
  label: string;
  bgHex: string;
  radialCss: string;
  swatchHex: string;
}> = [
  {
    id: "gallery",
    label: "画廊纯白",
    bgHex: "#F7F6F3",
    radialCss: "radial-gradient(circle at 50% 34%, #FFFFFF 0%, #F4F2ED 68%, #EAE6DE 100%)",
    swatchHex: "#EFECE6",
  },
  {
    id: "warm_sand",
    label: "燕麦奶油",
    bgHex: "#F6EFE6",
    radialCss: "radial-gradient(circle at 50% 34%, #FFFDF9 0%, #F5ECE0 68%, #E9DCCB 100%)",
    swatchHex: "#E8D7C3",
  },
  {
    id: "sky_mist",
    label: "晴空冰蓝",
    bgHex: "#EDF4FB",
    radialCss: "radial-gradient(circle at 50% 34%, #FAFDFF 0%, #E7F1FC 68%, #D6E6F7 100%)",
    swatchHex: "#CBE0F5",
  },
  {
    id: "sage_clay",
    label: "鼠尾草绿",
    bgHex: "#EDF4EE",
    radialCss: "radial-gradient(circle at 50% 34%, #FAFDFB 0%, #E7F2E9 68%, #D5E6D8 100%)",
    swatchHex: "#C7DEC9",
  },
  {
    id: "peach_studio",
    label: "落日杏桃",
    bgHex: "#FBF1EC",
    radialCss: "radial-gradient(circle at 50% 34%, #FFFBF8 0%, #FAECE4 68%, #F2DCD0 100%)",
    swatchHex: "#F0CFC0",
  },
  {
    id: "lilac_soft",
    label: "星雾淡紫",
    bgHex: "#F3EFFA",
    radialCss: "radial-gradient(circle at 50% 34%, #FDFBFF 0%, #EFE9FA 68%, #E2D8F5 100%)",
    swatchHex: "#D6C8F0",
  },
];

export const DEFAULT_COMPANIONS: Companion[] = [
  {
    id: "comp_zoe",
    name: "Momo 酷音妹",
    titleZh: "复古磁带潮玩少女 · 原创限定",
    personality: "sassy",
    voiceName: "Kore",
    catchphrase: "Press play! Give me one bold English sentence right now.",
    catchphraseZh: "按下播放键！现在来一句超有态度的英文让我听听。",
    avatarMode: "portrait",
    portraitUrl: origMomoImg,
    dollMoldId: "mold_momo",
    moodTag: "DETERMINED",
    studioBackdrop: "sky_mist",
    outfitNoteZh: "钴蓝针织冷帽 · 薄荷叠穿卫衣 · 银色磁带随身听",
    editionCode: "NO.01",
    recipe: {
      skinTone: "#FDE1CD",
      hairStyle: "buns",
      hairColor: "#3D3140",
      eyeStyle: "deadpan",
      outfitStyle: "hoodie",
      outfitColor: "#7FD1B9",
      accessory: "none",
      bgTint: "#EDF4FB",
    },
  },
  {
    id: "comp_leo",
    name: "Theo 胶片仔",
    titleZh: "街头胶片摄影少年 · 原创限定",
    personality: "coach",
    voiceName: "Puck",
    catchphrase: "Smile for the lens! Let's capture three super clear sentences!",
    catchphraseZh: "看镜头！今天一口气拍下三句超地道的好表达！",
    avatarMode: "portrait",
    portraitUrl: origTheoImg,
    dollMoldId: "mold_theo",
    moodTag: "DETERMINED",
    studioBackdrop: "warm_sand",
    outfitNoteZh: "沙金蓬松卷发 · 焦糖工装马甲 · 复古胶片相机",
    editionCode: "NO.02",
    recipe: {
      skinTone: "#F3C39F",
      hairStyle: "curly",
      hairColor: "#C89B62",
      eyeStyle: "deadpan",
      outfitStyle: "explorer",
      outfitColor: "#B85D3B",
      accessory: "none",
      bgTint: "#F6EFE6",
    },
  },
  {
    id: "comp_nova",
    name: "Chloe 星图学霸",
    titleZh: "天文手账酷学霸 · 原创限定",
    personality: "scholar",
    voiceName: "Zephyr",
    catchphrase: "Notebook open! Ready to map out today's new textbook words?",
    catchphraseZh: "笔记摊开啦！准备好把今天的课本新词画进星图了吗？",
    avatarMode: "portrait",
    portraitUrl: origChloeImg,
    dollMoldId: "mold_chloe",
    moodTag: "CALM",
    studioBackdrop: "lilac_soft",
    outfitNoteZh: "八角金丝眼镜 · 丁香紫针织马甲 · 天文手账本",
    editionCode: "NO.03",
    recipe: {
      skinTone: "#FDE1CD",
      hairStyle: "bob",
      hairColor: "#8C7E73",
      eyeStyle: "starry",
      outfitStyle: "cardigan",
      outfitColor: "#B8A4D6",
      accessory: "none",
      bgTint: "#F3EFFA",
    },
  },
  {
    id: "comp_mia",
    name: "Bobo 恐龙崽",
    titleZh: "元气自然探险家 · 原创限定",
    personality: "warm",
    voiceName: "Puck",
    catchphrase: "Roar! Tell me one fun adventure from your day in English!",
    catchphraseZh: "嗷呜！快用英语跟我讲一件你今天的小冒险吧！",
    avatarMode: "portrait",
    portraitUrl: origBoboImg,
    dollMoldId: "mold_bobo",
    moodTag: "CURIOUS",
    studioBackdrop: "sage_clay",
    outfitNoteZh: "蓬松小黑卷毛 · 姜黄羽绒马甲 · 绿色小恐龙挂件",
    editionCode: "NO.04",
    recipe: {
      skinTone: "#FDE1CD",
      hairStyle: "curly",
      hairColor: "#222428",
      eyeStyle: "starry",
      outfitStyle: "explorer",
      outfitColor: "#D49B38",
      accessory: "none",
      bgTint: "#EDF4EE",
    },
  },
  {
    id: "comp_luna",
    name: "Luna 贝雷画手",
    titleZh: "插画系文艺少女 · 原创限定",
    personality: "warm",
    voiceName: "Zephyr",
    catchphrase: "Let's paint a little story together with your new words!",
    catchphraseZh: "用你刚学的新单词，一起画一个可爱的小故事吧！",
    avatarMode: "portrait",
    portraitUrl: dollLunaImg,
    dollMoldId: "mold_luna",
    moodTag: "RELAXED",
    studioBackdrop: "gallery",
    outfitNoteZh: "焦糖羊毛贝雷帽 · 麻花针织开衫 · 手绘本",
    editionCode: "NO.05",
    recipe: {
      skinTone: "#FDE1CD",
      hairStyle: "bob",
      hairColor: "#633D29",
      eyeStyle: "starry",
      outfitStyle: "cardigan",
      outfitColor: "#D6C5B0",
      accessory: "none",
      bgTint: "#F7F6F3",
    },
  },
  {
    id: "comp_kai",
    name: "Kai 滑板少年",
    titleZh: "复古街头滑板手 · 原创限定",
    personality: "coach",
    voiceName: "Fenrir",
    catchphrase: "Hop on! Smooth pronunciation rides just like a clean kickflip!",
    catchphraseZh: "上板出发！把发音练顺，就像稳稳落地一个帅气滑板动作！",
    avatarMode: "portrait",
    portraitUrl: dollKaiImg,
    dollMoldId: "mold_kai",
    moodTag: "SILLY",
    studioBackdrop: "warm_sand",
    outfitNoteZh: "反戴姜黄鸭舌帽 · 复古棒球夹克 · 迷你滑板",
    editionCode: "NO.06",
    recipe: {
      skinTone: "#FDE1CD",
      hairStyle: "cap",
      hairColor: "#262523",
      eyeStyle: "wink",
      outfitStyle: "hoodie",
      outfitColor: "#2D5A3D",
      accessory: "none",
      bgTint: "#F6EFE6",
    },
  },
  {
    id: "comp_yumi",
    name: "Yumi 甜点妹",
    titleZh: "烘焙工坊小甜心 · 原创限定",
    personality: "warm",
    voiceName: "Kore",
    catchphrase: "Fresh out of the oven! Let's bake a sweet sentence together!",
    catchphraseZh: "刚出炉的灵感！我们一起烘焙一句香喷喷的新句子吧！",
    avatarMode: "portrait",
    portraitUrl: origYumiImg,
    dollMoldId: "mold_yumi",
    moodTag: "RELAXED",
    studioBackdrop: "peach_studio",
    outfitNoteZh: "星星小发夹 · 奶油黄围裙 · 迷你可颂斜挎包",
    editionCode: "NO.07",
    recipe: {
      skinTone: "#FDE1CD",
      hairStyle: "bob",
      hairColor: "#754C3A",
      eyeStyle: "starry",
      outfitStyle: "cardigan",
      outfitColor: "#F2DF8B",
      accessory: "stars",
      bgTint: "#FBF1EC",
    },
  },
  {
    id: "comp_finn",
    name: "Finn 星际电波",
    titleZh: "太空电波探险少年 · 原创限定",
    personality: "scholar",
    voiceName: "Puck",
    catchphrase: "Copy that! Launching your speaking mission in three, two, one!",
    catchphraseZh: "收到信号！三、二、一，发射今天的口语太空任务！",
    avatarMode: "portrait",
    portraitUrl: origFinnImg,
    dollMoldId: "mold_finn",
    moodTag: "SURPRISED",
    studioBackdrop: "sky_mist",
    outfitNoteZh: "透明橘飞行护目镜 · 晴空星球夹克 · 小火箭挂饰",
    editionCode: "NO.08",
    recipe: {
      skinTone: "#FDE1CD",
      hairStyle: "curly",
      hairColor: "#C76B38",
      eyeStyle: "starry",
      outfitStyle: "mecha",
      outfitColor: "#7EB2DC",
      accessory: "visor",
      bgTint: "#EDF4FB",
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
