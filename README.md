# Soft Bank

아이원소프트뱅크 메인 웹사이트입니다. Figma 디자인을 기반으로 반응형 레이아웃, GSAP 스크롤 모션, 인터랙티브 퀵메뉴와 질문 선택형 챗봇을 구현했습니다.

파비콘과 Open Graph 공유 이미지를 포함하며, 공유 이미지는 `assets/og-image.jpg`에서 관리합니다.

## 배포

- GitHub Pages: https://leejinho970715-star.github.io/soft_bank/
- 배포 소스: `main` 브랜치의 루트 디렉터리
- `main`에 푸시하면 GitHub Pages가 자동으로 배포합니다.

## 가비아 배포

운영 서버에는 [renewal/ASP-DEPLOY.md](renewal/ASP-DEPLOY.md)의 방식으로 올립니다. 기존 `.asp` 주소를 그대로 덮어써서 검색에 쌓인 주소가 바뀌지 않습니다. 아래 `gabia/` 폴더와 `redirects/`는 주소를 `/subpages/....html`로 바꾸는 다른 방식이며, 두 방식을 섞어 올리면 안 됩니다.

운영 사이트는 가비아의 윈도우 서버(IIS 10)에서 Classic ASP로 돌아갑니다. 새 사이트는 화면 파일이라 문의 접수·로그인·게시판은 그 서버의 ASP가 처리합니다. 그래서 같은 서버에 올리고, 아직 옮기지 않은 페이지는 기존 주소로 연결합니다.

| 새 화면으로 올리는 것 | 기존 서버를 그대로 쓰는 것 |
| --- | --- |
| 메인, 제품, 기업소개, 구매상담, 정부지원사업 신청 | 공지·자료실 등 게시판, FAQ, 로그인·회원, 제휴문의, 세미나·영상·제안서, 약관 원문 |

오른쪽 목록은 `tools/site-map.mjs`의 `keptOnServer`에서 정합니다. 페이지를 새 디자인으로 옮긴 뒤 목록에서 빼면 링크와 연결 규칙이 함께 바뀝니다.

### 업로드 폴더

`gabia/`에 필요한 파일만 모읍니다(약 300개, 250MB). 로컬 원본 페이지의 링크는 바뀌지 않습니다.

- 시험용: `npm run build:gabia -- --test` (검색 제외, 방문 통계 끔)
- 공개용: `npm run build:gabia`

서버에 이미 있는 `robots.txt`, `sitemap.xml`은 올리지 않습니다. `site.webmanifest`는 시험용에만 들어갑니다. 폴더 내용은 FileZilla로 직접 올려도 됩니다.

### GitHub에서 올리기

`main`에 올려도 배포되지 않습니다. Actions 탭 > Deploy to Gabia > Run workflow에서 "올릴 곳"(시험/공개)을 고르고 직접 실행합니다. "미리보기만"이 기본으로 켜져 있어, 끄고 실행해야 실제로 올라갑니다.

저장소 Settings > Secrets and variables > Actions에 한 번 등록합니다. 값은 My가비아의 호스팅 관리 화면에서 확인합니다.

| 종류 | 이름 | 값 |
| --- | --- | --- |
| Secret | `GABIA_FTP_SERVER` | FTP 호스트 주소 |
| Secret | `GABIA_FTP_USERNAME` | FTP 아이디 |
| Secret | `GABIA_FTP_PASSWORD` | FTP 비밀번호 |
| Variable | `GABIA_FTP_TEST_DIR` | 시험 폴더. 예: 웹 루트 아래 `new/`. 반드시 `/`로 끝나야 합니다 |
| Variable | `GABIA_FTP_SERVER_DIR` | 공개할 웹 루트 폴더. 반드시 `/`로 끝나야 합니다 |
| Variable (선택) | `GABIA_FTP_PROTOCOL` | `ftp`(기본) 또는 `ftps`(암호화) |
| Variable (선택) | `GABIA_FTP_PORT` | 기본 `21` |

### 순서

1. 가비아에서 기존 파일과 DB를 백업합니다.
2. 시험 폴더에 올리고 구매상담, 정부지원사업 신청, 카드뉴스 신청을 한 건씩 접수합니다. 시험 폴더에서도 운영 DB에 저장되므로 확인 후 지웁니다.
3. 웹 루트에 공개용을 올립니다. 서버의 기본 문서 순서에 따라 `index.html`이 올라가는 즉시 첫 화면이 바뀔 수 있습니다.
4. 기존 `Index.asp`의 이름을 바꿔 두고, `redirects/iis/`의 파일을 같은 경로에 올립니다.
5. 문제가 있으면 `index.html`을 내리고 백업한 `.asp` 파일을 되돌립니다.

첫 업로드는 오래 걸리고, 이후에는 바뀐 파일만 올라갑니다. 이 워크플로가 올린 적 없는 서버 파일은 지우지 않습니다. SFTP만 허용하는 상품에서는 쓸 수 없습니다.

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

새 페이지 주소는 `/subpages/....html`이라 검색 결과와 즐겨찾기에 남아 있는 기존 `.asp` 주소가 끊깁니다. `tools/build-redirects.mjs`가 `redirects/`에 새 화면으로 옮긴 페이지의 연결 규칙을 만들어 두지만 **자동으로 배포되지는 않습니다.** 사이트를 교체할 때 서버 종류에 맞는 것을 웹 루트에 직접 올립니다.

- 윈도우 호스팅(IIS): `redirects/iis/` 안의 `.asp` 파일을 같은 경로로 올립니다. 기존 파일을 먼저 백업하고, `Index.asp`는 이름을 바꿔 `index.html`이 첫 화면이 되게 합니다. 게시판·로그인처럼 서버에 남는 주소의 파일은 만들지 않습니다.
- 리눅스 호스팅(Apache): `redirects/apache/.htaccess`를 웹 루트에 올립니다.
- 전체 대응표는 `redirects/redirect-map.csv`에 있습니다.

규칙은 사이트가 도메인 최상위에 올라간다는 전제로 만들어졌고, 실제 서버에서는 아직 시험하지 못했습니다. 올린 뒤 기존 주소 몇 개를 열어 새 페이지로 넘어가는지 확인하세요. 저장소의 `sitemap.xml`은 게시판까지 모두 옮긴 상태를 기준으로 만들어져 있어, 그 전에는 서버의 것을 유지합니다.

## 로컬 확인

브라우저에서 `index.html`을 열어 기본 페이지를 확인할 수 있습니다.

서브페이지 리뉴얼 미리보기는 `subpages/index.html`입니다. `npm run dev`로 로컬 서버를 실행한 뒤 `http://127.0.0.1:4173/subpages/`에서 확인합니다.

공개 메뉴와 제품 하위 탭 47개, 공개 FAQ 17개를 수집했습니다. 제품 화면과 텍스트는 원본을 보존하며 회사 소개의 상담 이미지는 3D 에셋으로 교체했습니다. 본문 대조 결과와 폼 메타데이터는 `renewal/content-audit.json`, 실제 ASP 연결 지침은 `renewal/ASP-INTEGRATION.md`에 있습니다.

360·768·1440px 화면에서 47개 페이지의 본문 경계 검사를 완료했습니다. 운영 서버의 ASP 등록·인증·DB 동작은 원본 소스 연결 후 별도 검증이 필요합니다.
