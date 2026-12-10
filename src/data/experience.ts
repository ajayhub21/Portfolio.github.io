export interface HighlightGroup {
  title: string
  items: string[]
}

export interface Role {
  id: string
  role: string
  company: string
  location: string
  period: string
  start: string
  end?: string
  summary: string
  groups?: HighlightGroup[]
  highlights?: string[]
  stack?: string[]
}

export const currentRole: Role = {
  id: 'tcs',
  role: 'Frontend Developer',
  company: 'Tata Consultancy Services',
  location: 'Chennai, India',
  period: 'July 2022 – Present',
  start: '2022-07',
  summary:
    'Building enterprise React and TypeScript applications for airline ground operations — from shared component libraries to real-time workflows used by operations teams.',
  groups: [
    {
      title: 'Architecture',
      items: [
        'Consolidated three legacy applications into one unified micro-frontend experience by reverse-engineering their business logic.',
        'Built 15+ reusable UI components shared across micro-frontend modules.',
        'Created a configurable, JSON-driven form builder with field types, validation rules and runtime rendering.',
      ],
    },
    {
      title: 'Product features',
      items: [
        'Developed React and TypeScript modules for airline ground operations workflows.',
        'Implemented real-time updates with SignalR and Azure Web PubSub, including group join/leave and reconnection handling.',
        'Built image upload with client-side compression, plus admin PDF reporting.',
      ],
    },
    {
      title: 'Quality & performance',
      items: [
        'Improved rendering performance with memoization, lazy loading and fewer unnecessary re-renders.',
        'Wrote end-to-end and integration tests with Playwright and React Testing Library.',
        'Worked in Agile Scrum teams alongside backend, QA and business stakeholders.',
      ],
    },
  ],
  stack: [
    'React.js',
    'TypeScript',
    'Redux Toolkit',
    'RTK Query',
    'Tailwind CSS',
    'Vite',
    'SignalR',
    'Azure Web PubSub',
    'Playwright',
    'React Testing Library',
  ],
}

export const earlierRoles: Role[] = [
  {
    id: 'ciarpro',
    role: 'Web Developer Intern',
    company: 'Ciarpro Tech Pvt. Ltd.',
    location: 'Chennai',
    period: 'Apr 2021 – Jun 2021',
    start: '2021-04',
    end: '2021-06',
    summary:
      'Built a task management system in PHP and MySQL with role-based access, scheduling, categories and status tracking.',
  },
  {
    id: 'megam',
    role: 'Frontend Developer Intern',
    company: 'Megam Solutions',
    location: 'Chennai',
    period: 'Jul 2020 – Sep 2020',
    start: '2020-07',
    end: '2020-09',
    summary:
      'Developed responsive pages and reusable UI pieces with HTML5, CSS3, JavaScript and Bootstrap across desktop, tablet and mobile.',
  },
]
