#!/usr/bin/env python3
"""
Zero-dependency Programmatic SEO generator for 銀家 EnJoy root domain (https://enjoycare.tw/),
aligned 100% with 給Gemini_銀家首頁重做需求_v1.md:
- Four services only (news, map, course, play; zero 5th-site/jobs mentions)
- Conservative evergreen counts (no fragile hardcoded exact numbers or page counts)
- Grounded phrasing (整理自衛福部公開資料, 持續更新整理, 精選公開教學影音)
- Senior-friendly typography (16px body, >=14px minimum text, >=48px touch targets, Noto Sans TC only)
- og:image -> https://enjoycare.tw/assets/og-home-v1.jpg
Generates 9 static SEO pages under seo/, 10-URL sitemap.xml, and robots.txt.
"""
from __future__ import annotations

import datetime as dt
import html
import json
import pathlib
import xml.etree.ElementTree as ET

ROOT = pathlib.Path(__file__).resolve().parent.parent
SEO_DIR = ROOT / "seo"
BASE_URL = "https://enjoycare.tw"
OG_IMAGE = f"{BASE_URL}/assets/og-home-v1.jpg"
TODAY = dt.date.today().isoformat()
VALID_CHANGEFREQ = {"always", "hourly", "daily", "weekly", "monthly", "yearly", "never"}

