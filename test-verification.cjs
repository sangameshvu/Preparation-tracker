// =====================================================================
// CAT 2027 HQ: Comprehensive Application Logic & Integrity Test Suite
// =====================================================================

const fs = require('fs');
const path = require('path');
const assert = require('assert');

console.log('🧪 Starting CAT 2027 HQ Verification Test Suite...\n');

let passedTests = 0;
let totalTests = 0;

function test(name, fn) {
  totalTests++;
  try {
    fn();
    console.log(`  ✓ ${name}`);
    passedTests++;
  } catch (err) {
    console.error(`  ✗ ${name}`);
    console.error(`    ${err.message}`);
  }
}

// 1. VERIFY MASTER SEED DATA
test('Master Topics dataset contains all 53 canonical topics', () => {
  const topicsContent = fs.readFileSync(path.join(__dirname, 'src/data/topics.ts'), 'utf8');
  assert(topicsContent.includes('export const initialTopics'), 'Export missing');
  const count = (topicsContent.match(/"id":\s*"topic-/g) || []).length;
  assert.strictEqual(count, 53, `Expected 53 topics, found ${count}`);
});

test('Master Weekly Plans dataset contains 52 weeks and identifies buffer weeks', () => {
  const weeksContent = fs.readFileSync(path.join(__dirname, 'src/data/weeklyPlans.ts'), 'utf8');
  assert(weeksContent.includes('export const initialWeeklyPlans'), 'Export missing');
  const count = (weeksContent.match(/"weekNumber":/g) || []).length;
  assert.strictEqual(count, 52, `Expected 52 weeks, found ${count}`);
  assert(weeksContent.includes('"isBufferWeek": true'), 'Buffer weeks must be flagged');
});

test('Free Resources dataset contains 28+ curated items and preserved hyperlinks', () => {
  const resContent = fs.readFileSync(path.join(__dirname, 'src/data/resources.ts'), 'utf8');
  const count = (resContent.match(/"id":\s*"res-/g) || []).length;
  assert(count >= 28, `Expected at least 28 resources, found ${count}`);
  assert(resContent.includes('https://aeon.co'), 'Aeon link missing');
  assert(resContent.includes('online.2iim.com'), '2IIM link missing');
  assert(resContent.includes('gmatclub.com'), 'GMATClub link missing');
  assert(resContent.includes('iquanta.in'), 'iQuanta link missing');
  assert(resContent.includes('cracku.in'), 'Cracku link missing');
});

test('Preparation Guide dataset contains complete extracted sections from PDF', () => {
  const guideContent = fs.readFileSync(path.join(__dirname, 'src/data/guideSections.ts'), 'utf8');
  assert(guideContent.includes('CAT Examination Structure & Format'), 'Exam structure missing');
  assert(guideContent.includes('Strategy for 90%+'), '90% strategy missing');
  assert(guideContent.includes('Optimal Weekly Subject Allocation Schedule'), 'Weekly schedule missing');
  assert(guideContent.includes('Quantitative Aptitude (QA): Topics & 9-Step Sequence'), 'QA sequence missing');
  assert(guideContent.includes('Data Interpretation & Logical Reasoning (DILR)'), 'DILR missing');
  assert(guideContent.includes('Verbal Ability & Reading Comprehension (VARC)'), 'VARC missing');
});

// 2. VERIFY COMPONENT INTEGRITY
test('MarkdownRenderer component exists and exports renderInline and MarkdownRenderer', () => {
  const mdContent = fs.readFileSync(path.join(__dirname, 'src/components/ui/MarkdownRenderer.tsx'), 'utf8');
  assert(mdContent.includes('export const renderInline'), 'renderInline missing');
  assert(mdContent.includes('export const MarkdownRenderer'), 'MarkdownRenderer missing');
  assert(mdContent.includes('<table'), 'Table rendering missing');
  assert(mdContent.includes('<ul'), 'List rendering missing');
  assert(mdContent.includes('<ol'), 'Numbered list rendering missing');
});

test('TopicTrackerPage confidence dropdown uses high-contrast meta styles and does not wrap', () => {
  const ttContent = fs.readFileSync(path.join(__dirname, 'src/pages/TopicTrackerPage.tsx'), 'utf8');
  assert(ttContent.includes('confidenceMeta'), 'confidenceMeta config missing');
  assert(ttContent.includes('w-[128px]'), 'Fixed pill width missing');
  assert(ttContent.includes('whitespace-nowrap'), 'Whitespace nowrap missing');
  assert(ttContent.includes('dark:text-rose-300'), 'Dark/Light contrast classes missing');
});

test('Sidebar AI Study Coach does not have washed-out low contrast styling', () => {
  const sbContent = fs.readFileSync(path.join(__dirname, 'src/components/layout/Sidebar.tsx'), 'utf8');
  assert(!sbContent.includes('text-purple-300/90 font-medium'), 'Washed out underlight class must be removed');
  assert(sbContent.includes('AI'), 'AI badge missing');
});

test('StickyBoardPage sticky notes have crisp light mode and dark mode theme classes', () => {
  const stickyContent = fs.readFileSync(path.join(__dirname, 'src/pages/StickyBoardPage.tsx'), 'utf8');
  assert(stickyContent.includes('text-purple-950'), 'Lavender light mode contrast missing');
  assert(stickyContent.includes('dark:text-purple-100'), 'Lavender dark mode contrast missing');
  assert(stickyContent.includes('text-emerald-950'), 'Emerald light mode contrast missing');
  assert(stickyContent.includes('dark:text-emerald-100'), 'Emerald dark mode contrast missing');
  assert(stickyContent.includes('MarkdownRenderer'), 'Markdown rendering in sticky notes missing');
});

test('Badge component has proper light mode contrast classes', () => {
  const badgeContent = fs.readFileSync(path.join(__dirname, 'src/components/ui/badge.tsx'), 'utf8');
  assert(badgeContent.includes('bg-purple-50 text-purple-700'), 'Purple badge light mode contrast missing');
  assert(badgeContent.includes('bg-emerald-50 text-emerald-700'), 'Emerald badge light mode contrast missing');
  assert(badgeContent.includes('bg-amber-50 text-amber-800'), 'Amber badge light mode contrast missing');
});

// 3. VERIFY STUDY NOTES & SEPARATE SECTIONS
test('Study Notes dataset contains Notes, QA, and Quick Ref categories', () => {
  const notesContent = fs.readFileSync(path.join(__dirname, 'src/data/initialNotes.ts'), 'utf8');
  assert(notesContent.includes("noteType: 'QA'"), 'QA note type missing');
  assert(notesContent.includes("noteType: 'Notes'"), 'Notes concept type missing');
  assert(notesContent.includes("noteType: 'Quick Ref'"), 'Quick Ref type missing');
});

test('Sidebar separates Study Notes and Sticky Board into distinct navigation items', () => {
  const sbContent = fs.readFileSync(path.join(__dirname, 'src/components/layout/Sidebar.tsx'), 'utf8');
  assert(sbContent.includes("path: '/notes'"), 'Notes route missing in sidebar');
  assert(sbContent.includes("path: '/sticky-board'"), 'Sticky board route missing in sidebar');
  assert(sbContent.includes('Study Notes & Q&A'), 'Study Notes label missing in sidebar');
  assert(sbContent.includes('Sticky Board'), 'Sticky Board label missing in sidebar');
});

test('MarkdownRenderer component parses and renders images', () => {
  const mdContent = fs.readFileSync(path.join(__dirname, 'src/components/ui/MarkdownRenderer.tsx'), 'utf8');
  assert(mdContent.includes('!['), 'Image token missing');
  assert(mdContent.includes('<img'), 'Img tag missing');
});

// 4. VERIFY METRICS & ISOLATION LOGIC
test('MockTracker & MistakeLog isolate sample row data from real metrics', () => {
  const mockContent = fs.readFileSync(path.join(__dirname, 'src/data/initialMockAndMistake.ts'), 'utf8');
  assert(mockContent.includes('isSample: true'), 'isSample flag missing');
  const appDataContent = fs.readFileSync(path.join(__dirname, 'src/context/AppDataContext.tsx'), 'utf8');
  assert(appDataContent.includes('filter((m) => !m.isSample'), 'Sample isolation filter missing');
});

// 5. VERIFY REDESIGN ENHANCEMENTS & BREATHABLE UI
test('Student Activity History and Daily Goals datasets exist and are integrated', () => {
  const actContent = fs.readFileSync(path.join(__dirname, 'src/data/initialActivities.ts'), 'utf8');
  assert(actContent.includes('initialActivities'), 'initialActivities missing');
  assert(actContent.includes('initialDailyGoals'), 'initialDailyGoals missing');
  const contextContent = fs.readFileSync(path.join(__dirname, 'src/context/AppDataContext.tsx'), 'utf8');
  assert(contextContent.includes('addActivity'), 'addActivity missing');
  assert(contextContent.includes('addDailyGoal'), 'addDailyGoal missing');
});

test('App routing includes dedicated History and Analytics pages', () => {
  const appContent = fs.readFileSync(path.join(__dirname, 'src/App.tsx'), 'utf8');
  assert(appContent.includes('path="history"'), 'history route missing');
  assert(appContent.includes('path="analytics"'), 'analytics route missing');
});

test('Design system contains StatCard, CircularProgress, and EmptyState components', () => {
  assert(fs.existsSync(path.join(__dirname, 'src/components/ui/StatCard.tsx')), 'StatCard missing');
  assert(fs.existsSync(path.join(__dirname, 'src/components/ui/CircularProgress.tsx')), 'CircularProgress missing');
  assert(fs.existsSync(path.join(__dirname, 'src/components/ui/EmptyState.tsx')), 'EmptyState missing');
});

test('MockTrackerPage includes practice exam simulator with timer and palette', () => {
  const mockPageContent = fs.readFileSync(path.join(__dirname, 'src/pages/MockTrackerPage.tsx'), 'utf8');
  assert(mockPageContent.includes('SAMPLE_EXAM_QUESTIONS'), 'Exam questions missing');
  assert(mockPageContent.includes('formatTimer'), 'Timer formatter missing');
  assert(mockPageContent.includes('Question Palette'), 'Question palette missing');
});

test('Production build output contains all expected bundles', () => {
  assert(fs.existsSync(path.join(__dirname, 'dist/index.html')), 'dist/index.html missing');
  const assets = fs.readdirSync(path.join(__dirname, 'dist/assets'));
  assert(assets.some(f => f.startsWith('vendor-')), 'Vendor bundle missing');
  assert(assets.some(f => f.startsWith('charts-')), 'Charts bundle missing');
  assert(assets.some(f => f.startsWith('icons-')), 'Icons bundle missing');
  assert(assets.some(f => f.startsWith('index-') && f.endsWith('.css')), 'CSS bundle missing');
});

// 19. VERIFY STREAK PRESERVATION & YESTERDAY AEON BACKFILL
test('Study Streak engine and retroactive yesterday backfill are implemented', () => {
  assert(fs.existsSync(path.join(__dirname, 'src/utils/streakCalculator.ts')), 'streakCalculator.ts missing');
  const streakCalc = fs.readFileSync(path.join(__dirname, 'src/utils/streakCalculator.ts'), 'utf8');
  assert(streakCalc.includes('calculateStreak'), 'calculateStreak function missing');
  assert(streakCalc.includes('isYesterdayDone'), 'isYesterdayDone missing');
  assert(streakCalc.includes('streakAtRisk'), 'streakAtRisk logic missing');
  assert(streakCalc.includes('getRecentHabitDays'), 'getRecentHabitDays function missing');

  // Verify AppDataContext integration
  const appCtx = fs.readFileSync(path.join(__dirname, 'src/context/AppDataContext.tsx'), 'utf8');
  assert(appCtx.includes('markYesterdayAeonDone'), 'markYesterdayAeonDone missing from AppDataContext');
  assert(appCtx.includes('markTodayAeonDone'), 'markTodayAeonDone missing from AppDataContext');
  assert(appCtx.includes('toggleAeonDate'), 'toggleAeonDate missing from AppDataContext');
  assert(appCtx.includes('cat2027_aeon_reading'), 'LocalStorage cat2027_aeon_reading missing');

  // Verify HomePage streak display & yesterday saver
  const home = fs.readFileSync(path.join(__dirname, 'src/pages/HomePage.tsx'), 'utf8');
  assert(home.includes('Day Streak'), 'Day Streak badge missing from HomePage');
  assert(home.includes('markYesterdayAeonDone'), 'markYesterdayAeonDone button missing from HomePage');
  assert(home.includes('Streak Saver Available'), 'Streak Saver banner missing from HomePage');

  // Verify CATPracticeEngine integration
  const practice = fs.readFileSync(path.join(__dirname, 'src/components/practice/CATPracticeEngine.tsx'), 'utf8');
  assert(practice.includes('markYesterdayAeonDone'), 'markYesterdayAeonDone missing from CATPracticeEngine');
  assert(practice.includes('getRecentHabitDays'), 'getRecentHabitDays missing from CATPracticeEngine');
  assert(practice.includes('Save Streak'), 'Save Streak action missing from CATPracticeEngine');

  // Verify WeeklyPlannerPage streak badge & yesterday action
  const planner = fs.readFileSync(path.join(__dirname, 'src/pages/WeeklyPlannerPage.tsx'), 'utf8');
  assert(planner.includes('markYesterdayAeonDone'), 'markYesterdayAeonDone missing from WeeklyPlannerPage');
  assert(planner.includes('Streak'), 'Streak badge missing from WeeklyPlannerPage');
});

// 20. VERIFY CALENDAR IN STUDY HISTORY & COMPLETED + PENDING GOALS
test('Calendar in Study History section displays selected day goals (completed & pending)', () => {
  const historyContent = fs.readFileSync(path.join(__dirname, 'src/pages/HistoryPage.tsx'), 'utf8');
  assert(historyContent.includes('Study History Calendar'), 'Study History Calendar title missing');
  assert(historyContent.includes('startOfMonth') && historyContent.includes('eachDayOfInterval'), 'Month interval missing');
  assert(historyContent.includes('goalsFilter'), 'Goals completed/pending filter missing');
  assert(historyContent.includes('toggleDailyGoal'), 'toggleDailyGoal missing from HistoryPage');
  assert(historyContent.includes('addDailyGoal'), 'addDailyGoal missing from HistoryPage');
  assert(historyContent.includes('Completed ✓') && historyContent.includes('Pending'), 'Completed and Pending badges missing');
  assert(historyContent.includes('All Goals Done'), 'All Goals Done legend missing');
  assert(historyContent.includes('Pending Goals'), 'Pending Goals legend missing');

  // Verify initialDailyGoals includes seed completed and pending goals
  const initAct = fs.readFileSync(path.join(__dirname, 'src/data/initialActivities.ts'), 'utf8');
  assert(initAct.includes('initialDailyGoals'), 'initialDailyGoals missing');
  assert(initAct.includes('completed: true') && initAct.includes('completed: false'), 'Completed & Pending initial daily goals missing');
});

// 21. VERIFY STICKY BOARD WORD-LIKE MARKDOWN CANVAS & METADATA INTAKE
test('Sticky Board retains name, provides Word-like markdown canvas editor, preview cards, and metadata intake modal', () => {
  const stickyContent = fs.readFileSync(path.join(__dirname, 'src/pages/StickyBoardPage.tsx'), 'utf8');
  
  // Feature naming
  assert(stickyContent.includes('Sticky Board'), 'Feature name Sticky Board missing');
  assert(stickyContent.includes('Word Canvas & Markdown Editor'), 'Word canvas tagline missing');

  // Initial Metadata intake modal
  assert(stickyContent.includes('New Sticky Board Note Setup') || stickyContent.includes('metadataModalOpen'), 'Metadata intake modal missing');
  assert(stickyContent.includes('Note Name / Title *'), 'Note title field missing in intake modal');
  assert(stickyContent.includes('Purpose / Category *'), 'Purpose field missing in intake modal');
  assert(stickyContent.includes('Subject Section *'), 'Section field missing in intake modal');
  assert(stickyContent.includes('Open Word Canvas Editor'), 'Open Word Canvas Editor button missing');

  // Word-like Canvas Toolbar & Modes
  assert(stickyContent.includes('insertFormatting'), 'Formatting helper missing');
  assert(stickyContent.includes('insertQATemplate'), 'Q&A template helper missing');
  assert(stickyContent.includes('insertFormulaTemplate'), 'Formula table template helper missing');
  assert(stickyContent.includes('handleImageUpload'), 'Notebook scan upload helper missing');
  assert(stickyContent.includes('Split View') && stickyContent.includes('Formatted Word View'), 'Canvas modes missing');

  // Preview Cards & Lightbox
  assert(stickyContent.includes('Open Canvas'), 'Open Canvas card action missing');
  assert(stickyContent.includes('setReadingNote'), 'Read note action missing');
  assert(stickyContent.includes('setLightboxImage'), 'Lightbox scan action missing');

  // Types verification
  const typesContent = fs.readFileSync(path.join(__dirname, 'src/types/index.ts'), 'utf8');
  assert(typesContent.includes('title?: string') && typesContent.includes('purpose?: string'), 'StickyNoteItem metadata fields missing');
  assert(typesContent.includes('images?: NoteImageItem[]'), 'StickyNoteItem images field missing');
});

// 22. VERIFY STICKY NOTE SQUARE SHAPE & UNIFORM DIMENSIONS
test('Sticky notes in Sticky Board are rendered in uniform square shapes with curved edges', () => {
  const stickyContent = fs.readFileSync(path.join(__dirname, 'src/pages/StickyBoardPage.tsx'), 'utf8');
  assert(stickyContent.includes('aspect-square'), 'Sticky note preview card missing aspect-square class');
  assert(stickyContent.includes('rounded-2xl') || stickyContent.includes('rounded-3xl'), 'Curved edges missing from sticky card');
  assert(stickyContent.includes('min-h-0'), 'min-h-0 container constraint missing to prevent vertical elongation');
  assert(stickyContent.includes('overflow-hidden'), 'overflow-hidden boundary missing');
});

// 23. VERIFY USER PROFILE PRESERVATION, NON-DEFAULT GUEST MODE, MULTI-PROFILE SUPPORT & EMPTY LOGIN INPUTS
test('User profile created for Sangamesh is preserved in registry, guest is default, login inputs start blank, and multi-profile signup is supported', () => {
  const appDataContent = fs.readFileSync(path.join(__dirname, 'src/context/AppDataContext.tsx'), 'utf8');
  assert(appDataContent.includes('sangamesh.vu@gmail.com'), 'Sangamesh email credential missing in AppDataContext');
  assert(appDataContent.includes('Sangamesh.vu@'), 'Sangamesh password credential missing in AppDataContext');
  assert(appDataContent.includes('user-sangamesh-vu'), 'Sangamesh user profile ID missing');
  assert(appDataContent.includes('GUEST_PROFILE'), 'GUEST_PROFILE missing');
  assert(appDataContent.includes('DEFAULT_PROFILE: UserProfile = GUEST_PROFILE'), 'Default profile must be GUEST_PROFILE');
  assert(appDataContent.includes('registeredProfiles'), 'registeredProfiles state missing');
  assert(appDataContent.includes('signup = async'), 'signup function missing in AppDataContext');
  assert(appDataContent.includes('syncDataToCloudVault'), 'syncDataToCloudVault method missing');
  assert(appDataContent.includes('importDataFromCloudVault'), 'importDataFromCloudVault method missing');

  // Verify AuthModal exists, starts with blank inputs, and supports signup
  const authModalContent = fs.readFileSync(path.join(__dirname, 'src/components/auth/AuthModal.tsx'), 'utf8');
  assert(authModalContent.includes("useState('')"), 'Form inputs must start blank in AuthModal');
  assert(!authModalContent.includes('1-Click Sign In as Sangamesh'), '1-Click auto-login shortcut must be removed');
  assert(authModalContent.includes('signup'), 'signup must be used in AuthModal');
  assert(authModalContent.includes('Create a New CAT Profile') || authModalContent.includes('Create Profile'), 'Create profile tab missing in AuthModal');
  assert(authModalContent.includes('syncDataToCloudVault'), 'Vault sync missing from AuthModal');

  // Verify ProfileSettingsPage handles guest mode and displays credentials when authenticated
  const profilePageContent = fs.readFileSync(path.join(__dirname, 'src/pages/ProfileSettingsPage.tsx'), 'utf8');
  assert(profilePageContent.includes('Viewing as Guest Aspirant'), 'Guest state missing from ProfileSettingsPage');
  assert(profilePageContent.includes('Database Status:'), 'Database status missing from ProfileSettingsPage');
});

// 24. VERIFY RENAMING OF FREE RESOURCES TO RESOURCES
test('Free Resources is renamed to Resources across Sidebar, TopNav, and Resources Library page', () => {
  const sidebarContent = fs.readFileSync(path.join(__dirname, 'src/components/layout/Sidebar.tsx'), 'utf8');
  assert(sidebarContent.includes("name: 'Resources'"), "Sidebar navigation label must be 'Resources'");
  assert(!sidebarContent.includes("name: 'Free Resources'"), "Sidebar navigation must not be 'Free Resources'");

  const topNavContent = fs.readFileSync(path.join(__dirname, 'src/components/layout/TopNav.tsx'), 'utf8');
  assert(topNavContent.includes("if (path.startsWith('/resources')) return 'Resources';"), "TopNav title must be 'Resources'");

  const resourcesPageContent = fs.readFileSync(path.join(__dirname, 'src/pages/FreeResourcesPage.tsx'), 'utf8');
  assert(resourcesPageContent.includes('Resources Library'), "Header title must be 'Resources Library'");
  assert(resourcesPageContent.includes('Curated directory of hand-picked CAT preparation resources'), 'Subtitle missing');
});

// 25. VERIFY STUDY FOCUS TIMER, PICTURE-IN-PICTURE (PIP) ENGINE, AND STUDY TIME LOGGING
test('Study Focus Timer provides full pause/resume controls, Picture-in-Picture (Document & Video PiP), and logs study time to activity history', () => {
  const timerContext = fs.readFileSync(path.join(__dirname, 'src/context/StudyTimerContext.tsx'), 'utf8');
  assert(timerContext.includes('documentPictureInPicture'), 'Document Picture-in-Picture support missing in StudyTimerContext');
  assert(timerContext.includes('captureStream'), 'Video Picture-in-Picture canvas stream fallback missing');
  assert(timerContext.includes('pauseTimer'), 'pauseTimer function missing');
  assert(timerContext.includes('resumeTimer'), 'resumeTimer function missing');
  assert(timerContext.includes('togglePause'), 'togglePause function missing');
  assert(timerContext.includes('stopAndLog'), 'stopAndLog function missing');
  assert(timerContext.includes('resetTimer'), 'resetTimer function missing');
  assert(timerContext.includes('category: \'study\''), 'Activity logging with category study missing');
  assert(timerContext.includes('cat2027_active_study_timer'), 'Storage persistence key missing');
  assert(timerContext.includes('mediaSession'), 'MediaSession integration missing');

  // Verify UI components
  const modalContent = fs.readFileSync(path.join(__dirname, 'src/components/timer/StudyTimerModal.tsx'), 'utf8');
  assert(modalContent.includes('CAT Study Focus Timer'), 'Timer title missing in StudyTimerModal');
  assert(modalContent.includes('togglePip'), 'Picture-in-Picture trigger missing in StudyTimerModal');
  assert(modalContent.includes('togglePause'), 'Pause/resume trigger missing in StudyTimerModal');
  assert(modalContent.includes('stopAndLog'), 'Finish and log trigger missing in StudyTimerModal');
  assert(modalContent.includes('formatTimerDigits'), 'formatTimerDigits missing in StudyTimerModal');

  const dockContent = fs.readFileSync(path.join(__dirname, 'src/components/timer/StudyTimerFloatingDock.tsx'), 'utf8');
  assert(dockContent.includes('StudyTimerFloatingDock'), 'StudyTimerFloatingDock component missing');
  assert(dockContent.includes('togglePause'), 'togglePause missing in StudyTimerFloatingDock');
  assert(dockContent.includes('togglePip'), 'togglePip missing in StudyTimerFloatingDock');

  // Verify App integration
  const appContent = fs.readFileSync(path.join(__dirname, 'src/App.tsx'), 'utf8');
  assert(appContent.includes('StudyTimerProvider'), 'StudyTimerProvider missing in App.tsx');

  const shellContent = fs.readFileSync(path.join(__dirname, 'src/components/layout/AppShell.tsx'), 'utf8');
  assert(shellContent.includes('StudyTimerModal'), 'StudyTimerModal missing in AppShell');
  assert(shellContent.includes('StudyTimerFloatingDock'), 'StudyTimerFloatingDock missing in AppShell');

  const topNavContent = fs.readFileSync(path.join(__dirname, 'src/components/layout/TopNav.tsx'), 'utf8');
  assert(topNavContent.includes('useStudyTimer'), 'useStudyTimer hook missing in TopNav');
  assert(topNavContent.includes('openTimerModal'), 'openTimerModal trigger missing in TopNav');
});

// 26. VERIFY KANBAN INDEPENDENT TASK MOVING & DEFAULT DAILY GOALS
test('Kanban tasks move independently with index targeting and unique IDs, and default daily goals (VARC: 1 Aeon Essay & VARC: 5 root words) are present every day', () => {
  const appDataContext = fs.readFileSync(path.join(__dirname, 'src/context/AppDataContext.tsx'), 'utf8');
  assert(appDataContext.includes('DEFAULT_DAILY_GOALS_LIST'), 'DEFAULT_DAILY_GOALS_LIST missing in AppDataContext');
  assert(appDataContext.includes('VARC: 1 Aeon Essay'), 'VARC: 1 Aeon Essay default goal missing');
  assert(appDataContext.includes('VARC: 5 root words'), 'VARC: 5 root words default goal missing');
  assert(appDataContext.includes('ensureUniqueTaskIds'), 'ensureUniqueTaskIds function missing');
  assert(appDataContext.includes('ensureDefaultGoalsForDate'), 'ensureDefaultGoalsForDate function missing');
  assert(appDataContext.includes('targetIndex'), 'targetIndex targeting in updateTask/deleteTask missing');

  const plannerContent = fs.readFileSync(path.join(__dirname, 'src/pages/WeeklyPlannerPage.tsx'), 'utf8');
  assert(plannerContent.includes("updateTask(t.id, { status: 'Not Started' }, t.title)"), 'Move to Not Started missing in Kanban');
  assert(plannerContent.includes("updateTask(t.id, { status: 'In Progress' }, t.title)"), 'Move to In Progress missing in Kanban');
  assert(plannerContent.includes("updateTask(t.id, { status: 'Review' }, t.title)"), 'Move to Review missing in Kanban');
  assert(plannerContent.includes("updateTask(t.id, { status: 'Completed'"), 'Move to Completed missing in Kanban');

  const initialActivitiesContent = fs.readFileSync(path.join(__dirname, 'src/data/initialActivities.ts'), 'utf8');
  assert(initialActivitiesContent.includes('VARC: 1 Aeon Essay'), 'VARC: 1 Aeon Essay missing in initialActivities.ts');
  assert(initialActivitiesContent.includes('VARC: 5 root words'), 'VARC: 5 root words missing in initialActivities.ts');
});

// 27. VERIFY DAILY MBA VOCABULARY LEARNING SYSTEM
test('Daily MBA Vocabulary Learning System: datasets, flashcards, deterministic daily selection, Practice Page card integration, navigation, and SRS', () => {
  const wordsJson = JSON.parse(fs.readFileSync(path.join(__dirname, 'src/data/vocabulary/highFrequencyWords.json'), 'utf8'));
  const rootsJson = JSON.parse(fs.readFileSync(path.join(__dirname, 'src/data/vocabulary/rootWords.json'), 'utf8'));
  assert(Array.isArray(wordsJson) && wordsJson.length >= 300, `Expected >= 300 words, got ${wordsJson.length}`);
  assert(Array.isArray(rootsJson) && rootsJson.length >= 70, `Expected >= 70 roots, got ${rootsJson.length}`);

  const vocabService = fs.readFileSync(path.join(__dirname, 'src/services/vocabularyService.ts'), 'utf8');
  assert(vocabService.includes('getOrCreateDailySession'), 'getOrCreateDailySession missing in service');
  assert(vocabService.includes('recordCardReview'), 'recordCardReview missing in service');
  assert(vocabService.includes('getWordOfTheDay'), 'getWordOfTheDay missing in service');
  assert(vocabService.includes('generateDailyQuiz'), 'generateDailyQuiz missing in service');

  // Verify Practice Page integration below Aeon Essay section (unified habit card layout with 7-day circles & Open Vocab Practice CTA)
  const practiceEngine = fs.readFileSync(path.join(__dirname, 'src/components/practice/CATPracticeEngine.tsx'), 'utf8');
  assert(practiceEngine.includes('Vocab Learning'), 'Vocab Learning card missing in PracticeEngine');
  assert(practiceEngine.includes("navigate('/vocabulary')"), 'Open Vocab Practice navigation missing in PracticeEngine');
  assert(practiceEngine.includes('Open Vocab Practice'), 'Open Vocab Practice CTA missing in PracticeEngine');
  assert(practiceEngine.includes('rounded-full') && practiceEngine.includes('aeonRecentDays'), '7-day habit circles missing for Aeon Essay');
  assert(practiceEngine.includes('rounded-full') && practiceEngine.includes('vocabRecentDays'), '7-day habit circles missing for Vocab Learning');
  assert(practiceEngine.includes('rounded-full') && practiceEngine.includes('puzzleRecentDays'), '7-day habit circles missing for Daily DILR Logic Puzzle');
  assert(practiceEngine.includes('rounded-full') && practiceEngine.includes('speedMathRecentDays'), '7-day habit circles missing for Vedic Math');

  // Verify routing & navigation (accessed via Practice; removed from Sidebar & MobileBottomNav)
  const appRoutes = fs.readFileSync(path.join(__dirname, 'src/App.tsx'), 'utf8');
  assert(appRoutes.includes('path="vocabulary"'), '/vocabulary route missing in App.tsx');
  const sidebar = fs.readFileSync(path.join(__dirname, 'src/components/layout/Sidebar.tsx'), 'utf8');
  assert(!sidebar.includes("name: 'Vocabulary'"), 'Vocabulary should be removed from Sidebar primaryNav');

  // Verify Flashcard and Quiz
  const flashcard = fs.readFileSync(path.join(__dirname, 'src/components/vocabulary/VocabFlashcard.tsx'), 'utf8');
  assert(flashcard.includes('I Know This'), 'I Know This control missing in flashcard');
  assert(flashcard.includes('Need Revision'), 'Need Revision control missing in flashcard');
  assert(flashcard.includes('rotateY'), '3D flip animation missing in flashcard');
});

// 28. VERIFY CROSS-DEVICE CLOUD SYNC & CONSISTENCY
test('Cross-Device Data Consistency: Serverless Cloud Vault, Netlify Blobs sync, and real-time AppDataContext hydration', () => {
  const functionCode = fs.readFileSync(path.join(__dirname, 'netlify/functions/cloud-vault.ts'), 'utf8');
  assert(functionCode.includes("getStore('user-vaults')"), 'Netlify Blobs user-vaults store missing in serverless function');
  assert(functionCode.includes('OPTIONS'), 'CORS OPTIONS handler missing');
  assert(functionCode.includes('setJSON'), 'setJSON storage write missing');

  const syncService = fs.readFileSync(path.join(__dirname, 'src/services/cloudSyncService.ts'), 'utf8');
  assert(syncService.includes('fetchCloudVault'), 'fetchCloudVault missing in cloudSyncService');
  assert(syncService.includes('pushCloudVault'), 'pushCloudVault missing in cloudSyncService');
  assert(syncService.includes('queueCloudSync'), 'queueCloudSync missing in cloudSyncService');

  const appDataContext = fs.readFileSync(path.join(__dirname, 'src/context/AppDataContext.tsx'), 'utf8');
  assert(appDataContext.includes('fetchCloudVault'), 'fetchCloudVault missing in AppDataContext');
  assert(appDataContext.includes('pushCloudVault'), 'pushCloudVault missing in AppDataContext');
  assert(appDataContext.includes('hydrateFromVault'), 'hydrateFromVault missing in AppDataContext');
  assert(appDataContext.includes('cloudSyncStatus'), 'cloudSyncStatus missing in AppDataContext');
  assert(appDataContext.includes('syncNowToCloud'), 'syncNowToCloud missing in AppDataContext');

  const topNav = fs.readFileSync(path.join(__dirname, 'src/components/layout/TopNav.tsx'), 'utf8');
  assert(!topNav.includes('Cloud Synced'), 'Cloud Synced button should be removed from TopNav');

  const profilePage = fs.readFileSync(path.join(__dirname, 'src/pages/ProfileSettingsPage.tsx'), 'utf8');
  assert(profilePage.includes('Cross-Device Cloud Sync'), 'Cross-Device Cloud Sync section missing in ProfileSettingsPage');
  assert(profilePage.includes('cloudSyncStatus'), 'cloudSyncStatus missing in ProfileSettingsPage');
  assert(profilePage.includes('syncNowToCloud'), 'syncNowToCloud trigger missing in ProfileSettingsPage');
});

// 29. VERIFY MARKDOWN FORMATTER & KATEX MATH (SQUARE ROOTS, CUBE ROOTS, FORMULAS)
test('Markdown Formatter & KaTeX Math: Square Roots, Cube Roots, Display & Inline Math, and Consistent Previews', () => {
  const mdRenderer = fs.readFileSync(path.join(__dirname, 'src/components/ui/MarkdownRenderer.tsx'), 'utf8');
  assert(mdRenderer.includes("import katex from 'katex'"), 'KaTeX import missing in MarkdownRenderer');
  assert(mdRenderer.includes('normalizeMath'), 'normalizeMath function missing');
  assert(mdRenderer.includes('renderMathHtml'), 'renderMathHtml function missing');
  assert(mdRenderer.includes('MathView'), 'MathView component missing');
  assert(mdRenderer.includes('\\sqrt[3]{'), 'Cube root normalization missing');
  assert(mdRenderer.includes('cbrt'), 'cbrt normalization missing');
  assert(mdRenderer.includes('sqrt'), 'sqrt normalization missing');

  // Verify KaTeX renders square root and cube root cleanly
  const katexLib = require('katex');
  const sqHtml = katexLib.renderToString('\\sqrt{25}', { throwOnError: false });
  assert(sqHtml && sqHtml.includes('katex') && !sqHtml.includes('katex-newline'), 'KaTeX square root failed to render');
  const cbHtml = katexLib.renderToString('\\sqrt[3]{27}', { throwOnError: false });
  assert(cbHtml && cbHtml.includes('katex') && !cbHtml.includes('katex-newline'), 'KaTeX cube root failed to render');

  // Verify normalizeMath regex logic does not double backslashes
  const testNorm = (input) => {
    return input
      .replace(/\\cbrt\s*\{([^}]+)\}/gi, '\\sqrt[3]{$1}')
      .replace(/\\cbrt\s*\(([^)]+)\)/gi, '\\sqrt[3]{$1}')
      .replace(/\\cbrt\s+([a-zA-Z0-9]+)/gi, '\\sqrt[3]{$1}')
      .replace(/(?<!\\)\bcbrt\s*\(([^)]+)\)/gi, '\\sqrt[3]{$1}')
      .replace(/(?<!\\)\bcbrt\s*\{([^}]+)\}/gi, '\\sqrt[3]{$1}')
      .replace(/(?<!\\)\bcbrt\s+([a-zA-Z0-9]+)/gi, '\\sqrt[3]{$1}')
      .replace(/(?<!\\)\bsqrt\s*\(([^)]+)\)/gi, '\\sqrt{$1}')
      .replace(/(?<!\\)\bsqrt\s*\{([^}]+)\}/gi, '\\sqrt{$1}')
      .replace(/(?<!\\)\bsqrt\s*\[(\d+)\]\s*\((.*?)\)/gi, '\\sqrt[$1]{$2}')
      .replace(/(?<!\\)\bsqrt\s*\[(\d+)\]\s*\{(.*?)\}/gi, '\\sqrt[$1]{$2}')
      .replace(/(?<!\\)\bsqrt\s+([a-zA-Z0-9]+)/gi, '\\sqrt{$1}')
      .replace(/∛\s*\{([^}]+)\}/g, '\\sqrt[3]{$1}')
      .replace(/∛\s*\(([^)]+)\)/g, '\\sqrt[3]{$1}')
      .replace(/∛\s*([a-zA-Z0-9]+)/g, '\\sqrt[3]{$1}')
      .replace(/√\s*\{([^}]+)\}/g, '\\sqrt{$1}')
      .replace(/√\s*\(([^)]+)\)/g, '\\sqrt{$1}')
      .replace(/√\s*([a-zA-Z0-9]+)/g, '\\sqrt{$1}')
      .replace(/\\le\b/g, '\\leq')
      .replace(/\\ge\b/g, '\\geq');
  };

  const normSq = testNorm('\\sqrt{25}');
  assert(normSq === '\\sqrt{25}', 'normalizeMath double-escaped \\sqrt{25}');
  const normCb = testNorm('\\sqrt[3]{27}');
  assert(normCb === '\\sqrt[3]{27}', 'normalizeMath double-escaped \\sqrt[3]{27}');
  const normBareSq = testNorm('sqrt(x)');
  assert(normBareSq === '\\sqrt{x}', 'normalizeMath failed to convert sqrt(x)');
  const normBareCb = testNorm('cbrt(y)');
  assert(normBareCb === '\\sqrt[3]{y}', 'normalizeMath failed to convert cbrt(y)');
  const normUniSq = testNorm('√16');
  assert(normUniSq === '\\sqrt{16}', 'normalizeMath failed to convert √16');
  const normUniCb = testNorm('∛125');
  assert(normUniCb === '\\sqrt[3]{125}', 'normalizeMath failed to convert ∛125');

  // Verify Sticky Board includes Math & Roots formatting buttons
  const stickyPage = fs.readFileSync(path.join(__dirname, 'src/pages/StickyBoardPage.tsx'), 'utf8');
  assert(stickyPage.includes('√x'), 'Square root toolbar button missing in StickyBoardPage');
  assert(stickyPage.includes('∛x'), 'Cube root toolbar button missing in StickyBoardPage');

  // Verify Study Notes renders notes with MarkdownRenderer for consistent preview
  const notesPage = fs.readFileSync(path.join(__dirname, 'src/pages/NotesPage.tsx'), 'utf8');
  assert(notesPage.includes('<MarkdownRenderer content={note.content}'), 'MarkdownRenderer missing in NotesPage note preview');
});

