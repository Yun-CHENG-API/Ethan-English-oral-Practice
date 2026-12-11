import type { CartoonVideoItem, TargetLanguage } from "../types/learning";

export const CURATED_CARTOON_VIDEOS: CartoonVideoItem[] = [
  // ================= ENGLISH (Primary Kids Cartoons & Movie Clips) =================
  {
    id: "vid_en_bluey_beach",
    videoId: "LLcQuzZOi50",
    title: 'Bluey: "The Beach" Episode Clip',
    titleZh: "布鲁伊《海滩大冒险》英语动画片段",
    language: "en",
    category: "动画片",
    difficulty: "easy",
    durationLabel: "约 3 分钟",
    sourceChannel: "Disney Jr.",
    summaryPromptZh: "Bluey 在海滩上看到了什么？她为什么要一个人沿着沙滩往前走？用简单英文或中文说 1–2 句话概括！",
    referenceContext:
      "Bluey and her family are at the beach. Mum goes for a walk along the beach alone, and Bluey finds a pretty shell and decides to walk down the beach by herself to catch up with Mum. Along the way Bluey sees waves, crabs, jellyfish, a pelican, and feels brave walking on her own until she reaches Mum.",
    keyWords: [
      { word: "beach", meaningZh: "海滩" },
      { word: "shell", meaningZh: "贝壳" },
      { word: "waves", meaningZh: "海浪" },
      { word: "pelican", meaningZh: "鹈鹕" },
      { word: "brave", meaningZh: "勇敢的" },
    ],
  },
  {
    id: "vid_en_littlefox_chicks",
    videoId: "b-L-eY7boWA",
    title: "The Chicks and the Fox · Bat and Friends",
    titleZh: "《小鸡与狐狸》农场分级英语动画",
    language: "en",
    category: "分级动画故事",
    difficulty: "easy",
    durationLabel: "约 4 分钟",
    sourceChannel: "Little Fox",
    summaryPromptZh: "农场里的小鸡遇到了什么危险？Bat 和它的好朋友们是怎么帮忙的？用 1–2 句话简单概括故事！",
    referenceContext:
      "A graded English animated farm story from Little Fox (Bat and Friends). Little baby chicks wander near a sly fox on the farm. Bat, Cat, Cow, Dog, and Pig notice the danger and work together to warn and protect the chicks from the fox so everyone stays safe on the farm.",
    keyWords: [
      { word: "chicks", meaningZh: "小鸡" },
      { word: "fox", meaningZh: "狐狸" },
      { word: "farm", meaningZh: "农场" },
      { word: "help", meaningZh: "帮忙" },
      { word: "safe", meaningZh: "安全的" },
    ],
  },
  {
    id: "vid_en_three_pigs",
    videoId: "9p1CUYFSDFI",
    title: "The Three Little Pigs · Fairy Tale Barn",
    titleZh: "《三只小猪》经典童话英语动画",
    language: "en",
    category: "分级动画故事",
    difficulty: "easy",
    durationLabel: "约 5 分钟",
    sourceChannel: "Little Fox",
    summaryPromptZh: "三只小猪分别用什么盖了房子？大灰狼来的时候发生了什么？用 1–2 句话说说看！",
    referenceContext:
      "The classic Three Little Pigs animated English story. Three little pigs build houses out of straw, sticks, and bricks. The Big Bad Wolf huffs and puffs and blows down the straw house and the stick house, but cannot blow down the strong brick house, so the three pigs stay safe together.",
    keyWords: [
      { word: "straw", meaningZh: "稻草" },
      { word: "sticks", meaningZh: "木棍" },
      { word: "bricks", meaningZh: "砖块" },
      { word: "blow down", meaningZh: "吹倒" },
      { word: "wolf", meaningZh: "大灰狼" },
    ],
  },
  {
    id: "vid_en_peppa_park",
    videoId: "D7G61D3owt0",
    title: "Peppa Pig's Fun Day At The Adventure Park",
    titleZh: "小猪佩奇《游乐园快乐日》英音动画",
    language: "en",
    category: "动画片",
    difficulty: "standard",
    durationLabel: "约 5 分钟",
    sourceChannel: "Adventures With Peppa Pig",
    summaryPromptZh: "佩奇一家和朋友们在冒险游乐园玩了哪些项目？谁最开心或发生了什么趣事？",
    referenceContext:
      "Peppa Pig, George, Mummy Pig, Daddy Pig, and friends visit an adventure park / funfair. They ride slides, play games, enjoy rides together, laugh, and have a fun family day outdoors.",
    keyWords: [
      { word: "adventure park", meaningZh: "冒险乐园" },
      { word: "ride", meaningZh: "游乐设施/乘坐" },
      { word: "slide", meaningZh: "滑梯" },
      { word: "excited", meaningZh: "兴奋的" },
      { word: "family", meaningZh: "家人" },
    ],
  },
  {
    id: "vid_en_hair_love",
    videoId: "kNw8V_Fkw28",
    title: "Hair Love · Oscar-Winning Animated Short",
    titleZh: "《发之恋》奥斯卡获奖儿童动画电影短片",
    language: "en",
    category: "儿童电影片段",
    difficulty: "standard",
    durationLabel: "约 6 分钟",
    sourceChannel: "Sony Pictures Animation",
    summaryPromptZh: "小女孩 Zuri 想要扎一个特别的发型，爸爸一开始遇到了什么困难？最后他们成功了吗？",
    referenceContext:
      "Hair Love is an animated short film about a young girl named Zuri who wants a special hairstyle for an important day. Her dad tries to do her curly hair for the first time, struggles at first, then watches Mum's tutorial video and succeeds with love before they go visit Mum at the hospital.",
    keyWords: [
      { word: "hairstyle", meaningZh: "发型" },
      { word: "try again", meaningZh: "再试一次" },
      { word: "tutorial", meaningZh: "教学视频" },
      { word: "proud", meaningZh: "自豪的" },
      { word: "together", meaningZh: "一起" },
    ],
  },
  {
    id: "vid_en_pip_puppy",
    videoId: "07d2dXHYb94",
    title: "Pip · A Short Animated Film",
    titleZh: "《小狗皮普》暖心儿童动画电影短片",
    language: "en",
    category: "儿童电影片段",
    difficulty: "standard",
    durationLabel: "约 4 分钟",
    sourceChannel: "Dogs Inc",
    summaryPromptZh: "小狗 Pip 在导盲犬学校遇到了什么挑战？它最后做了一件什么勇敢的事？",
    referenceContext:
      "Pip is a very small puppy who dreams of becoming a guide dog at Canine University. Because Pip is small, some training tasks and the final exam are hard and Pip makes mistakes. Outside, Pip sees a blind woman about to walk into danger at a construction site and bravely saves her, earning a special cape.",
    keyWords: [
      { word: "puppy", meaningZh: "小狗" },
      { word: "guide dog", meaningZh: "导盲犬" },
      { word: "practice", meaningZh: "练习" },
      { word: "danger", meaningZh: "危险" },
      { word: "hero", meaningZh: "英雄" },
    ],
  },
  {
    id: "vid_en_soar_short",
    videoId: "eDkpVwrhYfo",
    title: 'Animated Short Film "Soar"',
    titleZh: "《翱翔》奇幻儿童动画短片",
    language: "en",
    category: "儿童电影片段",
    difficulty: "challenge",
    durationLabel: "约 6 分钟",
    sourceChannel: "CGMeetup",
    summaryPromptZh: "小女孩 Mara 遇到了从天上掉下来的小飞行员，她用了什么办法帮小飞行员重返天空？",
    referenceContext:
      "A young girl named Mara loves building model airplanes, though her designs keep crashing. One day a tiny star-pilot falls from the sky with a broken flying machine. Mara works hard to help repair and build a new flying machine using her sketchbook and courage so the tiny pilot can soar back to his fleet and light up the night sky.",
    keyWords: [
      { word: "airplane", meaningZh: "飞机" },
      { word: "pilot", meaningZh: "飞行员" },
      { word: "repair", meaningZh: "修理" },
      { word: "fly", meaningZh: "飞翔" },
      { word: "stars", meaningZh: "星星" },
    ],
  },

  // ================= FRENCH (Kids Cartoons) =================
  {
    id: "vid_fr_trotro_nid",
    videoId: "q9i-Apm1LPI",
    title: "Trotro et le petit nid d'oiseau",
    titleZh: "小驴托托《鸟窝小秘密》法语启蒙动画",
    language: "fr",
    category: "动画片",
    difficulty: "easy",
    durationLabel: "约 4 分钟",
    sourceChannel: "TROTRO OFFICIEL",
    summaryPromptZh: "小驴 Trotro 在花园里发现了什么？他和小伙伴做了什么有趣的事？用法语或中文概括 1–2 句！",
    referenceContext:
      "Trotro the little donkey plays outdoors and discovers a small bird nest (un petit nid d'oiseau) with baby birds/eggs. Trotro is curious, gentle, and excited to share the discovery with his family and friends.",
    keyWords: [
      { word: "un nid", meaningZh: "鸟窝" },
      { word: "un oiseau", meaningZh: "小鸟" },
      { word: "le jardin", meaningZh: "花园" },
      { word: "regarder", meaningZh: "看" },
    ],
  },
  {
    id: "vid_fr_petit_ours_chat",
    videoId: "A3i-VXM6qGg",
    title: "Où est passé le chat de Petit Ours Brun ?",
    titleZh: "小棕熊《小猫藏在哪儿了？》法语动画",
    language: "fr",
    category: "动画片",
    difficulty: "easy",
    durationLabel: "约 5 分钟",
    sourceChannel: "Petit Ours Brun",
    summaryPromptZh: "小棕熊在家里到处找谁？他都在哪些地方找了？最后找到了吗？",
    referenceContext:
      "Petit Ours Brun is looking for his little cat (le chat) around the house and garden. He checks different rooms, calls for the cat, plays with his family, and happily finds his furry friend.",
    keyWords: [
      { word: "le chat", meaningZh: "小猫" },
      { word: "chercher", meaningZh: "寻找" },
      { word: "la maison", meaningZh: "房子/家" },
      { word: "trouver", meaningZh: "找到" },
    ],
  },

  // ================= JAPANESE (Kids Anime) =================
  {
    id: "vid_ja_shimajiro_bakery",
    videoId: "Z_mf8V2V1P0",
    title: "なりたい！パンやさん（しまじろうのわお！）",
    titleZh: "巧虎《我想当面包师！》日语儿童动画",
    language: "ja",
    category: "动画片",
    difficulty: "easy",
    durationLabel: "约 8 分钟",
    sourceChannel: "しまじろうチャンネル公式",
    summaryPromptZh: "巧虎和朋友们去体验了什么职业？他们一起做了什么好吃的？用日语或中文简单概括！",
    referenceContext:
      "Shimajiro and his friends visit a bakery (パンやさん) and try making delicious bread together. They learn how bakers knead dough, bake bread, and enjoy sharing fresh bread with smiles.",
    keyWords: [
      { word: "パンやさん", meaningZh: "面包店/面包师" },
      { word: "つくる", meaningZh: "制作" },
      { word: "おいしい", meaningZh: "好吃的" },
      { word: "ともだち", meaningZh: "朋友" },
    ],
  },
  {
    id: "vid_ja_shimajiro_talent",
    videoId: "dmTpBOrKPnA",
    title: "ぼくにしかできないこと！自分の得意を見つけよう！",
    titleZh: "巧虎《发现自己擅长的事！》日语动画",
    language: "ja",
    category: "动画片",
    difficulty: "standard",
    durationLabel: "约 10 分钟",
    sourceChannel: "しまじろうチャンネル公式",
    summaryPromptZh: "巧虎和朋友们在找每个人的什么优点？他们最后明白了什么道理？",
    referenceContext:
      "Shimajiro and his friends try different activities to discover what each person is good at (自分の得意). They realize everyone has unique strengths and helping each other makes everyone shine.",
    keyWords: [
      { word: "とくい", meaningZh: "擅长" },
      { word: "がんばる", meaningZh: "加油努力" },
      { word: "みんな", meaningZh: "大家" },
      { word: "たのしい", meaningZh: "开心的" },
    ],
  },
];

export function getVideosForLanguage(language: TargetLanguage): CartoonVideoItem[] {
  const matched = CURATED_CARTOON_VIDEOS.filter((v) => v.language === language);
  return matched.length > 0 ? matched : CURATED_CARTOON_VIDEOS.filter((v) => v.language === "en");
}

export function extractYouTubeVideoId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
  try {
    const url = new URL(trimmed.startsWith("http") ? trimmed : `https://${trimmed}`);
    if (url.hostname.includes("youtu.be")) {
      const id = url.pathname.replace(/^\//, "").split("/")[0];
      return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }
    const vParam = url.searchParams.get("v");
    if (vParam && /^[a-zA-Z0-9_-]{11}$/.test(vParam)) return vParam;
    const parts = url.pathname.split("/").filter(Boolean);
    const embedIdx = parts.findIndex((p) => p === "embed" || p === "shorts");
    if (embedIdx >= 0 && parts[embedIdx + 1] && /^[a-zA-Z0-9_-]{11}$/.test(parts[embedIdx + 1])) {
      return parts[embedIdx + 1];
    }
  } catch {
    return null;
  }
  return null;
}
