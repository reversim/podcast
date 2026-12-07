# Predictions: review for Ran

Claude proposes a status and the evidence. A status goes on the site only after you approve it.
Approve with: `python3 scripts/wiki-predictions.py approve EPISODE_ID N [STATUS]` (STATUS: came_true, partly, no, too_early).

## 2014-01-202-carburetor-11 (episode 202, recorded 2013)

1. [4:08] נתי שלום: ב-2014 הפער בנתח השוק בין Amazon לבין Google ייצטמצם ולא יישאר גדול כמו היום. (about 2014) -- **approved: no**
   - evidence: לפי Synergy Research, ב-2014 המלאה החזיקה AWS ב-28% מהשוק (30% ברבעון הרביעי, שיא של חמש שנים), מול 5% בלבד ל-Google. הפער לא הצטמצם ב-2014.
   - source: https://www.srgresearch.com/articles/aws-market-share-reaches-five-year-high-despite-microsoft-growth-surge
   - source: https://virtualizationreview.com/articles/2015/02/03/aws-leads-market.aspx

2. [6:01] נתי שלום: ב-2014 כניסת ה-enterprises לענן תהיה הרבה יותר מסיבית. (about 2014) -- **PROPOSED: unknown**
   - evidence: -

3. [7:12] נתי שלום: ה-enterprises יישארו באחוז גבוה ב-private או hybrid cloud, ומרכז הכובד יישאר data center automation עם רגל קטנה ב-public cloud. (about unspecified) -- **PROPOSED: unknown**
   - evidence: -

4. [10:21] נתי שלום: OpenStack תהפוך לפלטפורמה העיקרית שעליה enterprises יבנו את ה-private cloud שלהם, במקום מספר שתיים אחרי VMware או אפילו מספר אחד. (about unspecified) -- **PROPOSED: unknown**
   - evidence: -

5. [14:29] נתי שלום: עם הגידול של OpenStack, רוב האנשים יעדיפו PaaS שהוא native ל-OpenStack, כמו Solum, על פני Cloud Foundry. (about unspecified) -- **approved: no**
   - evidence: פרויקט Solum הוכרז כלא פעיל והופסק רשמית ב-10 במאי 2024, בלי מתחזק. הוא לא תפס את מקומו של Cloud Foundry. לא בדקתי נתוני נתח שוק ישירים של Cloud Foundry.
   - source: https://lists.openstack.org/archives/list/openstack-discuss@lists.openstack.org/thread/GD37ISH3TUBH5RQ2CCRZ5YIHE5LHX6G2

6. [20:00] נתי שלום: בשנה הקרובה נראה הרבה פוקוס על כלי אוטומציה ואורקסטרציה. (about 2014) -- **PROPOSED: unknown**
   - evidence: -

7. [20:32] נתי שלום: In-memory data שמגובה ב-Flash יהפוך לבחירה פופולרית לאנליטיקת big data בזמן אמת. (about unspecified) -- **PROPOSED: unknown**
   - evidence: -

8. [30:00] נתי שלום: אנליטיקה בזמן אמת הופכת ל-mainstream, feature שכל המערכות צריכות לתמוך בו לצד batch analytics. (about unspecified) -- **PROPOSED: unknown**
   - evidence: -

9. [34:00] נתי שלום: Linux containers ישפיעו הרבה מעבר ל-PaaS, כולל שימוש כ-packaging ל-continuous deployment, ויהיו נושא חם בשנה הקרובה. (about 2014) -- **approved: came_true**
   - evidence: Docker 1.0 יצא ביוני 2014 ב-DockerCon הראשון, עם מעל 2.75 מיליון הורדות ב-15 החודשים הראשונים, ו-eWeek תיאר את 2014 כשנה שבה Docker תפס את מרכז הבמה. Red Hat תמכה ב-Docker ב-RHEL 7 ו-Amazon הכריזה על EC2 Container Service בנובמבר 2014. לא מצאתי מדידה ספציפית של שימוש ב-continuous deployment.
   - source: https://www.infoq.com/news/2014/06/docker_1.0
   - source: https://www.eweek.com/virtualization/docker-to-gain-new-ground-in-2015-after-taking-center-stage-in-2014/
   - source: https://siliconangle.com/2014/06/09/docker-leaps-into-production-with-version-1-0-15-months-of-milestones/