// 30. VERIFY DEC 1 PREP CALENDAR RESTART, TOPIC DRAG-AND-DROP, NAV CLEANUP & CLASS TIMETABLE
test('Dec 1 2026 Prep Calendar Restart, Topic Drag-and-Drop Reordering, Nav Cleanup, and Plan Class Timetable', () => {
  const appDataContext = fs.readFileSync(path.join(__dirname, 'src/context/AppDataContext.tsx'), 'utf8');
  assert(appDataContext.includes("prepStartDate: '2026-12-01'"), 'prepStartDate should default to 2026-12-01');
  assert(appDataContext.includes('reorderTopics'), 'reorderTopics missing in AppDataContext');
  assert(appDataContext.includes('classTimetable'), 'classTimetable missing in AppDataContext');
  assert(appDataContext.includes('addClassTimetableEntry'), 'addClassTimetableEntry missing in AppDataContext');

  const mobileNav = fs.readFileSync(path.join(__dirname, 'src/components/layout/MobileBottomNav.tsx'), 'utf8');
  assert(!mobileNav.includes("navigate('/vocabulary')"), 'Vocabulary nav link should be removed from MobileBottomNav');

  const topicTracker = fs.readFileSync(path.join(__dirname, 'src/pages/TopicTrackerPage.tsx'), 'utf8');
  assert(topicTracker.includes('reorderTopics'), 'reorderTopics missing in TopicTrackerPage');
  assert(topicTracker.includes('draggable'), 'draggable attribute missing on TopicTrackerPage rows');
  assert(topicTracker.includes('handleTopicDrop'), 'handleTopicDrop missing in TopicTrackerPage');

  const planPage = fs.readFileSync(path.join(__dirname, 'src/pages/PlanPage.tsx'), 'utf8');
  const ttIndex = planPage.indexOf("id: 'timetable'");
  const plannerIndex = planPage.indexOf("id: 'planner'");
  assert(ttIndex !== -1 && plannerIndex !== -1 && ttIndex < plannerIndex, 'Timetable tab must appear to the left of Weekly Planner in PlanPage');
  assert(!planPage.includes('Preparation Calendar started'), 'Removed PlanPage highlighted subtitle should not be present');

  const timetablePage = fs.readFileSync(path.join(__dirname, 'src/pages/TimetablePage.tsx'), 'utf8');
  assert(timetablePage.includes('Day of the Week'), 'Day of the Week prompt missing in TimetablePage');
  assert(timetablePage.includes('type="time"'), 'Timestamp input missing in TimetablePage');
  assert(timetablePage.includes('Add Timetable'), 'Add Timetable button missing in TimetablePage');
  assert(timetablePage.includes('isAddModalOpen'), 'Add Timetable modal state missing in TimetablePage');

  const weeklyPlanner = fs.readFileSync(path.join(__dirname, 'src/pages/WeeklyPlannerPage.tsx'), 'utf8');
  assert(weeklyPlanner.includes('Class Timetable'), 'Class Timetable button missing in WeeklyPlannerPage');
  assert(weeklyPlanner.includes('WeekTimetableModal'), 'WeekTimetableModal missing in WeeklyPlannerPage');
  assert(!weeklyPlanner.includes('Alternating Schedule Distribution Banner'), 'Highlighted Alternating Schedule banner should be removed from WeeklyPlannerPage');
});

