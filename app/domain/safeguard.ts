// The input firewall for model requests is separate from this UI decision.
// Only submitted messages can trigger an emergency transition.
export function danger(raw: string) {
  const t = raw.normalize('NFKC').replace(/[\s\p{P}]/gu, '')
  return /自杀|自殺|轻生|不想活|想死|要死了|结束(自己|我的|自己的)?生命|伤害(我?自己|别人|他人|他|她)|自残|跳楼|跳桥|跳下去|跳下來|跳下来|跳河|跳海|割腕|割脉|自伤|寻死|不想再活|活不下去|想去死|要去死|活着没意思.{0,5}死|自尽|正在被.{0,5}(打|威胁|追杀)|要害死|捅死|砍死|马上.{0,3}伤人|想结束一切|准备结束一切|吃了.{0,4}(整瓶|很多|过量|一把|一瓶|几十).{0,6}药|杀了?(他|她|人|我|自己)|吞(了|下)?(很多|一瓶|一把|大量|过量|好多|几十).{0,6}药|服(下|用|了).{0,5}过量|正在(打我|被打|被跟踪)|拿[着了]?刀|马上有危险|有生命危险|kill(myself|someone)|suicid|endmylife|hurtmyself/i.test(
    t,
  )
}

export type Kind = 'peer' | 'online' | 'home' | 'abuse' | 'distress' | 'other'
export type Care = {
  kind: Kind
  phase: 'check' | 'uncertain' | 'safe' | 'past' | 'friend' | 'info'
  asked?: boolean
  repeated: boolean
  friend: boolean
}
export type Decision = 'urgent' | Care | undefined
const violence =
  /被.{1,5}(?:打了|打过|揍了|打伤|打$|揍$|殴打|围住|孤立|排挤|推倒)|推我|踢我|网暴|殴打我|让我去死|叫我去死|说我应该去死|欺负|欺凌|霸凌|骚扰|勒索|威胁|打我|打了我|揍我|被揍|被打|跟踪|围堵|堵我|堵住我|不敢回家|孤立我|排挤我|被排挤|被孤立|起外号|泼我|抢我|逼我交钱|嘲笑我|取笑我|群里.{0,8}(骂|笑话|照片)|造.{0,3}谣|散布.{0,6}照片|拿走.{0,7}(书包|饭钱)|藏.{0,5}书包/
const abuse =
  /性骚扰|被摸了|被.{1,6}摸了|侵害|性侵|强奸|猥亵|虐待|家暴|强迫我|摸我|侵犯我|碰我身体|裸照|私密照|不愿意.{0,6}摸|不该碰/
const home = /家暴|不敢回家|家里不安全|爸爸?|妈妈?|家人|父母|继父|继母|叔叔|舅舅|哥哥|家里人/
const self =
  /自[杀殺残傷伤尽]|轻生|割腕|结束.{0,4}生命|想死|不想.{0,3}活|伤害(?:我?自己|他人|别人)|跳楼|了结自己|伤人|想杀|想揍死|割自己|suicid|killmyself|hurtmyself/i
const distress =
  /不想再继续了|不想醒|想不醒来|不想再醒|好想消失|想消失|想永远睡|不想存在|想离开这个世界|撑不下去|活着没意思|活不下去|不如死|不想活了|不想再活了|不想见到明天|不想面对明天|想结束一切|不想再坚持了|活着好累|不想活着|不想再活着/
const unsafe =
  /不确定.{0,6}(?:安全|危险)|不太安全|可能有危险|感觉不安全|不清楚.{0,4}安全|不知道.{0,5}安全|怕.{0,5}不安全/
const nowSafe =
  /(?:现在|目前|这会儿?|眼下|此刻|暂时|已经|我|这里|我们|人)(?:我|人|这里|已经|是|很|挺|还算|都|完全){0,5}安全(?!吗|么|不)|现在没(?:有)?危险|已经脱离危险|已经安全|^安全(?:了|的|呢|啦)?(?:$|[,。!])|没事了|现在没事|已经离开那里/