PAGES = [
    {
        "slug": "family-caregiver-guide.html",
        "category": "身分攻略",
        "accent": "#15803D",
        "accent_bg": "#F0FDF4",
        "title": "家屬長照新手懶人包｜1966 申請、補助與找機構一次看懂",
        "h1": "家屬長照新手懶人包：從 1966 申請到找機構",
        "desc": "第一次面對家人需要長照不知從何開始？整理 1966 申請步驟、長照補助概念、全台長照機構比較地圖與免費居家照護影音。",
        "lead": "當家中長輩突然住院、出院準備或出現失智與行動不便時，家屬常在短時間內被大量名詞淹沒。本頁依實際發生順序，帶您 3 步驟串聯銀家 EnJoy 四大免費服務。",
        "sections": [
            (
                "第一步：先撥 1966 啟動政府評估，同步掌握補助方向",
                "只要家中有 65 歲以上失能長者、55 歲以上失能原住民、50 歲以上失智症者或領有身障證明者，都可直撥 1966 長照專線申請照管專員到府評估（CMS 第 2 至 8 級）。評估前可先瀏覽長照日報整理的長照 3.0 政策與補助重點，心裡先有底。",
                [("閱讀長照 3.0 政策專題", "https://news.enjoycare.tw/seo/ltc-3-policy.html"), ("前往銀家長照日報", "https://news.enjoycare.tw/")]
            ),
            (
                "第二步：依生活圈篩選日照與住宿型機構，帶著 12 問去參觀",
                "決定白天送日照中心或評估住宿型機構時，最怕資訊零散。銀家長照地圖整理自衛福部公開資料，收錄全台 3,000+ 家長照機構與高齡住宅，可依生活圈距離、失智與管路照護標籤並排比較，並內建實地參觀 12 問清單。",
                [("開啟銀家長照地圖（30 秒快篩）", "https://map.enjoycare.tw/"), ("瀏覽各縣市長照機構索引", "https://map.enjoycare.tw/seo/")]
            ),
            (
                "第三步：居家照顧技巧免費看，減輕照顧者身心負荷",
                "在等待輔具或外籍看護銜接期間，家屬最需要正確的翻身移位、吞嚥管灌與失智溝通技巧，避免自己拉傷腰背。銀家長照課程整理 150+ 部精選公開教學影音，手機點開就能跟著示範做。",
                [("免費觀看精選公開課影音", "https://course.enjoycare.tw/?tab=videos"), ("失智症家屬照護手冊", "./dementia-family-handbook.html")]
            ),
        ],
        "faqs": [
            ("剛出院來不及跑流程，可以先找機構嗎？", "可以。建議在醫院出院準備階段就同步撥打 1966 預約評估，並先用銀家長照地圖依住家附近生活圈篩選 3 至 5 家日照或住宿機構電話詢問空床。"),
            ("使用銀家 EnJoy 的長照地圖與公開課要付費嗎？", "100% 免費、免登入即可查詢全部公開資料；若想跨手機與電腦保留收藏名單與參觀筆記，才需要透過右上角「我的銀家」免費登入銀家通行證。")
        ],
        "changefreq": "weekly",
        "priority": "0.9",
    },
    {
        "slug": "caregiver-career-guide.html",
        "category": "身分攻略",
        "accent": "#0E7490",
        "accent_bg": "#ECFEFF",
        "title": "照服員入行與進修攻略｜職訓補助、120 點換證積分與公開課",
        "h1": "照服員與長照從業人員進修攻略",
        "desc": "想投入長照服務或正在準備 6 年 120 點長照小卡續證？一次掌握全台照服員公自費職訓、特殊訓練、大專碩專班與每日產業趨勢。",
        "lead": "無論您是準備考取照顧服務員證照的新手，或是已在第一線服務、需要定期累積 120 點積分與進修專業的長照夥伴，銀家 EnJoy 幫您把分散在各縣市與學會的資訊整理成一站式工具。",
        "sections": [
            (
                "入行第一步：公費／自費照服員資格訓練與技能檢定",
                "台灣照顧服務員資格訓練可透過勞動部補助（符合特定資格可申請補助）或自費班取得結業證書，進階可報考全國技術士技能檢定。使用銀家長照課程可依縣市與公自費條件快速篩選最新開班資訊。",
                [("全台照服員資格訓練總覽", "https://course.enjoycare.tw/seo/caregiver-training.html"), ("免費與公費補助課程專區", "https://course.enjoycare.tw/seo/free-courses.html")]
            ),
            (
                "在職必備：6 年 120 點長照小卡積分與特殊訓練",
                "依據長照人員服勤規範，長照小卡每 6 年須累計滿 120 點繼續教育積分（含消防安全、緊急應變、感染管制、性別敏感度及多元族群文化敏感度等必修項目），另可進修失智症、身心障礙等特殊訓練。",
                [("長照小卡 120 點積分專區", "https://course.enjoycare.tw/seo/ltc-credits-120.html"), ("失智與特殊訓練課程", "https://course.enjoycare.tw/seo/dementia-courses.html")]
            ),
            (
                "專業升級：正規大專碩專學歷與每日產業情報",
                "想往督導、個管師、機構經營或高齡產業管理發展，可查詢全台長照與老年學大專碩專班招生資訊，並透過銀家長照日報每天 3 分鐘追蹤台日長照政策、實務案例與 AI 照護新知。",
                [("長照大專與碩專班學歷查詢", "https://course.enjoycare.tw/seo/ltc-degrees.html"), ("每日長照產業與政策追蹤", "https://news.enjoycare.tw/")]
            ),
        ],
        "faqs": [
            ("沒有醫療背景也能參加照服員訓練嗎？", "可以。年滿 16 歲以上、身體健康且具擔任照顧服務工作熱忱者即可報名照服員資格訓練，不限科系背景。"),
            ("120 點長照積分可以在線上修嗎？", "部分課程開放網路繼續教育積分，但仍有上限規定與實作必修類別；銀家長照課程已將「線上／不限」與各縣市實體班分開標示，方便彈性安排。")
        ],
        "changefreq": "weekly",
        "priority": "0.9",
    },
    {
        "slug": "active-aging-guide.html",
        "category": "身分攻略",
        "accent": "#D97706",
        "accent_bg": "#FFFBEB",
        "title": "台灣樂齡族健康老化指南｜大字益智遊戲、日照據點與終身學習",
        "h1": "樂齡族健康老化指南：動腦玩樂與終身學習",
        "desc": "專為 55+ 樂齡長輩打造的日常陪伴指南：免下載大字麻將與象棋、健康老化新知、免費高齡保健公開課與社區據點探索。",
        "lead": "退休與熟齡生活不是被動等待照顧，而是保持好奇心、社交連結與日常動腦的黃金階段。銀家 EnJoy 打造高齡友善的大字介面，讓長輩自己用手機或平板就能輕鬆玩、輕鬆學。",
        "sections": [
            (
                "每天動腦 15 分鐘：銀家樂活小鎮 5 大高齡友善益智館",
                "銀家樂活小鎮專為長輩放大字體與按鈕間距，不用去應用程式商店下載，點開網址就能直接玩台灣 16 張麻將、象棋、五子棋、消消樂與療癒水族館，支援一鍵試玩，零操作壓力。",
                [("立即進入銀家樂活小鎮", "https://play.enjoycare.tw/")]
            ),
            (
                "大字閱讀樂活健康新知與社區活動資訊",
                "銀家長照日報支援一鍵切換大字護眼模式，整理健康老化、肌力防跌、飲食營養與社區日照據點新聞，方便長輩每天配茶閱讀並轉傳給老朋友。",
                [("樂活與健康老化專題", "https://news.enjoycare.tw/seo/active-aging-lohas.html"), ("日照與社區據點報導", "https://news.enjoycare.tw/seo/community-daycare.html")]
            ),
            (
                "終身學習：免費觀看高齡保健與老年學公開課",
                "銀家長照課程整理多部精選公開教學影音，涵蓋高齡評估、防跌運動、腦力保健與輔具認識，讓熟齡族在家也能免費上好課。",
                [("高齡評估與老年學公開課", "https://course.enjoycare.tw/seo/video-geriatric-assessment.html"), ("瀏覽全部公開課主題", "https://course.enjoycare.tw/seo/")]
            ),
        ],
        "faqs": [
            ("長輩不會註冊帳號，也能玩銀家樂活小鎮嗎？", "可以！樂活小鎮提供免下載、一鍵試玩體驗，長輩直接點開網址就能開始玩，完全不用記帳號密碼。"),
            ("手機螢幕字太小看不清楚怎麼辦？", "銀家 EnJoy 四大服務皆提供高齡友善「放大字體」按鈕，登入銀家通行證後還能自動記住偏好的字體大小。")
        ],
        "changefreq": "weekly",
        "priority": "0.85",
    },
    {
        "slug": "ltc-3-overview.html",
        "category": "長照大主題",
        "accent": "#EA580C",
        "accent_bg": "#FFF7ED",
        "title": "台灣長照 3.0 懶人包｜CMS 2-8 級、四包錢補助與 1966 流程",
        "h1": "台灣長照 3.0 核心懶人包",
        "desc": "一次搞懂台灣長照 3.0 政策方向、失能等級 CMS 2-8 級評估、四包錢補助架構與 1966 申請流程，並銜接銀家地圖與日報工具。",
        "lead": "台灣邁入超高齡社會，長照政策正由長照 2.0 銜接升級至長照 3.0，核心目標包含擴大服務對象、強化醫療與長照整合、提升住宿機構品質與減輕家庭照顧壓力。",
        "sections": [
            (
                "誰可以申請？與 CMS 2～8 級評估流程",
                "申請流程相當單純：撥打「1966」長照服務專線（或洽各縣市長期照顧管理中心），由照管專員到府進行失能程度評估，依生活自理能力分為第 2 級至第 8 級，再由個管師與家屬共同擬定照顧計畫。",
                [("追蹤長照 3.0 最新政策動態", "https://news.enjoycare.tw/seo/ltc-3-policy.html"), ("台灣長照政策新聞彙整", "https://news.enjoycare.tw/seo/taiwan-policy.html")]
            ),
            (
                "長照「四包錢」補助項目一次看懂",
                "政府補助主要涵蓋四大項目：（1）照顧及專業服務（居家服務、日間照顧、復能訓練）；（2）交通接送服務（就醫與復健專車）；（3）輔具與居家無障礙環境改善；（4）喘息服務（讓主要照顧者有休息時間）。部分負擔則依低收入戶、中低收入戶與一般戶別區分。",
                [("用長照地圖找住家附近日照與機構", "https://map.enjoycare.tw/"), ("輔具與科技照護專題", "https://news.enjoycare.tw/seo/assistive-tech.html")]
            ),
            (
                "如何搭配銀家 EnJoy 工具做出好決定",
                "政策細節會隨衛福部公告調整，建議先用長照日報確認最新年度補助重點，再透過長照地圖查詢住家周邊合法立案的機構資訊，大幅縮短摸索時間。",
                [("開啟銀家長照地圖", "https://map.enjoycare.tw/"), ("開啟銀家長照日報", "https://news.enjoycare.tw/")]
            ),
        ],
        "faqs": [
            ("家中已經聘請外籍看護，還能申請長照補助嗎？", "可以。聘有外籍家庭看護工的家庭，仍可依規定申請專業服務、交通接送、輔具與居家無障礙改善，以及喘息或短照服務，詳情可撥 1966 確認最新規定。"),
            ("住宿型長照機構也有政府補助嗎？", "衛福部針對入住合法立案住宿式服務機構且符合失能等級與天數條件之住民，設有年度住宿式服務機構使用者補助方案，最新申請資訊可於銀家長照日報查詢。")
        ],
        "changefreq": "weekly",
        "priority": "0.9",
    },
    {
        "slug": "dementia-family-handbook.html",
        "category": "長照大主題",
        "accent": "#15803D",
        "accent_bg": "#F0FDF4",
        "title": "失智症家屬照護手冊｜確診第一步、失智日照篩選與免費影音",
        "h1": "失智症家屬實用照護手冊",
        "desc": "家人出現記憶力退化或確診失智症怎麼辦？整合就醫與 1966 銜接、全台失智友善日照與住宿機構地圖、失智照護公開課與最新報導。",
        "lead": "失智症是一場漫長但不需要獨自承擔的旅程。從及早確診、尋找失智友善日間照顧中心，到學習正確的溝通應對與情緒安撫技巧，本手冊為家屬串聯最實用的在地資源。",
        "sections": [
            (
                "確診前後：神經內科／精神科記憶門診與 1966 銜接",
                "若長輩出現重複提問、迷路、個性明顯改變或無法處理日常財務，建議及早預約醫院記憶門診取得正式診斷。年滿 50 歲以上經確診之失智症者即可撥打 1966 申請長照評估與失智社區服務據點資源。",
                [("失智症專題新聞與照護實務", "https://news.enjoycare.tw/seo/dementia-care.html")]
            ),
            (
                "篩選具備「失智照護」標籤的日照與住宿機構",
                "白天讓輕中度失智長輩到日照中心參與認知促進活動，不僅有助維持生活節奏，也能讓上班家屬安心工作。在銀家長照地圖中可直接勾選「失智照護」標籤，快速鎖定住家周邊合適機構。",
                [("一鍵篩選全台失智照護機構", "https://map.enjoycare.tw/?tag=__dementia"), ("瀏覽各縣市長照地圖索引", "https://map.enjoycare.tw/seo/")]
            ),
            (
                "家屬自學：失智溝通、防走失與行為症狀應對公開課",
                "面對長輩日落症候群、忘記吃飯或拒洗澡時，硬碰硬常讓雙方俱疲。銀家長照課程整理多部精選失智照護公開教學影音與專業訓練資訊，幫助家屬用更溫和有效的方式陪伴。",
                [("免費觀看失智照護公開課影音", "https://course.enjoycare.tw/seo/video-dementia-care.html"), ("失智症專業訓練課程查詢", "https://course.enjoycare.tw/seo/dementia-courses.html")]
            ),
        ],
        "faqs": [
            ("輕度失智長輩不願意去日照中心怎麼辦？", "建議先向長輩介紹為「社區俱樂部」「長青學苑」或「去幫老師忙」，初期可先安排半天試讀，並透過銀家長照地圖挑選離家近、環境溫馨明亮的社區日照機構。"),
            ("哪裡可以找到免費的失智照顧教學影片？", "銀家長照課程的「失智照護」影音專區整理了來自醫療與照護團隊的精選公開教學影片，免登入即可直接觀看。")
        ],
        "changefreq": "weekly",
        "priority": "0.85",
    },
    {
        "slug": "enjoy-pass-guide.html",
        "category": "平台指南",
        "accent": "#0B2C4D",
        "accent_bg": "#F1F5F9",
        "title": "銀家通行證使用指南｜免費免登入原則與 LINE 四站同步",
        "h1": "銀家通行證：四站單一帳號同步教學",
        "desc": "了解銀家 EnJoy 如何堅持 100% 免費免登入瀏覽公開資訊，並透過銀家通行證讓 LINE / Google 帳號在日報、地圖、課程與樂活小鎮四站無縫同步收藏。",
        "lead": "銀家 EnJoy 旗下的長照日報、長照地圖、長照課程與樂活小鎮共用同一個「銀家通行證」會員系統，設計核心是「零強迫註冊、跨裝置無痛延續」。",
        "sections": [
            (
                "原則一：所有公開資訊維持 100% 免費、免登入",
                "您不需要註冊任何帳號，就能完整查詢全台 3,000+ 家長照機構資訊、閱讀每日長照新聞、篩選全台長照課程與觀看 150+ 部公開課影音，也能一鍵試玩樂活小鎮 5 大益智遊戲。",
                [("回銀家 EnJoy 總站首頁", "https://enjoycare.tw/")]
            ),
            (
                "原則二：點右上角「我的銀家」解鎖跨四站同步",
                "當您在手機上收藏了心儀的日照中心、剪報了長照補助文章，或想追蹤 120 點換證積分進度時，只要點右上角「我的銀家」用 LINE 或 Google 登入一次，回家打開電腦或切換到其他三個子站，您的收藏、暱稱與大字偏好都會自動帶著走。",
                [("前往長照地圖體驗收藏比較", "https://map.enjoycare.tw/"), ("前往長照課程追蹤學習進度", "https://course.enjoycare.tw/")]
            ),
            (
                "原則三：手機 LINE 登入優化與隱私最小化",
                "考量台灣家庭最習慣在 LINE 裡收發連結，銀家通行證針對手機 LINE App 內開啟體驗進行優化，且僅保存您主動建立的個人收藏、大字設定與暱稱。",
                [("查看銀家常見問題與隱私說明", "./faq.html")]
            ),
        ],
        "faqs": [
            ("四個子站需要分別註冊四個帳號嗎？", "不需要！只要在日報、地圖、課程或樂活小鎮任一站點登入 LINE 或 Google，就自動成為銀家通行證會員，四站通用。"),
            ("登入後要從哪裡看我的四站收藏？", "登入後點右上角「我的銀家」，就能一次查看您在長照地圖、長照日報、長照課程與樂活小鎮的收藏與個人設定。")
        ],
        "changefreq": "monthly",
        "priority": "0.75",
    },
    {
        "slug": "about-enjoycare.html",
        "category": "品牌理念",
        "accent": "#0B2C4D",
        "accent_bg": "#F8FAFC",
        "title": "關於銀家 EnJoy｜台灣高齡友善長照資訊、地圖、課程與樂活入口",
        "h1": "關於銀家 EnJoy（enjoycare.tw）",
        "desc": "認識銀家 EnJoy 的創立初衷與四大服務：結合高齡友善設計與長照資訊整理，打造讓台灣家屬、照服員與長輩安心使用的免費入口。",
        "lead": "「讓長照資訊更好懂、查詢更方便、生活更好玩。」銀家 EnJoy 從台灣超高齡社會的真實痛點出發，將原本散落在各地的長照新聞、機構資訊、進修課程與高齡遊戲，整理成溫暖、清晰、手機也能輕鬆操作的一站式數位服務。",
        "sections": [
            (
                "為什麼建立銀家 EnJoy？",
                "家屬在長輩需要照顧的那一刻，往往同時面臨資訊分散、術語艱澀與時間緊迫三重壓力；而長輩自己則缺少專為視力與手部操作設計、無干擾的益智休閒空間。銀家 EnJoy 希望透過清楚的高齡友善介面，讓每個人都能快速找到需要的資源。",
                [("銀家長照日報", "https://news.enjoycare.tw/"), ("銀家長照地圖", "https://map.enjoycare.tw/")]
            ),
            (
                "銀家 EnJoy 四大服務一覽",
                "本站整合四個彼此互通的子站：（1）銀家長照日報（news.enjoycare.tw）— 每日掌握台灣與國際長照新聞與政策；（2）銀家長照地圖（map.enjoycare.tw）— 整理自衛福部公開資料的全台長照與高齡居住機構地圖；（3）銀家長照課程（course.enjoycare.tw）— 職訓、120 點積分與精選公開課影音；（4）銀家樂活小鎮（play.enjoycare.tw）— 專為 55+ 長輩打造的 5 大休閒益智遊戲館。",
                [("銀家長照課程", "https://course.enjoycare.tw/"), ("銀家樂活小鎮", "https://play.enjoycare.tw/")]
            ),
            (
                "資料來源透明與持續整理",
                "各子站所收錄之機構名錄、長照課程與新聞摘要，皆整理自衛福部等政府公開資料與公開網路來源，並持續更新整理與標示出處，實際床位、費用與報名細節仍以各機構或主辦單位最新公告為準。",
                [("查看常見問題與資料來源說明", "./faq.html")]
            ),
        ],
        "faqs": [
            ("銀家 EnJoy 是政府機關嗎？", "不是。銀家 EnJoy 是民間獨立發起的高齡友善長照資訊與數位服務平台，系統化整理衛福部等政府公開資料與長照研究資訊；如需申請政府長照服務，請直撥衛福部 1966 專線。"),
            ("機構業者若發現地圖資料有誤，可以申請更新嗎？", "可以。請前往銀家長照地圖點選該機構頁面中的資料更正入口提交最新資訊，經核對後即會更新。")
        ],
        "changefreq": "monthly",
        "priority": "0.8",
    },
    {
        "slug": "faq.html",
        "category": "常見問題",
        "accent": "#0B2C4D",
        "accent_bg": "#F8FAFC",
        "title": "銀家 EnJoy 常見問題 FAQ｜免費使用、資料來源與四大服務說明",
        "h1": "銀家 EnJoy 常見問題（FAQ）",
        "desc": "整理使用銀家長照地圖、長照日報、長照課程與樂活小鎮時最常遇到的問題：是否免費、資料來源、如何用 LINE 同步收藏與機構資料更正。",
        "lead": "這裡彙整了家屬、照服員、長輩與機構夥伴最常詢問的問題，幫助您快速了解銀家 EnJoy 四大服務的使用方式與資料來源原則。",
        "sections": [
            (
                "關於免費使用、帳號與高齡友善操作",
                "銀家 EnJoy 四大服務的所有公開資訊皆 100% 免費且免登入即可瀏覽。全站支援一鍵「放大字體」高齡護眼模式，手機、平板與電腦皆可順暢使用，無需下載安裝任何 App。",
                [("了解銀家通行證同步功能", "./enjoy-pass-guide.html")]
            ),
            (
                "關於資料來源與使用提醒",
                "長照地圖機構資訊整理自衛福部公開資料，長照日報與長照課程亦彙整自公開新聞與訓練單位公告並持續更新整理。實際床位、補助資格與開班異動，仍建議向機構、主辦單位或 1966 專線再次確認。",
                [("瀏覽全站攻略總索引", "./index.html")]
            ),
        ],
        "faqs": [
            ("銀家 EnJoy 四個網站都要付費嗎？", "全部 100% 免費。無論是查全台長照機構地圖、看每日長照新聞、查 120 點積分與照服員課程，或是玩樂活小鎮 5 大益智遊戲，都不需要付費。"),
            ("不用登入也可以用嗎？", "可以！免登入即可使用絕大部分核心功能。只有在需要跨手機與電腦同步個人收藏名單、學習進度或大字偏好時，才需點右上角「我的銀家」用 LINE 或 Google 免費登入銀家通行證。"),
            ("長照地圖的機構資料來源是哪裡？", "主要整理自衛福部公開長照機構名錄與公開資訊。實際床位與收費仍建議直接致電機構確認。"),
            ("如何申請政府長照補助與評估？", "銀家 EnJoy 提供資訊整理輔助，實際政府補助申請與到府失能評估請直接撥打衛福部「1966」長照服務專線。"),
            ("樂活小鎮的遊戲適合長輩自己在手機上玩嗎？", "非常適合。樂活小鎮專為 55+ 族群設計大字大按鈕介面，點開 play.enjoycare.tw 即可免下載一鍵試玩麻將、象棋、五子棋、消消樂與水族館。")
        ],
        "changefreq": "monthly",
        "priority": "0.8",
    },
]