## 2016-01-288-carburetor-21-predictions-for-2016 (episode 288, recorded 2015)

1. [30:43] נתי שלום: עסקת Dell-EMC מסמנת את סופו של עידן, וכל אפשרות אחרת לענן ציבורי היא זמנית. (about unspecified) -- **PROPOSED: unknown**
   - evidence: -

2. [34:05] אורי להב: הקומודיטיזציה של שוק התשתית והירידה במחירי הענן יימשכו גם ב-2016. (about 2016) -- **approved: partly**
   - evidence: ב-2016 אמזון עדיין הורידה מחירים (למשל ב-S3 בנובמבר 2016, בכ-20 עד 24 אחוז), אבל אנליסטים ציינו שהיקף ותדירות הורדות המחיר ירדו לעומת שנים קודמות, בעיקר 2014.
   - source: https://fortune.com/2016/09/15/cloud-price-cuts-2/
   - source: https://fortune.com/2016/11/21/cloud-discounts-ending/

3. [35:18] נתי שלום: בתוך כחמש שנים גם תעשיות שמרניות כמו הבנקים יעברו לענן הציבורי, ואף ישנו את הרגולציה כדי לאפשר זאת. (about 2021) -- **approved: partly**
   - evidence: ב-דצמבר 2020 Capital One סגר את מרכזי הנתונים האחרונים שלו ועבר ל-AWS, אחרי תהליך של כשמונה שנים. זו דוגמה לבנק שעשה את המעבר, אבל לא כל הבנקים והעסקים עברו, ולכן ההתממשות חלקית.
   - source: https://siliconangle.com/2020/12/01/capital-one-closes-all-data-centers-to-rely-on-aws-on-demand-infrastructure-reinvent/

4. [43:40] נתי שלום: סביב Docker ייבנה stack שלם של ענן שהוא Docker-native, עם ענני קונטיינרים קלים יותר ששינוי בעלות ובמהירות העלאת המכונות. (about 2016) -- **approved: partly**
   - evidence: Kubernetes הפך לתשתית הקונטיינרים הנפוצה (82 אחוז ממשתמשי הקונטיינרים מריצים אותו בייצור לפי סקר CNCF לשנת 2025). אבל Docker עצמה לא הובילה: Docker Cloud הפסיקה לנהל אשכולות, Swarm הוחלף בפועל ב-Kubernetes, והמתחרים נסוגו.
   - source: https://www.cncf.io/announcements/2026/01/20/kubernetes-established-as-the-de-facto-operating-system-for-ai-as-production-use-hits-82-in-2025/
   - source: https://datacenterknowledge.com/business/after-kubernetes-victory-its-former-rivals-change-tack

5. [45:02] נתי שלום: Kubernetes הוא הכוכב העולה שיחליף את מה שנקרא בעבר PaaS, וקונטיינרים הם העתיד. (about unspecified) -- **approved: came_true**
   - evidence: Kubernetes ניצח את המתחרות Swarm ו-Mesos (DC/OS הוצא משימוש באוקטובר 2021). לפי סקר CNCF שפורסם בינואר 2026, 82 אחוז ממשתמשי הקונטיינרים מריצים Kubernetes בייצור.
   - source: https://www.cncf.io/announcements/2026/01/20/kubernetes-established-as-the-de-facto-operating-system-for-ai-as-production-use-hits-82-in-2025/
   - source: https://datacenterknowledge.com/business/after-kubernetes-victory-its-former-rivals-change-tack