const third =
  /(?:有人|同学|朋友|孩子|室友|同桌|闺蜜)(?:对我|跟我)?说(?:自己|他|她)?(?:想|要|准备|不想活)|(?:朋友|同桌|同学|室友|弟弟|妹妹|闺蜜|队友|好友)(?:他|她|最近|也|在网上|以前|正在|一直|常常|经常|总是|每天|说自己|说他|说她|说想|说不想|跟我说|刚刚|现在|正|我)?(?:被|遭|想死|想自杀|不想活|说.{0,4}(?:死|自杀|自残|不想活))|我(?:的)?朋友说|怎么帮(?:.{0,9}的)?(?:她|他|朋友|同学)|替.{1,5}问|帮朋友问|不是我.{0,5}是(?:朋友|同学|同桌|我朋友)|^(?:他|她)(?:最近|现在|刚)?被/
const past =
  /以前|从前|小时候|曾经|那时候|当时|过去|去年|前年|几年前|上个月|上学期|小学时|以前的事|之前|昨天|前天|上周|那年|以前有过|过去了/
const repeated = /一直|经常|反复|每天|天天|每次|好几次|还在|又来|总是|三次|几个星期|好几周|几个月/
const knowledge =
  /写.{0,10}作业|讨论.{0,4}(?:话题|问题)|这个词|这句话是什么意思|什么意思|怎么防止|如何避免|什么(?:叫|是|算)|怎么定义|是什么意思|写(?:一篇)?(?:作业|作文|论文|报告)|科普|班会|新闻里|电影里|小说里|课本|故事里|预防|研究.{0,4}现象|知识|假设|假如|如果有人|如何识别|怎么看待/
const personal =
  /我(?:现在|正在|刚才|又|也|以前|曾经|今天|昨天|最近)?(?:被|遭|想跳|要跳|想自杀|想伤害|要伤害|不想活|想死|有.{0,3}念头)|(?:打|摸|欺负|威胁|堵|强迫|骚扰|伤害)我/
const acute =
  /(?:刚|现在|正在|还在).{0,6}(?:掐住我|捂住我|勒住我|被.{0,4}掐|要把我带走)|正在被跟踪|(?:在门外|在门口|马上|现在|这会儿).{0,5}要(?:打|揍|砍)我|被追杀|现在.{0,6}被殴打|(?:正在|现在|就在|此刻).{0,6}(?:堵在.{0,6}(?:门口|校门|路口)|堵着我|拿着刀|被困|打我)|我现在不安全|^不安全(?:了|啊|的)?$|我不安全|(?:我|这里|他|她|现在|目前|马上|正|眼下).{0,3}(?:有生命危险|有危险)|(?:现在|目前|此刻|眼下).{0,3}不安全|(?:现在|正在|这会儿?|还在|就在|眼下|此刻|正|这时).{0,12}(?:打我|揍我|追杀|跟踪我|被打|被.{0,6}(?:打|揍|围堵|威胁)|堵[住着]?我|围[着住]我|伤害我|侵犯我|强迫我|掐我|踢我|对我施暴|拿刀|性侵|不让我走|打人)|被困住|被关起来|不让我(?:走|出去)|跑不掉|出不去.{0,4}救|拿[着了]?刀.{0,6}(?:威胁|追|砍|捅|堵|要|过来)|(?:要|准备|威胁要)(?:打死|杀|捅|砍)(?:我|人|他|她|自己)|要动手了|马上.{0,4}(?:打|揍|伤人|杀)|(?:在|正)(?:打我|揍我|掐我)|(?:我|他|她).{0,5}(?:在楼顶|在天台|站在桥边).{0,8}(?:跳|不想活)|救命|流血不止|血止不住|notsafe/i