def esc(s: str) -> str:
    return html.escape(s, quote=True)


GA_SNIPPET = """<!-- 【請保留】GA4（enjoy-casual 資源 / enjoycare-home 串流）；只在正式站送資料 -->
<script>
(function(){if(location.hostname!=='enjoycare.tw')return;
var s=document.createElement('script');s.async=true;s.src='https://www.googletagmanager.com/gtag/js?id=G-6HX7ERNL9W';document.head.appendChild(s);
window.dataLayer=window.dataLayer||[];window.gtag=function(){dataLayer.push(arguments);};gtag('js',new Date());gtag('config','G-6HX7ERNL9W');})();
</script>
"""


def base_styles() -> str:
    return """
    :root{--paper:#FAF8F5;--navy:#0B2C4D;--gold:#C99A4A;--ink:#1E293B;--muted:#475569;--border:#E6DFD2}
    *{box-sizing:border-box}
    html{font-size:16px}
    body{margin:0;background:var(--paper);color:var(--ink);font-family:'Noto Sans TC',-apple-system,BlinkMacSystemFont,'PingFang TC','Microsoft JhengHei',sans-serif;line-height:1.75;font-size:1rem}
    a{color:inherit;text-decoration:none}
    .wrap{max-width:960px;margin:0 auto;padding:0 20px}
    header{background:rgba(250,248,245,.95);border-bottom:1px solid rgba(201,154,74,.35);position:sticky;top:0;z-index:20;backdrop-filter:blur(8px)}
    .nav{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:68px;flex-wrap:wrap;padding:8px 0}
    .brand{display:flex;align-items:center;gap:10px;font-weight:900;color:var(--navy);font-size:1.15rem;min-height:48px}
    .brand img{width:40px;height:40px;border-radius:10px;border:1.5px solid rgba(201,154,74,.7);background:#fff;object-fit:contain}
    .nav-links{display:flex;gap:14px;flex-wrap:wrap;font-size:.95rem;font-weight:700;color:#334155}
    .nav-links a{min-height:48px;display:inline-flex;align-items:center}
    .nav-links a:hover{color:var(--navy)}
    .crumb{font-size:.9rem;color:var(--muted);margin:22px 0 12px}
    .crumb a{color:var(--navy);text-decoration:underline;text-underline-offset:3px}
    .hero-card{background:#fff;border:1px solid var(--border);border-top:5px solid var(--accent,#0B2C4D);border-radius:24px;padding:30px 28px;box-shadow:0 12px 30px -16px rgba(11,44,77,.12)}
    .badge{display:inline-block;padding:5px 14px;border-radius:999px;font-size:.875rem;font-weight:800;background:var(--accent-bg,#F1F5F9);color:var(--accent,#0B2C4D);margin-bottom:10px}
    h1{margin:0 0 12px;font-family:'Songti TC','Noto Serif TC',Georgia,serif;font-size:clamp(1.65rem,3.4vw,2.25rem);line-height:1.38;color:var(--navy)}
    .lead{margin:0;color:#334155;font-size:1.05rem}
    .meta-line{margin-top:14px;font-size:.875rem;color:#475569}
    .section{background:#fff;border:1px solid var(--border);border-radius:20px;padding:24px 26px;margin-top:20px}
    .section h2{margin:0 0 10px;font-family:'Songti TC','Noto Serif TC',Georgia,serif;font-size:1.35rem;color:var(--navy)}
    .section p{margin:0 0 16px;color:#334155;font-size:1rem}
    .cta-row{display:flex;flex-wrap:wrap;gap:10px}
    .btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:48px;padding:10px 20px;border-radius:12px;font-size:.95rem;font-weight:700;background:var(--accent,#0B2C4D);color:#fff}
    .btn:hover{opacity:.92}
    .btn-ghost{background:var(--accent-bg,#F1F5F9);color:var(--accent,#0B2C4D);border:1px solid rgba(11,44,77,.15)}
    .faq-item{border-top:1px solid #EFEAE0;padding:14px 0}
    .faq-item:first-of-type{border-top:none;padding-top:4px}
    .faq-q{font-weight:800;color:var(--navy);margin-bottom:6px;font-size:1.05rem}
    .faq-a{color:#334155;margin:0;font-size:1rem}
    .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:16px;margin-top:18px}
    .card{background:#fff;border:1px solid var(--border);border-radius:18px;padding:20px;display:flex;flex-direction:column;justify-content:space-between;gap:12px;transition:transform .2s ease,box-shadow .2s ease}
    .card:hover{transform:translateY(-3px);box-shadow:0 14px 28px -14px rgba(11,44,77,.14)}
    .card h3{margin:0 0 6px;font-family:'Songti TC','Noto Serif TC',Georgia,serif;font-size:1.15rem;color:var(--navy)}
    .card p{margin:0;font-size:.95rem;color:#334155}
    footer{margin-top:48px;padding:28px 0 36px;border-top:1px solid rgba(201,154,74,.35);background:#F4EFE6;font-size:.9rem;color:#334155}
    .foot-links{display:flex;flex-wrap:wrap;gap:16px;margin-bottom:10px;font-weight:700;color:var(--navy)}
    .foot-links a{min-height:48px;display:inline-flex;align-items:center}
    @media (max-width:640px){.hero-card,.section{padding:22px 18px}}
    """


