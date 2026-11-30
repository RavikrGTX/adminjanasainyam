export type Lang = 'te' | 'en';

const translations = {
  // ── Login Page ──
  loginTitle: { te: 'జనసైన్యం', en: 'Janasainyam' },
  loginSubtitle: { te: 'తెలుగు దినపత్రిక • డిజిటల్ ఈ-పేపర్', en: 'Telugu Daily Newspaper • Digital E-Paper' },
  loginHeading: { te: 'అడ్మిన్ లాగిన్', en: 'Admin Login' },
  username: { te: 'యూజర్‌నేమ్', en: 'Username' },
  password: { te: 'పాస్‌వర్డ్', en: 'Password' },
  signIn: { te: 'లాగిన్ చేయండి', en: 'Sign In' },
  signingIn: { te: 'ధృవీకరిస్తోంది...', en: 'Signing in...' },
  invalidCredentials: { te: 'చెల్లని యూజర్‌నేమ్ లేదా పాస్‌వర్డ్', en: 'Invalid username or password' },
  defaultCredentials: { te: 'ప్రామాణిక ఆధారాలు', en: 'Default Credentials' },
  autoFill: { te: 'ఆటో-ఫిల్', en: 'Auto-fill' },

  // ── Header ──
  adminPortal: { te: 'అడ్మిన్ పోర్టల్', en: 'Admin Portal' },
  epaper: { te: 'ఈ-పేపర్ నిర్వహణ', en: 'E-Paper Management' },
  wpOnline: { te: 'WP ఆన్‌లైన్', en: 'WP Online' },
  wpOffline: { te: 'WP ఆఫ్‌లైన్', en: 'WP Offline' },
  logout: { te: 'లాగౌట్', en: 'Logout' },
  logoutConfirm: { te: 'మీరు లాగౌట్ అవ్వాలనుకుంటున్నారా?', en: 'Are you sure you want to log out?' },

  // ── Dashboard ──
  greeting: { te: 'నమస్కారం', en: 'Welcome' },
  dashSubtitle: { te: 'తాజా సంచికలను అప్లోడ్ చేయండి మరియు ఈ-పేపర్ ఆర్కైవ్‌ను నిర్వహించండి', en: 'Upload latest editions and manage the e-paper archive' },
  uploadNewEdition: { te: 'కొత్త సంచిక అప్లోడ్ చేయండి', en: 'Upload New Edition' },
  bannerBadge: { te: 'ఈ-పేపర్ డిజిటల్ పబ్లిషింగ్ సిస్టమ్', en: 'Digital E-Paper Publishing System' },
  bannerEditorialTeam: { te: 'సంపాదక బృందం', en: 'Editorial Team' },
  bannerDesc: {
    te: 'జనసైన్యం తెలుగు దినపత్రిక తాజా సంచికలను అప్లోడ్ చేయండి, WordPress సర్వర్‌తో అనుసంధానించండి మరియు పాఠకుల కోసం ఈ-పేపర్ ఆర్కైవ్‌ను నిర్వహించండి.',
    en: 'Upload latest Janasainyam Telugu daily editions, sync directly with WordPress server, and manage the digital e-paper archive for readers.'
  },

  // ── Stats Cards ──
  latestEdition: { te: 'తాజా సంచిక', en: 'Latest Edition' },
  totalEditions: { te: 'మొత్తం సంచికలు', en: 'Total Editions' },
  wpStatus: { te: 'వర్డ్ప్రెస్ స్థితి', en: 'WordPress Status' },
  quickUpload: { te: 'త్వరిత అప్లోడ్', en: 'Quick Upload' },
  noEditions: { te: 'సంచికలు లేవు', en: 'No editions yet' },
  date: { te: 'తేదీ', en: 'Date' },
  size: { te: 'పరిమాణం', en: 'Size' },
  view: { te: 'చూడండి', en: 'View' },
  editionsPublished: { te: 'సంచికలు ప్రచురించబడ్డాయి', en: 'editions published' },
  responseTime: { te: 'రెస్పాన్స్ సమయం', en: 'Response time' },
  connected: { te: 'కనెక్ట్ అయింది', en: 'Connected' },
  notConnected: { te: 'కనెక్ట్ కాలేదు', en: 'Not connected' },
  publishToday: { te: 'ఈరోజు సంచిక ప్రచురించండి', en: 'Publish today\'s edition' },
  uploadEdition: { te: 'సంచిక అప్లోడ్ చేయండి', en: 'Upload Edition' },
  syncing: { te: 'సింక్ అవుతోంది', en: 'Syncing' },
  offline: { te: 'ఆఫ్లైన్', en: 'Offline' },
  published: { te: 'ప్రచురించబడింది', en: 'Published' },

  // ── Upload Modal ──
  uploadTitle: { te: 'కొత్త సంచిక అప్లోడ్', en: 'Upload New Edition' },
  uploadDesc: { te: 'PDF దినపత్రికను అప్లోడ్ చేసి ప్రచురించండి', en: 'Upload and publish a newspaper PDF edition' },
  selectFile: { te: 'PDF ఫైల్ ఎంచుకోండి', en: 'Select PDF File' },
  dragDrop: { te: 'PDF ఫైల్‌ను ఇక్కడ లాగి వదలండి', en: 'Drag & drop a PDF file here' },
  orClick: { te: 'లేదా క్లిక్ చేయండి', en: 'or click to browse' },
  pdfOnly: { te: 'కేవలం .pdf ఫైల్స్ మాత్రమే', en: 'Only .pdf files accepted' },
  editionTitle: { te: 'ఎడిషన్ శీర్షిక', en: 'Edition Title' },
  pubDate: { te: 'ప్రచురణ తేదీ', en: 'Publication Date' },
  region: { te: 'ఎడిషన్ ప్రాంతం', en: 'Edition Region' },
  change: { te: 'మార్చు', en: 'Change' },
  pages: { te: 'పేజీలు', en: 'Pages' },
  analyzing: { te: 'విశ్లేషిస్తోంది...', en: 'Analyzing...' },
  fileLoaded: { te: 'PDF విజయవంతంగా లోడ్ అయింది', en: 'PDF loaded successfully' },
  cancel: { te: 'రద్దు', en: 'Cancel' },
  publish: { te: 'ప్రచురించండి', en: 'Publish' },
  uploading: { te: 'అప్లోడ్ అవుతోంది...', en: 'Uploading...' },
  mainEdition: { te: 'ప్రధాన సంచిక', en: 'Main Edition' },
  hydEdition: { te: 'హైదరాబాద్ ఎడిషన్', en: 'Hyderabad Edition' },
  vijEdition: { te: 'విజయవాడ ఎడిషన్', en: 'Vijayawada Edition' },
  vizagEdition: { te: 'విశాఖపట్నం ఎడిషన్', en: 'Visakhapatnam Edition' },
  specialEdition: { te: 'ప్రత్యేక అనుబంధం', en: 'Special Supplement' },
  fileRequired: { te: 'దయచేసి PDF ఫైల్‌ను ఎంచుకోండి', en: 'Please select a PDF file' },
  onlyPdf: { te: 'కేవలం PDF ఫైల్స్ మాత్రమే అంగీకరించబడతాయి', en: 'Only PDF files are accepted' },

  // ── Editions Table ──
  publishedEditions: { te: 'ప్రచురించిన సంచికలు', en: 'Published Editions' },
  searchPlaceholder: { te: 'సంచిక పేరు లేదా తేదీ శోధించండి...', en: 'Search by name or date...' },
  preview: { te: 'ప్రివ్యూ', en: 'Preview' },
  title: { te: 'శీర్షిక', en: 'Title' },
  pubDateCol: { te: 'ప్రచురణ తేదీ', en: 'Pub. Date' },
  sizeCol: { te: 'పరిమాణం', en: 'Size' },
  source: { te: 'స్టోరేజ్', en: 'Storage' },
  actions: { te: 'చర్యలు', en: 'Actions' },
  download: { te: 'డౌన్లోడ్', en: 'Download' },
  copyLink: { te: 'లింక్ కాపీ', en: 'Copy Link' },
  copied: { te: 'కాపీ అయింది!', en: 'Copied!' },
  deleteEdition: { te: 'తొలగించు', en: 'Delete' },
  deleteConfirm: { te: 'మీరు ఈ సంచికను తొలగించాలనుకుంటున్నారా?', en: 'Are you sure you want to delete this edition?' },
  noResults: { te: 'సంచికలు కనుగొనబడలేదు', en: 'No editions found' },
  noResultsDesc: { te: 'శోధన ప్రమాణాలకు సరిపోయే సంచికలు లేవు', en: 'No editions match your search criteria' },
  noEditionsDesc: { te: 'ఇంకా ఎటువంటి సంచికలు అప్లోడ్ కాలేదు', en: 'No editions have been uploaded yet' },
  wpCloud: { te: 'వర్డ్ప్రెస్', en: 'WordPress' },
  localStorage: { te: 'లోకల్', en: 'Local' },

  // ── PDF Preview ──
  reader: { te: 'ఈ-పేపర్ రీడర్', en: 'E-Paper Reader' },
  share: { te: 'షేర్', en: 'Share' },
  prevPage: { te: 'మునుపటి', en: 'Previous' },
  nextPage: { te: 'తరువాత', en: 'Next' },
  page: { te: 'పేజీ', en: 'Page' },
  loading: { te: 'లోడ్ అవుతోంది...', en: 'Loading...' },
  pdfError: { te: 'PDF లోడ్ చేయడంలో లోపం. డౌన్‌లోడ్ లింక్ ఉపయోగించండి.', en: 'Error loading PDF. Use the download link instead.' },
  openInBrowser: { te: 'బ్రౌజర్‌లో తెరవండి', en: 'Open in browser' },
  close: { te: 'మూసివేయి', en: 'Close' },

  // ── Footer ──
  footer: { te: '© 2026 జనసైన్యం దినపత్రిక. అన్ని హక్కులు ప్రత్యేకించబడ్డాయి.', en: '© 2026 Janasainyam Newspaper. All rights reserved.' },

  // ── Misc ──
  dataLoading: { te: 'డేటా లోడ్ అవుతోంది...', en: 'Loading data...' },
  retry: { te: 'మళ్ళీ ప్రయత్నించండి', en: 'Try again' },
  loadFailed: { te: 'సంచికలను లోడ్ చేయడం విఫలమైంది', en: 'Could not load editions' },

  // ── Login (redesign) ──
  loginWelcome: { te: 'మళ్ళీ స్వాగతం', en: 'Welcome back' },
  loginWelcomeDesc: { te: 'ఈ-పేపర్ నిర్వహణకు లాగిన్ అవ్వండి', en: 'Sign in to manage the e-paper' },
  loginTagline: { te: 'ప్రతి ఉదయం, మీ పాఠకుల చేతుల్లో.', en: 'Every morning, in your readers’ hands.' },
  loginFeature1: { te: 'నిమిషంలో రోజువారీ సంచిక అప్లోడ్', en: 'Publish the daily edition in under a minute' },
  loginFeature2: { te: 'వెబ్‌సైట్‌కు నేరుగా ప్రచురణ', en: 'Goes live on the website instantly' },
  loginFeature3: { te: 'వాట్సాప్‌లో ఒక్క క్లిక్‌తో షేర్', en: 'One-tap sharing on WhatsApp' },
  showPassword: { te: 'పాస్‌వర్డ్ చూపించు', en: 'Show password' },
  hidePassword: { te: 'పాస్‌వర్డ్ దాచు', en: 'Hide password' },

  // ── Header (redesign) ──
  websiteLive: { te: 'వెబ్‌సైట్ కనెక్ట్ అయింది', en: 'Website connected' },
  websiteDown: { te: 'వెబ్‌సైట్ కనెక్ట్ కాలేదు', en: 'Website not connected' },
  checkAgain: { te: 'మళ్ళీ తనిఖీ చేయండి', en: 'Check again' },
  chiefEditor: { te: 'ప్రధాన సంపాదకుడు', en: 'Chief Editor' },
  signedInAs: { te: 'లాగిన్ అయినవారు', en: 'Signed in as' },

  // ── Today card ──
  todaysEdition: { te: 'ఈరోజు సంచిక', en: 'Today’s edition' },
  todayPublished: { te: 'ఈరోజు సంచిక ప్రచురించబడింది', en: 'Today’s edition is live' },
  todayPublishedDesc: { te: 'పాఠకులు ఇప్పుడు చదవగలరు. లింక్‌ను షేర్ చేయండి.', en: 'Readers can see it now. Share the link to reach more people.' },
  todayMissing: { te: 'ఈరోజు సంచిక ఇంకా అప్లోడ్ కాలేదు', en: 'Today’s edition isn’t uploaded yet' },
  todayMissingDesc: { te: 'PDF ఎంచుకోండి — శీర్షిక, తేదీ ఆటోమేటిక్‌గా నింపబడతాయి.', en: 'Pick the PDF — the title and date are filled in for you.' },
  uploadTodayEdition: { te: 'ఈరోజు సంచిక అప్లోడ్', en: 'Upload today’s edition' },
  shareWhatsApp: { te: 'వాట్సాప్', en: 'WhatsApp' },
  uploadedAgo: { te: 'అప్లోడ్ చేసినది', en: 'Uploaded' },
  addAnother: { te: 'మరో సంచిక జోడించు', en: 'Add another edition' },
  addShort: { te: 'మరొకటి', en: 'Add more' },

  // ── Stats ──
  thisMonth: { te: 'ఈ నెల', en: 'This month' },
  last30Days: { te: 'గత 30 రోజులు', en: 'Last 30 days' },
  daysMissed: { te: 'రోజులు మిస్ అయ్యాయి', en: 'days missed' },
  allCaughtUp: { te: 'ఏ రోజూ మిస్ కాలేదు', en: 'No days missed' },
  website: { te: 'వెబ్‌సైట్', en: 'Website' },
  online: { te: 'ఆన్‌లైన్', en: 'Online' },
  allTime: { te: 'మొత్తం', en: 'All time' },

  // ── Calendar strip ──
  last14Days: { te: 'గత 14 రోజులు', en: 'Last 14 days' },
  calendarHint: { te: 'ఖాళీ రోజుపై నొక్కి ఆ తేదీకి అప్లోడ్ చేయండి', en: 'Tap an empty day to upload for that date' },
  legendPublished: { te: 'ప్రచురించబడింది', en: 'Published' },
  legendMissing: { te: 'లేదు', en: 'Missing' },
  today: { te: 'ఈరోజు', en: 'Today' },
  yesterday: { te: 'నిన్న', en: 'Yesterday' },
  tomorrow: { te: 'రేపు', en: 'Tomorrow' },

  // ── Editions list ──
  allEditions: { te: 'అన్ని సంచికలు', en: 'All editions' },
  allMonths: { te: 'అన్ని నెలలు', en: 'All months' },
  clearFilters: { te: 'ఫిల్టర్లు తొలగించు', en: 'Clear filters' },
  showMore: { te: 'మరిన్ని చూపించు', en: 'Show more' },
  moreActions: { te: 'మరిన్ని', en: 'More' },
  open: { te: 'తెరువు', en: 'Open' },

  // ── Upload (redesign) ──
  step1: { te: 'PDF ఎంచుకోండి', en: 'Choose PDF' },
  step2: { te: 'వివరాలు సరిచూడండి', en: 'Check details' },
  tapToChoose: { te: 'PDF ఎంచుకోవడానికి నొక్కండి', en: 'Tap to choose the PDF' },
  dropToUpload: { te: 'అప్లోడ్ చేయడానికి PDF ఇక్కడ వదలండి', en: 'Drop the PDF to upload' },
  duplicateWarning: { te: 'ఈ తేదీకి ఇప్పటికే ఒక సంచిక ఉంది. కొనసాగితే మరొకటి జోడించబడుతుంది.', en: 'An edition already exists for this date. Continuing will add another one.' },
  sendingFile: { te: 'ఫైల్ పంపుతోంది', en: 'Sending file' },
  publishingToSite: { te: 'వెబ్‌సైట్‌లో ప్రచురిస్తోంది...', en: 'Publishing to website...' },
  uploadSuccess: { te: 'సంచిక విజయవంతంగా ప్రచురించబడింది!', en: 'Edition published successfully!' },
  uploadSavedLocal: { te: 'సంచిక సేవ్ అయింది (వెబ్‌సైట్ ఆఫ్‌లైన్ — లోకల్‌గా భద్రపరచబడింది)', en: 'Saved locally — the website is offline right now' },
  uploadFailed: { te: 'అప్లోడ్ విఫలమైంది', en: 'Upload failed' },
  largeFileNote: { te: 'పెద్ద ఫైల్ — అప్లోడ్‌కు కొంత సమయం పట్టవచ్చు', en: 'Large file — upload may take a little while' },
  fileTooLarge: { te: 'ఫైల్ చాలా పెద్దది (గరిష్టం 100MB)', en: 'File is too large (max 100MB)' },

  // ── Toasts / dialogs ──
  linkCopied: { te: 'లింక్ కాపీ అయింది', en: 'Link copied' },
  editionDeleted: { te: 'సంచిక తొలగించబడింది', en: 'Edition deleted' },
  deleteFailed: { te: 'తొలగించడం విఫలమైంది', en: 'Could not delete' },
  deleteTitle: { te: 'ఈ సంచికను తొలగించాలా?', en: 'Delete this edition?' },
  deleteBody: { te: 'ఇది వెబ్‌సైట్ నుండి కూడా తొలగించబడుతుంది. దీన్ని రద్దు చేయలేరు.', en: 'It will also be removed from the website. This can’t be undone.' },
  deleteAction: { te: 'అవును, తొలగించు', en: 'Yes, delete' },
  deleting: { te: 'తొలగిస్తోంది...', en: 'Deleting...' },

  // ── Navigation ──
  navEditions: { te: 'ఈ-పేపర్', en: 'E-Paper' },
  navArticles: { te: 'వార్తలు', en: 'Articles' },

  // ── Articles list ──
  articles: { te: 'వార్తలు', en: 'Articles' },
  articlesSubtitle: { te: 'వెబ్‌సైట్‌లో కనిపించే వార్తా కథనాలు రాయండి, సవరించండి', en: 'Write and edit the news stories shown on the website' },
  newArticle: { te: 'కొత్త వార్త రాయండి', en: 'Write new article' },
  newArticleShort: { te: 'కొత్త వార్త', en: 'New article' },
  searchArticles: { te: 'శీర్షికతో వెతకండి...', en: 'Search by headline...' },
  filterAll: { te: 'అన్నీ', en: 'All' },
  filterPublished: { te: 'ప్రచురించినవి', en: 'Published' },
  filterDrafts: { te: 'డ్రాఫ్ట్‌లు', en: 'Drafts' },
  statusPublished: { te: 'ప్రచురించబడింది', en: 'Published' },
  statusDraft: { te: 'డ్రాఫ్ట్', en: 'Draft' },
  noArticles: { te: 'ఇంకా వార్తలు లేవు', en: 'No articles yet' },
  noArticlesHint: { te: 'మొదటి వార్త రాసి వెబ్‌సైట్‌లో ప్రచురించండి.', en: 'Write your first story and publish it to the website.' },
  noMatches: { te: 'సరిపోయే వార్తలు లేవు', en: 'No matching articles' },
  edit: { te: 'సవరించు', en: 'Edit' },
  viewOnSite: { te: 'సైట్‌లో చూడండి', en: 'View on site' },
  updatedOn: { te: 'చివరి మార్పు', en: 'Updated' },
  uncategorized: { te: 'విభాగం లేదు', en: 'No category' },
  articleDeleted: { te: 'వార్త తొలగించబడింది', en: 'Article deleted' },
  deleteArticleTitle: { te: 'ఈ వార్తను తొలగించాలా?', en: 'Delete this article?' },
  deleteArticleBody: { te: 'ఇది వెబ్‌సైట్ నుండి తీసివేయబడుతుంది. (WordPress ట్రాష్ నుండి తిరిగి పొందవచ్చు.)', en: 'It will be removed from the website. (It can be restored from the WordPress trash.)' },

  // ── Article editor ──
  backToArticles: { te: 'వార్తలకు తిరిగి', en: 'Back to articles' },
  editArticle: { te: 'వార్త సవరించండి', en: 'Edit article' },
  headline: { te: 'శీర్షిక', en: 'Headline' },
  headlinePlaceholder: { te: 'వార్త శీర్షిక ఇక్కడ రాయండి', en: 'Write the headline here' },
  summary: { te: 'సారాంశం', en: 'Summary' },
  summaryHint: { te: 'హోమ్ పేజీ కార్డులో కనిపించే 1–2 వాక్యాలు', en: '1–2 sentences shown on the home page card' },
  body: { te: 'వార్త', en: 'Story' },
  bodyPlaceholder: { te: 'వార్త ఇక్కడ రాయండి...', en: 'Write the story here...' },
  coverPhoto: { te: 'ముఖచిత్రం', en: 'Cover photo' },
  addCoverPhoto: { te: 'ఫోటో జోడించండి', en: 'Add photo' },
  changePhoto: { te: 'ఫోటో మార్చండి', en: 'Change photo' },
  removePhoto: { te: 'తీసివేయి', en: 'Remove' },
  uploadingPhoto: { te: 'ఫోటో అప్లోడ్ అవుతోంది...', en: 'Uploading photo...' },
  photoFailed: { te: 'ఫోటో అప్లోడ్ విఫలమైంది', en: 'Photo upload failed' },
  category: { te: 'విభాగం', en: 'Category' },
  chooseCategory: { te: 'విభాగం ఎంచుకోండి', en: 'Choose a category' },
  newCategory: { te: 'కొత్త విభాగం', en: 'New category' },
  newCategoryPlaceholder: { te: 'ఉదా: రాజకీయాలు', en: 'e.g. Politics' },
  add: { te: 'జోడించు', en: 'Add' },
  saveDraft: { te: 'డ్రాఫ్ట్ సేవ్', en: 'Save draft' },
  update: { te: 'అప్‌డేట్ చేయండి', en: 'Update' },
  unpublish: { te: 'డ్రాఫ్ట్‌గా మార్చు', en: 'Unpublish' },
  saving: { te: 'సేవ్ అవుతోంది...', en: 'Saving...' },
  savedDraft: { te: 'డ్రాఫ్ట్ సేవ్ అయింది', en: 'Draft saved' },
  articlePublished: { te: 'వెబ్‌సైట్‌లో ప్రచురించబడింది', en: 'Published to the website' },
  unpublished: { te: 'వెబ్‌సైట్ నుండి తీసివేయబడింది (డ్రాఫ్ట్)', en: 'Removed from the website (now a draft)' },
  saveFailed: { te: 'సేవ్ విఫలమైంది', en: 'Could not save' },
  headlineRequired: { te: 'శీర్షిక తప్పనిసరి', en: 'Headline is required' },
  bodyRequired: { te: 'ప్రచురించే ముందు వార్త రాయండి', en: 'Write the story before publishing' },
  unsavedChanges: { te: 'సేవ్ చేయని మార్పులు ఉన్నాయి', en: 'Unsaved changes' },
  allSaved: { te: 'అన్నీ సేవ్ అయ్యాయి', en: 'All changes saved' },
  articleNotFound: { te: 'ఈ వార్త దొరకలేదు', en: 'Article not found' },
  words: { te: 'పదాలు', en: 'words' },
  // editor toolbar
  tbBold: { te: 'బోల్డ్', en: 'Bold' },
  tbItalic: { te: 'ఇటాలిక్', en: 'Italic' },
  tbHeading: { te: 'ఉపశీర్షిక', en: 'Subheading' },
  tbQuote: { te: 'కోట్', en: 'Quote' },
  tbBullets: { te: 'జాబితా', en: 'Bulleted list' },
  tbNumbers: { te: 'సంఖ్యల జాబితా', en: 'Numbered list' },
  tbLink: { te: 'లింక్', en: 'Link' },
  tbImage: { te: 'ఫోటో', en: 'Photo' },
  tbPlain: { te: 'సాధారణ వచనం', en: 'Normal text' },
  linkPrompt: { te: 'లింక్ (https://...)', en: 'Link (https://...)' },

  // ── Viewer ──
  fitWidth: { te: 'వెడల్పుకు సరిపోయేలా', en: 'Fit to width' },
} as const;

export type TranslationKey = keyof typeof translations;

export function t(key: TranslationKey, lang: Lang): string {
  return translations[key]?.[lang] || translations[key]?.['en'] || key;
}

export default translations;

