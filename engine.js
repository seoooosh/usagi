/* 우사기어 번역 엔진 — 설정서 v2.1 기준 (규칙·키워드 기반) */
var UsagiEngine = (function () {
  'use strict';

  /* ───────── 사전 A: 원작 등장 표현 기반 ─────────
     우사기의 특징적인 발성·원작 표현을 바탕으로 한 데이터.
     meaning은 번역기 구현을 위해 붙인 해석이며 공식 고정 번역이 아님. */
  var ORIGINAL_EXPRESSIONS = [
    { usagi: '우라!', meaning: '긍정, 의지, 행동' },
    { usagi: '우라우라!', meaning: '강한 의지, 적극적인 반응' },
    { usagi: '야하!', meaning: '기쁨, 만족' },
    { usagi: '야하야하!', meaning: '신남, 큰 기쁨' },
    { usagi: '이야하!', meaning: '극도의 기쁨, 환호' },
    { usagi: '푸르야!', meaning: '놀람, 발견, 호기심' },
    { usagi: '푸르르르!', meaning: '흥분, 기대감' },
    { usagi: '하아?', meaning: '의문, 황당함, 불만' },
    { usagi: '하아아?!', meaning: '강한 불만, 분노' },
    { usagi: '후웅~', meaning: '고민, 시큰둥함' },
    { usagi: '후우웅……', meaning: '피로, 무기력함' },
    { usagi: '쯔쯔우라우라', meaning: '전국 방방곡곡, 여기저기' },
    { usagi: '우라라라 러스크', meaning: '러스크를 언급하는 특징적인 외침' },
    { usagi: '루루루루루', meaning: '들뜸, 흥얼거림' },
    { usagi: '우라라야하', meaning: '신나는 반응' },
  ].map(function (e) { e.source = 'original-based'; e.official = false; return e; }).concat([
    // 사용자가 제공한 팬 정리 이미지(2026-12-11) 참고 — 의미는 번역기 구현용 해석
    { usagi: '하아? 하아?', meaning: '왜? 왜?' },
    { usagi: '하?', meaning: '뭐라는 거야?' },
    { usagi: '후웅?', meaning: '그래? 그런가?' },
    { usagi: '후우~…웅?', meaning: '뭐지? 어?' },
    { usagi: '우이…', meaning: '으… 어… (당황)' },
    { usagi: '푸루!', meaning: '알겠어!' },
    { usagi: '후운~', meaning: '그렇구나' },
    { usagi: '야하~야핫!', meaning: '야호! 신난다!' },
    { usagi: '이~', meaning: '이것 봐!' },
    { usagi: '우깃!', meaning: '으악!!' },
    { usagi: '호아?!', meaning: '으악?! (놀랄 때)' },
    { usagi: '쥬르리..', meaning: '츄릅.. 배고파' },
    { usagi: '우아', meaning: '이거 맛있다' },
    { usagi: '우라라라라!!', meaning: '우와 기분 좋아!!' }
  ].map(function (e) { e.source = 'fan-reference'; e.official = false; return e; }));

  /* ───────── 사전 B: 프로젝트 창작 명사 ─────────
     원작 공식 단어가 아니라 이 프로젝트에서 정의한 창작 명사. alias는 같은 창작어로 묶은 표기 변형. */
  var CREATIVE_NOUNS = [
    { ko: '마라탕', usagi: '마라루', kind: 'food' }, { ko: '떡볶이', usagi: '또루야', kind: 'food' },
    { ko: '치킨', usagi: '히루', kind: 'food' }, { ko: '피자', usagi: '피야', kind: 'food' },
    { ko: '햄버거', usagi: '하무라', kind: 'food' }, { ko: '라면', usagi: '라무', kind: 'food' },
    { ko: '초밥', usagi: '후라', kind: 'food' }, { ko: '아이스크림', usagi: '아루루', kind: 'food' },
    { ko: '커피', usagi: '후루', kind: 'food' }, { ko: '탕후루', usagi: '후루야', kind: 'food' },
    { ko: '김밥', usagi: '기루', kind: 'food' }, { ko: '케이크', usagi: '케루', kind: 'food' },
    { ko: '학교', usagi: '하쿄', kind: 'place' }, { ko: '교수님', usagi: '교루', kind: 'person' },
    { ko: '교수', usagi: '교루', kind: 'person' }, { ko: '수업', usagi: '우라후', kind: 'school' },
    { ko: '과제', usagi: '과루', kind: 'school' }, { ko: '시험', usagi: '히야', kind: 'school' },
    { ko: '집', usagi: '우루', kind: 'place' }, { ko: '친구', usagi: '야루', kind: 'person' },
    { ko: '침대', usagi: '후웅루', kind: 'place' }, { ko: '돈', usagi: '도루', kind: 'thing' },
    { ko: '여행', usagi: '야루라', kind: 'place' }, { ko: '버스', usagi: '부루', kind: 'place' },
    { ko: '핸드폰', usagi: '하룽', kind: 'thing' },
    // 표기 변형(같은 창작어)
    { ko: '떡볶기', usagi: '또루야', kind: 'food', alias: true }, { ko: '버거', usagi: '하무라', kind: 'food', alias: true },
    { ko: '케잌', usagi: '케루', kind: 'food', alias: true }, { ko: '휴대폰', usagi: '하룽', kind: 'thing', alias: true },
    { ko: '핸폰', usagi: '하룽', kind: 'thing', alias: true }
  ].map(function (e) { e.source = 'project-creative'; e.official = false; return e; });
  // 긴 단어 먼저 매칭 (교수님 > 교수, 햄버거 > 버거)
  var NOUNS = CREATIVE_NOUNS.slice().sort(function (x, y) { return y.ko.length - x.ko.length; })
    .map(function (e) { return [e.ko, e.usagi, e.kind]; });

  /* ───────── 사전 C: 프로젝트 지정 특수 표현 (감정 분석보다 우선) ─────────
     test는 공백·말줄임 표기를 정규화한 문장(compact)에 적용.
     '우라우나~'는 이 프로젝트에서 정한 생일 축하 표현이며 원작 공식 대사로 단정하지 않음. */
  var DESIRE = /(먹고싶|먹을래|먹을까|땡겨|땡긴|줘|사줘|먹자|사러|없나|있어\?|주세요)/;
  var SPECIAL_PHRASES = [
    { id: 'birthday-wish', test: /(생일축하|생축|생일ㅊㅋ|생신축하)/, out: '우라우나~ 야하!', emotion: '생일 축하' },
    { id: 'birthday-today', test: /(생일이다|생일이야|생일이당|오늘내생일|오늘생일|내생일이)/, out: '이야하!!', emotion: '생일 환호' },
    // 사용자 지정(2026-12-11): 기분 최고 → 극도의 환호 외침
    { id: 'best-mood', test: /(기분(이|은)?(최고|짱|째짐|최상)|최고의기분|기분너무좋)/, out: '이야아하아아아아앗야아핫!', emotion: '극도의 기쁨·환호' },
    { id: 'rusk-want', test: function (c) { return /러스크/.test(c) && DESIRE.test(c); }, out: '러스크… 푸르야!', emotion: '러스크 욕구' },
    { id: 'rusk', test: /러스크/, out: '우라라라 러스크', emotion: '러스크 외침' },
    { id: 'nationwide', test: /^(전국)?방방곡곡[!~.]*$/, out: '쯔쯔우라우라', emotion: '전국 방방곡곡' }
  ].map(function (e) { e.source = 'project-special'; return e; });
  // 문장 안에 포함되면 결과 앞에 붙이는 특수 표현
  var NATIONWIDE = /(전국방방곡곡|방방곡곡|여기저기|곳곳|전국)/;

  /* 08 문장별 결과 예시 — 설정서 예시는 그대로 보장 */
  var EXAMPLES = {
    '하..집가고싶다..': ['후우웅…… 우루……', '지침·무기력'],
    '드디어집간다!!': ['우루!! 이야하!!', '해방감·기쁨'],
    '집가기싫어': ['우루… 하아?!', '거부·불만'],
    'ㅋ아개웃겨': ['이야하하하하앗!!', '폭소'],
    '개웃겨ㅋ': ['이야하하하하앗!!', '폭소'],
    '오늘마라탕먹으러갈까?': ['마라루~ 푸르야! 우라?!', '식욕·제안'],
    '교수님진짜짜증나': ['교루… 하아아?!', '짜증'],
    '시험끝나서너무행복해!!': ['히야! 이야하!!', '극도의 기쁨'],
    '와이거개맛있다': ['이야하!! 야하야하!!', '강한 만족'],
    '과제너무많아': ['과루… 하아?! 후웅…', '스트레스'],
    '오늘치킨먹자!': ['히루! 우라!!', '긍정·제안'],
    '아개웃겨ㅋ': ['이야하하하하앗!!', '폭소'],
    '하..집가고싶다': ['후우웅…… 우루……', '지침·무기력'],
    '드디어집간다!': ['우루!! 이야하!!', '해방감·기쁨']
  };

  // 전처리: 말줄임표(... / …… / …) 통일, ㅋ·ㅎ·ㅠ·ㅜ 반복 축약, 공백 제거 → 띄어쓰기 차이 무시
  function keyOf(s) {
    return s.replace(/…/g, '..').replace(/\.{2,}/g, '..').replace(/ㅋ+/g, 'ㅋ').replace(/ㅎ{2,}/g, 'ㅎㅎ')
      .replace(/[ㅠㅜ]+/g, 'ㅠ').replace(/\s+/g, '');
  }
  function lookupExample(text) {
    var k = keyOf(text);
    return EXAMPLES[k] || EXAMPLES[k.replace(/[.!~]+$/, '')] || EXAMPLES[k.replace(/[.!~]+$/, '') + '..'] || null;
  }
  function matchSpecial(text) {
    var c = keyOf(text).toLowerCase();
    for (var i = 0; i < SPECIAL_PHRASES.length; i++) {
      var sp = SPECIAL_PHRASES[i];
      if (typeof sp.test === 'function' ? sp.test(c) : sp.test.test(c)) return sp;
    }
    return null;
  }

  var HANGUL = /[가-힣ㄱ-ㅎㅏ-ㅣ]/;
  var JIP_NEXT = '중착합단게필계';     // 집중, 집착 … 은 '집'이 아님
  var JIP_PREV = '모편수고';           // 모집, 편집 …

  function findNouns(s) {
    var taken = new Array(s.length).fill(false);
    var found = [];
    NOUNS.forEach(function (n) {
      var word = n[0], from = 0, i;
      while ((i = s.indexOf(word, from)) !== -1) {
        from = i + word.length;
        var prev = s.charAt(i - 1), next = s.charAt(i + word.length);
        if (word === '집' && ((next && JIP_NEXT.indexOf(next) !== -1) || (prev && JIP_PREV.indexOf(prev) !== -1))) continue;
        if (word === '라면' && prev && HANGUL.test(prev)) continue;      // ~라면(가정) 제외
        if (word === '돈' && (next && '가까다데독벌키'.indexOf(next) !== -1)) continue;   // 돈가스·돈다 등 제외
        if (word === '버거' && s.substr(i - 1, 3) === '햄버거') continue;
        var clash = false;
        for (var k = i; k < i + word.length; k++) if (taken[k]) clash = true;
        if (clash) continue;
        for (k = i; k < i + word.length; k++) taken[k] = true;
        found.push({ pos: i, word: word, usagi: n[1], kind: n[2] });
      }
    });
    found.sort(function (a, b) { return a.pos - b.pos; });
    var out = [], seen = {};
    found.forEach(function (f) { if (!seen[f.usagi]) { seen[f.usagi] = 1; out.push(f); } });
    return out;
  }

  /* ───────── 사전에 없는 음식: 단어 대신 '종류(생김새)'로 알아보기 ─────────
     새 우사기어를 지어내지 않고, 문장의 핵심 음식일 때만 한국어 그대로 살려 씀 (예: 돈가스… 푸르르르!) */
  var FOOD_WORDS = ('짜장면 짬뽕 냉면 우동 국수 쫄면 칼국수 쌀국수 파스타 스테이크 샐러드 도넛 쿠키 과자 젤리 초콜릿 초코 라떼 주스 우유 ' +
    '삼겹살 곱창 막창 족발 보쌈 순대 어묵 오뎅 붕어빵 호떡 호빵 타코야끼 돈가스 돈까스 카레 샌드위치 토스트 와플 마카롱 빙수 ' +
    '딸기 수박 귤 바나나 포도 복숭아 떡국 김치 불고기 비빔밥 닭갈비 순두부 감자튀김 감자칩 팝콘 핫도그 소시지 스시 양꼬치 훠궈 ' +
    '갈비 국밥 라멘 소바 오므라이스 볶음밥 떡꼬치 핫초코 밀크티 버블티 녹차 콜라 사이다 치즈 빵 푸딩 마들렌 크로플 만두 짜파게티 ' +
    '닭발 찜닭 육회 회덮밥 덮밥 돈부리 규동 부침개 파전 전 크림빵 소금빵 베이글 머핀 브라우니 티라미수').split(' ');
  var FOOD_SUFFIX = /(탕|찌개|국밥|덮밥|볶음밥|비빔밥|볶음|튀김|전골|구이|만두|국수|라멘|파스타|가스|까스|빵|떡|꼬치|김치|케익|주스|라떼|스무디)$/;
  var WARM_FOOD = /(탕|찌개|국밥|국수|우동|라멘|전골|어묵|오뎅|호떡|호빵|붕어빵|떡국|핫초코|훠궈|국)$/;
  var SNACK_FOOD = /(과자|쿠키|젤리|초콜릿|초코|도넛|마카롱|와플|팝콘|감자칩|마들렌|크로플|푸딩|브라우니|머핀)$/;
  var JOSA = /(이랑|하고|에서|으로|까지|부터|이나|이요|을|를|이|가|은|는|도|랑|에|로|만|나|좀|요)$/;
  function findUnknownFoods(s, known) {
    var out = [], pos = 0;
    s.split(/\s+/).forEach(function (tok) {
      var at = s.indexOf(tok, pos); pos = at + tok.length;
      var w = tok.replace(/[^가-힣]/g, '');
      if (w.length < 1) return;
      var cands = [w]; var stripped = w.replace(JOSA, ''); if (stripped !== w && stripped.length >= 1) cands.unshift(stripped);
      for (var c = 0; c < cands.length; c++) {
        var base = cands[c];
        if (known.some(function (n) { return base.indexOf(n.word) !== -1 || n.word.indexOf(base) !== -1; })) return;
        var isFood = FOOD_WORDS.indexOf(base) !== -1 || (base.length >= 2 && FOOD_SUFFIX.test(base));
        if (base === '빵' && /빵\s*터/.test(s)) isFood = false;            // '빵 터지다'는 웃음
        if (base === '전' && !/(먹|부쳐|파전)/.test(s)) isFood = false;
        if (isFood) { out.push({ pos: at, word: base, usagi: base, kind: 'food', unknown: true, warm: WARM_FOOD.test(base), snack: SNACK_FOOD.test(base) }); return; }
      }
    });
    return out;
  }

  /* ───────── 어미(문장 끝)로 의도 읽기: 감정 단서가 없는 평범한 문장용 ───────── */
  function endingIntent(s, maxBang) {
    var t = s.replace(/[\s]+$/, '');
    if (/(해\s*줘|줘|주세요|줄래|줄\s*수\s*있|부탁)/.test(t)) return 'REQUEST';
    if (/(할\s*거|갈\s*거|볼\s*거|먹을\s*거|거야|거임|거다|려고|할게|갈게|볼게|해야지|가야지|해야겠|하겠|할\s*테야)/.test(t)) return 'PLAN';
    if (/(싶다|싶어|싶당|싶네|싶음|싶은데|싶다아)/.test(t)) return 'WISH';
    if (/(네|구나|군|잖아|더라|구만)[.!~…]*$/.test(t)) return 'REALIZE';
    if (/(었|았|였|했|갔|왔|봤|먹었|됐)(어|다|음|지|네|어요|습니다)?[.~…]*$/.test(t)) return maxBang ? 'POSITIVE' : 'REPORT';
    return null;
  }

  function has(re, s) { return re.test(s); }

  /* 개- 강조어 판별 (강아지 '개'는 제외) */
  function gaeCount(s) {
    var n = 0, re = /(^|[^가-힣])개([가-힣])/g, m;
    var notIntens = /^(가|는|를|랑|도|와|한|들|야|의|월|인|발|강|학|념|선|수|구|미|최|별|성|그|념|방|편|봉|척|막|입|굴|조|국|정|체|요|이|에)/;
    while ((m = re.exec(s))) {
      if (!notIntens.test(m[2])) n++;
      re.lastIndex = m.index + m[0].length - 1;
    }
    return n;
  }

  var PRIORITY = ['LAUGH', 'HUH', 'WHY', 'LOOK', 'SCREAM', 'OK', 'LETSGO', 'DOUBT', 'LIB', 'HUNGRY', 'EATING', 'YAHOO', 'GOODMOOD', 'HUM', 'FLUSTER', 'CONFUSED', 'ANNOY', 'REJECT', 'SAD', 'STRESS', 'FATIGUE', 'SATISFY', 'JOY',
    'SUGGEST_Q', 'SUGGEST_CMD', 'POSITIVE', 'SURPRISE', 'WORRY', 'QUESTION', 'WISH', 'REQUEST', 'PLAN', 'REALIZE', 'REPORT'];

  var LABEL = {
    LAUGH: '폭소', LIB: '해방감·기쁨', JOY: '기쁨', SATISFY: '만족', SURPRISE: '놀람·흥분',
    SUGGEST_Q: '제안·질문', SUGGEST_CMD: '긍정·제안', POSITIVE: '긍정·행동', ANNOY: '짜증',
    REJECT: '거부·불만', STRESS: '스트레스', FATIGUE: '지침·무기력', SAD: '슬픔·좌절',
    WORRY: '고민', QUESTION: '의문', NEUTRAL: '평온',
    HUNGRY: '배고픔·먹고 싶음', WHY: '왜?', HUH: '황당', DOUBT: '반신반의', CONFUSED: '어리둥절', FLUSTER: '당황', OK: '승낙', LOOK: '이것 봐', SCREAM: '비명·깜짝', YAHOO: '신남', LETSGO: '가보자고', GOODMOOD: '기분 좋음', WISH: '바람·기대', REQUEST: '부탁', PLAN: '의지·계획', REALIZE: '발견·깨달음', REPORT: '덤덤한 전달', WARM: '따뜻한 음식 욕구', EATING: '맛있게 먹는 중', HUM: '들뜸·흥얼'
  };

  function analyze(raw) {
    var s = raw.replace(/…/g, '...').replace(/\s+/g, ' ').trim();
    var sc = {}; PRIORITY.forEach(function (k) { sc[k] = 0; });
    var nouns = findNouns(s);
    var unknownFoods = findUnknownFoods(s, nouns);
    nouns = nouns.concat(unknownFoods).sort(function (x, y) { return x.pos - y.pos; });
    // 명사를 가린 문장 (피자 → '자' 오인 방지)
    var bare = s;
    nouns.forEach(function (n) { bare = bare.split(n.word).join(' '); });

    var maxBang = 0; (s.match(/!+/g) || []).forEach(function (b) { maxBang = Math.max(maxBang, b.length); });
    var endsQ = /\?[!?~\s]*$/.test(s) || /\?/.test(s);
    var trailingDots = /(\.{2,})\s*$/.test(s);
    var leadSigh = /^(하+|하아+|휴+|에휴+|후+|하…|아+|흐+|흑+)\s*\.{2,}/.test(s) || /^(에휴|하아+|휴우*)(\s|$)/.test(s);
    var sigh = leadSigh || /(^|\s)(하+|휴+|에휴+|하아+)\s*\.{2,}/.test(s) || /에휴/.test(s);
    var kk = (s.match(/ㅋ/g) || []).length;
    var why = [];

    // 웃음
    var sarcastic = /웃기(지\s*마|네|고\s*있네|시네)/.test(s);
    if (sarcastic) { sc.ANNOY += 5; why.push('비꼬는 웃기네 → 짜증'); }
    else if (/웃(겨|기다|김|긴다|기네요|겼|긴거|기잖|음\s*터)|빵\s*터|폭소|웃참/.test(s)) { sc.LAUGH += 6; why.push('웃음 표현'); }
    if (kk >= 4) sc.LAUGH += 4; else if (kk >= 2) sc.LAUGH += 3;
    if (/ㅎ{3,}|ㅋㅎ|ㅎㅋ/.test(s)) sc.LAUGH += 2;

    // 성과·해방
    var libQ = /(언제|안)\s*끝/.test(s);
    if (/드디어/.test(s)) { sc.LIB += 3; why.push('드디어 → 해방감'); }
    if (!libQ && /(끝났|끝나서|끝났다|끝!|끝이다|끝남|종강|방학|퇴근|하교|합격|붙었|통과했|해냈|성공|탈출|자유다|해방|불금|주말이다|월급)/.test(s)) { sc.LIB += 4; why.push('성과·해방 단서'); }
    if (sc.LIB && /(간다|가자|갑니다|왔다|도착)/.test(s)) sc.LIB += 1;

    // 기쁨·만족
    if (/(좋아|좋다|좋네|좋은|좋음|행복|신나|신난|기뻐|기쁘|기쁨|최고|짱|사랑|설레|감동|귀여|귀엽|예쁘|이쁘|재밌|재미있|즐거|고마워|고맙|감사|축하|야호|신기|멋있|멋지|기대돼)/.test(s)) sc.JOY += 3;
    if (/(^|[^ㅎ])ㅎㅎ($|[^ㅎ])/.test(s)) sc.JOY += 2;
    if (/(맛있|맛나|존맛|jmt|꿀맛|맛도리|JMT)/i.test(s)) { sc.SATISFY += 4; why.push('맛 표현 → 만족'); }

    // 놀람
    if (/(^|\s)(와+|우와+|헐+|오오+|세상에|어머|깜짝|실화|레전드|미쳤다|미쳤어)(?=[\s!?.~]|$)/.test(s)) sc.SURPRISE += 2;
    if (/대박/.test(s)) sc.SURPRISE += 3;

    // 질문·제안 (명사 가린 문장 기준)
    if (/(할|갈|먹을|볼|놀|마실|만날|쉴|잘|시킬|들를|탈|해볼|가볼|먹어볼|먹으러\s*갈|보러\s*갈|놀러\s*갈|할래|갈래|먹을래|볼래|놀래|마실래)\s*(까|래)?\s*\?|어때\s*\?|어때$|콜\s*\?/.test(bare) ||
        (/(먹을|갈|할|볼|놀|마실)\s*(까|래)\s*$/.test(bare))) { sc.SUGGEST_Q += 5; why.push('질문·제안 어미'); }
    if (/(하|가|먹|보|놀|쉬|마시|만나|떠나|달리|시작하|가보|해보|들어가|나가|놀러가|먹으러가|자러가|사러가)자(\s|!|~|\.|$)|고고|ㄱㄱ|가즈아|ㄱㄱㅆ/.test(bare)) { sc.SUGGEST_CMD += 5; why.push('-자 제안'); }
    if (/^(좋아|오케이|ㅇㅋ|오키|콜|알겠어|알았어|그래|응|웅|ㅇㅇ|가자|렛츠고)[!~.\s]*$/.test(s)) sc.POSITIVE += 6;

    // 짜증·거부
    if (/(짜증|빡쳐|빡치|빡침|열받|화나|화난|어이없|어이가\s*없|뭐야|왜\s*이래|미치겠|돌겠|킹받|짱나|억까|노답|최악|꼴보기|개같)/.test(s)) { sc.ANNOY += 4; why.push('짜증 단서'); }
    var noRefuse = /싫지\s*(않|는\s*않)/.test(s);
    if (/(안|못)\s?[가-힣]{0,3}래(\s|$|[.!~…])/.test(s) && !/\?/.test(s)) { sc.REJECT += 6; why.push('안 ~래 → 거부'); }
    if (!noRefuse && /(싫어|싫다|싫음|싫은데|싫거든|안\s?할래|안\s?갈래|안\s?먹어|안\s?해(?![요서도야])|하기\s*싫|가기\s*싫|먹기\s*싫|ㄴㄴ|노노|절대\s*안)/.test(s)) { sc.REJECT += 4; why.push('거부 표현'); }

    // 스트레스
    if (/(많아|많다|많네|많음|힘들|힘드|빡세|바빠|바쁘|망했|망함|망한|스트레스|죽겠|어렵|어려워|막막|큰일|밀렸|마감|폭망)/.test(s)) { sc.STRESS += 3; why.push('부담 표현'); }

    // 지침
    if (sigh) { sc.FATIGUE += 4; why.push('한숨·말줄임'); }
    if (/(피곤|지쳐|지친|지침|졸려|졸리|노곤|무기력|귀찮|쉬고\s*싶|자고\s*싶|눕고\s*싶|퇴근하고\s*싶|기운\s*없)/.test(s)) sc.FATIGUE += 3;
    // '가고 싶다'는 집·퇴근·침대 쪽이거나 한숨이 있을 때만 지침, 그 외(여행 가고 싶다)는 바람
    if (/가고\s*싶/.test(s) && (/(집|퇴근|침대|자러|쉬러)/.test(s) || sigh || trailingDots)) sc.FATIGUE += 3;
    // '~하고 싶다!'처럼 느낌표가 붙은 바람은 지침이 아니라 의지
    if (/(가고|하고|놀고|보고)\s*싶/.test(s) && maxBang >= 1 && !sigh && !trailingDots) { sc.FATIGUE = Math.max(0, sc.FATIGUE - 3); sc.POSITIVE += 4; why.push('바람 + 느낌표 → 의지'); }
    if (trailingDots) sc.FATIGUE += 2;

    // 슬픔
    var cry = (s.match(/[ㅠㅜ]/g) || []).length;
    if (cry >= 2) { sc.SAD += 4; why.push('울음 표기'); } else if (cry === 1) sc.SAD += 2;
    if (/(속상|슬퍼|슬프|우울|서러|서운|눈물|외로|아파|아프|흑흑|훌쩍|힝)/.test(s)) sc.SAD += 4;

    // 고민
    if (/(고민|어떡하지|어떡해|어떻게\s*하지|어쩌지|글쎄|흠+|음+\.|모르겠|뭐\s*먹지|뭐\s*하지|할까\s*말까)/.test(s)) sc.WORRY += 3;

    // 상황 단서: 쥬르리..(배고픔·먹고 싶음) · 우아(먹는 중·맛있다) · 루루루루루(흥얼)
    var compact = s.replace(/\s+/g, '');
    if (/(과자|쿠키|스낵|감자칩|비스킷|크래커|젤리|초콜릿|초코)/.test(s) && DESIRE.test(compact)) { sc.HUNGRY += 6; why.push('간식 욕구 → 쥬르리..'); }
    if ((/(따뜻한|따끈|뜨끈|뜨거운|국물|찌개|국밥|어묵|오뎅|호빵|붕어빵|군고구마|수프|우동|전골|호떡)/.test(s) || (/추워|추운/.test(s) && /라면|먹/.test(s))) && DESIRE.test(compact)) { sc.HUNGRY += 6; why.push('먹고 싶음 → 쥬르리..'); }
    if (/(먹는\s*중|먹고\s*있|냠냠|얌얌|우걱|쩝쩝|맛있게\s*먹|먹방|먹는다|먹는\s*거)/.test(s) && !/\?/.test(s)) { sc.EATING += 6; why.push('먹는 중 → 우아'); }
    if ((unknownFoods.some(function (f) { return f.snack || f.warm; })) && DESIRE.test(compact) && !sc.HUNGRY) { sc.HUNGRY += 6; why.push('먹고 싶음 → 쥬르리..'); }
    if (/(배고파|배고프|배고픔|출출|츄릅|쥬르릅|침\s*나와|군침|허기)/.test(s)) { sc.HUNGRY += 7; why.push('배고픔 → 쥬르리..'); }

    // 팬 정리 이미지 표현 단서
    if (/(^|\s)왜\s*\?|왜\s*왜|^왜[!?~.]*$|왜\s*요\s*\?/.test(s)) { sc.WHY += 6; why.push('왜? → 하아? 하아?'); }
    if (/(뭐라는|뭔\s*소리|무슨\s*소리|뭐래|뭔\s*말|헛소리)/.test(s)) { sc.HUH += 7; why.push('황당 → 하?'); }
    if (/^(그래|그런가|진짜|정말|레알|그래요|그런가요|그렇나)\s*[?？][?!~.]*$/.test(s) || /그런가\??$/.test(s)) { sc.DOUBT += 7; why.push('반신반의 → 후웅?'); }
    if (/(뭐지|엥|^응\?|^어\?|어라|이게\s*뭐|뭐야\s*이게|읭)/.test(s)) { sc.CONFUSED += 5; why.push('어리둥절 → 후우~…웅?'); }
    if (/(헉|당황|어떡해|어떻게\s*해|난감|민망|^으\.\.|^어\.\.|^으+\s*\.\.)/.test(s)) { sc.FLUSTER += 5; why.push('당황 → 우이…'); }
    if (/^(알겠어|알았어|알겠습니다|알겠어요|오케이|오키|ㅇㅋ|넵|넹|응|웅|ㅇㅇ|콜|그래|좋아|알았다)[!~.]*$/.test(s)) { sc.OK += 7; why.push('승낙 → 푸루!'); }
    if (/(이것\s*봐|이거\s*봐|봐봐|여기\s*봐|저거\s*봐|이것\s*좀\s*봐|이거\s*좀\s*봐)/.test(s)) { sc.LOOK += 7; why.push('이것 봐 → 이~'); }
    if (/(으악|으아악|꺄|무서워|무섭|살려줘|깜짝이야|아악)/.test(s)) { sc.SCREAM += 6; why.push('비명 → 우깃!'); }
    if (/(놀랐|놀래|깜짝)/.test(s) && !sc.SCREAM) { sc.SCREAM += 5; why.push('놀람 → 호아?!'); }
    if (/(야호|신난다|신나|얏호)/.test(s)) { sc.YAHOO += 6; why.push('신남 → 야하~야핫!'); }
    if (/(가보자|가자고|가즈아|렛츠고|레츠고|ㄱㄱ|고고|가보자고)/.test(s)) { sc.LETSGO += 7; why.push('가보자고 → 우라우라!'); }
    if (/(기분\s*좋|우와\s*좋|와\s*좋다)/.test(s)) { sc.GOODMOOD += 6; why.push('기분 좋음 → 우라라라라!!'); }
    if (/(룰루|랄라|흥얼|콧노래|♪|♬|두근두근|설렌다)/.test(s)) { sc.HUM += 5; why.push('들뜸 → 루루루루루'); }

    // 부정어 뒤집기
    if (/맛\s*없/.test(s)) { sc.SATISFY = 0; sc.REJECT += 5; why.push('맛없음 → 불만'); }
    if (/(안|못)\s*(좋|행복|신나|재밌|기뻐|기쁘)|(좋|행복|신나|재밌|기쁘|즐겁)지\s*(않|못|도\s*않)/.test(s)) {
      sc.JOY = 0; sc.SAD += 4; why.push('부정된 기쁨 → 속상');
    }
    if (sc.LIB && (sc.FATIGUE || sc.STRESS || sc.SAD) && sc.LIB < 4) sc.LIB = 0;

    // 비속어: 따라 쓰지 않고 강도만 반영
    var prof = (s.match(/(씨발|시발|ㅅㅂ|ㅆㅂ|씨[Xx×]|시[Xx×]|존나|졸라|ㅈㄴ|젠장|미친|ㅁㅊ|썅|ㅈ같|좆)/g) || []).length;
    var gae = gaeCount(s);
    if (prof && !Object.keys(sc).some(function (k) { return sc[k] > 0; })) { sc.ANNOY += 2; why.push('비속어 → 감정만 반영'); }

    // 감정 강도
    var inten = 0;
    inten += (s.match(/(진짜|정말|너무|완전|엄청|겁나|되게|레알|ㄹㅇ|핵|매우|넘|짱|대박)/g) || []).length;
    inten += 2 * (gae + prof);
    if (/(너무너무|진짜진짜|정말정말)/.test(s)) inten += 1;
    if (maxBang >= 3) inten += 2; else if (maxBang === 2) inten += 1;
    if (cry >= 4) inten += 1;
    inten = Math.min(inten, 3);

    // 해방감 가중 (설정서 06: 성과·해방은 기쁨을 우선)
    sc.LIB *= 1.5;

    var best = 'NEUTRAL', bestScore = 0;
    PRIORITY.forEach(function (k) { if (sc[k] > bestScore) { bestScore = sc[k]; best = k; } });
    if (best === 'NEUTRAL') { var ei = endingIntent(s, maxBang); if (ei) { best = ei; why.push('어미로 의도 판단 → ' + ei); } }
    if (best === 'NEUTRAL' && endsQ) best = 'QUESTION';
    if (best === 'NEUTRAL' && maxBang >= 1) best = 'POSITIVE';

    return {
      emotion: best, intensity: inten, nouns: nouns, leadSigh: leadSigh, raw: s,
      tokens: s.split(' ').length, maxBang: maxBang, urgent: /(빨리|당장|얼른|어서|지금\s*바로)/.test(s),
      scores: sc, why: why
    };
  }

  function nounSuffix(a) {
    switch (a.emotion) {
      case 'LIB': return (a.tokens <= 3 && a.maxBang >= 2) ? '!!' : '!';
      case 'SUGGEST_Q': case 'HUM': return '~';
      case 'HUNGRY': case 'FLUSTER': return '…';
      case 'DOUBT': case 'CONFUSED': case 'WHY': return '?';
      case 'ANNOY': case 'REJECT': case 'STRESS': case 'SAD': case 'WORRY': return '…';
      case 'FATIGUE': return (a.leadSigh || a.intensity >= 1) ? '……' : '…';
      case 'QUESTION': return '?';
      case 'WISH': return '…';
      case 'REQUEST': case 'REPORT': return '~';
      default: return '!';
    }
  }

  function sound(a) {
    var i = a.intensity, hasFood = a.nouns.some(function (n) { return n.kind === 'food'; });
    switch (a.emotion) {
      case 'LAUGH': return '이야하하하하앗!!';
      case 'HUNGRY': return '쥬르리..';
      case 'EATING': return i >= 1 ? '우아! 야하야하!' : '우아';
      case 'WHY': return '하아? 하아?';
      case 'HUH': return '하?';
      case 'DOUBT': return '후웅?';
      case 'CONFUSED': return '후우~…웅?';
      case 'FLUSTER': return '우이…';
      case 'OK': return '푸루!';
      case 'LOOK': return '이~';
      case 'SCREAM': return /(놀랐|놀래)/.test(a.raw || '') ? '호아?!' : '우깃!';
      case 'YAHOO': return '야하~야핫!';
      case 'LETSGO': return '우라우라!';
      case 'GOODMOOD': return '우라라라라!!';
      case 'HUM': return '루루루루루';
      case 'LIB': return '이야하!!';
      case 'JOY': return i >= 2 ? '이야하!!' : i === 1 ? '야하야하!' : '야하!';
      case 'SATISFY': return i >= 2 ? '이야하!! 야하야하!!' : i === 1 ? '우아! 야하야하!' : '우아';
      case 'SURPRISE': return i >= 1 ? '푸르르르!' : '푸르야!';
      case 'SUGGEST_Q': return (hasFood ? '푸르야! ' : '') + '우라?!';
      case 'SUGGEST_CMD': return (a.urgent || i >= 2) ? '우라우라!' : '우라!!';
      case 'POSITIVE': return i >= 2 ? '우라우라!' : '우라!';
      case 'ANNOY': return i >= 1 ? '하아아?!' : '하아?!';
      case 'REJECT': return i >= 2 ? '하아아?!' : '하아?!';
      case 'STRESS': return i >= 2 ? '하아아?! 후우웅……' : '하아?! 후웅…';
      case 'FATIGUE': return (a.leadSigh || i >= 1 || a.scores.FATIGUE >= 6) ? '후우웅……' : '후웅~';
      case 'SAD': return '후우웅……';
      case 'WORRY': return i >= 1 ? '후우웅……' : '후웅~';
      case 'QUESTION': return '하아?';
      case 'WISH': return a.nouns.some(function (n) { return n.kind === 'food'; }) ? '쥬르리..' : '푸르르르!';
      case 'REQUEST': return '우라?!';
      case 'PLAN': return i >= 1 ? '우라우라!' : '우라!';
      case 'REALIZE': return '후운~';
      case 'REPORT': return '후웅~';
      default: return '우라!';
    }
  }

  /* 다양화: 설정서의 표현만 조합·반복·문장부호 변화 (새 단어 없음) */
  function variants(a) {
    var i = a.intensity, hasFood = a.nouns.some(function (n) { return n.kind === 'food'; });
    switch (a.emotion) {
      case 'LAUGH': return i >= 2
        ? ['이야하하하하앗!!', '이야하하하하앗!! 이야하하하하앗!!', '푸르르르! 이야하하하하앗!!', '이야하하하하앗!! 이야하!!']
        : ['이야하하하하앗!!', '야하야하! 이야하하하하앗!!', '이야하하하하앗!! 이야하!!', '푸르야! 이야하하하하앗!!'];
      case 'HUNGRY': return ['쥬르리..', '쥬르리.. 쥬르리..', '후웅~ 쥬르리..', '쥬르리.. 푸르야!'];
      case 'WHY': return ['하아? 하아?', '하아?하아?', '하아? 하아? 하아?'];
      case 'HUH': return ['하?', '하? 하아?', '하?!'];
      case 'DOUBT': return ['후웅?', '후웅? 후웅~', '후운~?'];
      case 'CONFUSED': return ['후우~…웅?', '후우~…웅? 하?', '후웅? 후우~…웅?'];
      case 'FLUSTER': return ['우이…', '우이… 우이…', '우이… 후우~…웅?'];
      case 'OK': return ['푸루!', '푸루! 우라!', '푸루~'];
      case 'LOOK': return ['이~', '이~ 이~', '이~ 푸르야!'];
      case 'SCREAM': return ['우깃!', '우깃!! 우깃!', '호아?! 우깃!', '호아?!'];
      case 'YAHOO': return ['야하~야핫!', '야하~야핫! 야하!', '야하야하! 야하~야핫!'];
      case 'LETSGO': return ['우라우라!', '우라우라! 우라!!', '우라!! 우라우라!'];
      case 'GOODMOOD': return ['우라라라라!!', '우라라라라!! 야하!', '야하~ 우라라라라!!'];
      case 'EATING': return i >= 1 ? ['우아! 야하야하!', '우아 우아! 이야하!!', '야하야하! 우아'] : ['우아', '우아… 야하!', '우아 우아', '야하! 우아'];
      case 'HUM': return ['루루루루루', '루루루루루 야하!', '야하! 루루루루루', '루루루루루~'];
      case 'LIB': return ['이야하!!', '야하야하! 이야하!!', '이야하!! 우라우라!', '우라!! 이야하!!', '이야하!! 이야하!!'];
      case 'JOY': return i >= 2 ? ['이야하!!', '야하야하! 이야하!!', '이야하!! 야하야하!', '우라라야하! 이야하!!', '야하~야핫!']
        : i === 1 ? ['야하야하!', '야하야하! 우라!', '야하! 야하야하!', '우라라야하!']
        : ['야하!', '야하~', '우라! 야하!', '야하! 야하!'];
      case 'SATISFY': return i >= 2 ? ['이야하!! 야하야하!!', '푸르르르! 이야하!!', '야하야하!! 이야하!!', '이야하!! 푸르야!']
        : i === 1 ? ['우아! 야하야하!', '야하야하! 우아', '우아 우아!', '야하야하!']
        : ['우아', '우아… 야하!', '우아! 야하~', '야하! 우아'];
      case 'SURPRISE': return i >= 1 ? ['푸르르르!', '푸르르르! 푸르야!', '푸르야!! 푸르르르!', '하아?! 푸르르르!']
        : ['푸르야!', '푸르야?!', '푸르야! 푸르야!', '하아? 푸르야!'];
      case 'SUGGEST_Q': return hasFood ? ['푸르야! 우라?!', '야하! 우라?!', '우라? 우라?!', '푸르야? 우라?!']
        : ['우라?!', '우라? 우라?!', '야하? 우라?!', '우라~?'];
      case 'SUGGEST_CMD': return (a.urgent || i >= 2) ? ['우라우라!', '우라우라! 우라!!', '우라!! 우라우라!', '우라우라! 야하!']
        : ['우라!!', '우라! 야하!', '우라! 우라!', '우라라야하!'];
      case 'POSITIVE': return i >= 2 ? ['우라우라!', '우라!! 야하!', '우라우라! 우라!!'] : ['우라!', '우라~', '우라! 야하!', '우라!!'];
      case 'ANNOY': return i >= 1 ? ['하아아?!', '하아?! 하아아?!', '하아아?! 하아아?!', '하아아?! 후웅…']
        : ['하아?!', '하아? 하아?!', '하아?! 후웅…', '하아…?!'];
      case 'REJECT': return i >= 2 ? ['하아아?!', '하아아?! 하아?!', '하아?! 하아아?!']
        : ['하아?!', '하아? 하아?!', '하아?! 후웅~', '하아…?!'];
      case 'STRESS': return i >= 2 ? ['하아아?! 후우웅……', '후우웅…… 하아아?!', '하아아?! 하아?! 후웅…']
        : ['하아?! 후웅…', '후웅… 하아?!', '하아… 후웅…', '하아?! 후우웅……'];
      case 'FATIGUE': return (a.leadSigh || i >= 1 || a.scores.FATIGUE >= 6) ? ['후우웅……', '후우웅…… 후웅…', '하아… 후우웅……', '후웅… 후우웅……']
        : ['후웅~', '후웅…', '후웅~ 후웅…', '하아… 후웅~'];
      case 'SAD': return ['후우웅……', '후웅… 후우웅……', '후우웅…… 하아…', '하아… 후우웅……'];
      case 'WORRY': return i >= 1 ? ['후우웅……', '후우웅…… 하아?', '후웅… 후웅…'] : ['후웅~', '후웅…?', '후웅~ 하아?', '후웅~ 후웅~'];
      case 'QUESTION': return ['하아?', '하아? 후웅~', '하아…?', '푸르야?'];
      case 'WISH': return a.nouns.some(function (n) { return n.kind === 'food'; }) ? ['쥬르리..', '쥬르리.. 푸르르르!', '쥬르리.. 쥬르리..'] : ['푸르르르!', '푸르야! 푸르르르!', '푸르르르~', '푸르르르! 우라!'];
      case 'REQUEST': return ['우라?!', '우라? 우라?!', '우라~?', '푸르야? 우라?!'];
      case 'PLAN': return i >= 1 ? ['우라우라!', '우라!! 우라우라!'] : ['우라!', '우라! 우라!', '우라우라!', '우라!!'];
      case 'REALIZE': return ['후운~', '후운~ 후운~', '푸르야! 후운~'];
      case 'REPORT': return ['후웅~', '후웅…', '후웅~ 후웅~'];
      default: return ['우라!', '우라~', '야하!', '우라! 우라!'];
    }
  }

  function pick(arr, avoid) {
    var c = arr.filter(function (x) { return x !== avoid; });
    if (!c.length) c = arr;
    return c[Math.floor(Math.random() * c.length)];
  }

  // opts.avoid: 직전 결과(같은 결과가 연속으로 나오지 않게) / opts.fresh: 처음 번역이면 설정서 기본형 우선
  function translate(raw, opts) {
    opts = opts || {};
    var text = (raw || '').trim();
    if (!text) return { text: pick(['하아?', '하아? 후웅~', '푸르야?'], opts.avoid), emotion: '의문', reason: '입력이 비어 있음' };
    // ① 프로젝트 지정 특수 표현 (감정 분석보다 우선)
    var sp = matchSpecial(text);
    if (sp) return { text: sp.out, emotion: sp.emotion, reason: '프로젝트 지정 특수 표현(' + sp.id + ')' };
    var a = analyze(text);
    var ex = lookupExample(text);
    if (ex && opts.fresh !== false && opts.avoid !== ex[0]) return { text: ex[0], emotion: ex[1], reason: '설정서 예시 문장' };

    var FOODY = /^(WISH|SUGGEST_Q|SUGGEST_CMD|SATISFY|EATING|HUNGRY|REQUEST|PLAN)$/;
    var pool = a.nouns.filter(function (n) { return !n.unknown || FOODY.test(a.emotion); });
    if (FOODY.test(a.emotion)) { var fd = pool.filter(function (n) { return n.kind === 'food'; }); if (fd.length) pool = fd.concat(pool.filter(function (n) { return n.kind !== 'food'; })); }
    if (/^(SATISFY|SUGGEST_Q|SUGGEST_CMD|HUNGRY|EATING)$/.test(a.emotion)) {
      var food = pool.filter(function (n) { return n.kind === 'food'; });
      if (food.length) pool = food;
    }
    // 모르는 명사(한국어 그대로)는 한 문장에 1개만
    var seenUnknown = false;
    pool = pool.filter(function (n) { if (!n.unknown) return true; if (seenUnknown) return false; seenUnknown = true; return true; });
    var limit = (a.emotion === 'LAUGH') ? 0 : (/^(NEUTRAL|QUESTION|POSITIVE|REPORT|REALIZE)$/.test(a.emotion) ? 1 : 2);
    var useNouns = pool.slice(0, limit);
    var suf = nounSuffix(a);
    var base = sound(a), vs = variants(a);
    if (vs.indexOf(base) === -1) vs.unshift(base);
    var emotionFirstDefault = (a.emotion === 'FATIGUE' && a.leadSigh) ||
      (a.emotion === 'SURPRISE' && /^(와|우와|헐|대박|오오|어머)/.test(text));

    function build(snd, emotionFirst, repeatNoun) {
      if (!useNouns.length) return snd;
      var parts = useNouns.map(function (n) { return n.usagi + suf; });
      if (repeatNoun && parts.length === 1) parts = [parts[0], parts[0]];
      var np = parts.join(' ');
      return emotionFirst ? snd + ' ' + np : np + ' ' + snd;
    }
    var candidates = [];
    if (opts.fresh !== false) candidates.push(build(base, emotionFirstDefault, false));
    else {
      vs.forEach(function (v) {
        candidates.push(build(v, emotionFirstDefault, false));
        if (useNouns.length) candidates.push(build(v, !emotionFirstDefault, false));
      });
      if (useNouns.length === 1 && /^(LIB|JOY|SATISFY|SUGGEST_CMD|ANNOY)$/.test(a.emotion)) candidates.push(build(base, false, true));
    }
    var out = pick(candidates, opts.avoid);
    if (NATIONWIDE.test(text.replace(/\s+/g, ''))) out = '쯔쯔우라우라 ' + out;   // 여기저기·전국 → 원작 기반 표현 덧붙임
    return {
      text: out, emotion: LABEL[a.emotion], intensity: a.intensity,
      reason: a.why.join(', ') || '키워드 기반 감정 판정', nouns: useNouns.map(function (n) { return n.word + '→' + n.usagi; })
    };
  }

  return { translate: translate, analyze: analyze, _examples: EXAMPLES, _key: keyOf,
    dictionaries: { original: ORIGINAL_EXPRESSIONS, creative: CREATIVE_NOUNS, special: SPECIAL_PHRASES } };
})();
if (typeof module !== 'undefined') module.exports = UsagiEngine;
