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
        'Built React and TypeScript modules for cabin cleaning, galley and lavatory checks, digital checklists and milestone tracking.',
        'Implemented real-time acknowledgement notifications with SignalR, and a Web PubSub framework that restores groups after reconnecting.',
        'Built mobile image upload with client-side compression, admin PDF exports (html2canvas, jsPDF) and an ApexCharts task dashboard.',
      ],
    },
    {
      title: 'Quality & performance',
      items: [
        'Improved rendering performance with memoization, lazy loading and fewer unnecessary re-renders.',
        'Wrote unit tests with Jest, plus integration and end-to-end tests with React Testing Library and Playwright.',
        'Deployed builds to SIT and UAT on Azure App Service; mentored junior developers in an Agile/Scrum team.',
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
    'Jest',
    'Playwright',
    'React Testing Library',
    'Azure App Service',
  ],
}

export const earlierRoles: Role[] = [
  {
    id: 'infosys',
    role: 'Intern, Machine Learning Project',
    company: 'Infosys',
    location: 'Chennai',
    period: 'Feb 2022 – May 2022',
    start: '2022-02',
    end: '2022-05',
    summary:
      'Built a Python model to forecast population trends from historical data, covering preprocessing, training and evaluation.',
  },
  {
    id: 'ciarpro',
    role: 'Web Developer Intern',
    company: 'Ciarpro Tech Pvt. Ltd.',
    location: 'Chennai',
    period: 'Apr 2021 – Jun 2021',
    start: '2021-04',
    end: '2021-06',
    summary:
      'Built a task management scheduler with HTML, CSS, JavaScript, PHP and MySQL on Apache, with categories, statuses and role-based access.',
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
      'Developed responsive pages with HTML, CSS, JavaScript and Bootstrap, and fixed bugs found during system integration testing.',
  },
]
