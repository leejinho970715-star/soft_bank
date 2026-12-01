# Soft Bank

아이원소프트뱅크 메인 웹사이트입니다. Figma 디자인을 기반으로 반응형 레이아웃, GSAP 스크롤 모션, 인터랙티브 퀵메뉴와 질문 선택형 챗봇을 구현했습니다.

파비콘과 Open Graph 공유 이미지를 포함하며, 공유 이미지는 `assets/og-image.jpg`에서 관리합니다.

## 배포

- GitHub Pages: https://leejinho970715-star.github.io/soft_bank/
- 배포 소스: `main` 브랜치의 루트 디렉터리
- `main`에 푸시하면 GitHub Pages가 자동으로 배포합니다.

## 가비아 배포

`main`에 변경이 병합되면 GitHub Actions(`.github/workflows/deploy-gabia.yml`)가 사이트를 가비아 웹호스팅에 FTP로 올립니다. 아래 설정을 등록하기 전에는 아무것도 올리지 않고 건너뜁니다.

올리는 대상은 저장소 전체가 아니라 페이지가 실제로 참조하는 파일만 모은 `gabia/` 폴더입니다(약 450개 파일, 350MB). `npm run build:gabia`로 로컬에서도 같은 폴더를 만들 수 있고, 이 폴더의 내용물을 FileZilla 등으로 직접 올려도 됩니다.

### 설정 (한 번만)

저장소 Settings > Secrets and variables > Actions 에서 등록합니다. 접속 정보는 My가비아의 호스팅 관리 화면에서 확인합니다.

| 종류 | 이름 | 값 |
| --- | --- | --- |
| Secret | `GABIA_FTP_SERVER` | FTP 호스트 주소 |
| Secret | `GABIA_FTP_USERNAME` | FTP 아이디 |
| Secret | `GABIA_FTP_PASSWORD` | FTP 비밀번호 |
| Variable | `GABIA_FTP_SERVER_DIR` | 올릴 서버 폴더. 반드시 `/`로 끝나야 합니다 |
| Variable (선택) | `GABIA_FTP_PROTOCOL` | `ftp`(기본) 또는 `ftps` |
| Variable (선택) | `GABIA_FTP_PORT` | 기본 `21` |

### 주의

- `GABIA_FTP_SERVER_DIR`이 기존 운영 사이트(Classic ASP)의 폴더와 같으면 같은 이름의 파일이 덮어써집니다. 처음에는 별도 폴더나 테스트 도메인으로 확인하세요.
- 처음 실행은 Actions 탭 > Deploy to Gabia > Run workflow 에서 "미리보기만"을 켜고 올릴 파일 목록부터 확인하는 것을 권장합니다.
- 첫 업로드는 전체 파일을 올리므로 오래 걸립니다. 이후에는 바뀐 파일만 올립니다.
- 이 워크플로가 올린 적 없는 서버 파일은 지우지 않습니다.
- 로그인, 문의 접수, 게시판 검색, 카드뉴스 신청은 정적 파일만으로는 동작하지 않습니다. `renewal/ASP-INTEGRATION.md`를 참고하세요.
- SFTP만 허용하는 상품에서는 이 워크플로를 그대로 쓸 수 없습니다.

## 검색 최적화(SEO)

운영 사이트(www.duzon119.co.kr)의 검색 요소를 새 디자인의 모든 페이지에 옮겨 두었습니다. `npm run build`의 `tools/apply-seo.mjs` 단계가 `reference/`에 수집된 운영 페이지의 값을 읽어 각 페이지 `<head>`의 `<!--seo:start-->` ~ `<!--seo:end-->` 구간을 다시 씁니다. 이 구간은 직접 고치지 말고 아래 위치에서 바꿉니다.

| 바꿀 것 | 위치 |
| --- | --- |
| 사이트 주소(canonical, 공유 미리보기, sitemap 기준) | `tools/site-map.mjs`의 `origin` |
| 옛 주소와 새 페이지의 대응 | `tools/site-map.mjs` |
| 구글 애널리틱스·태그 매니저 ID | `assets/analytics.js` (운영 도메인에서만 동작) |
| 페이지별 제목·설명·키워드·구조화 데이터 | `reference/home.html`, `reference/pages/`의 수집본 |
| 앱 이름·아이콘 | `site.webmanifest` |

`robots.txt`와 `sitemap.xml`도 같은 단계에서 만들어집니다. 회원 페이지와 미리보기 목차(`subpages/index.html`)는 sitemap에서 제외합니다. 키워드는 페이지당 5개까지만 옮깁니다.

### 기존 주소 연결(301)

새 페이지 주소는 `/subpages/....html`이라 검색 결과와 즐겨찾기에 남아 있는 기존 `.asp` 주소가 끊깁니다. `tools/build-redirects.mjs`가 `redirects/`에 연결 규칙을 만들어 두지만 **자동으로 배포되지는 않습니다.** 사이트를 교체할 때 서버 종류에 맞는 것을 웹 루트에 직접 올립니다.

- 윈도우 호스팅(IIS): `redirects/iis/` 안의 `.asp` 파일을 같은 경로로 올립니다. 기존 `Index.asp`는 지워서 `index.html`이 첫 화면이 되게 합니다.
- 리눅스 호스팅(Apache): `redirects/apache/.htaccess`를 웹 루트에 올립니다.
- 전체 대응표는 `redirects/redirect-map.csv`에 있습니다.

규칙은 사이트가 도메인 최상위에 올라간다는 전제로 만들어졌고, 실제 서버에서는 아직 시험하지 못했습니다. 올린 뒤 기존 주소 몇 개를 열어 새 페이지로 넘어가는지 확인하고, 네이버 서치어드바이저와 구글 서치 콘솔에 새 `sitemap.xml`을 다시 제출하세요.

## 로컬 확인

브라우저에서 `index.html`을 열어 기본 페이지를 확인할 수 있습니다.

서브페이지 리뉴얼 미리보기는 `subpages/index.html`입니다. `npm run dev`로 로컬 서버를 실행한 뒤 `http://127.0.0.1:4173/subpages/`에서 확인합니다.

공개 메뉴와 제품 하위 탭 47개, 공개 FAQ 17개를 수집했습니다. 제품 화면과 텍스트는 원본을 보존하며 회사 소개의 상담 이미지는 3D 에셋으로 교체했습니다. 본문 대조 결과와 폼 메타데이터는 `renewal/content-audit.json`, 실제 ASP 연결 지침은 `renewal/ASP-INTEGRATION.md`에 있습니다.

360·768·1440px 화면에서 47개 페이지의 본문 경계 검사를 완료했습니다. 운영 서버의 ASP 등록·인증·DB 동작은 원본 소스 연결 후 별도 검증이 필요합니다.
