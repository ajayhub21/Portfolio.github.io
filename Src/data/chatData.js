// Chat assistant data - Tessa's knowledge base about Ajay

export const assistantProfile = {
  name: "Tessa",
  role: "Personal AI Assistant",
  avatar: import.meta.env.BASE_URL + "images/MyAvatar.png",
  greeting:
    "Hi! I'm Tessa, Ajay's AI portfolio assistant. I can help recruiters and visitors quickly learn about Ajay's experience, technical skills, projects, resume, and contact details.",
};

export const chatResponses = {
  greeting: {
    keywords: ['hi', 'hello', 'hey', 'whats up', 'good morning', 'good evening'],
    response: "Hey! I'm Tessa, Ajay's personal AI assistant. I can help you quickly understand Ajay's frontend experience, React skills, projects, resume, and contact details.",
  },
  identity: {
    keywords: ['who are you', 'what are you', 'your name', 'introduce yourself', 'about you'],
    response: "I'm Tessa, Ajay's portfolio assistant. Think of me as a quick guide for recruiters, collaborators, and visitors who want a clean summary of Ajay R and his work.",
  },
  about: {
    keywords: [
      "who is ajay",
      "about ajay",
      "tell me about ajay",
      "profile",
      "summary",
      "who is he"
    ],
    response:
      "Ajay R is a Frontend Developer with 4+ years of experience building enterprise web applications using React.js, TypeScript, Redux Toolkit, and RTK Query. He specializes in scalable Single Page Applications, reusable component architecture, API integration, real-time communication, and performance optimization.",
  },
  currentRole: {
    keywords: [
      "current role",
      "current job",
      "company",
      "tcs",
      "working now",
      "where does he work"
    ],
    response:
      "Ajay currently works as a Frontend Developer at Tata Consultancy Services (TCS), Chennai. He develops enterprise applications for airline ground operations using React.js, TypeScript, Redux Toolkit, RTK Query, SignalR, Azure Web PubSub, and Micro Frontend Architecture.",
  },
  react: {
    keywords: [
      "react",
      "reactjs",
      "redux",
      "hooks",
      "context api",
      "rtk query",
      "redux toolkit",
      "spa"
    ],
    response:
      "React is Ajay's primary expertise. He develops scalable Single Page Applications using React.js, TypeScript, React Hooks, Custom Hooks, Context API, Redux Toolkit, RTK Query, React Router, Axios, Tailwind CSS, Bootstrap, and Vite. He emphasizes reusable components, clean architecture, performance optimization, and maintainable code.",
  },
  realtime: {
    keywords: [
      "signalr",
      "web pubsub",
      "azure",
      "notifications",
      "real time",
      "realtime",
      "real-time"
    ],
    response:
      "Ajay has implemented enterprise real-time communication using SignalR and Azure Web PubSub. His work includes automatic group join/leave, reconnect handling, and live notifications that improved operational response time.",
  },
  skills: {
    keywords: [
      "skills",
      "tech stack",
      "technologies",
      "tools",
      "languages"
    ],
    response: `
### Frontend
• React.js
• TypeScript
• JavaScript (ES6+)
• React Hooks
• Custom Hooks
• Context API
• Redux
• Redux Toolkit
• RTK Query
• React Router
• Axios
• HTML5
• CSS3
• Tailwind CSS
• Bootstrap
• Vite

### Backend
• Node.js
• Express.js
• MongoDB

### Cloud
• Microsoft Azure
• Azure App Service
• Azure Web PubSub
• IAM
• PIM
• SSO / MFA

### Testing
• Playwright
• React Testing Library

### Tools
• Git
• GitHub
• TortoiseSVN
• VS Code
`,
  },
  experience: {
    keywords: [
      "experience",
      "career",
      "history",
      "work",
      "internship"
    ],
    response: `
Ajay has 4+ years of frontend development experience.

### Tata Consultancy Services (2022 - Present)

• Built enterprise airline ground-operation applications.
• Developed dynamic JSON-driven form builders.
• Implemented SignalR & Azure Web PubSub.
• Created reusable Micro Frontend components.
• Built PDF reporting dashboards.
• Developed image upload & compression features.
• Improved application performance using memoization and lazy loading.
• Created Playwright and React Testing Library tests.
• Migrated legacy business logic into a unified enterprise application.

### Megam Solutions

Responsive UI Development using HTML, CSS, JavaScript and Bootstrap.

### Ciarpro Tech

Built a Task Management System using PHP, MySQL and JavaScript.
`,
  },
  projects: {
    keywords: [
      "projects",
      "portfolio",
      "built",
      "showcase",
      "work"
    ],
    response: `
Some of Ajay's notable projects include:

🚀 Enterprise Airline Operations Platform
• React.js
• TypeScript
• Redux Toolkit
• RTK Query
• SignalR
• Azure Web PubSub

Features:
• Dynamic digital checklists
• Milestone tracking
• Real-time notifications
• JSON-driven Form Builder
• PDF report generation
• Dashboard analytics
• Image upload with compression

🎨 Personal Portfolio Website

Built using React.js with:
• Dark / Light mode
• Animated UI
• Interactive chatbot
• Responsive layout
• Modern design

📈 Population Trend Prediction

Machine Learning project using Python for population forecasting and data analysis.
`,
  },
  strengths: {
    keywords: [
      "strength",
      "strengths",
      "why hire",
      "hire him",
      "advantages"
    ],
    response:
      "Ajay's strengths include enterprise React development, reusable component architecture, TypeScript, Redux Toolkit, RTK Query, Micro Frontend Architecture, API integration, real-time communication, frontend performance optimization, testing with Playwright, and maintaining large legacy codebases. He enjoys solving complex frontend problems while building scalable, maintainable applications.",
  },
  availability: {
    keywords: [
      "available",
      "availability",
      "job",
      "opportunity",
      "open to work"
    ],
    response:
      "Ajay is open to Frontend Developer opportunities involving React.js, TypeScript, modern JavaScript, scalable web applications, Micro Frontend Architecture, real-time systems, and performance-focused frontend development.",
  },
  resume: {
    keywords: [
      "resume",
      "cv",
      "download",
      "pdf"
    ],
    response:
      "Ajay's latest resume can be downloaded using the 'Download Resume' button available in the Hero and About sections of this portfolio.",
  },
  hobbies: {
    keywords: [
      "hobbies",
      "interests",
      "free time",
      "sports"
    ],
    response:
      "Outside work, Ajay enjoys playing badminton and cricket, exploring modern UI design, building personal React projects, and experimenting with new frontend technologies.",
  },
  goals: {
    keywords: ['goal', 'goals', 'short term', 'long term', 'future', 'ambition'],
    response: "Ajay's short-term goal is to grow on a platform where he can keep improving his career. Long term, he wants to be well settled with his family and enjoy life with them.",
  },
  location: {
    keywords: ['location', 'where is he from', 'city', 'relocation', 'chennai', 'country'],
    response: "Ajay is based in Chennai, Tamil Nadu, India, and he is open to relocation. You can find more details in the About section of this portfolio.",
  },
  contact: {
    keywords: ['contact', 'email', 'phone', 'reach', 'connect', 'get in touch', 'linkedin', 'instagram'],
    response: "You can contact Ajay through:\n\n**Email:** rajaybe@gmail.com\n**Phone:** +91-9787105400\n**LinkedIn:** linkedin.com/in/ajay-aj-474432187\n**Instagram:** @ajay.__.aj\n\nYou can also use the Contact section on this portfolio.",
  },
  thanks: {
    keywords: ['thanks', 'thank you', 'awesome', 'great', 'nice', 'cool', 'helpful'],
    response: "You're welcome. Ask me anything else about Ajay's skills, experience, projects, resume, or contact details.",
  },
  default: {
    response:
      "I'm still learning that information. Meanwhile, I can help you explore Ajay's experience, React expertise, TypeScript skills, enterprise projects, frontend architecture, resume, or contact details.",
  },
};

export const quickActions = [
  { label: 'About Ajay', message: 'Tell me about Ajay' },
  { label: 'React Skills', message: 'What are his React skills?' },
  { label: 'TCS Work', message: 'What is his current role?' },
  { label: 'Projects', message: 'Tell me about his projects' },
  { label: 'Real-time Work', message: 'Tell me about his real-time work' },
  { label: 'Testing', message: 'What testing experience does he have?' },
  { label: 'Why Hire?', message: 'Why should someone hire him?' },
  { label: 'Resume', message: 'Where can I download his resume?' },
  { label: 'Contact', message: 'How can I contact Ajay?' },
];