6. [46:04] נתי שלום: הרעיון המקורי של OpenStack, Amazon בקוד פתוח, לא יתממש, אבל OpenStack יכול להפוך ל-API אוניברסלי לכמה ענני. (about unspecified) -- **approved: partly**
   - evidence: החלק הראשון התממש: OpenStack לא הפך לחלופה ציבורית ל-AWS, וסיסקו ו-HPE נסוגו מענני OpenStack ציבוריים ב-2016 ו-2017, והוא נשאר בעיקר בענן פרטי. לא מצאתי ראיה לכך שהפך ל-API אוניברסלי למולטי-ענן.
   - source: https://fortune.com/2017/05/12/openstack-cloud
   - source: https://fortune.com/2016/12/19/openstack-public-cloud/

## 2020-02-384-carburetor-28-2020-predictions (episode 384, recorded 2020)

1. [4:14] נתי שלום: VMware, שכולם הספידו, תקבל עוד כמה שנים של חסד. (about unspecified) -- **PROPOSED: unknown**
   - evidence: -

2. [12:31] נתי שלום: ריבוי ענני ציבורי (multi cloud) הוא מציאות שנכפית על ארגונים ולא בחירה, ולכן ארגונים ימצאו את עצמם בעולם של multi cloud. (about 2020) -- **approved: came_true**
   - evidence: סקר Flexera שנערך ברבעון הראשון של 2020 (אפריל 2020) מצא ש-93% מהארגונים מדווחים על אסטרטגיית multi-cloud, ובממוצע משתמשים ב-2.2 ענני ציבורי.
   - source: https://flexera.com/about-us/press-center/flexera-releases-2020-state-of-the-cloud-report

3. [15:25] נתי שלום: עולמות private ו-public cloud ילוו אותנו לאורך זמן, אבל Greenfield ייכתב מראש ל-public cloud, ואזורי ה-private ילכו ויצטמצמו. (about unspecified) -- **approved: came_true**
   - evidence: לפי דוח Flexera 2025, 70% מהארגונים מריצים לפחות ענן ציבורי אחד וענן פרטי אחד, ויותר ממחצית עומסי העבודה רצים בענן ציבורי. מנגד, כחמישית מעומסי העבודה חזרו לסביבות שאינן ענן, כך שהצמצום אינו חד-כיווני.
   - source: https://resources.flexera.com/web/pdf/Flexera-State-of-the-Cloud-Report-2025.pdf
   - source: https://thenewstack.io/updated-stats-on-cloud-sustainability-repatriation-and-cost-optimization/

4. [16:57] נתי שלום: ה-cloud הופך להיות ה-network, וחשיבה על רשת ארגונית תיראה אחרת לגמרי. (about unspecified) -- **PROPOSED: unknown**
   - evidence: -

5. [27:51] נתי שלום: כמו ש-CDN צמח לתוכן, יקרה משהו דומה לאפליקציות: ירצו להביא אפליקציות חכמות עם latency נמוך קרוב למשתמש (edge, כמו Wavelength), אך אף אחד לא יודע לתאר בדיוק איך. (about unspecified) -- **approved: partly**
   - evidence: AWS Wavelength הושק בפועל באוגוסט 2020 עם Verizon והורחב לכעשר ערים בארה"ב עד סוף 2020 ולעוד ערים ב-2021 וב-2022. לא מצאתי נתוני אימוץ שמראים שאפליקציות low-latency בקנה מידה רחב עברו ל-edge של הסלולר.
   - source: https://aws.amazon.com/about-aws/whats-new/2020/08/announcing-the-general-availability-of-aws-wavelength-in-boston-and-the-san-francisco-bay-area
   - source: https://aws.amazon.com/about-aws/whats-new/2022/05/aws-wavelength-zone-nashville-tampa

