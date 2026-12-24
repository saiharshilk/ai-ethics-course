// All visible copy for the site lives here. Edit text in this file; components only lay it out.
// Facts must match curriculum/ in the repo. Tool age rules must be rechecked before changing `checked`.

export type Link = { label: string; href: string };

export const checked = 'November 30, 2026';
export const checkedISO = '2026-11-30';
export const email = 'ultimateblooko@gmail.com';
export const repo = 'https://github.com/saiharshilk/ai-ethics-course';
// Opens Gmail's compose window in a new tab, addressed to us. (A plain mailto link does nothing without a mail app.)
export const gmail = 'https://mail.google.com/mail/?view=cm&fs=1&to=ultimateblooko%40gmail.com&su=Question%20about%20Coworkshop';
export const reach = {
  title: 'Reach out',
  line: 'Questions about the workshop? Write to us. No question is too small.',
  button: 'Write to us in Gmail',
  note: 'Opens Gmail in a new tab. No Gmail? Copy our address:',
};

export const meta = {
  name: 'Coworkshop', motto: 'AI ethics. Who gets a say?',
  status: 'Proposed for Burch Library. Date pending.',
};

export const pages = [
  {path:'/', nav:'Home', title:'AI ethics. Who gets a say?', blurb:'A free, student-led lesson for middle and high school students.', points:['Burch Library','Collierville']},
  {path:'/program', nav:'Program', title:'The lesson', blurb:'One hour of true stories, two votes and a fairness puzzle.', points:['slides','chatbots','bias','fairness','privacy','deepfakes','feeds']},
  {path:'/safety', nav:'Safety & Ethics', title:'Safety and ethics', blurb:'How we protect privacy and discuss AI responsibly.', points:['no tools','no accounts','consent']},
  {path:'/families', nav:'Families', title:'For families', blurb:'Who can attend and what to bring.', points:['age','cost','devices']},
  {path:'/library', nav:'Library', title:'For Burch Library', blurb:'Program outline, teaching materials and room setup.', points:['slides','projector','proposal']},
  {path:'/about', nav:'About', title:'Meet the presenters', blurb:'Sai and Siddharth share what they wish students knew about AI.', points:['presenters']},
  {path:'/faq', nav:'FAQ', title:'Common questions', blurb:'Find answers about the workshop.', points:['questions']},
];
export const pageMeta: Record<string,{title:string;description:string}> = {
  ...Object.fromEntries(pages.map(p => [p.path,{title:p.title+' | Coworkshop',description:p.blurb}])),
  '/accessibility': {title:'Accessibility | Coworkshop',description:'Keyboard, motion and sound settings.'},
};

export const hero = {
  lines:['AI ethics.', 'Who gets', 'a say?'],
  quote:['A robot boat won by', 'never', 'finishing the race. Why?'],
  sub:'A free, one-hour lesson for middle and high school students.',
  facts:['Free','60 minutes','No devices needed','Burch Library'],
  badge:'Ethics first ✦ Scroll ✦ Ethics first ✦ Scroll ✦ ',
  badgeLabel:'Scroll to the lesson themes',
  art:'A marble bust and a robot face each other across a dark gallery.',
  between:['The machine is fast.', 'Judgment is ours.'],
  every:['The machine did', 'exactly', ' what we asked.'],
};
export const pillars = [
  {key:'ethics',name:'Fairness',line:'Two people can check the same AI, disagree about whether it’s fair, and both be right.',link:{label:'Explore the lesson',href:'/program'}},
  {key:'knowledge',name:'Bluffing',line:'Why would a chatbot make something up instead of saying “I don’t know”?',link:{label:'See the examples',href:'/program'}},
  {key:'building',name:'Privacy',line:'Your ZIP code, full birth date and sex are often enough to point to just you.',link:{label:'Read our approach',href:'/safety'}},
];
export const outcomes = ['What is it really measuring?', 'Who does it get wrong?', 'Who decided that was okay?'];
export const promises = ['Prepared examples only','No live AI demonstrations','No accounts or coding','No personal information required','Participation is optional'].map(text=>({text,note:'',href:'/safety'}));

export const nextSteps: Link[] = [
  { label: 'See the program', href: '/program' },
  { label: 'Read our safety approach', href: '/safety' },
  { label: 'For the library', href: '/library' },
];

