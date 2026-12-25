export type ProjectVisual = 'architecture' | 'form-builder' | 'realtime' | 'ocr' | 'portfolio'

export interface ProjectLink {
  label: string
  href: string
  kind: 'live' | 'source'
}

export interface Project {
  id: string
  title: string
  /** The whole project in one short line. */
  tagline: string
  context: string
  problem: string
  solution: string
  contribution: string[]
  stack: string[]
  visual: ProjectVisual
  links: ProjectLink[]
  /** Shown when there is no public link, e.g. proprietary client work. */
  availability?: string
  featured?: boolean
}

export const projects: Project[] = [
  {
    id: 'ground-ops',
    title: 'Airline Ground Operations Platform',
    tagline: 'Three separate apps became one.',
    context: 'Enterprise · TCS',
    problem:
      'Ground operations teams were working across three separate legacy applications, each with its own UI patterns and duplicated business logic.',
    solution:
      'A unified micro-frontend platform built in React and TypeScript, sharing one component library, one data layer and real-time updates across modules.',
    contribution: [
      'Reverse-engineered business rules from three legacy apps and consolidated them into a single interface.',
      'Built 15+ reusable components consumed across micro-frontend modules.',
      'Delivered mobile image upload with client-side compression, admin PDF exports and an ApexCharts task dashboard.',
      'Improved rendering with memoization and lazy-loaded modules; covered flows with Playwright and React Testing Library.',
    ],
    stack: ['React.js', 'TypeScript', 'Redux Toolkit', 'RTK Query', 'Tailwind CSS', 'Vite', 'Playwright'],
    visual: 'architecture',
    links: [],
    availability: 'Proprietary client work. Source and screens are confidential.',
    featured: true,
  },
  {
    id: 'form-builder',
    title: 'JSON-driven Form Builder',
    tagline: 'New forms without writing code.',
    context: 'Enterprise · TCS',
    problem:
      'Every new operational checklist meant hand-building another form, with validation rules scattered across components.',
    solution:
      'A form engine, similar to Microsoft Forms, where admins define labels, field types, column widths and mandatory fields for milestone templates that render with runtime validation.',
    contribution: [
      'Designed the schema format and the runtime renderer.',
      'Implemented configurable field types, validations and layout rules.',
    ],
    stack: ['React.js', 'TypeScript', 'Redux Toolkit', 'RTK Query'],
    visual: 'form-builder',
    links: [],
    availability: 'Proprietary client work.',
  },
  {
    id: 'realtime',
    title: 'Real-time Sync Framework',
    tagline: 'Live updates that survive a lost connection.',
    context: 'Enterprise · TCS',
    problem:
      'Operations screens needed live updates, but each feature wired its own connection logic and lost subscriptions after network drops.',
    solution:
      'A reusable real-time layer on SignalR and Azure Web PubSub that joins groups when a component mounts, leaves on unmount and restores groups after reconnecting.',
    contribution: [
      'Built the group lifecycle and reconnection handling.',
      'Delivered live acknowledgement notifications for admin workflows.',
    ],
    stack: ['React.js', 'TypeScript', 'SignalR', 'Azure Web PubSub'],
    visual: 'realtime',
    links: [],
    availability: 'Proprietary client work.',
  },
  {
    id: 'ocr-uld',
    title: 'OCR ULD Number Detection',
    tagline: 'Reads cargo container numbers from photos.',
    context: 'Personal project',
    problem:
      'Reading unit load device (ULD) container numbers from photos by hand is slow and error-prone.',
    solution:
      'An image pipeline that locates the number with YOLO object detection, cleans it up with OpenCV and reads it with PaddleOCR, served through a FastAPI backend to a React UI.',
    contribution: ['Built the detection-to-recognition pipeline, the API and the frontend.'],
    stack: ['Python', 'YOLO', 'PaddleOCR', 'OpenCV', 'FastAPI', 'React.js'],
    visual: 'ocr',
    links: [],
  },
  {
    id: 'portfolio',
    title: 'This Portfolio',
    tagline: 'The sea you’re sailing right now.',
    context: 'Open source',
    problem: 'My previous portfolio leaned on several animation and state libraries, which made a single page heavy and hard to maintain.',
    solution:
      'A React + TypeScript site told as a 3D sea voyage. Every island, the boat and the water are built in code with Three.js, and the scene follows your scrolling.',
    contribution: ['Designed and engineered end to end; deployed with GitHub Actions to GitHub Pages.'],
    stack: ['React.js', 'TypeScript', 'Three.js', 'GLSL', 'Vite', 'GitHub Actions'],
    visual: 'portfolio',
    links: [
      { label: 'Live site', href: 'https://ajayhub21.github.io/Portfolio.github.io/', kind: 'live' },
      { label: 'Source', href: 'https://github.com/ajayhub21/Portfolio.github.io', kind: 'source' },
    ],
  },
]

export interface ArchiveProject {
  title: string
  context: string
  year: string
  description: string
  stack: string[]
}

export const earlierProjects: ArchiveProject[] = [
  {
    title: 'Population Trend Prediction',
    context: 'Internship · Infosys',
    year: '2022',
    description: 'Forecast population trends from historical data — preprocessing, model training and evaluation.',
    stack: ['Python', 'Pandas', 'Scikit-learn'],
  },
  {
    title: 'Task Management System',
    context: 'Internship · Ciarpro Tech',
    year: '2021',
    description: 'Role-based task scheduler with categories, statuses and optimized MySQL queries.',
    stack: ['PHP', 'MySQL', 'JavaScript'],
  },
]