6. [30:22] נתי שלום: גם Azure וגוגל ישחקו את המשחק שאמזון עם Verizon שיחקה: ספקי ענן ציבורי ייכנסו לעסקאות גדולות עם חברות תקשורת, כולל רכישת נדל"ן של data centers. (about 2020) -- **approved: came_true**
   - evidence: במרץ 2020 הוכרזו עסקאות של AT&T עם Google Cloud (5G edge) ושל Telecom Italia עם Google Cloud, ובנוסף קיים הסכם AT&T עם Microsoft Azure מיולי 2019 שבו מיקרוסופט רכשה את טכנולוגיית ה-Network Cloud של AT&T. לא אימתתי את הפרט על רכישת data centers.
   - source: https://fortune.com/2020/03/05/att-google-cloud-5g-deal/
   - source: https://www.gsma.com/solutions-and-impact/technologies/networks/?p=33129

7. [31:36] נתי שלום: CI/CD יהפוך להיות קו הייצור של הארגון, כלומר גם בארגוני enterprise כל תהליך, כולל networking, יצטרך להתחבר ל-CI/CD כדי להיות Agile. (about unspecified) -- **PROPOSED: unknown**
   - evidence: -

## 2022-01-432-carburetor-32-2022-devops (episode 432, recorded 2022)

1. [13:54] נתי שלום: תהליכי האוטומציה של DevOps ורוב התהליכים בארגון ינוהלו יותר ויותר סביב Git ו-GitOps, ויתכנסו ל-workflow אחד של הפיתוח. (about 2022) -- **approved: partly**
   - evidence: GitOps הפך לזרם מרכזי: סקר CNCF מ-2023 מצא ש-Argo CD ו-Flux הם הכלים הנפוצים, וסקר CNCF מ-2025 מצא ש-97% ממשתמשי Argo CD מריצים אותו ב-production. עם זאת, לא נמצאה עדות לכך שרוב התהליכים בארגונים, כולל IT ושיווק, התכנסו ל-Git.
   - source: https://www.cncf.io/blog/2023/11/07/cncf-gitops-microsurvey/
   - source: https://cncf.io/announcements/2025/07/24/cncf-end-user-survey-finds-argo-cd-as-majority-adopted-gitops-solution-for-kubernetes

2. [23:54] נתי שלום: Terraform והשפה HCL יישארו הבחירה העיקרית ב-infrastructure as code, ו-Pulumi והשפות הכלליות לא ישלטו; סביב Terraform יגדל ecosystem. (about unspecified) -- **approved: partly**
   - evidence: Terraform נשאר כלי IaC מרכזי, וב-2024 דווח על נתח של כ-32% בקטגוריה שנמדדה. אבל באוגוסט 2023 HashiCorp עברה לרישיון BSL, קהילה יצרה את הפורק OpenTofu, ו-IBM רכשה את HashiCorp, כך שה-ecosystem התפצל ולא רק גדל.
   - source: https://www.theregister.com/2024/05/10/opinion_column_ibm_hashicorp
   - source: https://www.techtarget.com/searchitoperations/news/366610212/OpenTofu-OpenBao-reach-milestones-post-HashiCorp-BSL

3. [39:59] נתי שלום: מגמת ה-repatriation, החזרת workloads מהענן לתשתית עצמית, תלך ותגדל, כי החסם הטכנולוגי ירד. (about 2022) -- **approved: partly**
   - evidence: חברות כמו 37signals עזבו את הענן (חיסכון מוערך של 2 מיליון דולר ב-2024, והעברת האחסון מ-S3 ב-2025), וסקרים מראים כוונה גבוהה להחזיר חלק מה-workloads. מנגד, אנליסטים כמו Gartner אמרו שזו לא מגמה אמיתית, ורוב המעברים הם חלקיים ולא מלאים.
   - source: https://www.theregister.com/2025/05/09/37signals_cloud_repatriation_storage_savings
   - source: https://www.itpro.com/uk/cloud/cloud-management/missed-expectations-are-driving-the-cloud-repatriation-trend-but-its-not-as-bad-as-you-might-think