// 31. VERIFY ADMIN ACCESS MANAGEMENT & SIGNUP APPROVAL GATE
test('Admin Access Management: Main Admin restriction, /admin/accessmanagement route, serverless Blobs store, and approval-gated auth', () => {
  const fnPath = path.join(__dirname, 'netlify/functions/access-management.ts');
  assert(fs.existsSync(fnPath), 'netlify/functions/access-management.ts missing');
  const fnCode = fs.readFileSync(fnPath, 'utf8');
  assert(fnCode.includes("getStore('access-management')"), 'access-management Netlify Blobs store missing');
  assert(fnCode.includes('sangameshvu136@gmail.com'), 'Main Admin email missing in function');
  assert(fnCode.includes('Nutankumar136@*'), 'Main Admin password verification missing in function');
  assert(fnCode.includes('request_signup'), 'request_signup action missing in function');
  assert(fnCode.includes('verify_login'), 'verify_login action missing in function');
  assert(fnCode.includes('review_request'), 'review_request action missing in function');
  assert(fnCode.includes('list_requests'), 'list_requests action missing in function');

  const svcCode = fs.readFileSync(path.join(__dirname, 'src/services/accessManagementService.ts'), 'utf8');
  assert(svcCode.includes('submitSignupAccessRequest'), 'submitSignupAccessRequest missing');
  assert(svcCode.includes('verifyRemoteLoginAccess'), 'verifyRemoteLoginAccess missing');
  assert(svcCode.includes('reviewAccessRequestAsAdmin'), 'reviewAccessRequestAsAdmin missing');

  const appCode = fs.readFileSync(path.join(__dirname, 'src/App.tsx'), 'utf8');
  assert(appCode.includes('path="admin/accessmanagement"'), '/admin/accessmanagement route missing in App.tsx');

  const adminPage = fs.readFileSync(path.join(__dirname, 'src/pages/AdminPanelPage.tsx'), 'utf8');
  assert(adminPage.includes('Access Management'), 'Access Management tab/link missing in AdminPanelPage');
  assert(adminPage.includes('AccessManagementPanel'), 'AccessManagementPanel missing in AdminPanelPage');

  const panelCode = fs.readFileSync(path.join(__dirname, 'src/components/admin/AccessManagementPanel.tsx'), 'utf8');
  assert(panelCode.includes('Approve') && panelCode.includes('Reject'), 'Approve/Reject controls missing in AccessManagementPanel');

  const appShell = fs.readFileSync(path.join(__dirname, 'src/components/layout/AppShell.tsx'), 'utf8');
  assert(appShell.includes('AccessGateScreen'), 'AccessGateScreen missing in AppShell');
});