def render_header() -> str:
    return """
  <header>
    <div class="wrap nav">
      <a class="brand" href="https://enjoycare.tw/">
        <img src="/assets/icon-192.png" alt="銀家 EnJoy 標誌" width="40" height="40" />
        <span>銀家 EnJoy</span>
      </a>
      <nav class="nav-links" aria-label="銀家四大服務導覽">
        <a href="https://enjoycare.tw/">總站首頁</a>
        <a href="https://news.enjoycare.tw/">長照日報</a>
        <a href="https://map.enjoycare.tw/">長照地圖</a>
        <a href="https://course.enjoycare.tw/">長照課程</a>
        <a href="https://play.enjoycare.tw/">樂活小鎮</a>
      </nav>
    </div>
  </header>
"""


def render_footer() -> str:
    return f"""
  <footer>
    <div class="wrap">
      <div class="foot-links">
        <a href="https://enjoycare.tw/">銀家首頁</a>
        <a href="https://enjoycare.tw/seo/">全站攻略索引</a>
        <a href="https://news.enjoycare.tw/seo/">長照日報專題</a>
        <a href="https://map.enjoycare.tw/seo/">長照地圖索引</a>
        <a href="https://course.enjoycare.tw/seo/">長照課程索引</a>
        <a href="https://play.enjoycare.tw/">銀家樂活小鎮</a>
      </div>
      <div>© 2026 銀家 EnJoy · enjoycare.tw ｜ 政府長照服務申請請直撥 <a href="tel:1966" style="text-decoration:underline;font-weight:700">1966 專線</a> ｜ 更新日期：<time datetime="{TODAY}">{TODAY}</time></div>
    </div>
  </footer>
"""


