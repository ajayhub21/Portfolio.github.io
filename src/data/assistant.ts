import type { Mood } from '../lib/expressions'
import { profile } from './profile'

/**
 * Knowledge base for the animated Ajay in the chat. He speaks in the first person.
 * Answers are matched by keyword in src/lib/assistant.ts, and no external AI service is called.
 * `**bold**` and line breaks are supported in responses.
 *
 * Only facts Ajay has published go here (this site, the resume, his earlier site). Questions he
 * hasn't answered publicly, such as salary or relationships, get a friendly "ask me directly".
 */

export const greeting =
  'Hi, I’m Ajay, well, the animated one. Ask me about my work, my projects or what I do for fun.'

export interface TopicAction {
  label: string
  href: string
  /** `section` scrolls this page, `external` opens a new tab, `download` saves a file. */
  kind: 'section' | 'external' | 'download' | 'direct'
}

export interface AssistantTopic {
  id: string
  keywords: string[]
  response: string
  /** How he reacts while answering. */
  mood: Mood
  /** Lower weight for broad topics so specific ones win, e.g. "testing experience" → testing. */
  weight?: number
  actions?: TopicAction[]
  /** Photos of him to show with the answer: file names in public/images/life. */
  photos?: string[]
  /** Questions offered next. */
  next?: string[]
}

const mailto = `mailto:${profile.email}`
const emailMe: TopicAction = { label: 'Email me', href: mailto, kind: 'direct' }
const getResume: TopicAction = { label: 'Download resume', href: profile.resumeUrl, kind: 'download' }
const instagram: TopicAction = { label: 'Instagram', href: 'https://www.instagram.com/ajay.__.aj/', kind: 'external' }
const linkedin: TopicAction = { label: 'LinkedIn', href: 'https://www.linkedin.com/in/ajay-r-btech/', kind: 'external' }
const github: TopicAction = { label: 'GitHub', href: 'https://github.com/ajayhub21', kind: 'external' }
const seeProjects: TopicAction = { label: 'See projects', href: '#projects', kind: 'section' }
const seeExperience: TopicAction = { label: 'See experience', href: '#experience', kind: 'section' }

/** Born June 2001, as published on the earlier version of this site. */
export function ageOn(date: Date): number {
  const beforeBirthday = date.getMonth() < 5 || (date.getMonth() === 5 && date.getDate() < 21)
  return date.getFullYear() - 2001 - (beforeBirthday ? 1 : 0)
}