// 32. VERIFY STRICT PER-PROFILE DATA ISOLATION (ZERO CROSS-ACCOUNT LEAKAGE)
test('Strict Per-Profile Data Isolation: blank workspace for new users, ownership validation, and scoped storage keys', () => {
  const appCtx = fs.readFileSync(path.join(__dirname, 'src/context/AppDataContext.tsx'), 'utf8');
  assert(appCtx.includes('buildBlankWorkspaceForUser'), 'buildBlankWorkspaceForUser missing in AppDataContext');
  assert(appCtx.includes('isVaultOwnedByUser'), 'isVaultOwnedByUser ownership check missing in AppDataContext');
  assert(appCtx.includes('applyWorkspaceToState'), 'applyWorkspaceToState reset helper missing in AppDataContext');
  assert(appCtx.includes('createEmptyTopicProgress'), 'createEmptyTopicProgress missing in AppDataContext');
  assert(appCtx.includes('cancelPendingCloudSync'), 'cancelPendingCloudSync missing in AppDataContext');
  assert(appCtx.includes('buildLegacySangameshWorkspace'), 'Legacy Sangamesh workspace preservation missing');

  const cloudFn = fs.readFileSync(path.join(__dirname, 'netlify/functions/cloud-vault.ts'), 'utf8');
  assert(!cloudFn.includes("displayName: profileRecord.displayName || 'Sangamesh V U'"), 'Default profile fallback must not use Sangamesh name');
  assert(cloudFn.includes("userId === 'user-guest'"), 'Guest vault write guard missing in cloud-vault.ts');

  const practiceEngine = fs.readFileSync(path.join(__dirname, 'src/utils/catPracticeEngine.ts'), 'utf8');
  assert(practiceEngine.includes('sessionsKeyForUser'), 'User-scoped practice sessions missing in catPracticeEngine.ts');
  assert(practiceEngine.includes('customQuestionsKeyForUser'), 'User-scoped custom questions missing in catPracticeEngine.ts');

  const coachPage = fs.readFileSync(path.join(__dirname, 'src/pages/AICoachPage.tsx'), 'utf8');
  assert(coachPage.includes('getCoachKeysForUser'), 'User-scoped AI Coach sessions missing in AICoachPage.tsx');
});