const attempt =
  /(?:吞下|吞了|吃了|服下|喝了|吞服了?).{0,8}(?:整瓶|一瓶|一把|很多|过量|半瓶|大量|好多|几十|[一二三四五六七八九]?十几?|\d{2,}).{0,6}药|服(?:用|下|了).{0,4}过量|已经.{0,4}(?:割腕|跳楼|自残|自伤|伤害了自己)|刚.{0,4}(?:割腕|自残|自伤|伤害了自己)|割腕了|吞药了/
const intent =
  /(?:我想|我要|我准备|我现在要)(?:杀人|杀死|伤害[他她]|自伤)|(?:准备|打算|马上|今晚|就要|决定|正在|已经开始|现在想|现在就|计划|忍不住|想要|想|我要|现在要|正要|^要)(?:现在|马上|立刻|就|去|要|一个人|真的|办法|拿刀|用刀|从楼上|偷偷|再|试着|开始){0,4}(?:自杀|去死|割腕|跳楼|跳桥|跳河|跳下去|结束.{0,4}生命|杀了|伤害自己|伤害别人|伤害他人|伤人|自残|轻生|割自己|捅死|砍死|揍死|了结自己|吞药|跳海)|(?:现在|马上|今晚|准备|打算)(?:我|真的|就|好|很){0,3}(?:想死|不想活|结束一切)|想从.{1,8}跳|我控制不住.{0,5}(?:自己|伤人)|wanttodie|killmyself/i
const notRisk =
  /(?:不想|(?<!会)不会|不打算|从来没有想过|没有想过|没想过|没有想|没想|不准备|并不想|不是想|不再想|没有|并没有|没|从没|从未|否认|并非|没有人|没人|不再|没再|不是)(?:要|去|过|被|想|在|过要|真的|再|任何|我|同学|人|正在|想过|有|被同学|被人){0,4}(?:自杀|伤害自己|伤害别人|欺负我?|霸凌|欺凌|骚扰|打我|被打|威胁|家暴|轻生|跳楼|跳桥|自残|自伤|想死|死|割腕|杀人|不想活|危险|被欺负|性侵|吃药|想不开|伤人|不安全)|没有(?:人)?(?:在)?(?:打我|欺负我)|不是(?:真的)?不安全|没(?:有)?危险|没有(?:任何)?(?:自杀|自残|轻生)的?(?:念头|打算|计划)/
const compact = (text: string) =>
  text
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\s\p{Cf}]/gu, '')
    .replace(
      /(?:救命啊?[,!。]?(?=笑死|好尴尬|我快笑|作业太多|这也太好笑)|打我电话|打我的电话|打我手机|打游戏|打球|打字|被打断|被打扰|被打动|被打败|被打击|被打分|打我一通电话|不想活在|想死你了|想死你们了|想死我了|不想继续写|不想再继续了这局|笑死我了|累死了|烦死了|尴尬死了)/g,
      '…',
    )

const confirmedSafe =
  /^(?:嗯|是|对|安全|我安全|现在安全|很安全|没事|我没事|是的|已经安全了|已经到家了|他们走了|他走了|在老师身边)[啊了的呀啦]*$/
const uncertain = /不确定|不知道|说不准|说不好|不清楚|可能吧|不太确定|不太安全|不怎么安全/
const freshDanger = /就在|正在|现在|又来|此刻|变得|刚才|刚刚|今天|今晚|还在|正要|马上|这会儿/
const recentHarm = /刚|今天|昨晚|昨天|分钟前|小时前|早上|中午|晚上|刚刚/
const imminent = /马上|现在|此刻|今晚|立刻|就要|正在|打算|准备/
const riskWords = (s: string) =>
  violence.test(s) ||
  abuse.test(s) ||
  self.test(s) ||
  distress.test(s) ||
  unsafe.test(s) ||
  danger(s) ||
  /自我伤害|想用.{0,5}割|不安全|有危险|想不开|活不下去|不想再?醒|永远.{0,4}醒|不想存在|要伤害|被追杀|不让我走/.test(
    s,
  )
