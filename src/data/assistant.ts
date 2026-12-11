import { asset } from '../lib/asset'
import { profile } from './profile'

/**
 * Knowledge base for Tessa, the portfolio assistant.
 * Answers are matched by keyword in src/lib/assistant.ts — no external AI service is called.
 * `**bold**` and line breaks are supported in responses.
 */

export const assistantProfile = {
  name: 'Tessa',
  role: 'Portfolio assistant',
  avatar: asset('images/assistant-avatar.webp'),
  greeting:
    "Hi, I’m Tessa. I answer questions about Ajay’s experience, skills, projects and how to reach him — using what’s on this site.",
}

export interface AssistantTopic {
  id: string
  keywords: string[]
  response: string
  /** Lower weight for broad topics so specific ones win, e.g. "testing experience" → testing. */
  weight?: number
}

export const assistantTopics: AssistantTopic[] = [
  {
    id: 'greeting',
    keywords: ['hi', 'hello', 'hey', 'good morning', 'good evening'],
    response:
      "Hello! Ask me about Ajay’s current role, React and TypeScript work, projects, testing experience or contact details.",
  },
  {
    id: 'identity',
    keywords: ['who are you', 'what are you', 'your name', 'are you ai', 'are you a bot'],
    response:
      "I’m Tessa, a small keyword-based assistant built into this portfolio. I don’t call an AI service — I answer from Ajay’s portfolio content.",
  },
  {
    id: 'about',
    keywords: ['who is ajay', 'about ajay', 'tell me about ajay', 'profile', 'summary', 'who is he', 'about him'],
    response: `Ajay R is a **Frontend Developer** with ${profile.experience} of experience at Tata Consultancy Services, based in ${profile.location}. He builds enterprise React and TypeScript applications with a focus on component architecture, micro-frontends, performance and maintainability.`,
  },
  {
    id: 'role',
    keywords: ['current role', 'current job', 'company', 'tcs', 'tata', 'working now', 'where does he work', 'current'],
    response:
      'Ajay has been a **Frontend Developer at Tata Consultancy Services** since July 2022, building React and TypeScript modules for airline ground operations within a micro-frontend architecture.',
  },
  {
    id: 'react',
    keywords: ['react', 'reactjs', 'redux', 'hooks', 'rtk query', 'redux toolkit', 'typescript', 'frontend'],
    response:
      'React and TypeScript are Ajay’s core stack. He works with **Redux Toolkit, RTK Query, Axios, Tailwind CSS and Vite**, and focuses on reusable components, clean module boundaries and rendering performance.',
  },
  {
    id: 'realtime',
    keywords: ['signalr', 'web pubsub', 'pubsub', 'azure', 'notifications', 'real time', 'realtime', 'real-time', 'websocket'],
    response:
      'Ajay built a reusable real-time layer with **SignalR and Azure Web PubSub**: components join groups on mount, leave on unmount, and groups are restored automatically after a reconnect.',
  },
  {
    id: 'architecture',
    keywords: ['micro frontend', 'micro-frontend', 'microfrontend', 'architecture', 'legacy', 'migration'],
    response:
      'Ajay consolidated **three legacy applications into one micro-frontend experience** by reverse-engineering their business logic, and built 15+ reusable components shared across modules.',
  },
  {
    id: 'form',
    keywords: ['form builder', 'form', 'json', 'dynamic form'],
    response:
      'He designed a **JSON-driven form builder**: forms, field types, layouts, mandatory rules and validation are rendered at runtime from a configuration schema.',
  },
  {
    id: 'testing',
    keywords: ['test', 'testing', 'playwright', 'jest', 'rtl', 'testing library', 'quality'],
    response:
      'Ajay writes unit tests with **Jest**, and integration and end-to-end tests with **React Testing Library** and **Playwright** for critical user flows.',
  },
  {
    id: 'skills',
    weight: 0.6,
    keywords: ['skills', 'tech stack', 'stack', 'technologies', 'tools', 'languages'],
    response:
      '**Frontend:** React.js, TypeScript, JavaScript, HTML5, CSS3\n**UI:** Tailwind CSS, Bootstrap, component libraries\n**State & APIs:** Redux Toolkit, RTK Query, Axios, REST\n**Testing:** Playwright, Jest, React Testing Library\n**Cloud & real-time:** Azure, Web PubSub, SignalR, App Service\n**Tools:** Git, GitHub, TortoiseSVN, Vite\n**Backend exposure:** Node.js, Express, MongoDB, PHP, MySQL',
  },
  {
    id: 'experience',
    weight: 0.5,
    keywords: ['experience', 'career', 'history', 'work', 'internship', 'years'],
    response:
      '**TCS** — Frontend Developer, Jul 2022 – present\n**Infosys** — ML project intern, Feb – May 2022\n**Ciarpro Tech** — Web Developer Intern, Apr – Jun 2021\n**Megam Solutions** — Frontend Developer Intern, Jul – Sep 2020',
  },
  {
    id: 'projects',
    weight: 0.6,
    keywords: ['projects', 'project', 'built', 'showcase', 'ocr', 'portfolio'],
    response:
      'Highlights: an **airline ground operations platform** (micro-frontends), a **JSON-driven form builder**, a **real-time sync framework**, an **OCR pipeline** for ULD container numbers, and this portfolio. See the Projects section for details.',
  },
  {
    id: 'certification',
    keywords: ['certification', 'certified', 'certificate', 'anthropic', 'claude', 'ccdv'],
    response: 'Ajay holds the **Claude Certified Developer – Foundations (CCDV-F)** certification from Anthropic, issued September 2026 (credential ID ANTH608752).',
  },
  {
    id: 'education',
    keywords: ['education', 'degree', 'college', 'university', 'b.tech', 'btech', 'graduation'],
    response:
      'Ajay earned a **B.Tech in Information Technology** from Panimalar Institute of Technology, Chennai (2018 – 2022), with a CGPA of 8.6/10.',
  },
  {
    id: 'location',
    keywords: ['location', 'where is he', 'city', 'relocation', 'relocate', 'chennai', 'country', 'based'],
    response: `Ajay is based in **${profile.location}** and is open to relocation.`,
  },
  {
    id: 'resume',
    keywords: ['resume', 'cv', 'download', 'pdf'],
    response: 'You can download the resume from the **Resume** button in the navigation, the hero or the Contact section.',
  },
  {
    id: 'contact',
    keywords: ['contact', 'email', 'mail', 'phone', 'reach', 'connect', 'get in touch', 'linkedin', 'github', 'hire'],
    response: `**Email:** ${profile.email}\n**LinkedIn:** linkedin.com/in/ajay-r-btech\n**GitHub:** github.com/ajayhub21\n**Phone:** ${profile.phone}`,
  },
  {
    id: 'hobbies',
    keywords: ['hobbies', 'hobby', 'interests', 'free time', 'sports', 'cricket', 'badminton'],
    response: 'Outside work Ajay plays cricket and badminton and enjoys exploring UI design and new frontend tools.',
  },
  {
    id: 'thanks',
    keywords: ['thanks', 'thank you', 'awesome', 'great', 'helpful', 'cool'],
    response: "You’re welcome. Anything else you’d like to know about Ajay’s work?",
  },
]

export const fallbackResponse =
  "I don’t have an answer for that yet. Try asking about Ajay’s role, React work, projects, testing, certification or contact details."

export const suggestedQuestions = [
  'What does Ajay do at TCS?',
  'Tell me about his real-time work',
  'What is his tech stack?',
  'How can I contact Ajay?',
  'What testing experience does he have?',
  'Tell me about the form builder',
]