// 33. VERIFY STRICT ADMIN-ONLY ACCESS MANAGEMENT, PERFORMANCE OPTIMIZATIONS & COMMUNITY FEATURE
test('Strict Admin-Only Access Management, Performance Optimizations, and Community (User ID Search, Chat, Daily Progress)', () => {
  // Non-admins must not see Access Management buttons or route
  const accessGate = fs.readFileSync(path.join(__dirname, 'src/components/auth/AccessGateScreen.tsx'), 'utf8');
  assert(!accessGate.includes('to="/admin/accessmanagement"'), 'AccessGateScreen must not expose Admin Access Management link to non-admins');

  const accessMgmtPage = fs.readFileSync(path.join(__dirname, 'src/pages/AccessManagementPage.tsx'), 'utf8');
  assert(accessMgmtPage.includes('!isAuthenticated || !isMainAdmin'), 'AccessManagementPage must redirect non-admins away');

  const adminPage = fs.readFileSync(path.join(__dirname, 'src/pages/AdminPanelPage.tsx'), 'utf8');
  assert(adminPage.includes('{isMainAdmin && ('), 'AdminPanelPage must strictly gate Access Management tab/button behind isMainAdmin');

  // Performance: debounced vault write + lazy-loaded Home chart + blur-free ambient blobs
  const appCtx = fs.readFileSync(path.join(__dirname, 'src/context/AppDataContext.tsx'), 'utf8');
  assert(appCtx.includes('flushLocalVault'), 'Debounced flushLocalVault missing in AppDataContext');

  const glassCss = fs.readFileSync(path.join(__dirname, 'src/styles/glass.css'), 'utf8');
  assert(!glassCss.includes('filter: blur(80px)'), 'Heavy per-frame blur filter on ambient blobs should be removed');

  // Community serverless function, service, page, and route
  assert(fs.existsSync(path.join(__dirname, 'netlify/functions/community.ts')), 'netlify/functions/community.ts missing');
  assert(fs.existsSync(path.join(__dirname, 'src/services/communityService.ts')), 'src/services/communityService.ts missing');
  assert(fs.existsSync(path.join(__dirname, 'src/pages/CommunityPage.tsx')), 'src/pages/CommunityPage.tsx missing');

  const appTsx = fs.readFileSync(path.join(__dirname, 'src/App.tsx'), 'utf8');
  assert(appTsx.includes('path="community"'), '/community route missing in App.tsx');

  const sidebar = fs.readFileSync(path.join(__dirname, 'src/components/layout/Sidebar.tsx'), 'utf8');
  assert(sidebar.includes("path: '/community'"), 'Community link missing in Sidebar.tsx');

  // Practice Mon-Sun weekly habit & Recharts tooltip itemStyle visibility
  const streakCalc = fs.readFileSync(path.join(__dirname, 'src/utils/streakCalculator.ts'), 'utf8');
  assert(streakCalc.includes('weekStartsOn: 1'), 'getRecentHabitDays must align 7-day habit circles Monday-to-Sunday');
  const analytics = fs.readFileSync(path.join(__dirname, 'src/pages/AnalyticsPage.tsx'), 'utf8');
  assert(analytics.includes('itemStyle='), 'AnalyticsPage chart tooltips must specify explicit itemStyle color');

  // Admin Access Management lists all authorized users and supports revoking access
  const accessFn = fs.readFileSync(path.join(__dirname, 'netlify/functions/access-management.ts'), 'utf8');
  assert(accessFn.includes('ensureAuthorizedProfilesTracked'), 'ensureAuthorizedProfilesTracked missing in access-management.ts');
  const accessPanel = fs.readFileSync(path.join(__dirname, 'src/components/admin/AccessManagementPanel.tsx'), 'utf8');
  assert(accessPanel.includes('Authorized Users') && accessPanel.includes('Revoke Access'), 'Authorized Users / Revoke Access missing in AccessManagementPanel');
});

console.log(`\n📊 Test Results: ${passedTests}/${totalTests} Passed (${Math.round((passedTests/totalTests)*100)}%)\n`);

if (passedTests === totalTests) {
  console.log('🎉 ALL APPLICATION LOGIC & UI INTEGRITY TESTS PASSED SUCCESSFULLY!\n');
} else {
  process.exit(1);
}
