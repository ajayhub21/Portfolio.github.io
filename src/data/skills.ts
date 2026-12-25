export interface SkillGroup {
  id: string
  title: string
  description: string
  skills: string[]
}

/** The ones to remember. */
export const topSkills = ['React.js', 'TypeScript', 'Redux Toolkit', 'RTK Query', 'Tailwind CSS', 'Micro-frontends', 'SignalR', 'Playwright', 'Jest', 'Azure']

export const skillGroups: SkillGroup[] = [
  {
    id: 'frontend',
    title: 'Frontend',
    description: 'The core of my day-to-day work.',
    skills: ['React.js', 'TypeScript', 'JavaScript (ES6+)', 'React Hooks', 'Context API', 'React Router', 'HTML5', 'CSS3'],
  },
  {
    id: 'ui',
    title: 'UI & Styling',
    description: 'Consistent interfaces built from shared parts.',
    skills: ['Tailwind CSS', 'Bootstrap', 'Reusable component libraries', 'Responsive design'],
  },
  {
    id: 'state',
    title: 'State & APIs',
    description: 'Predictable data flow and server state.',
    skills: ['Redux Toolkit', 'RTK Query', 'Redux', 'Axios', 'REST APIs'],
  },
  {
    id: 'architecture',
    title: 'Architecture',
    description: 'Structuring large apps so teams can move fast.',
    skills: ['Micro-frontends', 'Component architecture', 'Performance optimization'],
  },
  {
    id: 'testing',
    title: 'Testing',
    description: 'Confidence from unit level to the browser.',
    skills: ['Playwright', 'Jest', 'React Testing Library'],
  },
  {
    id: 'cloud',
    title: 'Cloud & Real-time',
    description: 'Live updates and Azure-hosted delivery.',
    skills: ['SignalR', 'Azure Web PubSub', 'Azure App Service', 'IAM / PIM', 'SSO / MFA'],
  },
  {
    id: 'tools',
    title: 'Tools',
    description: 'Everyday workflow.',
    skills: ['Git', 'GitHub', 'TortoiseSVN', 'Vite', 'Agile / Scrum', 'Code review'],
  },
  {
    id: 'backend',
    title: 'Backend exposure',
    description: 'Enough to work well with API teams.',
    skills: ['Node.js', 'Express.js', 'MongoDB', 'PHP', 'MySQL'],
  },
]
