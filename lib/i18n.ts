export type Locale = 'ar' | 'en';

export interface Dictionary {
  brand: string;
  navProxy: string;
  navHistory: string;
  navOptions: string;
  langSwitch: string;
  heroTitle: string;
  heroSubtitle: string;
  urlInputLabel: string;
  urlInputPlaceholder: string;
  browseBtn: string;
  searchEnginesLabel: string;
  quickSitesTitle: string;
  quickSitesSubtitle: string;
  copyBtn: string;
  copiedBtn: string;
  safeModeLabel: string;
  safeModeShort: string;
  safeModeHint: string;
  blockImagesLabel: string;
  uaLabel: string;
  uaChrome: string;
  uaFirefox: string;
  uaMobile: string;
  uaMinimal: string;
  backAria: string;
  forwardAria: string;
  reloadAria: string;
  homeAria: string;
  openRawProxy: string;
  copyShareLink: string;
  fullScreenBtn: string;
  exitFullScreenAria: string;
  loadingPage: string;
  errEmpty: string;
  errScheme: string;
  errInvalid: string;
  errBlocked: string;
  // History view
  historyTitle: string;
  historySubtitle: string;
  historySearchPlaceholder: string;
  historyClearAll: string;
  historyEmptyTitle: string;
  historyEmptyDesc: string;
  historyEmptyAction: string;
  historyColSite: string;
  historyColUrl: string;
  historyColTime: string;
  historyColActions: string;
  historyOpenBtn: string;
  historyDeleteAria: string;
  // Options view
  optionsTitle: string;
  optionsSubtitle: string;
  optionsUaTitle: string;
  optionsUaDesc: string;
  optionsSearchTitle: string;
  optionsSearchDesc: string;
  optionsPrivacyTitle: string;
  optionsRenderModeTitle: string;
  optionsRenderModeDesc: string;
  renderModeLabel: string;
  renderModeDirect: string;
  renderModeDirectDesc: string;
  renderModeFramed: string;
  renderModeFramedDesc: string;
  optionsResetBtn: string;
  optionsSavedNotice: string;
  // Footer
  footerCopy: string;
}

