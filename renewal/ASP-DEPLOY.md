# 리뉴얼 UI를 기존 ASP 사이트(www.duzon119.co.kr)에 적용하기

`npm run build:asp`를 실행하면 `dist/asp/`에 적용 패키지가 만들어집니다. Vercel 미리보기(`npm run build`)는 그대로 두고, 같은 소스에서 ASP용으로 변환한 결과입니다.

## 운영 서버에 올리기 (FileZilla)

`npm run build:asp -- --upload --home=<기존 index.asp 경로>`를 실행하면 `dist/upload/`에 올릴 파일만 순서대로 담깁니다(약 300개, 245MB). 기존 주소를 그대로 쓰므로 주소 연결(301)이 필요 없습니다. **`redirects/iis/`의 파일은 올리지 않습니다.** 새 페이지를 덮어써서 없는 주소로 보냅니다.

번호 폴더 **안의 내용**을 서버 웹 루트에 올립니다.

| 순서 | 폴더 | 내용 | 기존 파일 |
|---|---|---|---|
| 1 | `1-common/` | CSS·JS·이미지 | 덮어쓰지 않음(모두 새 파일) |
| 2 | `2-check/` | 확인용 3개(`index_new.asp`, `product/pms_new.asp`, `purchase/inquiry_new.asp`). 검색 제외, 방문 통계 끔 | 덮어쓰지 않음 |
| 3 | `3-pages/` | 제품·기업소개·구매상담·정부지원사업 신청 18개 | 16개 덮어씀 |
| 4 | `4-main/` | 메인 `index.asp` | 1개 덮어씀 |

### 먼저 내려받아 둘 파일 17개

```
/index.asp
/purchase/inquiry.asp
/company/about.asp
/company/headquarters.asp
/company/location.asp
/product/omniesol.asp
/product/oneai.asp
/product/pms.asp
/product/amaranth10/brand.asp
/product/amaranth10/hr.asp
/product/amaranth10/lm.asp
/product/amaranth10/overview.asp
/product/nonprofit/intro.asp
/product/wehago/cooperation.asp
/product/wehago/extraservice.asp
/product/wehago/linkedservice.asp
/product/wehago/smart_A10.asp
```

`/product/ifrs18.asp`와 `/government/apply.asp`는 새로 생기는 파일입니다. 서버에 `assets`, `renewal` 폴더나 `styles.css`, `app.js`, `intro.js`가 이미 있으면 올리지 말고 먼저 확인합니다(2026-12-30에는 없었음).

### 순서

1. 위 17개를 폴더 구조 그대로 내려받습니다.
2. `1-common/`을 올리고 `/assets/logo.png`를 엽니다. 500 오류가 나면 `assets/web.config`와 `renewal/web.config`를 서버에서 지웁니다.
3. `2-check/`를 올리고 `/index_new.asp`, `/product/pms_new.asp`, `/purchase/inquiry_new.asp`를 봅니다. 구매상담은 한 건 접수해 봅니다. 운영 DB에 저장되므로 확인 후 지웁니다.
4. `3-pages/`를 올리고 페이지를 하나씩 엽니다. 정부지원사업 신청도 한 건 접수해 봅니다.
5. `4-main/`을 올립니다(아래 "메인" 참고).
6. 서버에서 확인용 `_new.asp` 3개를 지웁니다.
7. 서버의 `sitemap.xml`에 `/product/ifrs18.asp`와 `/government/apply.asp`를 추가합니다.

되돌리기: 1에서 내려받은 파일을 같은 경로에 다시 올립니다.

### 메인

`--home`으로 준 기존 `index.asp`의 서버 코드를 그대로 쓰고, 화면만 새 디자인으로 바꿉니다. 공지사항 최신 5개와 관리자 페이지에 등록한 팝업이 나옵니다. 팝업은 IFRS 18 안내창을 닫은 뒤에 열립니다. `--home` 없이 만들면 공지가 2026-08-24 글에서 멈추고 팝업이 나오지 않습니다.

서버의 `index.asp`가 저장해 둔 원본보다 새것일 수 있습니다. 1에서 내려받은 파일로 한 번 더 만든 뒤 `2-check/index_new.asp`부터 확인합니다. 기존 서버 코드는 공개 저장소인 여기에 올리지 않습니다(`dist/`는 깃에서 제외).

메인의 제품별 영상 목록, 상단 영상, 고객사 로고는 고정 화면이라 관리자 페이지에서 바꿔도 반영되지 않습니다.

### 그대로 두는 것

`robots.txt`, `sitemap.xml`, `llms.txt`, `site.webmanifest`, 게시판·FAQ·회원·제휴문의·세미나 페이지, 그리고 새 화면이 없는 제품 페이지(`/product/amaranth10.asp`, `/product/amaranth10/`의 `er`, `onechamber`, `oneffice`, `ifrs18`, `ifrs18_detail`)는 건드리지 않습니다.

