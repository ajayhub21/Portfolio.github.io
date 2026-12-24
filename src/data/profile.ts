import { asset } from '../lib/asset'

export const profile = {
  name: 'Ajay',
  fullName: 'Ajay R',
  role: 'Frontend Developer',
  company: 'Tata Consultancy Services',
  companyShort: 'TCS',
  experience: '4+ years',
  location: 'Chennai, India',
  relocation: 'Open to relocation',
  email: 'rajaybe@gmail.com',
  phone: '+91 97871 05400',
  phoneHref: 'tel:+919787105400',
  resumeUrl: asset('assets/Ajay-R-Frontend-Developer-Resume.pdf'),
  resumeFileName: 'Ajay-R-Frontend-Developer-Resume.pdf',
  siteUrl: 'https://ajayhub21.github.io/Portfolio.github.io/',
  portrait: {
    small: asset('images/portrait-400.webp'),
    large: asset('images/portrait-720.webp'),
  },
  headline: 'Hi, I’m Ajay. I build React and TypeScript apps for enterprise teams.',
  intro:
    "For the last four years I’ve built enterprise web apps for airline ground operations, from shared component libraries to real-time updates and micro-frontends.",
} as const

export type SocialId = 'linkedin' | 'github' | 'instagram'

export interface SocialLink {
  id: SocialId
  label: string
  handle: string
  href: string
}

export const socials: SocialLink[] = [
  {
    id: 'linkedin',
    label: 'LinkedIn',
    handle: 'in/ajay-r-btech',
    href: 'https://www.linkedin.com/in/ajay-r-btech/',
  },
  {
    id: 'github',
    label: 'GitHub',
    handle: '@ajayhub21',
    href: 'https://github.com/ajayhub21',
  },
  {
    id: 'instagram',
    label: 'Instagram',
    handle: '@ajay.__.aj',
    href: 'https://www.instagram.com/ajay.__.aj/',
  },
]

export const professionalSocials = socials.filter((s) => s.id !== 'instagram')
