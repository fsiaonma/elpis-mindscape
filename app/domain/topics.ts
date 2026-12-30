import type { Guide } from './youth'
const family =
  'https://www.unicef.org/parenting/health/four-things-you-can-do-support-your-teens-mental-health'
const clinical = 'https://www.nimh.nih.gov/health/publications/children-and-mental-health'
const stress = 'https://www.unicef.org/parenting/child-care/how-support-your-teen-during-stressful-times'
export const moreGuides: Guide[] = [
  {
    id: 'school',
    title: '一想到上学就害怕，怎么和老师说？',
    terms: '拒学 厌学 不想上学 不敢去学校 去学校 上学就害怕 返校 复学 校园适应 不想去学校',
    facts: [
      '可以想想，最难熬的是出门、走进教室、课间还是别的时刻。把那个具体时刻告诉信任的老师。',
      '请老师和安全的大人一起商量学校能提供什么帮助，例如约好进校后先去找谁。',
    ],
    source: '英国 NHS · 上学困难',
    url: 'https://www.justonenorfolk.nhs.uk/school-life/resources-for-families/school-or-college-avoidance/',
  },
  {
    id: 'phone',
    title: '刷手机停不下来，怎么办？',
    terms: '手机 刷个不停 停不下来 屏幕 短视频 沉迷 网络成瘾 游戏 网瘾 刷视频',
    facts: [
      '先留意一次刷手机之前和之后的心情。哪些内容让你放松，哪些让你更累？',
      '选一小段想留给其他事情的时间，把手机放远一点。可以邀请家人一起试试。',
    ],
    source: '联合国儿童基金会 · 屏幕时间',
    url: 'https://www.unicef.org/parenting/mental-health/3-ways-help-teens-manage-screen-time',
  },
  {
    id: 'friend',
    title: '朋友最近很难受，我能怎么帮忙？',
    terms: '朋友心情不好 帮朋友 朋友难过 好朋友 朋友最近 安慰朋友 朋友不开心 倾听',
    facts: [
      '先问朋友想不想聊，愿意的话就听一会儿。可以问：“你想让我听着，还是陪你一起找帮助？”',
      '如果你担心朋友的安全，请尽快找能保护你们的成年人。你不用独自承担照顾对方的责任。',
    ],
    source: '联合国儿童基金会 · 青少年心理支持工具包',
    url: 'https://www.unicef.org/thailand/media/7211/file/Mental%20Health%20Toolkit%20for%20Young%20People.pdf#page=14',
  },
  {
    id: 'lonely',
    title: '总是一个人，怎么慢慢认识新朋友？',
    terms: '孤独 孤单 寂寞 一个人 没朋友 交朋友 新朋友 转学 融不进去 社交 室友',
    facts: [
      '可以先找一位相处时比较自在的人，邀请对方一起吃饭或散步。',
      '有共同兴趣时，开口可能容易一点。可以从一次学校社团活动开始，先去看看也可以。',
    ],
    source: '英国 NHS · 孤独感',
    url: 'https://www.nhs.uk/every-mind-matters/lifes-challenges/loneliness/',
  },
  {
    id: 'loss',
    title: '失去重要的人后，一直很想念',
    terms: '去世 离世 失去 亲人 哀伤 想念 丧亲 悲伤 过世 告别',
    facts: [
      '想念、难过、生气或暂时没有什么感觉都可能出现。你可以按自己的节奏谈这件事。',
      '可以告诉一位信任的老师最近发生了什么，商量难受时在学校能找谁、去哪儿休息。',
    ],
    source: '英国 NHS · 青少年面对失去',
    url: 'https://www.nhs.uk/mental-health/children-and-young-adults/help-for-teenagers-young-adults-and-students/bereavement-and-young-people/',
  },
  {
    id: 'food',
    title: '吃饭和体重让我很有压力',
    terms: '进食 吃饭 体重 减肥 暴食 节食 厌食 催吐 食物 身材焦虑',
    facts: [
      '如果你常为吃东西或体重担心，已经影响吃饭、身体或和朋友相处，可以尽早告诉可信赖的大人并请医生评估。',
      '开口有困难时，可以先写下饮食和身体感受有哪些变化，请信任的人陪你去看医生。',
    ],
    source: '英国 NHS · 进食方面的困扰',
    url: 'https://www.nhs.uk/mental-health/feelings-symptoms-behaviours/behaviours/eating-disorders/overview/',
  },
  {
    id: 'online',
    title: '网上有人让我不舒服，能做什么？',
    terms: '私信 陌生人 照片 网友 偷拍 网络骚扰 泄露 隐私 网暴 账号 聊天记录',
    facts: [
      '遇到让你不安的私信或索要照片的要求，可以停止回复，先找可信赖的大人帮忙。',
      '和安全的大人一起检查谁能查看你的个人资料、联系你。必要时使用平台的屏蔽和举报功能。',
    ],
    source: '联合国儿童基金会 · 网络安全',
    url: 'https://www.unicef.org/parenting/child-care/keep-your-child-safe-online',
  },
  {
    id: 'family',
    title: '和家里人一说话就吵起来',
    terms: '爸妈 吵架 冲突 争吵 争执 亲子关系 父母不理解 控制 家里人 沟通',
    facts: [
      '如果在家里谈话是安全的，可以等双方平静时，只讲一件你希望对方理解的事。',
      '谈不下去时，可以先暂停，约个时间再谈。如果担心受伤，先联系家庭之外能保护你的大人。',
    ],
    source: '联合国儿童基金会 · 家庭沟通',
    url: family,
  },
  {
    id: 'break',
    title: '事情堆在一起，怎么给自己一点喘息？',
    terms: '压力大 喘不过气 好累 疲惫 休息 负担 很累 压力很大 太累 精疲力尽',
    facts: [
      '把今天最需要做的一件事写下来，其他的可以和老师或家人商量哪些能稍后做。',
      '留一小段时间做喜欢的事，听听音乐、画画，或和让你安心的人待一会儿。',
    ],
    source: '联合国儿童基金会 · 应对压力',
    url: stress,
  },
  {
    id: 'support',
    title: '想让爸妈先听完，再给建议',
    terms: '爸妈怎么说 告诉父母 怎么告诉家长 怎么和父母说 不知道怎么说 父母怎么开口 和父母怎么开口',
    facts: [
      '挑一个双方都有空的时刻，先说你希望得到什么帮助。例如：“我想先说完，你可以先听一听吗？”',
      '当面难开口，可以先写几句话。如果向家里人求助让你不安全，换一位你信任的成年人。',
    ],
    source: '联合国儿童基金会 · 与青少年对话',
    url: 'https://www.unicef.org/parenting/mental-health/conversation-starters-14-18-years',
  },
  {
    id: 'focus',
    title: '上课很难集中注意力，要告诉谁？',
    terms: '注意力 分心 走神 集中 精力 听不进 作业写不完 坐不住',
    facts: [
      '可以记录什么时候最难集中，最近的睡眠、心情和上学情况有什么变化。',
      '如果持续一段时间或影响学习和生活，可以和信任的成年人一起听听老师的观察，再请专业人员评估。',
    ],
    source: '美国 NIMH · 儿童心理健康评估',
    url: clinical,
  },
  {
    id: 'visit',
    title: '去儿少门诊，会问到哪些事情？',
    terms: '看医生 评估 初诊 门诊 精神科 看病 儿少科 医院 流程 问什么',
    facts: [
      '专业人员可能会了解最近的困扰、过去的经历，以及在家和在学校的情况。有时也会听取家长或老师的观察。',
      '可以带上最想解决的一个问题，问问接下来有哪些选择、怎样判断有没有帮助。具体流程请向机构确认。',
    ],
    source: '美国 NIMH · 评估与提问',
    url: clinical,
  },
  {
    id: 'changes',
    title: '最近不像自己，哪些变化值得说出来？',
    terms: '变化 不像自己 闷闷不乐 躲起来 不想见人 不想说话 退缩 情绪变化',
    facts: [
      '可以从和以前不太一样的地方说起，例如作息、兴趣、吃饭或见朋友的变化。',
      '如果这些变化一直持续，让你很难受，或影响平常生活，可以请安全的大人陪你找专业人员。',
    ],
    source: '联合国儿童基金会 · 何时寻求支持',
    url: 'https://www.unicef.org/parenting/mental-health/when-help-your-teen-find-mental-health-support',
  },
  {
    id: 'plan',
    title: '复习任务太多，从哪里开始？',
    terms: '复习计划 时间安排 复习任务 考试复习 作业太多 拖延 学不进去 临考',
    facts: [
      '可以把复习分成几小段，每次只确定一个能完成的目标，在中间安排休息。',
      '如果不知道哪些内容最重要，可以把清单带给老师，请对方帮你排一排顺序。',
    ],
    source: '英国 NHS · 考前准备',
    url: 'https://www.nhs.uk/mental-health/children-and-young-adults/advice-for-parents/help-your-child-beat-exam-stress/',
  },
]
export const groups: Record<string, string[]> = {
  学习与睡眠: ['exam', 'school', 'plan', 'focus', 'sleep', 'phone'],
  情绪与生活: ['mood', 'worry', 'changes', 'break', 'food', 'image', 'loss'],
  关系与安全: ['talk', 'family', 'support', 'friend', 'lonely', 'bully', 'online'],
  问卷与咨询: ['phq', 'gad', 'help', 'first', 'visit'],
}
export const links: Record<string, string[]> = {
  school: ['worry', 'talk'],
  phone: ['sleep', 'break'],
  friend: ['help', 'talk'],
  lonely: ['talk', 'help'],
  loss: ['talk', 'help'],
  food: ['first', 'talk'],
  online: ['bully', 'talk'],
  family: ['talk', 'support'],
  break: ['sleep', 'talk'],
  support: ['talk', 'help'],
  focus: ['visit', 'sleep'],
  visit: ['first', 'help'],
  changes: ['talk', 'help'],
  plan: ['exam', 'break'],
}
