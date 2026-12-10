export interface SkillGroup {
  id: string
  title: string
  description: string
  skills: string[]
}

export const skillGroups: SkillGroup[] = [
  {
    id: 'frontend',
    title: 'Frontend',
    description: 'The core of my day-to-day work.',
    skills: ['React.js', 'TypeScript', 'JavaScript (ES6+)', 'HTML5', 'CSS3'],
  },
  {
    id: 'ui',
    title: 'UI & Styling',
    description: 'Consistent interfaces built from shared parts.',
    skills: ['Tailwind CSS', 'Bootstrap', 'Reusable component libraries'],
  },
  {
    id: 'state',
    title: 'State & APIs',
    description: 'Predictable data flow and server state.',
    skills: ['Redux Toolkit', 'RTK Query', 'Axios', 'REST APIs'],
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
    skills: ['Microsoft Azure', 'Azure Web PubSub', 'SignalR', 'Azure App Service'],
  },
  {
    id: 'tools',
    title: 'Tools',
    description: 'Everyday workflow.',
    skills: ['Git', 'GitHub', 'Vite'],
  },
]
