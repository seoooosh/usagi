# 우라! 우사기어 번역기

한국어 문장을 입력하면 **문장 전체의 감정과 의도**를 분석해 우사기어로 바꿔 주는 모바일 웹 번역기입니다.
결과는 다마고치 LCD 화면에 도트 글씨로 한 글자씩 출력됩니다.

- 순수 HTML / CSS / JavaScript — 빌드 도구나 라이브러리 없음
- 모바일 우선 (디자인 기준 402 × 874, 화면 너비에 맞춰 비율 그대로 확대·축소)
- iPhone Safari · 모바일 Chrome 대응

## 실행하기

브라우저 보안 정책 때문에 `index.html`을 더블클릭(file://)으로 열면 이스터 에그 스프라이트 처리가 일부 제한됩니다.
간단한 로컬 서버로 여세요.

```bash
cd usagi-translator
python3 -m http.server 8000
# → http://localhost:8000
```

## GitHub Pages로 배포

1. GitHub에서 새 저장소를 만들고 이 폴더의 파일을 모두 올립니다.
   ```bash
   git init
   git add .
   git commit -m "우사기어 번역기 첫 커밋"
   git branch -M main
   git remote add origin https://github.com/<내 아이디>/usagi-translator.git
   git push -u origin main
   ```
2. 저장소 **Settings → Pages → Build and deployment**에서 Source를 `Deploy from a branch`, Branch를 `main` / `/ (root)`로 저장합니다.
3. 1~2분 뒤 `https://<내 아이디>.github.io/usagi-translator/` 에서 열립니다.

## 폴더 구조

```
usagi-translator/
├─ index.html            화면 구조
├─ css/style.css         스타일 (402×874 기준 좌표)
├─ js/engine.js          번역 엔진 + 사전 A·B·C
├─ js/eggs.js            다마고치 파란 버튼 이스터 에그 3종 (LCD 픽셀 애니메이션)
├─ js/app.js             입력·버튼·예시 칩·LCD 도트 글씨 렌더링·타이핑 애니메이션
├─ assets/
│  ├─ tamagotchi.webp    다마고치 이미지 (투명 배경, 3배 해상도)
│  └─ sprites/           이스터 에그 스프라이트 시트 (LCD 팔레트로 변환됨)
├─ fonts/                글꼴 서브셋 (라이선스: fonts/LICENSES.md)
└─ tests/engine.test.js  번역 엔진 테스트 (node)
```

## 번역 엔진 (`js/engine.js`)

처리 순서: 전처리 → 특수 표현 확인 → 감정 분석 → 강도 판단 → 핵심 명사 추출 → 우사기어 조합 → 출력

| 사전 | 변수 | 내용 |
|---|---|---|
| A. 원작 등장 표현 기반 | `ORIGINAL_EXPRESSIONS` | 우라!, 야하!, 푸르야! … / 팬 정리 이미지 참고 표현(`source: 'fan-reference'`) 포함. 의미는 번역기용 해석이며 공식 번역이 아님 |
| B. 프로젝트 창작 명사 | `CREATIVE_NOUNS` | 마라탕→마라루, 집→우루 … (원작 공식 단어 아님) |
| C. 프로젝트 지정 특수 표현 | `SPECIAL_PHRASES` | 생일 축하해 → 우라우나~ 야하! 등. 감정 분석보다 우선 |

- 사전에 없는 단어는 새 우사기어를 만들지 않고, **어미(문장 끝)**로 의도를 판단합니다 (`endingIntent`).
- 사전에 없는 음식은 생김새(~탕, ~찌개, ~빵 …)로 알아보고, 문장의 핵심일 때만 한국어 그대로 씁니다 (예: `돈가스… 쥬르리..`).
- 같은 문장을 다시 번역하면 같은 감정 안에서 표현이 조금씩 바뀝니다.

### 단어 추가하기
- 창작 명사: `CREATIVE_NOUNS`에 `{ ko: '초밥', usagi: '후라', kind: 'food' }` 형식으로 추가
- 특수 표현: `SPECIAL_PHRASES`에 `{ id, test: /정규식/, out: '결과', emotion: '라벨' }` 추가

### 테스트
```bash
node tests/engine.test.js
```
설정서 예시 11문장이 규칙만으로 그대로 번역되는지 확인합니다 (`OK` 11줄).

## 이스터 에그

다마고치 하단 파란 버튼 (각 4초, 10fps)

1. 왼쪽 — 푸딩 위에서 빙글빙글
2. 가운데 — 요술봉 휘두르기
3. 오른쪽 — 트리 빙글빙글 & 대시

재생 중 다른 버튼은 무시되고, 번역하기·초기화를 누르면 즉시 멈춥니다. 끝나면 이전 번역 결과가 복구됩니다.

## 라이선스 · 출처

- 글꼴: `fonts/LICENSES.md` 참고 (Noto Sans KR, GNU Unifont — 모두 SIL Open Font License 1.1)
- 다마고치 이미지·스프라이트·우사기어 표현 자료는 프로젝트 제작자가 제공한 자료입니다.
  공개 저장소로 올릴 때는 캐릭터 관련 이미지의 권리를 확인하세요.