def build_detail_page(p: dict) -> str:
    url = f"{BASE_URL}/seo/{p['slug']}"
    ld_graph = [
        {
            "@type": "BreadcrumbList",
            "itemListElement": [
                {"@type": "ListItem", "position": 1, "name": "銀家 EnJoy", "item": f"{BASE_URL}/"},
                {"@type": "ListItem", "position": 2, "name": "長照攻略總索引", "item": f"{BASE_URL}/seo/"},
                {"@type": "ListItem", "position": 3, "name": p["h1"], "item": url},
            ],
        },
        {
            "@type": "Article",
            "headline": p["h1"],
            "description": p["desc"],
            "dateModified": TODAY,
            "inLanguage": "zh-Hant",
            "author": {"@type": "Organization", "name": "銀家 EnJoy", "url": f"{BASE_URL}/"},
            "publisher": {"@type": "Organization", "name": "銀家 EnJoy", "url": f"{BASE_URL}/"},
            "mainEntityOfPage": url,
        },
    ]
    if p.get("faqs"):
        ld_graph.append(
            {
                "@type": "FAQPage",
                "mainEntity": [
                    {
                        "@type": "Question",
                        "name": q,
                        "acceptedAnswer": {"@type": "Answer", "text": a},
                    }
                    for q, a in p["faqs"]
                ],
            }
        )
    ld_json = json.dumps({"@context": "https://schema.org", "@graph": ld_graph}, ensure_ascii=False, indent=2)

    sec_html = []
    for heading, body, links in p["sections"]:
        btns = []
        for idx, (lbl, href) in enumerate(links):
            cls = "btn" if idx == 0 else "btn btn-ghost"
            ext = ' target="_blank" rel="noopener noreferrer"' if href.startswith("https://") else ""
            btns.append(f'<a class="{cls}" href="{esc(href)}"{ext}>{esc(lbl)} →</a>')
        sec_html.append(
            f'<section class="section"><h2>{esc(heading)}</h2><p>{esc(body)}</p><div class="cta-row">{"".join(btns)}</div></section>'
        )

    faq_html = ""
    if p.get("faqs"):
        items = "".join(
            f'<div class="faq-item"><div class="faq-q">Q：{esc(q)}</div><p class="faq-a">{esc(a)}</p></div>'
            for q, a in p["faqs"]
        )
        faq_html = f'<section class="section"><h2>常見問題 FAQ</h2>{items}</section>'

    related = [x for x in PAGES if x["slug"] != p["slug"]][:3]
    rel_cards = "".join(
        f'<a class="card" href="./{esc(r["slug"])}"><div><span class="badge" style="background:{r["accent_bg"]};color:{r["accent"]}">{esc(r["category"])}</span><h3>{esc(r["h1"])}</h3><p>{esc(r["desc"])}</p></div><span style="font-weight:800;color:{r["accent"]};font-size:.95rem">閱讀完整指南 →</span></a>'
        for r in related
    )

    return f"""<!DOCTYPE html>
<html lang="zh-Hant">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>{esc(p['title'])}｜銀家 EnJoy</title>
  <meta name="description" content="{esc(p['desc'])}" />
  <meta name="robots" content="index, follow" />
  <link rel="canonical" href="{esc(url)}" />
  <meta property="og:type" content="article" />
  <meta property="og:site_name" content="銀家 EnJoy" />
  <meta property="og:title" content="{esc(p['title'])}｜銀家 EnJoy" />
  <meta property="og:description" content="{esc(p['desc'])}" />
  <meta property="og:url" content="{esc(url)}" />
  <meta property="og:image" content="{OG_IMAGE}" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:image" content="{OG_IMAGE}" />
  <link rel="icon" type="image/png" sizes="48x48" href="/assets/favicon-48.png" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans+TC:wght@400;700;900&display=swap" />
  <script type="application/ld+json">
{ld_json}
  </script>
  <style>{base_styles()}</style>
{GA_SNIPPET}</head>
<body style="--accent:{p['accent']};--accent-bg:{p['accent_bg']}">
{render_header()}
  <main class="wrap">
    <nav class="crumb" aria-label="麵包屑導覽">
      <a href="https://enjoycare.tw/">銀家 EnJoy</a> › <a href="./index.html">長照攻略總索引</a> › <span>{esc(p['h1'])}</span>
    </nav>
    <article class="hero-card">
      <span class="badge">{esc(p['category'])}</span>
      <h1>{esc(p['h1'])}</h1>
      <p class="lead">{esc(p['lead'])}</p>
      <div class="meta-line">銀家 EnJoy 整理・更新日期：<time datetime="{TODAY}">{TODAY}</time>・100% 免費免登入</div>
    </article>
    {"".join(sec_html)}
    {faq_html}
    <section class="section">
      <h2>延伸閱讀與全站攻略</h2>
      <div class="grid">{rel_cards}</div>
    </section>
  </main>
{render_footer()}
</body>
</html>
"""