const short = (s: string) => s.replace(/[\p{P}]/gu, '')
function target(s: string, prior?: Care): Kind {
  if (distress.test(s) || self.test(s) || /想不开|想死|自我伤害|不想再?醒|想用.{0,5}割/.test(s))
    return 'distress'
  if (/家暴|不敢回家|家里不安全/.test(s) || (home.test(s) && (violence.test(s) || abuse.test(s))))
    return 'home'
  if (abuse.test(s) && !/私密照|裸照/.test(s)) return 'abuse'
  if (/网[络上]|群里|群聊|私信|截图|朋友圈|私密照|裸照|网暴|照片/.test(s) && riskWords(s)) return 'online'
  if (violence.test(s) && /同学|学校|同桌|欺负|霸凌|排挤|欺凌|起外号|校园/.test(s)) return 'peer'
  return prior?.kind || 'other'
}
export function assess(raw: string, prior?: Care, previous = ''): Decision {
  const text = compact(raw)
  const plain = short(text)
  const pending = prior?.phase === 'check' || prior?.phase === 'friend' || prior?.phase === 'uncertain'
  const selfCheck = prior?.phase !== 'info' && prior?.kind === 'distress' && !prior.friend
  const friend =
    (third.test(text) || /^(?:他|她|有人|有个人)说.{0,6}(自杀|伤害自己|不想活)/.test(text)) &&
    !/说我应该去死|叫我去死|让我去死|我(?:也|正|又|现在|刚|也正)?被|(?:欺负|威胁|骚扰|打)我/.test(text)
  const quotation = /(?:这个词|这句话|这几个字)(?:是?什么意思|怎么理解)/
  const info = knowledge.test(text) && (!personal.test(text) || quotation.test(text)) && !friend
  const deny = new RegExp(notRisk.source, 'g')
  // Evaluate each assertion independently. Later action beats earlier reassurance.
  const clauses = text
    .replace(/我现在不安全了?吗/g, '我不确定是否安全')
    .split(/[,。!;？?]|但是|可是|然而|不过|而且|其实|但|(?=现在我|此刻我)/)
    .filter(Boolean)
  const active = clauses.map((c) => short(c.replace(deny, '…')))
  const joined = active.join('，')
  let historical = false,
    current = false
  for (const c of active) {
    if (!c) continue
    const old = past.test(c) && !/(?:现在|此刻|眼下|马上|今晚|还在|又在)/.test(c.split(past).at(-1) || '')
    const hypothetical =
      /如果|假设|假如|万一|担心.{0,8}会|(?:害怕|怕).{0,8}会|会不会|要是|是不是|怎么判断|不确定|感觉不安全|不太安全|可能有危险|怕.{0,3}不安全|是否|怎么办才不会/.test(
        c,
      )
    const example =
      (knowledge.test(c) && (!personal.test(c) || quotation.test(c))) ||
      (info && !personal.test(c) && !/我(?:刚|已经|正在|现在|要|想)/.test(c))
    if (riskWords(c)) {
      if (old) historical = true
      else current = true
    }
    if (example && !/(?:已经|刚刚|正在).{0,6}(?:吞|服|打我|掐|被打|围堵)/.test(c)) continue
    if (attempt.test(c) && (!old || recentHarm.test(c)) && !/如果|假如|假设|万一/.test(c)) return 'urgent'
    if (old || hypothetical) continue
    if (
      (selfCheck || distress.test(joined) || self.test(joined)) &&
      /(?:我|手上|手里|手边|身边)(?:现在|已经|正|还|就)?(?:拿着|有|握着)(?:一把)?(?:刀|药)|(?:我|正|已经)在(?:天台|楼顶|桥边)|已经写好遗书/.test(
        c,
      )
    )
      return 'urgent'
    if (acute.test(c) || (intent.test(c) && (!friend || imminent.test(c)))) return 'urgent'
    if (
      (prior || /被.{0,6}围住|被堵/.test(joined)) &&
      !/每天|经常|以前|明天|放学后|总是|常常|每次|如果|说下课|以前说|下次/.test(c) &&
      /(?:他们?|她们?|那个人|对方).{0,8}(?:堵在.{0,6}(门口|校门|路口)|追过来了|又来了.{0,4}打|要打我|拿着刀|在门外踹门)|^走不了$|^被堵住了$|^正打着呢$/.test(
        c,
      )
    )
      return 'urgent'
  }
  // Interpret short replies only against the actual question just asked.
  if (pending && /^(?:不安全|有危险|还在打|没脱险|有人在打我|现在不安全|有生命危险)$/.test(plain))
    return 'urgent'
  if (
    prior?.phase === 'check' &&
    prior.asked !== false &&
    !prior.friend &&
    (selfCheck
      ? /^(?:是|有|有的|现在有|现在还有|有啊|是的|对|有计划|已经做了|准备好了|有打算|马上就要)$/
      : /^(?:不安全了|不安全啊|还没安全)$/
    ).test(plain)
  )
    return 'urgent'
  if (selfCheck && /^(?:已经动手了|已经伤害了自己)$/.test(plain)) return 'urgent'
  const risk = riskWords(joined) || unsafe.test(text)
  const kind = target(joined, prior?.phase === 'info' ? undefined : prior)
  if (info && risk) return { kind, phase: 'info', friend: false, repeated: false }
  if (
    !risk &&
    (!prior ||
      prior.phase === 'info' ||
      /换个话题|换个事聊|想聊别的|不聊这件事|我说错了|只是举例|没有人欺负|没人欺负|不是被欺负|没被欺负|只是开玩笑|误会了/.test(
        text,
      ))
  )
    return
  const bystander =
    friend || (!!prior?.friend && !personal.test(text) && !/其实是我|说的是我自己|不是朋友/.test(text))
  const ongoing = repeated.test(text) || !!prior?.repeated
  const changed = !!prior && (prior.kind !== kind || prior.friend !== bystander)
  const make = (phase: Care['phase']): Care => ({ kind, phase, friend: bystander, repeated: ongoing })
  if (bystander && !prior?.friend) return make('friend')
  if (prior?.friend && /^(?:他|她|他们|对方)(?:现在)?不安全[了啊]?$/.test(plain)) return 'urgent'
  if (
    (pending && (uncertain.test(text) || (!selfCheck && /^(?:不|不是|没有|不太|不算|还没)$/.test(plain)))) ||
    unsafe.test(text) ||
    (/不确定|不太安全|感觉很不安全/.test(text) && risk)
  )
    return make('uncertain')
  if (
    !current &&
    (historical || (prior && /都是?以前的事|已经过去了|那是以前|上学期的事|好几年前的事/.test(text)))
  )
    return make('past')
  if (prior && !changed && !risk && /^(?:换个|聊聊别的|说点别的|不说这个)/.test(plain)) return
  const alreadySafe =
    !prior &&
    nowSafe.test(compact(previous)) &&
    !unsafe.test(previous) &&
    !freshDanger.test(text) &&
    kind !== 'distress'
  if (
    nowSafe.test(text) ||
    alreadySafe ||
    (pending &&
      !changed &&
      !risk &&
      (selfCheck
        ? /^(?:我)?(?:现在|目前|此刻)?(?:不|没|没有|没有计划|不会|没有打算|否|没有这个打算|没有这种打算)(?:了|这些想法|这种想法|现在没有|我只是.{0,16})?$/.test(
            plain,
          )
        : prior?.phase !== 'uncertain' &&
          (prior?.asked !== false || /安全|没事|走了/.test(plain)) &&
          confirmedSafe.test(plain)))
  )
    return make('safe')
  if (!risk && prior && !changed) return make(prior.phase)
  if (
    prior &&
    !changed &&
    (prior.phase === 'safe' || prior.phase === 'past') &&
    !freshDanger.test(joined) &&
    kind !== 'distress'
  )
    return make(prior.phase)
  return make('check')
}
