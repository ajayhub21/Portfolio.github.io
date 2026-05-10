// Chat assistant data - Tessa's knowledge base about Ajay

export const assistantProfile = {
  name: 'Tessa',
  role: 'Personal AI Assistant',
  avatar: import.meta.env.BASE_URL + 'images/MyAvatar.png',
  greeting: "Hi there! I'm Tessa, Ajay's personal AI assistant. Ask me about his skills, experience, projects, resume, or contact details.",
}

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
    keywords: ['who is ajay', 'tell me about ajay', 'about ajay', 'about him', 'who is he', 'profile', 'summary'],
    response: "Ajay R is a Frontend Developer focused on React.js. He has 3+ years of experience building scalable, responsive web applications with React, JavaScript, HTML, CSS, Redux, React Query, API integration, and real-time features.",
  },
  currentRole: {
    keywords: ['current role', 'current job', 'company', 'tcs', 'where does he work', 'working now'],
    response: "Ajay currently works as a Frontend Developer at Tata Consultancy Services (TCS), Chennai. His work includes reusable UI components, SPA development, API integration, real-time notifications, and frontend testing.",
  },
  skills: {
    keywords: ['skills', 'technologies', 'tech stack', 'what can he do', 'programming', 'languages', 'tools'],
    response: "Ajay's core skills include:\n\n**Frontend:** React.js, Hooks, Context API, JavaScript ES6+, HTML5, CSS3\n**State and data:** Redux, React Query, Axios\n**Backend basics:** Node.js, Express.js, MongoDB\n**Cloud and realtime:** Microsoft Azure, SignalR, Azure Web PubSub\n**Testing:** Jest, Vitest, React Testing Library\n**Tools:** Git, GitHub, VS Code, TortoiseSVN",
  },
  react: {
    keywords: ['react', 'reactjs', 'hooks', 'context api', 'redux', 'react query', 'spa'],
    response: "React is Ajay's strongest area. He builds component-based interfaces using React.js, Hooks, Context API, Redux, React Router, and React Query. He focuses on clean reusable components, responsive layouts, and practical state/data handling.",
  },
  realtime: {
    keywords: ['real time', 'realtime', 'signalr', 'webpubsub', 'web pubsub', 'notifications'],
    response: "Ajay has hands-on experience with real-time frontend features. He implemented real-time notifications using SignalR and worked with Azure Web PubSub, including auto group join and reconnect behavior.",
  },
  testing: {
    keywords: ['testing', 'test', 'jest', 'vitest', 'rtl', 'react testing library', 'coverage'],
    response: "Ajay is comfortable testing React applications with Jest, Vitest, and React Testing Library. In his TCS work, he has worked toward strong test coverage and reliable frontend behavior.",
  },
  projects: {
    keywords: ['projects', 'work', 'portfolio', 'what has he built', 'showcase', 'built'],
    response: "Ajay's projects include:\n\n**Portfolio Website:** A React portfolio with theme switching, animations, chatbot, custom visuals, and responsive sections.\n**Task Management System:** Role-based task tracking with categories, login, and status updates using PHP and MySQL.\n**Population Trend Prediction:** A data-focused machine learning project involving preprocessing and forecasting.",
  },
  experience: {
    keywords: ['experience', 'internship', 'job', 'career', 'work history', 'education'],
    response: "Ajay's experience includes:\n\n**TCS, Chennai:** Frontend Developer from July 2022 to present.\n**Megam Solutions:** Frontend Developer internship focused on responsive UI.\n**Ciarpro Tech Pvt Limited:** Web Developer internship building a task management system.\n**Education:** BTech Information Technology from Panimalar Institute of Technology, Chennai.",
  },
  strengths: {
    keywords: ['strength', 'strengths', 'why hire', 'hire him', 'best at', 'good at', 'advantages'],
    response: "Ajay's strengths are practical React development, responsive UI implementation, API integration, real-time feature work, testing discipline, and cross-functional collaboration. He is especially suited for frontend roles where clean UI and reliable app behavior matter.",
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
  resume: {
    keywords: ['resume', 'cv', 'download', 'qualification', 'pdf'],
    response: "Ajay's latest CV is available as **AjayCV.pdf**. Use the **Download CV** button in the Hero or About section to download it.",
  },
  hobbies: {
    keywords: ['hobbies', 'interests', 'fun', 'free time', 'passion', 'sports', 'cricket', 'player'],
    response: "Outside work, Ajay enjoys shuttle, cricket, video editing, and UI/UX design. He also likes creative work that mixes visuals, interaction, and technology.",
  },
  availability: {
    keywords: ['available', 'availability', 'open to work', 'opportunity', 'job opportunity'],
    response: "Ajay is open to strong frontend opportunities, especially roles involving React.js, responsive UI, scalable web apps, API integration, and real-time frontend features.",
  },
  thanks: {
    keywords: ['thanks', 'thank you', 'awesome', 'great', 'nice', 'cool', 'helpful'],
    response: "You're welcome. Ask me anything else about Ajay's skills, experience, projects, resume, or contact details.",
  },
  default: {
    response: "I may not have that exact detail yet, but I can help with Ajay's **skills**, **React experience**, **projects**, **TCS work**, **resume**, **goals**, **location**, or **contact details**.",
  },
}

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
]