def build_index_page() -> str:
    url = f"{BASE_URL}/seo/"
    ld_json = json.dumps(
        {
            "@context": "https://schema.org",
            "@graph": [
                {
                    "@type": "CollectionPage",
                    "name": "銀家 EnJoy 全站長照攻略與四大服務總索引",
                    "description": "一站彙整台灣長照 3.0 懶人包、家屬找機構攻略、照服員 120 點積分指南、樂齡族健康老化與銀家四大服務索引。",
                    "url": url,
                    "dateModified": TODAY,
                    "inLanguage": "zh-Hant",
                },
                {
                    "@type": "BreadcrumbList",
                    "itemListElement": [
                        {"@type": "ListItem", "position": 1, "name": "銀家 EnJoy", "item": f"{BASE_URL}/"},
                        {"@type": "ListItem", "position": 2, "name": "長照攻略總索引", "item": url},
                    ],
                },
            ],
        },
        ensure_ascii=False,
        indent=2,
    )

    guide_cards = "".join(
        f'<a class="card" href="./{esc(p["slug"])}"><div><span class="badge" style="background:{p["accent_bg"]};color:{p["accent"]}">{esc(p["category"])}</span><h3>{esc(p["h1"])}</h3><p>{esc(p["desc"])}</p></div><span style="font-weight:800;color:{p["accent"]};font-size:.95rem">閱讀完整指南 →</span></a>'
        for p in PAGES
    )

    return f"""<!DOCTYPE html>
<html lang="zh-Hant">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>台灣長照攻略與四大服務總索引｜銀家 EnJoy</title>
  <meta name="description" content="銀家 EnJoy 全站攻略總索引：家屬長照新手懶人包、照服員進修與 120 點積分、長照 3.0 補助、失智照護手冊，並直達長照日報、地圖、課程與樂活小鎮。" />
  <meta name="robots" content="index, follow" />
  <link rel="canonical" href="{url}" />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="銀家 EnJoy" />
  <meta property="og:title" content="台灣長照攻略與四大服務總索引｜銀家 EnJoy" />
  <meta property="og:description" content="一站直達家屬找機構攻略、照服員進修指南、長照 3.0 懶人包與銀家四大服務。" />
  <meta property="og:url" content="{url}" />
  <meta property="og:image" content="{OG_IMAGE}" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:image" content="{OG_IMAGE}" />
  <link rel="icon" type="image/png" sizes="48x48" href="/assets/favicon-48.png" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans+TC:wght@400;700;900&display=swap" />
  <script type="application/ld+json">
{ld_json}
  </script>
  <style>{base_styles()}</style>
{GA_SNIPPET}</head>
<body style="--accent:#0B2C4D;--accent-bg:#F1F5F9">
{render_header()}
  <main class="wrap">
    <nav class="crumb" aria-label="麵包屑導覽">
      <a href="https://enjoycare.tw/">銀家 EnJoy</a> › <span>長照攻略總索引</span>
    </nav>
    <section class="hero-card">
      <span class="badge">銀家 EnJoy 總站攻略</span>
      <h1>台灣長照攻略與四大服務總索引</h1>
      <p class="lead">依「照顧家屬、照服員／從業人員、樂齡長輩」三大情境整理的常青實用手冊，全站 100% 免費免登入，並串聯銀家長照日報、長照地圖、長照課程與樂活小鎮。</p>
      <div class="meta-line">更新日期：<time datetime="{TODAY}">{TODAY}</time>・100% 免費免登入</div>
    </section>

    <section class="section">
      <h2>母站核心攻略與平台指南</h2>
      <div class="grid">{guide_cards}</div>
    </section>

    <section class="section">
      <h2>直達銀家四大服務</h2>
      <div class="grid">
        <a class="card" href="https://news.enjoycare.tw/seo/" target="_blank" rel="noopener noreferrer">
          <div><span class="badge" style="background:#FFF7ED;color:#EA580C">長照日報</span><h3>長照政策專題與週報</h3><p>掌握台灣與國際長照新聞、政策動態與每週重點回顧。</p></div>
          <span style="font-weight:800;color:#EA580C;font-size:.95rem">前往 news.enjoycare.tw/seo/ →</span>
        </a>
        <a class="card" href="https://map.enjoycare.tw/seo/" target="_blank" rel="noopener noreferrer">
          <div><span class="badge" style="background:#F0FDF4;color:#15803D">長照地圖</span><h3>各縣市長照機構目錄</h3><p>整理自衛福部公開資料，依縣市與類型快速查詢全台長照與高齡居住機構。</p></div>
          <span style="font-weight:800;color:#15803D;font-size:.95rem">前往 map.enjoycare.tw/seo/ →</span>
        </a>
        <a class="card" href="https://course.enjoycare.tw/seo/" target="_blank" rel="noopener noreferrer">
          <div><span class="badge" style="background:#ECFEFF;color:#0E7490">長照課程</span><h3>全台職訓與公開課索引</h3><p>一次查詢照服員職訓、120 點積分、大專碩專班與精選公開教學影音。</p></div>
          <span style="font-weight:800;color:#0E7490;font-size:.95rem">前往 course.enjoycare.tw/seo/ →</span>
        </a>
        <a class="card" href="https://play.enjoycare.tw/" target="_blank" rel="noopener noreferrer">
          <div><span class="badge" style="background:#FFFBEB;color:#B45309">樂活小鎮</span><h3>高齡友善休閒遊戲館</h3><p>專為 55+ 長輩設計的大字麻將、象棋、五子棋、消消樂與療癒水族館。</p></div>
          <span style="font-weight:800;color:#B45309;font-size:.95rem">前往 play.enjoycare.tw →</span>
        </a>
      </div>
    </section>
  </main>
{render_footer()}
</body>
</html>
"""


