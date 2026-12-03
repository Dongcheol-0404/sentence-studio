# 문장 조립소 — 1분 트레일러

Codex가 Remotion 4.0.548과 React로 제작한 60초 소개 영상입니다.

- 완성본: `out/sentence-studio-trailer.mp4`
- 규격: 1920×1080, 30fps, 1,800프레임, H.264, 4:2:0 (실제 파일: full-range yuvj420p)
- 음성·음악 없이 한글 자막과 애니메이션으로 구성했습니다.
- 첫 8초에 고등학생·영어 교사라는 대상과 어순 연습이라는 장점을 제시합니다.

## 재현

Node.js 22 이상과 pnpm을 설치한 환경에서 이 폴더로 이동합니다.

```sh
pnpm install --frozen-lockfile
pnpm run review
pnpm run render
```

최초 실행 시 Remotion이 Chrome Headless Shell을 내려받습니다. Windows 인증서 체인을 사용하는 환경에서는 `NODE_USE_SYSTEM_CA=1`을 설정할 수 있습니다. 인증서 검증은 끄지 않습니다. `node_modules/`와 검수용 `review/`는 Git에서 제외합니다.

## 장면 구성

| 시간 | 내용 |
|---|---|
| 00–08 | 대상, 영어 어순 연습의 장점, 앱 이름 |
| 08–18 | Small actions 문장을 조립하는 코드 애니메이션 |
| 18–27 | 상·중·하 난이도와 4개 주제·20문장 |
| 27–36 | 실제 문장 성분 힌트 화면 |
| 36–45 | 실제 결과 예시와 오답 복습 |
| 45–53 | 브라우저 자동 저장과 제한 |
| 53–60 | 앱 이름, 사용 대상, 공개 주소 |

조립 예시는 연출한 애니메이션이며 실시간 클릭 녹화가 아닙니다. 결과 화면 수치는 예시 풀이 기록이고 학생 성적이나 학습 효과 자료가 아닙니다. 교사 활동 제작·공유 기능은 이번 60초 영상에서 생략했습니다.

## 화면 출처와 글꼴

원본을 덮어쓰지 않고 아래 앱 캡처를 `public/`에 복사했습니다. 화면의 필요한 부분을 코드에서 확대하여 표시합니다.

- app.jpg: screenshots/20261202-after-reload-restored.jpg
- grammar.jpg: screenshots/20261127-after-digital-grammar-desktop.jpg (힌트 영역만 표시)
- results.jpg: screenshots/20261201-after-summary-desktop.jpg (결과 영역만 표시; 당시의 초기화 안내 부분은 제외)
- Noto Sans KR: Google Fonts 공식 저장소 `ofl/notosanskr`, SIL Open Font License. `public/fonts/OFL.txt` 포함.

Remotion 공식 문서: https://www.remotion.dev/docs/renderer/render-media

이 영상은 트레일러 제출물입니다. 2~3분 과정 영상은 별도로 제작해야 합니다.


## 완성본 검증 (2026-12-02)

ffprobe 실측 60.000초·1,800프레임·1920×1080·30fps·4,592,788바이트. 전체 프레임 읽기 1,800개 및 FFmpeg rawvideo 전체 디코딩 오류 없음. 7개 대표 장면과 인코딩된 MP4의 4초·57초 장면을 시각 검수했습니다. 측정 결과는 out/verification.json에 보관합니다.

## 이후 수정 원칙

교수님 추가 안내에 따라 기존 코드에서 바꿀 장면·글자·길이만 수정합니다. 처음부터 다시 기획하거나 코드를 재생성하지 않습니다. 변경 후 `pnpm run review`로 확인하고 `pnpm run render`로 전체 MP4를 다시 렌더링합니다. 음성은 선택 사항입니다. 원본 screenshots는 덮어쓰지 않습니다.

## 과정 영상 (2026-12-03)

- 제작 코드: src/process.tsx / 렌더러: render-process.mjs
- video 폴더에서 `node render-process.mjs --review`, `node render-process.mjs` 실행.
- 출력: out/sentence-studio-process.mp4, 150초·1920×1080·30fps.
- 0–15초 소개, 15–45초 난이도, 45–75초 문장 수·디자인, 75–105초 결과·복습, 105–135초 자동 저장, 135–150초 정리.
- 4건 모두 전후 화면을 나란히 표시하고 변경 이유와 prompts.md의 실제 요청을 자막으로 제시합니다. 첫 비교는 과거 커밋 재현 자료이며 영상에도 표시합니다.
- 비교 화면은 screenshots/ 원본의 사본을 public/process/에서 사용합니다. 원본 변경 없음. 무음 자막 영상입니다.