## 패키지 구성

| 폴더 | 내용 | 적용 방법 |
|---|---|---|
| `site/` | 정적 페이지 18개(제품·기업소개·구매상담·정부지원사업 신청, `.asp` 주소로 저장), 공통 CSS·JS, 실제로 쓰는 이미지·문서만 | 서버 루트에 그대로 업로드 |
| `templates/` | 서버가 내용을 만드는 페이지(게시판·제품별 문의·로그인·회원·FAQ·메인)의 새 디자인 HTML | 업로드하지 않고, 기존 ASP 코드에 입혀서 사용 |
| `report.json` | 변환 결과(페이지 목록, 복원한 폼 동작, 이름을 바꾼 파일) | 참고용 |

## 변환 내용

- **링크:** 모든 내부 링크를 기존 주소(`/product/amaranth10/brand.asp`, `/customer/notice.asp?mode=view&idx=5502` …)로 바꿨습니다. 새 페이지 IFRS 18은 `/product/ifrs18.asp`입니다.
- **파일 경로:** 이미지·CSS·JS를 사이트 루트 기준(`/assets/…`, `/renewal/…`, `/styles.css`, `/app.js`)으로 바꿨습니다. 기존 서버에 같은 이름의 폴더·파일이 없음을 확인했습니다.
- **SEO:** canonical, og:url, twitter:url, JSON-LD 주소를 `.asp` 주소로 바꿨습니다.
- **통계:** 기존 페이지와 같은 Google 태그(G-SLFWLP9QKE)와 Tag Manager(GTM-WKPK45TW)를 모든 페이지에 넣었습니다.
- **미리보기 장치 제거:** 폼 제출을 막던 미리보기 표시(`data-preview`, `data-preview-form`)와 안내창을 뺐습니다.
- **폼 동작 복원(templates):** 원본의 `onsubmit`, 폼 `id`·`name`·`target`, 약관 동의·우편번호 링크, 폼 검증 스크립트(구매상담 필수항목 검사 등)를 되살리고, 원본처럼 `/common/js/jquery.lastest.js`, `/_lib/functions.js`, `/_lib/boardcontrol.js`를 불러옵니다. 옛 디자인 전용 스크립트(AOS, ripple, multiTab, 메뉴)는 넣지 않았습니다.
- **IIS:** 확장자 없는 이미지 2개에 `.png`를 붙였습니다. `assets/`, `renewal/` 안에만 `web.config`(webp·json·woff2·svg·mp4·hwp MIME)를 두었습니다. 루트 `web.config`는 건드리지 않습니다.
- **용량:** 저장소의 assets 2.0GB 중 페이지가 쓰는 파일(약 450MB)만 담았습니다.

## 적용 순서

1. **테스트 서버나 백업 먼저:** 운영 서버에 올리기 전에 기존 파일을 백업합니다. `site/`의 `.asp` 18개 중 16개는 같은 이름의 기존 파일을 덮어씁니다.
2. **`site/` 업로드:** 서버 루트에 폴더 구조 그대로 올립니다.
3. **templates 적용:** 각 ASP 파일에서 기존 공통 include(헤더·푸터)와 옛 CSS·JS(publisher.js, menu.js, fullpage.js, slick, AOS 등)를 빼고, 템플릿의 `<head>`·헤더·푸터·스크립트로 바꿉니다. 본문의 게시판 반복 출력, 폼, 페이지 이동은 기존 ASP 코드를 그대로 두고 템플릿의 클래스 구조만 맞춥니다(게시판·폼 클래스명은 원본과 같습니다).
4. **메인(`index.asp`):** 기존 팝업·DB 연동이 있으면 유지하고, 새 디자인 HTML을 입힙니다. 메인 "고객센터 자료" 영역은 `assets/news-data.js`(수집 시점 데이터)를 쓰므로, 최신 글이 보이게 하려면 이 파일을 ASP에서 만들어 주거나 목록을 ASP로 출력합니다.
5. **확인:** 구매상담 등록, 로그인, 아이디/비밀번호 찾기, 게시판 검색·페이지 이동, 첨부파일 내려받기, FAQ 검색을 실제로 해 봅니다.

## 서버에서만 확인할 수 있는 부분

- 회원가입(`member/join.asp`) 화면은 디자인 시안이라 실제 가입 처리 ASP와 연결이 필요합니다.
- FAQ는 기존 `/customer/faq_data.asp`를 그대로 불러옵니다.
- 오시는 길의 카카오맵은 https 사이트에서 정상 동작합니다(미리보기 사이트에서 확인).