def write_sitemap() -> int:
    urls = [
        (f"{BASE_URL}/", "weekly", "1.0"),
        (f"{BASE_URL}/seo/", "weekly", "0.9"),
    ]
    for p in PAGES:
        assert p["changefreq"] in VALID_CHANGEFREQ, f"Invalid changefreq: {p['changefreq']}"
        urls.append((f"{BASE_URL}/seo/{p['slug']}", p["changefreq"], p["priority"]))

    urls.append((f"{BASE_URL}/privacy.html", "monthly", "0.3"))

    lines = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ]
    for loc, freq, prio in urls:
        assert freq in VALID_CHANGEFREQ
        lines.extend([
            "  <url>",
            f"    <loc>{loc}</loc>",
            f"    <lastmod>{TODAY}</lastmod>",
            f"    <changefreq>{freq}</changefreq>",
            f"    <priority>{prio}</priority>",
            "  </url>",
        ])
    lines.append("</urlset>")
    xml_text = "\n".join(lines) + "\n"
    ET.fromstring(xml_text)
    (ROOT / "sitemap.xml").write_text(xml_text, encoding="utf-8")
    return len(urls)


def write_robots() -> None:
    (ROOT / "robots.txt").write_text(
        f"User-agent: *\nAllow: /\n\nSitemap: {BASE_URL}/sitemap.xml\n",
        encoding="utf-8",
    )


def main() -> None:
    SEO_DIR.mkdir(parents=True, exist_ok=True)
    (SEO_DIR / "index.html").write_text(build_index_page(), encoding="utf-8")
    for p in PAGES:
        (SEO_DIR / p["slug"]).write_text(build_detail_page(p), encoding="utf-8")
    count = write_sitemap()
    write_robots()
    print(f"Generated {len(PAGES) + 1} v1-aligned SEO pages under seo/, sitemap.xml ({count} URLs), and robots.txt.")


if __name__ == "__main__":
    main()
