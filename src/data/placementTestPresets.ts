import type { TargetLanguage } from "../types/learning";

export interface PlacementQuestionChoice {
  id: string;
  questionZh: string;
  promptTarget: string;
  options: string[];
  answerIndex: number;
}

export interface PlacementTestPack {
  language: TargetLanguage;
  languageLabel: string;
  listening: {
    audioScript: string;
    questionZh: string;
    options: string[];
    answerIndex: number;
  };
  reading: {
    passage: string;
    questionZh: string;
    options: string[];
    answerIndex: number;
  };
  grammar: PlacementQuestionChoice[];
  speakingPrompt: {
    instructionZh: string;
    promptTarget: string;
    starterHint: string;
  };
  writingPrompt: {
    instructionZh: string;
    promptTarget: string;
    starterHint: string;
  };
}

export const PLACEMENT_TEST_PACKS: Record<TargetLanguage, PlacementTestPack> = {
  en: {
    language: "en",
    languageLabel: "英语 English",
    listening: {
      audioScript:
        "Hi! My name is Mia. On Saturday morning, I want to ride my bike to the park with my puppy, and then eat strawberry ice cream.",
      questionZh: "听完录音，Mia 周六上午打算和谁一起去公园，之后想吃什么？",
      options: [
        "和同学去游泳，然后吃汉堡",
        "和小狗骑车去公园，然后吃草莓冰淇淋",
        "在家看电影，然后吃披萨",
      ],
      answerIndex: 1,
    },
    reading: {
      passage:
        "Leo has a small yellow backpack. Every Friday after school, he puts two library books and a green apple inside it. He walks to his grandma's house because they love reading stories together by the window.",
      questionZh: "读完小短文，为什么 Leo 每周五放学都要去奶奶家？",
      options: [
        "因为奶奶家离公园很近",
        "因为他们喜欢一起在窗边读故事",
        "因为奶奶要帮他买新书包",
      ],
      answerIndex: 1,
    },
    grammar: [
      {
        id: "en_g1",
        questionZh: "选出语法最正确的一句：",
        promptTarget: "Yesterday, Tom ____ to the science museum with his dad.",
        options: ["go", "goes", "went", "going"],
        answerIndex: 2,
      },
      {
        id: "en_g2",
        questionZh: "选出最自然的完整表达：",
        promptTarget: "She ____ playing soccer because it makes her happy.",
        options: ["really likes", "very like", "like very much", "is like"],
        answerIndex: 0,
      },
    ],
    speakingPrompt: {
      instructionZh: "用 1–2 句英文介绍你最喜欢的动物或周末活动（点麦克风说话，或直接输入）：",
      promptTarget: "What is your favorite animal or weekend activity, and why do you like it?",
      starterHint: "My favorite animal is ... because ...",
    },
    writingPrompt: {
      instructionZh: "写 1–2 句英文小短句，描述今天或明天你想做的一件开心事：",
      promptTarget: "Write 1-2 short sentences about something fun you want to do this weekend.",
      starterHint: "This weekend, I want to ...",
    },
  },
  fr: {
    language: "fr",
    languageLabel: "法语 Français",
    listening: {
      audioScript:
        "Bonjour ! Je m'appelle Lucas. Dimanche matin, je vais à la boulangerie avec maman pour acheter un croissant chaud.",
      questionZh: "听完录音，Lucas 周日上午和妈妈要去哪里买什么？",
      options: [
        "去面包店买热乎乎的可颂",
        "去动物园看大象",
        "去学校踢足球",
      ],
      answerIndex: 0,
    },
    reading: {
      passage:
        "Chloé a un petit chat blanc qui s'appelle Neige. Le soir, Neige aime dormir sur le canapé bleu pendant que Chloé lit une bande dessinée.",
      questionZh: "晚上 Chloé 看漫画书的时候，小猫 Neige 喜欢做什么？",
      options: [
        "在花园里跑来跑去",
        "在蓝色沙发上睡觉",
        "在厨房喝牛奶",
      ],
      answerIndex: 1,
    },
    grammar: [
      {
        id: "fr_g1",
        questionZh: "选出动词变位正确的一项：",
        promptTarget: "Nous ____ au parc après l'école.",
        options: ["vais", "vas", "allons", "allez"],
        answerIndex: 2,
      },
      {
        id: "fr_g2",
        questionZh: "选出冠词搭配正确的一项：",
        promptTarget: "J'aime beaucoup ____ pommes rouges.",
        options: ["le", "la", "les", "un"],
        answerIndex: 2,
      },
    ],
    speakingPrompt: {
      instructionZh: "用 1–2 句法语介绍一下你自己或你喜欢做的事：",
      promptTarget: "Comment tu t'appelles et qu'est-ce que tu aimes faire ?",
      starterHint: "Je m'appelle ... et j'aime ...",
    },
    writingPrompt: {
      instructionZh: "写 1–2 句简单的法语，说说你最喜欢的食物或动画：",
      promptTarget: "Écris 1 ou 2 phrases sur ce que tu aimes manger ou regarder.",
      starterHint: "J'aime manger ... et regarder ...",
    },
  },
  ja: {
    language: "ja",
    languageLabel: "日语 日本語",
    listening: {
      audioScript:
        "こんにちは！わたしはさくらです。にちようびに、ともだちとこうえんでサッカーをして、そのあとアイスクリームをたべます。",
      questionZh: "听完录音，さくら周日打算和朋友做什么？",
      options: [
        "在公园踢足球，然后吃冰淇淋",
        "在图书馆看漫画，然后回家",
        "去海边游泳，然后吃拉面",
      ],
      answerIndex: 0,
    },
    reading: {
      passage:
        "けんたくんはいぬがだいすきです。まいあさ、がっこうへいくまえに、しろいいぬのポチといっしょにさんぽをします。",
      questionZh: "けんた每天早上上学前会做什么？",
      options: [
        "和小猫一起画画",
        "和小白狗ポチ一起散步",
        "和爸爸一起做面包",
      ],
      answerIndex: 1,
    },
    grammar: [
      {
        id: "ja_g1",
        questionZh: "选出最合适的助词：",
        promptTarget: "わたしはりんご____すきです。",
        options: ["を", "が", "に", "で"],
        answerIndex: 1,
      },
      {
        id: "ja_g2",
        questionZh: "选出表示过去式的正确形式：",
        promptTarget: "きのう、ともだちとえいがを____。",
        options: ["みます", "みました", "みる", "みて"],
        answerIndex: 1,
      },
    ],
    speakingPrompt: {
      instructionZh: "用 1–2 句日语说说你喜欢的动画、运动或食物：",
      promptTarget: "すきなアニメやたべものはなんですか？",
      starterHint: "わたしのすきな〜は〜です。",
    },
    writingPrompt: {
      instructionZh: "写 1–2 句简单日语，介绍你今天开心的事或周末计划：",
      promptTarget: "しゅうまつにしたいことを1〜2ぶんでかいてみましょう。",
      starterHint: "しゅうまつに〜をしたいです。",
    },
  },
};