export const lessons = {
  program: {
    title:'AI ethics', intro:'AI often goes wrong while doing exactly what it was told. In one hour, students work out why, using true stories about a counting horse, a boat that wouldn’t finish its race and an AI that was fair and unfair at the same time.',
    heading:'The hour at a glance',
    rows:[
      ['0–8 min · Right for the wrong reason','A horse that did math, then a game where the whole room acts as the chatbot.'],
      ['8–18 min · Why AI goes wrong','Why bluffing beats “I don’t know,” how lawyers cited court cases that never happened, and what a wolf-spotting AI was really looking at.'],
      ['18–33 min · The fairness puzzle','Students stand up to vote on whether an AI is fair, look at it from the other side, and vote again. Then they see the same argument in real courts, and the math that says nobody can have it all.'],
      ['33–36 min · Careful what you ask for','A game-playing AI beats human scores without ever finishing the race, and the room plays its own version.'],
      ['36–42 min · Being found, being fooled','A card game that finds one hidden person in four clues, what a photo gives away, and how fake videos help people caught on real ones.'],
      ['42–52 min · Build a feed, then break it','Groups design a video app’s goal, then swap and try to cheat it.'],
      ['52–60 min · You and AI','What happened when students practiced math with a chatbot, how one student got companies to fix their software, and three questions to keep.'],
    ],
  },
  safety: {
    title:'Safety and ethics', intro:'The presenters use prepared slides, true stories with published sources and one made-up puzzle. Nobody opens an AI service, demonstrates a product or writes code.',
    heading:'During the lesson',
    rows:[
      ['Privacy','Students can answer, listen or pass. We ask everyone to leave real names, messages and photos out of the discussion.'],
      ['Schoolwork','We look at research on students who used AI to practice math, and ask everyone to follow their own teacher’s rules and say how AI helped them.'],
      ['Consent','We talk about how deepfakes affect trust without showing any. No real person’s photo or video is used.'],
      ['Hard topics','Some stories involve race, health care and the courts. We stick to what the research found and never ask anyone to speak for a group. Nothing graphic is shown.'],
      ['Honest about limits','Every real story lists its source in our teaching script. When experts disagree, we say so.'],
    ],
  },
  families: {
    title:'For families', intro:'Middle and high school students are welcome, including beginners. The proposed program is free and lasts one hour.',
    heading:'What to expect',
    rows:[
      ['What to bring','Students can leave laptops and phones at home. They need no accounts, software or prior AI experience.'],
      ['How students participate','Students guess, vote and work in small groups. Nobody is called on, and listening is fine too.'],
      ['After the lesson','Ask your student why the robot boat never finished the race, and what their own video feed might be scoring.'],
      ['Scheduling','The proposal is awaiting library approval. A date and registration details have yet to be confirmed.'],
    ],
  },
  library: {
    title:'Burch Library', intro:'AI ethics. Who gets a say? A proposed one-hour presentation for middle and high school students at the Lucius E. and Elsie C. Burch, Jr. Library in Collierville.',
    heading:'Program details',
    rows:[
      ['Format','One free session with prepared slides, two room votes, short group activities and questions. Sai Konchada and Siddharth Sivaraman lead the lesson.'],
      ['Learning goals','Students learn why chatbots make things up, how an AI can be biased without being told anyone’s race, why an AI usually can’t pass every test of fairness, when AI help gets in the way of learning, and what to ask about any system that makes decisions about them.'],
      ['Technology','The offline presentation runs on a presenter laptop connected to a screen. No AI platforms, live tool demonstrations, programming or student devices are involved.'],
      ['Room setup','Seating facing a projector or display, with a little space to stand and move. No student workstations or internet connection are needed for the lesson.'],
      ['Status','Awaiting library review and scheduling.'],
    ],
  },
  about: {
    title:'Meet the presenters', intro:'We’re Sai Konchada and Siddharth Sivaraman, two high school students who think the interesting part of AI is what people ask it to do.',
    heading:'What we teach',
    rows:[
      ['Sai Konchada','Sai is conducting research in AI geolocation, which is about working out where a photo was taken. Sai leads the stories about chatbots, hospitals, courts and privacy.'],
      ['Siddharth Sivaraman','Siddharth is a frontend designer. Siddharth leads the counting horse, the fairness puzzle, the robot boat and the video feed activity.'],
      ['Why a library?','A library is where you go to find out whether something is true. One of our stories is about lawyers who asked a chatbot instead.'],
    ],
  },
};
export const faqPage = { h1: 'Questions, answered', intro: 'Search, then follow the link for the full detail.', search: 'Search questions', empty: 'No answer matches that. Try another word, or email us at', more: 'Full detail' };

export type Faq = { q: string; a: string; href: string; family?: boolean };