export const DICTIONARIES: Record<Locale, Dictionary> = {
  ar: {
    brand: 'بوابة مسار',
    navProxy: 'المتصفح الوكيل',
    navHistory: 'السجل',
    navOptions: 'الإعدادات',
    langSwitch: 'EN',
    heroTitle: 'تصفح المواقع وابحث بحرية عبر خادم بروكسي سريع وآمن',
    heroSubtitle:
      'أدخل رابط أي موقع أو اكتب ما تريد البحث عنه واختر محرك البحث المفضل لديك لتصفح مباشر عبر البروكسي دون إضافات أو VPN.',
    urlInputLabel: 'رابط الموقع أو كلمة البحث',
    urlInputPlaceholder: 'أدخل رابط الموقع مثل wikipedia.org أو اكتب أي كلمة للبحث...',
    browseBtn: 'تصفح الآن',
    searchEnginesLabel: 'محرك البحث',
    quickSitesTitle: 'مواقع سريعة للتجربة المباشرة',
    quickSitesSubtitle: 'اختر أي موقع لفتحه فوراً عبر خادم البروكسي',
    copyBtn: 'نسخ',
    copiedBtn: 'تم النسخ',
    safeModeLabel: 'الوضع الآمن (بدون سكربتات)',
    safeModeShort: 'وضع آمن',
    safeModeHint: 'يعطّل JavaScript لتصفح أسرع وأكثر أماناً',
    blockImagesLabel: 'توفير البيانات (إخفاء الصور)',
    uaLabel: 'هوية المتصفح',
    uaChrome: 'Chrome سطح المكتب',
    uaFirefox: 'Firefox سطح المكتب',
    uaMobile: 'Safari الهاتف',
    uaMinimal: 'متصفح خفيف',
    backAria: 'رجوع',
    forwardAria: 'تقدم',
    reloadAria: 'تحديث الصفحة',
    homeAria: 'الصفحة الرئيسية',
    openRawProxy: 'فتح مباشر',
    copyShareLink: 'نسخ الرابط',
    fullScreenBtn: 'ملء الشاشة',
    exitFullScreenAria: 'إظهار شريط البروكسي (Esc)',
    loadingPage: 'جارٍ جلب الصفحة عبر خادم البروكسي...',
    errEmpty: 'يرجى إدخال رابط موقع أو عبارة بحث أولاً.',
    errScheme: 'يُسمح فقط بروابط http و https الآمنة.',
    errInvalid: 'صيغة الرابط غير صالحة. تأكد من كتابة اسم النطاق بشكل صحيح.',
    errBlocked: 'تم حظر هذا العنوان تلقائياً لحماية الشبكة المحلية والخادم.',
    historyTitle: 'سجل التصفح المحلي',
    historySubtitle: 'يُحفظ السجل محلياً في متصفحك فقط ولا يُخزّن على الخادم.',
    historySearchPlaceholder: 'ابحث في المواقع التي زرتها...',
    historyClearAll: 'مسح السجل بالكامل',
    historyEmptyTitle: 'لا توجد زيارات في السجل بعد',
    historyEmptyDesc:
      'عند تصفح أي موقع عبر بوابة مسار سيظهر هنا لتتمكن من العودة إليه بسرعة أو نسخ رابط البروكسي الخاص به.',
    historyEmptyAction: 'ابدأ التصفح الآن',
    historyColSite: 'الموقع',
    historyColUrl: 'الرابط الأصلي',
    historyColTime: 'الوقت',
    historyColActions: 'إجراءات',
    historyOpenBtn: 'فتح',
    historyDeleteAria: 'حذف من السجل',
    optionsTitle: 'إعدادات خادم البروكسي والخصوصية',
    optionsSubtitle:
      'خصّص محرك البحث الافتراضي وهوية المتصفح المرسلة للمواقع المستهدفة.',
    optionsUaTitle: 'هوية المتصفح (User-Agent)',
    optionsUaDesc: 'اختر الهوية التي يرسلها خادم البروكسي نيابة عنك.',
    optionsSearchTitle: 'محرك البحث الافتراضي',
    optionsSearchDesc:
      'يُستخدم تلقائياً عند كتابة كلمات بحث بدلاً من رابط موقع. يمكنك تغييره أيضاً من الصفحة الرئيسية.',
    optionsPrivacyTitle: 'حماية المحتوى وتوفير البيانات',
    optionsRenderModeTitle: 'طريقة عرض المواقع',
    optionsRenderModeDesc:
      'الوضع المباشر يفتح الموقع بملء الصفحة دون إطار لتجنّب شاشات التحذير المتكررة على الاستضافات المجانية.',
    renderModeLabel: 'طريقة الفتح',
    renderModeDirect: 'مباشر (بدون إطار)',
    renderModeDirectDesc:
      'يفتح الموقع بملء الصفحة مباشرة مع شريط عائم للرجوع وتعطيل تلقائي للسكربتات الخارجية للحماية.',
    renderModeFramed: 'داخل إطار معزول',
    renderModeFramedDesc:
      'يعرض الموقع داخل إطار معزول مع شريط تنقل علوي وزر ملء الشاشة وإمكانية تشغيل JavaScript.',
    optionsResetBtn: 'استعادة الإعدادات الافتراضية',
    optionsSavedNotice: 'تُطبّق التغييرات فوراً على الجلسة الحالية.',
    footerCopy: 'بوابة مسار للويب بروكسي · اتصال محمي عبر الخادم الوسيط بدون حفظ للبيانات',
  },
  en: {
    brand: 'Masar Proxy',
    navProxy: 'Web Proxy',
    navHistory: 'History',
    navOptions: 'Options',
    langSwitch: 'عربي',
    heroTitle: 'Browse and search freely through a direct web proxy',
    heroSubtitle:
      'Enter any website URL or search phrase and pick your preferred search engine to browse immediately with no VPN or extensions.',
    urlInputLabel: 'Website URL or search query',
    urlInputPlaceholder: 'Enter a URL like wikipedia.org or type anything to search...',
    browseBtn: 'Browse',
    searchEnginesLabel: 'Search engine',
    quickSitesTitle: 'Quick-launch sites',
    quickSitesSubtitle: 'Open any site immediately through the proxy server',
    copyBtn: 'Copy',
    copiedBtn: 'Copied',
    safeModeLabel: 'Safe Mode (No-JS)',
    safeModeShort: 'Safe Mode',
    safeModeHint: 'Strips scripts for faster, stricter rendering',
    blockImagesLabel: 'Data Saver (Hide images)',
    uaLabel: 'Browser identity',
    uaChrome: 'Chrome Desktop',
    uaFirefox: 'Firefox Desktop',
    uaMobile: 'Safari Mobile',
    uaMinimal: 'Minimal Agent',
    backAria: 'Back',
    forwardAria: 'Forward',
    reloadAria: 'Reload page',
    homeAria: 'Proxy home',
    openRawProxy: 'Direct view',
    copyShareLink: 'Copy link',
    fullScreenBtn: 'Full screen',
    exitFullScreenAria: 'Exit full screen (Esc)',
    loadingPage: 'Fetching page via proxy server...',
    errEmpty: 'Please enter a website URL or search term first.',
    errScheme: 'Only http and https URLs are supported.',
    errInvalid: 'Invalid URL format. Check the domain name and try again.',
    errBlocked: 'This address was blocked to protect internal and local networks.',
    historyTitle: 'Local browsing history',
    historySubtitle: 'Stored strictly in your browser and never logged on the server.',
    historySearchPlaceholder: 'Filter visited sites...',
    historyClearAll: 'Clear all history',
    historyEmptyTitle: 'No proxied visits yet',
    historyEmptyDesc:
      'Sites you open through Masar Proxy will appear here so you can reopen them or copy their direct proxy link.',
    historyEmptyAction: 'Start browsing',
    historyColSite: 'Site',
    historyColUrl: 'Original URL',
    historyColTime: 'Visited',
    historyColActions: 'Actions',
    historyOpenBtn: 'Open',
    historyDeleteAria: 'Remove from history',
    optionsTitle: 'Proxy & privacy options',
    optionsSubtitle:
      'Customize your default search engine, request headers, and script handling.',
    optionsUaTitle: 'User-Agent Profile',
    optionsUaDesc: 'Choose the browser header sent by the proxy server.',
    optionsSearchTitle: 'Default Search Engine',
    optionsSearchDesc:
      'Used automatically when typing search keywords instead of a URL. Also switchable from the home bar.',
    optionsPrivacyTitle: 'Content & Bandwidth Controls',
    optionsRenderModeTitle: 'Page Display Mode',
    optionsRenderModeDesc:
      'Direct mode opens proxied sites top-level without an iframe, avoiding free-host warning loops.',
    renderModeLabel: 'Display mode',
    renderModeDirect: 'Direct (No iframe)',
    renderModeDirectDesc:
      'Loads full-page directly with a collapsible return dock and automatic script stripping for safety.',
    renderModeFramed: 'Sandboxed frame',
    renderModeFramedDesc:
      'Loads inside an isolated frame with toolbar controls, full-screen toggle, and optional JavaScript.',
    optionsResetBtn: 'Reset to defaults',
    optionsSavedNotice: 'Changes apply immediately to your next proxied request.',
    footerCopy: 'Masar Web Proxy · Server-routed browsing with local-only history',
  },
};