export const assistantTopics: AssistantTopic[] = [
  // --- Small talk -----------------------------------------------------------
  {
    id: 'greeting',
    keywords: ['hi', 'hello', 'hey', 'hii', 'yo', 'vanakkam', 'namaste', 'good morning', 'good afternoon', 'good evening'],
    response: 'Hello! Good to see you here. What would you like to know?',
    mood: 'greet',
  },
  {
    id: 'how-are-you',
    keywords: ['how are you', 'how are you doing', 'how is it going', 'hows it going', 'whats up', 'how do you do'],
    response: 'Doing well, thanks for asking! I get to stand by the sea all day. What can I tell you?',
    mood: 'smile',
  },
  {
    id: 'identity',
    keywords: ['who are you', 'what are you', 'are you ai', 'are you a bot', 'are you real', 'are you human', 'are you a robot', 'chatbot', 'is this ai', 'is this really ajay'],
    response:
      'I’m the animated version of Ajay. My answers were written in advance and I match them to your question, so there’s no AI service behind me.\n\nTo reach the real Ajay, email works best.',
    mood: 'laugh',
    actions: [emailMe],
    next: ['Tell me about yourself', 'What do you do for fun?'],
  },
  {
    id: 'name',
    keywords: ['your name', 'full name', 'whats your name', 'his name'],
    response: `I’m **${profile.fullName}**. Ajay is fine.`,
    mood: 'greet',
    next: ['Tell me about yourself', 'Where are you based?'],
  },
  {
    id: 'thanks',
    keywords: ['thanks', 'thank you', 'thank u', 'thx', 'helpful', 'appreciate it'],
    response: 'You’re welcome! Anything else you’d like to know?',
    mood: 'smile',
  },
  {
    id: 'compliment',
    keywords: ['awesome', 'great', 'cool', 'nice', 'amazing', 'love it', 'love this', 'good job', 'well done', 'impressive', 'beautiful', 'handsome', 'wow'],
    weight: 0.7,
    response: 'Ah, thank you, that made my day!',
    mood: 'smile',
    next: ['How did you build this site?', 'How can I contact you?'],
  },
  {
    id: 'joke',
    keywords: ['joke', 'tell me a joke', 'make me laugh', 'funny', 'something funny'],
    response: 'Why did the React component feel lost?\n\nIt didn’t know its **state**.',
    mood: 'laugh',
    next: ['Tell me about your React work', 'What do you do for fun?'],
  },
  {
    id: 'bye',
    keywords: ['bye', 'goodbye', 'see you', 'see ya', 'good night', 'talk later'],
    response: 'Bye! Thanks for stopping by. My inbox is open whenever you need me.',
    mood: 'greet',
    actions: [emailMe],
  },

  // --- About me -------------------------------------------------------------
  {
    id: 'about',
    keywords: ['who is ajay', 'about ajay', 'about yourself', 'about you', 'tell me about ajay', 'introduce yourself', 'your story', 'profile', 'summary', 'who is he', 'about him', 'bio'],
    response: `I’m a **Frontend Developer** with ${profile.experience} at Tata Consultancy Services, based in ${profile.location}. I build React and TypeScript apps for airline ground operations: shared component libraries, micro-frontends and real-time updates.\n\nAway from the keyboard it’s cricket, badminton and road trips.`,
    mood: 'greet',
    actions: [{ label: 'Read more', href: '#about', kind: 'section' }],
    next: ['What do you do at TCS?', 'What do you do for fun?', 'What are your goals?'],
  },
  {
    id: 'age',
    keywords: ['how old', 'your age', 'his age', 'age', 'birthday', 'born', 'date of birth', 'dob', 'birth'],
    response: `I’m **${ageOn(new Date())}**, with a birthday in June.`,
    mood: 'smile',
    next: ['Where did you study?', 'What do you do for fun?'],
  },
  {
    id: 'location',
    keywords: ['location', 'where is he', 'where are you', 'where do you live', 'city', 'relocation', 'relocate', 'chennai', 'tamil nadu', 'india', 'country', 'based', 'where are you from', 'native', 'hometown'],
    response: `I’m based in **Chennai, Tamil Nadu, India**, and I’m open to relocation.`,
    mood: 'explain',
    next: ['Are you open to new roles?', 'What do you do at TCS?'],
  },
  {
    id: 'spoken-languages',
    keywords: ['what languages do you speak', 'languages do you speak', 'do you speak', 'speak english', 'speak', 'mother tongue', 'spoken language'],
    response: 'I work in **English**. For any other language, ask me directly and we’ll figure it out.',
    mood: 'smile',
    actions: [emailMe],
  },
  {
    id: 'hobbies',
    keywords: ['hobbies', 'hobby', 'interests', 'free time', 'spare time', 'for fun', 'outside work', 'weekend', 'weekends', 'personal life', 'something personal', 'fun fact', 'sports'],
    response:
      'Mostly **cricket and badminton**, plus road trips when I can. I also enjoy exploring UI design and building small React projects to try new tools.',
    mood: 'smile',
    actions: [instagram],
    next: ['Tell me about the trophies', 'Do you like travelling?', 'What are your goals?'],
  },
  {
    id: 'cricket',
    keywords: ['cricket', 'badminton', 'play cricket', 'play badminton', 'what sport', 'which sport', 'bat', 'favourite sport', 'favorite sport'],
    response: 'Yes, both **cricket and badminton**. That’s how I like to spend time outside work.',
    mood: 'smile',
    next: ['Tell me about the trophies', 'Do you like travelling?'],
  },
  {
    id: 'trophies',
    keywords: ['trophy', 'trophies', 'medal', 'medals', 'won', 'win'],
    response: 'Here I am with two trophies and a couple of medals round my neck. Not a bad haul!',
    photos: ['medals'],
    mood: 'proud',
    actions: [{ label: 'See the photos', href: '#life', kind: 'section' }],
    next: ['What do you do for fun?', 'Are you certified?'],
  },
  {
    id: 'travel',
    keywords: ['travel', 'travelling', 'traveling', 'trip', 'trips', 'road trip', 'bike', 'motorbike', 'ride', 'beach', 'sea', 'places', 'photos', 'pictures', 'gallery'],
    response:
      'I like a good road trip. Here’s a river boat ride, a day by the sea and a green motorbike. This site has a sea theme too, as you may have noticed.',
    photos: ['boat', 'seaside', 'bike'],
    mood: 'smile',
    actions: [{ label: 'See the photos', href: '#life', kind: 'section' }, instagram],
    next: ['What do you do for fun?', 'How did you build this site?'],
  },
  {
    id: 'goals',
    keywords: ['goal', 'goals', 'short term', 'long term', 'future', 'ambition', 'dream', 'five years', '5 years', 'where do you see yourself', 'motivates', 'motivation'],
    response:
      'Short term, I want to work somewhere I can keep growing as a developer. Long term, I want to be well settled with my family and enjoy life with them.',
    mood: 'explain',
    next: ['Are you open to new roles?', 'What are your strengths?'],
  },
  {
    id: 'private',
    keywords: ['girlfriend', 'boyfriend', 'married', 'marriage', 'single', 'wife', 'relationship', 'crush', 'family', 'parents', 'father', 'mother', 'brother', 'sister', 'siblings', 'religion', 'caste', 'politics', 'address', 'where exactly do you live', 'height', 'weight'],
    response: 'Ha, that one I keep to myself! Ask me about cricket, road trips or React and I’ll talk all day.',
    mood: 'shy',
    next: ['What do you do for fun?', 'What are your goals?'],
  },
  {
    id: 'favourites',
    keywords: ['favourite food', 'favorite food', 'food', 'favourite movie', 'favorite movie', 'movie', 'movies', 'music', 'song', 'songs', 'actor', 'favourite colour', 'favorite color', 'favourite', 'favorite', 'books', 'game', 'games'],
    weight: 0.8,
    response: 'The real Ajay hasn’t told me that one yet. Ask him, he’s friendly!',
    mood: 'unsure',
    actions: [emailMe, instagram],
    next: ['What do you do for fun?', 'Do you like travelling?'],
  },

  // --- Hiring ---------------------------------------------------------------
  {
    id: 'why-hire',
    keywords: ['why hire', 'hire you', 'hire him', 'hire ajay', 'why should we', 'why should i', 'strength', 'strengths', 'good at', 'best at', 'stand out', 'advantages', 'usp'],
    response:
      'Three things I’d point to:\n**1.** I turned three legacy apps into one screen by working out their business logic, and the customer appreciated it.\n**2.** I build things other teams reuse: 15+ shared components, a form builder and a real-time layer.\n**3.** I test what I ship, with Jest, React Testing Library and Playwright.',
    mood: 'agree',
    actions: [getResume, emailMe],
    next: ['Tell me about the legacy migration', 'Are you open to new roles?'],
  },
  {
    id: 'weakness',
    keywords: ['weakness', 'weaknesses', 'bad at', 'improve on', 'biggest mistake', 'failure'],
    response: 'Good interview question! That deserves a proper conversation with the real me, so let’s talk.',
    mood: 'shy',
    actions: [emailMe],
    next: ['What are your strengths?', 'What are your goals?'],
  },
  {
    id: 'availability',
    keywords: ['available', 'availability', 'open to work', 'open to new roles', 'open to opportunities', 'opportunity', 'opportunities', 'job offer', 'looking for a job', 'new role', 'hiring', 'vacancy', 'recruiter', 'interview', 'remote', 'freelance', 'hire'],
    response:
      'If you have a frontend role or project in mind, I’d like to hear about it. React and TypeScript are where I do my best work, and I’m open to relocation. Email is the fastest way to reach me.',
    mood: 'agree',
    actions: [emailMe, getResume],
    next: ['Why should I hire you?', 'What is your tech stack?'],
  },
  {
    id: 'terms',
    keywords: ['salary', 'ctc', 'expected salary', 'current salary', 'package', 'pay', 'rate', 'notice period', 'notice', 'join', 'joining', 'visa', 'how much do you earn'],
    response: 'That’s better discussed directly. Send me an email with the details of the role and I’ll reply.',
    mood: 'shy',
    actions: [emailMe],
    next: ['Are you open to new roles?', 'Can I see your resume?'],
  },
  {
    id: 'resume',
    keywords: ['resume', 'cv', 'download', 'pdf resume', 'curriculum vitae', 'biodata'],
    response: 'Here you go. It’s a PDF with everything on it.',
    mood: 'explain',
    actions: [getResume],
    next: ['Why should I hire you?', 'How can I contact you?'],
  },
  {
    id: 'contact',
    keywords: ['contact', 'reach', 'connect', 'get in touch', 'message you', 'talk to you', 'call', 'phone', 'phone number', 'mobile', 'number', 'whatsapp', 'social media', 'socials'],
    response: `Email is fastest: **${profile.email}**\nOr call me on **${profile.phone}**.`,
    mood: 'greet',
    actions: [emailMe, { label: 'Call', href: profile.phoneHref, kind: 'direct' }, linkedin],
    next: ['Can I see your resume?', 'Where are you based?'],
  },
  {
    id: 'email',
    keywords: ['email', 'mail', 'email id', 'gmail', 'inbox'],
    response: `It’s **${profile.email}**. Email is the fastest way to reach me.`,
    mood: 'greet',
    actions: [emailMe],
    next: ['Can I see your resume?', 'Are you open to new roles?'],
  },
  {
    id: 'profiles',
    keywords: ['linkedin', 'github', 'git hub', 'source code', 'repository', 'repo'],
    response: 'You’ll find me on both. LinkedIn for work, GitHub for code.',
    mood: 'agree',
    actions: [linkedin, github],
    next: ['How did you build this site?', 'What is your tech stack?'],
  },
  {
    id: 'instagram',
    keywords: ['instagram', 'insta', 'ig'],
    response: 'I’m **@ajay.__.aj** on Instagram. That’s the off-duty me.',
    photos: ['street', 'cafe', 'wings'],
    mood: 'smile',
    actions: [instagram],
    next: ['What do you do for fun?', 'Do you like travelling?'],
  },

  // --- Work -----------------------------------------------------------------
  {
    id: 'role',
    keywords: ['current role', 'current job', 'company', 'tcs', 'tata', 'working now', 'where does he work', 'where do you work', 'you do', 'current', 'day to day', 'job'],
    response:
      'I’ve been a **Frontend Developer at Tata Consultancy Services** since July 2022. I build React and TypeScript modules for airline ground operations, inside a micro-frontend platform: cabin cleaning, galley and lavatory checks, digital checklists and milestone tracking.',
    mood: 'explain',
    actions: [seeExperience],
    next: ['Tell me about the form builder', 'How does your real-time work function?', 'Have you mentored anyone?'],
  },
  {
    id: 'airline',
    keywords: ['airline', 'aviation', 'aircraft', 'flight', 'ground operations', 'ground staff', 'cabin cleaning', 'checklist', 'milestone', 'which airline', 'client', 'client name'],
    response:
      'The platform helps **airline ground teams** and their admins: cabin cleaning, galley and lavatory checks, digital checklists and milestone tracking. The client, the code and the screens are confidential, so that’s as far as I can go.',
    mood: 'explain',
    actions: [seeProjects],
    next: ['Tell me about the legacy migration', 'Tell me about the form builder'],
  },
  {
    id: 'experience',
    weight: 0.5,
    keywords: ['experience', 'career', 'history', 'work', 'years', 'worked', 'background'],
    response:
      '**TCS**: Frontend Developer, Jul 2022 to now\n**Infosys**: ML project intern, Feb to May 2022\n**Ciarpro Tech**: Web Developer Intern, Apr to Jun 2021\n**Megam Solutions**: Frontend Developer Intern, Jul to Sep 2020',
    mood: 'explain',
    actions: [seeExperience],
    next: ['What do you do at TCS?', 'Tell me about your internships'],
  },
  {
    id: 'internships',
    keywords: ['internship', 'internships', 'intern', 'infosys', 'ciarpro', 'megam', 'first job', 'population', 'machine learning', 'ml', 'python', 'data science'],
    response:
      'Three of them, all in Chennai:\n**Infosys**: a Python model that forecast population trends from historical data.\n**Ciarpro Tech**: a task scheduler in PHP and MySQL with role-based access.\n**Megam Solutions**: responsive pages with HTML, CSS, JavaScript and Bootstrap.',
    mood: 'proud',
    actions: [seeExperience],
    next: ['Where did you study?', 'What do you do at TCS?'],
  },
  {
    id: 'team',
    keywords: ['team', 'teamwork', 'mentor', 'mentored', 'mentoring', 'lead', 'leadership', 'agile', 'scrum', 'collaborate', 'collaboration', 'code review', 'junior'],
    response:
      'I work in an **Agile/Scrum** team with backend and QA developers. I’ve mentored junior developers, review code and take part in technical decisions.',
    mood: 'agree',
    next: ['What are your strengths?', 'What testing do you do?'],
  },

  // --- Skills ---------------------------------------------------------------
  {
    id: 'react',
    keywords: ['react', 'reactjs', 'react.js', 'redux', 'hooks', 'rtk query', 'redux toolkit', 'typescript', 'javascript', 'frontend', 'state management', 'context api', 'next.js', 'angular', 'vue'],
    response:
      'React and TypeScript are my core stack, with **Redux Toolkit, RTK Query, Axios, Tailwind CSS and Vite** around them. I care most about reusable components, clear module boundaries and fast rendering.',
    mood: 'explain',
    actions: [{ label: 'See skills', href: '#skills', kind: 'section' }],
    next: ['How do you handle performance?', 'What testing do you do?', 'Tell me about micro-frontends'],
  },
  {
    id: 'realtime',
    keywords: ['signalr', 'web pubsub', 'pubsub', 'notifications', 'real time', 'realtime', 'real-time', 'real-time work', 'websocket', 'websockets', 'live updates'],
    response:
      'I built a reusable real-time layer with **SignalR and Azure Web PubSub**. A component joins its group when it loads and leaves when it closes. If the network drops, the groups are restored after reconnecting.',
    mood: 'explain',
    actions: [seeProjects],
    next: ['What cloud tools do you use?', 'Tell me about the form builder'],
  },
  {
    id: 'cloud',
    keywords: ['azure', 'cloud', 'deploy', 'deployment', 'devops', 'app service', 'uat', 'sso', 'mfa', 'iam', 'aws', 'docker', 'ci/cd'],
    response:
      'On **Azure** I use App Service for SIT and UAT deployments and Web PubSub for live updates, and I’ve worked with IAM, PIM and SSO/MFA. This site deploys through GitHub Actions.',
    mood: 'explain',
    next: ['How does your real-time work function?', 'How did you build this site?'],
  },
  {
    id: 'architecture',
    keywords: ['micro frontend', 'micro-frontend', 'micro frontends', 'micro-frontends', 'microfrontend', 'architecture', 'legacy', 'migration', 'legacy migration', 'refactor'],
    response:
      'I brought **three legacy applications into one screen**, built as micro-frontend modules. That meant reverse-engineering their business logic first. The change request earned customer appreciation.',
    mood: 'agree',
    actions: [seeProjects],
    next: ['Tell me about your component library', 'How do you handle performance?'],
  },
  {
    id: 'components',
    keywords: ['component library', 'components', 'reusable components', 'reusable', 'design system', 'storybook'],
    response:
      'I built **15+ reusable components** for a library shared across micro-frontend modules, using React, TypeScript, Tailwind CSS and Vite.',
    mood: 'explain',
    next: ['Tell me about micro-frontends', 'What testing do you do?'],
  },
  {
    id: 'form',
    keywords: ['form builder', 'form', 'forms', 'json', 'dynamic form', 'dynamic forms', 'microsoft forms', 'validation'],
    response:
      'Think Microsoft Forms, but for airline milestones. Admins set labels, field types, column widths and mandatory fields. That’s saved as **JSON**, and the form renders and validates itself from it.',
    mood: 'explain',
    actions: [seeProjects],
    next: ['How does your real-time work function?', 'What other projects have you built?'],
  },
  {
    id: 'reports',
    keywords: ['image upload', 'compression', 'upload', 'pdf export', 'pdf reports', 'report', 'reports', 'dashboard', 'charts', 'apexcharts', 'jspdf'],
    response:
      'For ground staff I built mobile **image upload** that compresses photos before sending. For admins, **PDF reports** of flight tasks and an **ApexCharts dashboard** of tasks started and completed.',
    mood: 'explain',
    actions: [seeExperience],
    next: ['What do you do at TCS?', 'How do you handle performance?'],
  },
  {
    id: 'performance',
    keywords: ['performance', 'optimization', 'optimisation', 'optimize', 'fast', 'speed', 'lazy loading', 'memoization', 're-render', 'rendering'],
    response:
      'Mostly by doing less: **memoization, lazy-loaded modules** and removing re-renders nobody needs. This chat works the same way, its answers only download when you open it.',
    mood: 'explain',
    next: ['How did you build this site?', 'Tell me about your React work'],
  },
  {
    id: 'testing',
    keywords: ['test', 'tests', 'testing', 'playwright', 'jest', 'rtl', 'testing library', 'quality', 'unit test', 'e2e'],
    response:
      'I write unit tests with **Jest**, and integration and end-to-end tests with **React Testing Library** and **Playwright** for the flows that matter most.',
    mood: 'agree',
    next: ['Tell me about micro-frontends', 'What is your tech stack?'],
  },
  {
    id: 'styling',
    keywords: ['css', 'tailwind', 'bootstrap', 'html', 'responsive', 'ui', 'ux', 'ui design', 'design', 'figma'],
    weight: 0.8,
    response: 'I style with **Tailwind CSS**, Bootstrap and plain CSS3, and I build responsive layouts that work from phone to desktop.',
    mood: 'explain',
    next: ['How did you build this site?', 'Tell me about your component library'],
  },
  {
    id: 'backend',
    keywords: ['backend', 'back end', 'full stack', 'fullstack', 'node', 'nodejs', 'node.js', 'express', 'mongodb', 'php', 'mysql', 'database', 'sql', 'api', 'apis', 'rest'],
    response:
      'I’m a frontend developer first. I’ve had exposure to **Node.js, Express, MongoDB, PHP and MySQL**, enough to work well with API teams.',
    mood: 'explain',
    next: ['What is your tech stack?', 'Tell me about the OCR project'],
  },
  {
    id: 'skills',
    weight: 0.6,
    keywords: ['skills', 'skill', 'tech stack', 'stack', 'technologies', 'technology', 'tools', 'languages', 'programming languages', 'coding', 'git'],
    response:
      '**Frontend:** React, TypeScript, JavaScript, HTML5, CSS3\n**UI:** Tailwind CSS, Bootstrap\n**State and APIs:** Redux Toolkit, RTK Query, Axios\n**Testing:** Playwright, Jest, React Testing Library\n**Cloud:** Azure, Web PubSub, SignalR\n**Tools:** Git, GitHub, TortoiseSVN, Vite',
    mood: 'explain',
    actions: [{ label: 'See all skills', href: '#skills', kind: 'section' }],
    next: ['Tell me about your React work', 'Do you know backend?', 'What testing do you do?'],
  },

  // --- Projects -------------------------------------------------------------
  {
    id: 'projects',
    weight: 0.6,
    keywords: ['projects', 'project', 'built', 'build', 'showcase', 'favourite project', 'favorite project', 'proud'],
    response:
      'The main ones: an **airline ground operations platform**, a **JSON-driven form builder**, a **real-time sync framework**, an **OCR reader** for cargo container numbers, and this site.',
    mood: 'agree',
    actions: [seeProjects],
    next: ['Tell me about the form builder', 'Tell me about the OCR project', 'How did you build this site?'],
  },
  {
    id: 'ocr',
    keywords: ['ocr', 'ocr project', 'uld', 'yolo', 'opencv', 'paddleocr', 'fastapi', 'computer vision', 'container', 'personal project', 'side project'],
    response:
      'That’s a personal project. It reads the number on an air cargo container from a photo: **YOLO** finds it, **OpenCV** cleans it up and **PaddleOCR** reads it. FastAPI connects it to a React screen.',
    mood: 'explain',
    actions: [seeProjects],
    next: ['Tell me about your internships', 'How did you build this site?'],
  },
  {
    id: 'site',
    keywords: ['this site', 'this website', 'this portfolio', 'portfolio', 'website', 'build this', 'made this', 'webgl', 'ocean', 'sea', 'boat', 'island', 'three.js', '3d', 'how did you build this site', 'animation'],
    response:
      'React and TypeScript, with a 3D sea in **Three.js**: every island, the boat and the water are built in code. Try the theme button at the top to sail at night! It deploys with GitHub Actions, and the code is public. I’m a photo that moves with a little WebGL too.',
    mood: 'smile',
    actions: [{ label: 'View the code', href: 'https://github.com/ajayhub21/Portfolio.github.io', kind: 'external' }],
    next: ['How do you handle performance?', 'What is your tech stack?'],
  },

  // --- Learning -------------------------------------------------------------
  {
    id: 'certification',
    keywords: ['certification', 'certifications', 'certified', 'certificate', 'anthropic', 'claude', 'ccdv', 'ai'],
    response:
      'I’m a **Claude Certified Developer – Foundations (CCDV-F)**, certified by Anthropic in September 2026. Credential ID: ANTH608752.',
    mood: 'proud',
    next: ['Where did you study?', 'What are your goals?'],
  },
  {
    id: 'education',
    keywords: ['education', 'degree', 'college', 'university', 'b.tech', 'btech', 'graduation', 'graduate', 'study', 'studied', 'school', 'cgpa', 'gpa', 'marks', 'percentage', 'qualification'],
    response:
      'I did my **B.Tech in Information Technology** at Panimalar Institute of Technology, Chennai, from 2018 to 2022. I finished with a CGPA of **8.6 out of 10**.',
    mood: 'proud',
    next: ['Tell me about your internships', 'Are you certified?'],
  },
]

export const fallbackTopic: AssistantTopic = {
  id: 'fallback',
  keywords: [],
  response:
    'Hmm, I don’t have an answer for that one. Try one of the questions below, or ask the real Ajay by email.',
  mood: 'unsure',
  actions: [emailMe],
  next: ['Tell me about yourself', 'What do you do for fun?', 'What is your tech stack?'],
}

export const suggestedQuestions = [
  'What do you do at TCS?',
  'What do you do for fun?',
  'Why should I hire you?',
  'Tell me about the form builder',
  'What is your tech stack?',
  'What are your goals?',
  'How did you build this site?',
  'How can I contact you?',
]