4. [43:33] נתי שלום: התוצאה תהיה מודל היברידי: הענן יישאר המקום המרכזי, אבל כ-80% מה-workload והעלות יעברו אופטימיזציה, ויהיו ספקים נוספים מחוץ לענני הענק. (about unspecified) -- **approved: partly**
   - evidence: הסקרים והדיווחים מתארים מעבר לסביבות היברידיות ולא יציאה מלאה מהענן. לא נמצאה עדות למספר של 80% שנאמר, ולכן ההתאמה חלקית.
   - source: https://www.isdecisions.com/en/blog/it-security/cloud-repatriation-business-case
   - source: https://airbyte.com/data-engineering-resources/cloud-repatriation

5. [47:44] נתי שלום: ייווצר שוק crowdsourcing של תבניות infrastructure as code מוכנות, בסגנון Fiverr, שבו אפשר לסחור במודולי Terraform ובאנשי DevOps. (about unspecified) -- **PROPOSED: unknown**
   - evidence: -

6. [52:28] נתי שלום: יופיעו פתרונות no-code ובניית תשתית בגרירה, בדומה ל-Zapier, גם לעולם ה-infrastructure. (about unspecified) -- **PROPOSED: unknown**
   - evidence: -

## 2022-12-452-carburator-34 (episode 452, recorded 2022)

1. [7:40] נתי שלום: נתי צופה ש-Spotify תתחיל לתפוס מקום של שחקן רציני בעולם ה-infrastructure וכלי המפתחים, ו-Backstage יהיה נקודת התחלה ל-pivot משמעותי בעוד כמה שנים. (about unspecified) -- **approved: partly**
   - evidence: באפריל 2024 Spotify השיקה בבטא את Spotify Portal for Backstage, מוצר מסחרי מנוהל, ובהמשך הוא הפך לזמין באופן כללי. עדיין לא ברור שהחברה הפכה לשחקן תשתיות רציני בקנה מידה של אמזון, ולכן הסטטוס חלקי.
   - source: https://techcrunch.com/2024/04/30/spotifys-getting-serious-about-its-enterprise-and-dev-tools-business-play
   - source: https://sdtimes.com/softwaredev/spotify-portal-now-generally-available-and-packed-with-features-for-improving-dev-experience/

2. [13:15] רן תבורי: רן מאמין שבשלב ראשון נתחיל לראות מודלי assistant AI משתלבים בתוך כלי ה-DevOps וה-tool chain. (about 2023) -- **approved: partly**
   - evidence: סקרים מאוחרים יותר מראים אימוץ רחב של כלי AI לכתיבת קוד (72% משתמשים בהם מדי יום בסקר Sonar), אבל רק 9% מתרגלי DevOps בסקר Techstrong דיווחו על שילוב מלא של AI ב-pipelines. לא מצאתי נתונים ספציפיים לשנת 2023.
   - source: https://devops.com/survey-sees-wider-adoption-of-ai-coding-tools-creating-more-devops-challenges/
   - source: https://devops.com/survey-sees-steady-adoption-of-ai-among-devops-teams/

3. [26:18] נתי שלום: נתי צופה שכלי generative AI יקצרו משמעותית את כתיבת האוטומציה (Terraform, YAML), ויביאו קפיצת דור באוטומציה וב-DevOps. (about unspecified) -- **approved: partly**
   - evidence: Gartner פרסמה מדריך שוק ל-AI assistants עבור infrastructure as code, וסקרים מ-2025 מראים ששיעור גבוה של צוותי תשתית מפעיל קוד Terraform שנוצר על ידי AI. מנגד, סקרים אלה מצביעים גם על תקריות רבות וחוסר ביקורת, כך שקפיצת הדור עדיין שנויה במחלוקת.
   - source: https://www.hashicorp.com/de/lp/market-guide-for-ai-assistants-for-infrastructure-as-code
   - source: https://www.helpnetsecurity.com/?p=375737

4. [29:14] נתי שלום: נתי מעריך שחלק מהמתכנתים יאבדו עבודה בגלל AI, למשל באזורי UI עם הרבה חזרתיות. (about unspecified) -- **PROPOSED: unknown**
   - evidence: -

