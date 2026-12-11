const E=require('../js/engine.js');
const ex={'하... 집 가고 싶다..':'후우웅…… 우루……','드디어 집 간다!!':'우루!! 이야하!!','집 가기 싫어':'우루… 하아?!','ㅋㅋㅋㅋ 아 개웃겨':'이야하하하하앗!!','개웃겨ㅋㅋㅋ':'이야하하하하앗!!','오늘 마라탕 먹으러 갈까?':'마라루~ 푸르야! 우라?!','교수님 진짜 짜증 나':'교루… 하아아?!','시험 끝나서 너무 행복해!!':'히야! 이야하!!','와 이거 개맛있다':'이야하!! 야하야하!!','과제 너무 많아':'과루… 하아?! 후웅…','오늘 치킨 먹자!':'히루! 우라!!'};
// rules-only check: bypass overrides
const saved=Object.assign({},E._examples); for(const k in E._examples) delete E._examples[k];
let bad=0;
for(const [k,v] of Object.entries(ex)){const r=E.translate(k); const ok=r.text===v; if(!ok)bad++; console.log(ok?'OK ':'XX ',k,'=>',r.text,'|',r.emotion, ok?'':'(want '+v+')');}
Object.assign(E._examples,saved);
for(const [k,v] of Object.entries(ex)){ if(E.translate(k).text!==v){console.log('OVERRIDE FAIL',k);bad++;} }
console.log('---');
['하... 집 가고 싶다…','드디어 집 간다 !!','ㅋㅋㅋ개웃겨','집중이 안 돼..','시험 망했어 ㅠㅠ','친구랑 학교 앞에서 떡볶이 먹었는데 너무 맛있었어!','ㅅㅂ 버스 놓쳤어','씨X 개맛있다','개짜증나','웃기지 마','오늘 날씨 좋다','좋아!','빨리 피자 먹자!!','기분이 안 좋아','라면 먹을래?','내가 너라면 안 해','헐 대박','수업 언제 끝나?','피곤해..','과제 뭐부터 하지... 고민이다','이거 맛없어','침대에서 안 나갈래','친구가 여행 간대','너 뭐 해?','안녕','ㅎㅎ 고마워','커피 마시자','아 진짜 졸려','오늘도 수고했어','강아지 개가 너무 귀여워'].forEach(s=>{const r=E.translate(s);console.log(s,'=>',r.text,'|',r.emotion,'|',r.reason)});
process.exit(bad?1:0)
