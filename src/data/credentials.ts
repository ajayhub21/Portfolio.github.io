export interface Certification {
  name: string
  code: string
  issuer: string
  issued: string
  credentialId?: string
  url?: string
}

export interface Education {
  degree: string
  field: string
  institution: string
  location: string
  period: string
  grade: string
}

export const certifications: Certification[] = [
  {
    name: 'Claude Certified Developer – Foundations',
    code: 'CCDV-F',
    issuer: 'Anthropic',
    issued: 'September 2026',
    credentialId: 'ANTH608752',
  },
]

export const education: Education = {
  degree: 'B.Tech',
  field: 'Information Technology',
  institution: 'Panimalar Institute of Technology',
  location: 'Chennai',
  period: '2018 – 2022',
  grade: 'CGPA 8.6 / 10',
}