5. [39:20] נתי שלום: נתי מעריך שמודלי AI יתפתחו להתמודד עם טקסטים ארוכים ועם פחות דאטה, ושהגרסה הבאה (GPT-4) תהיה multimodal ותשלב טקסט ותמונה, בשנה או בשנתיים הקרובות. (about 2023) -- **approved: came_true**
   - evidence: במרץ 2023 OpenAI הכריזה על GPT-4 שמקבל קלט של תמונה וטקסט, וגם על גרסת gpt-4-32k עם חלון הקשר של 32 אלף טוקנים. בהשקה, קלט התמונה היה זמין רק לשותף אחד ולא לכלל המשתמשים.
   - source: https://openai.com/research/gpt-4?tpcc=nleyeonai
   - source: https://arxiv.org/html/2303.08774v6
   - source: https://community.openai.com/t/gpt4-context-size-and-multi-modality/180193

## 2025-01-489-carburetor-38 (episode 489, recorded 2025)

1. [3:37] נתי שלום: OpenAI לא תוביל את מרוץ ה-foundation models ב-2025; היא תישאר שחקן דומיננטי אבל לא בהובלה. (about 2025) -- **approved: partly**
   - evidence: בנובמבר 2025 Gemini 3 של גוגל עקף את OpenAI בכמה מבחני ביצועים, וסם אלטמן הוציא תזכיר "קוד אדום". עם זאת ChatGPT נשאר בראש מבחינת משתמשים, עם כ-810 מיליון משתמשים חודשיים בדצמבר 2025.
   - source: https://www.slashgear.com/2055593/openai-code-red-ai-competition/
   - source: https://www.morningstar.com/news/marketwatch/20251210218/gemini-deals-chatgpt-a-fresh-blow-as-googles-ai-momentum-builds

2. [27:11] אורי להב: חברות שערכן העיקרי הוא הטכנולוגיה, כמו OpenAI, Anthropic ו-Mistral, יעברו קומודיטיזציה משמעותית. (about unspecified) -- **approved: too_early**
   - evidence: המגמה עדיין פתוחה. דיווחים מסוף 2025 מתארים מצב שבו פריצות דרך מושגות על ידי מתחרים בתוך חודשים ואין יתרון ברור וקבוע.
   - source: https://qz.com/chatgpt-third-birthday-ai-race-no-clear-winner

3. [29:16] אורי להב: OpenAI לא תוביל; אם לא ב-2025 אז ב-2026 נראה את שאר השחקנים בהובלה, ו-OpenAI תהיה אולי במקום הרביעי. (about 2026) -- **approved: too_early**
   - evidence: שנת 2026 טרם הסתיימה. בסוף 2025 נחשפה חולשה בהובלה של OpenAI מול Gemini 3, אבל ChatGPT עדיין מוביל בשימוש, ותמונת המצב בדירוגים משתנה כל הזמן.
   - source: https://www.axios.com/2025/11/25/google-gemini-openai-chatgpt-anthropic-claude
   - source: https://www.slashgear.com/2055593/openai-code-red-ai-competition/

4. [38:05] אחד המשתתפים: גוגל, עם Gemini, היא בעלת הסיכויים הגבוהים ביותר להוביל בתחום ה-AGI והמודלים הכלליים. (about unspecified) -- **approved: partly**
   - evidence: Gemini 3 הושק בנובמבר 2025 והביא את גוגל לעמדה חזקה מול OpenAI, ונתח השוק של Gemini גדל. עם זאת, ב-2026 לפי דירוגי צד שלישי גם Anthropic הובילה, כך שגוגל לא הייתה המובילה הברורה.
   - source: https://www.axios.com/2025/11/25/google-gemini-openai-chatgpt-anthropic-claude
   - source: https://www.morningstar.com/news/marketwatch/20251210218/gemini-deals-chatgpt-a-fresh-blow-as-googles-ai-momentum-builds

5. [38:47] אחד המשתתפים: xAI של אילון מאסק עשויה להפתיע ותוך שנה-שנתיים להיות ראשונה. (about 2026) -- **PROPOSED: unknown**
   - evidence: -