export const faqs: Faq[] = [
  {q:'Who can attend?',a:'Middle and high school students, including beginners.',href:'/families',family:true},
  {q:'When is the workshop?',a:'The proposed Burch Library session lasts one hour. Approval and scheduling are pending.',href:'/library',family:true},
  {q:'What does it cost?',a:'The workshop is free.',href:'/families',family:true},
  {q:'Do students need a laptop or an account?',a:'No. The presenters use prepared slides. Students can join the discussion without a device.',href:'/safety',family:true},
  {q:'Will anyone demonstrate AI tools?',a:'No. The lesson uses true stories and one made-up puzzle. It includes no live platforms or programming.',href:'/program',family:true},
  {q:'Is this about cyberbullying or screen time?',a:'No. It’s about how AI systems make decisions, why they go wrong and who gets to choose what they aim for.',href:'/program',family:true},
  {q:'Are the stories true?',a:'Yes, except the library book puzzle, which we made up. The teaching script lists a source for each real story.',href:'/program',family:false},
  {q:'Where are the slides?',a:'Open the AI ethics slideshow from the Program page.',href:'/program',family:false},
];

export const footer = {
  disclaimers: [
    'Coworkshop is an independent, student-led program. The Burch Library proposal is awaiting approval.',
    'This site uses no cookies, analytics or trackers.',
  ],
  promiseTitle: 'Our safety promise',
  credits: 'Marble bust: “marble_bust_01” from Poly Haven (CC0). 3D scenes (the robot figure, the little robot, the data pipeline, the AI chip and the Earth): from the Spline Community, shown here recoloured and cropped. The files do not name their creators. They play with Spline’s runtime and four open-licensed fonts (Roboto, Inter, Rubik, Manrope), all served from this site. Built with Astro, three.js and Lenis (MIT). Type: Bebas Neue, Instrument Serif, Inter and IBM Plex Mono (SIL Open Font License). AI tools helped write this site’s code and draft its text.',
  accessibility: 'Accessibility statement',
  contact: 'Contact',
  source: 'Source on GitHub',
};

export const accessibility = {
  h1: 'Accessibility statement',
  intro: 'We aim to meet WCAG 2.2 level AA. If something does not work for you, email us and we will fix it.',
  points: [
    ['Keyboard', 'Every control can be reached and used by keyboard, with a visible focus ring. Single-key shortcuts can be turned off in the menu.'],
    ['Motion', 'If your device asks for reduced motion, the intro, custom cursor, 3D movement and page transitions are switched off.'],
    ['Sound', 'The site is silent unless you turn sound on.'],
    ['Without scripts', 'All text stays readable with JavaScript turned off.'],
    ['Limits', 'The 3D scene is decoration with a text description. We have not yet tested with every screen reader.'],
  ],
};

export const ui = {
  skip: 'Skip to content',
  menu: 'Menu',
  close: 'Close',
  search: 'Search',
  searchPlaceholder: 'Search pages, topics and questions',
  searchEmpty: 'Nothing matches. Try “age”, “privacy” or “cost”.',
  soundOn: 'Turn ambient sound on',
  soundOff: 'Turn ambient sound off',
  shortcuts: 'Single-key shortcuts',
  shortcutsHelp: 'Arrow keys change page.',
  tip: 'Tip: ← → change page, ⌘K searches.',
  prev: 'Previous',
  next: 'Next',
  notFound: 'That page is not here. Use the navigation above, or search.',
};

// One model per page: who is on which page, and what they say.
export const models = {
  bust: { alt: 'A marble bust, turned toward the cursor, standing for human judgment.' },
  nexbot: { alt: 'NEXBOT, a friendly dark robot with LED eyes and a dotted smile.', say: 'Hello, families! No devices are needed for this lesson.' },
  cute: { alt: 'A small robot with two round eyes that follows your cursor.', say: 'Still stuck? Ask us. No question is too small.', touch: 'Email us in Gmail' },
};

// The Spline scenes the owner supplied, each on its own page.
export const scenes = {
  'data-flow': {
    title: 'How an AI learns from data',
    alt: 'An interactive scene: a small white creature in rippling rings, with a button and a draggable handle.',
    caption: 'Drag it. Click it. Data goes in and patterns come out. In the lesson, students see how a model learns from examples, and why that can go wrong.',
    hint: 'Interactive and optional: drag or click inside the frame.',
  },
  'earth-globe': {
    title: 'Where it starts',
    alt: 'A grey globe of the Earth, slowly turning.',
    caption: 'Proposed for Burch Library in Collierville, Tennessee.',
    hint: '',
  },
  'earth-clouds': {
    title: 'Open the box',
    alt: 'A glowing grey AI chip on a circuit board.',
    caption: 'AI is hardware, data and human choices. We open it up and question each part.',
    hint: '',
  },
} as const;
