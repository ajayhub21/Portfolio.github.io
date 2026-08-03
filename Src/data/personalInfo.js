// Personal information extracted from the original portfolio
export const personalInfo = {
  name: 'Ajay',
  lastName: 'R',
  fullName: 'Ajay R',
  title: 'Frontend Developer (React.js)',
  greeting: 'Hi there...',
  dob: '21/06/2001',
  gender: 'Male',
  language: 'English',
  work: 'Frontend Developer at TCS',
  phone: '+91-9787105400',
  email: 'rajaybe@gmail.com',
  district: 'Chennai',
  state: 'Tamil Nadu',
  country: 'India (Open to Relocation)',
  profileImage: import.meta.env.BASE_URL + 'images/ajay2.png',
  aboutImage: import.meta.env.BASE_URL + 'images/ajay.png',
  resumeUrl: import.meta.env.BASE_URL + 'assets/AjayCV.pdf',
  // Bio text
  heroBio:
    'Frontend Developer with 4+ years of experience building scalable enterprise web applications using React.js, TypeScript, and modern frontend technologies.',

  aboutBio:
    "I'm a Frontend Developer with 4+ years of experience delivering enterprise-grade web applications at Tata Consultancy Services. My expertise includes React.js, TypeScript, Redux Toolkit, RTK Query, and modern frontend architecture. I have hands-on experience building reusable component libraries, dynamic form builders, real-time applications with SignalR and Azure Web PubSub, REST API integration, performance optimization, Micro Frontend Architecture, and end-to-end testing with Playwright and React Testing Library. I enjoy developing clean, maintainable, and high-performance user interfaces that solve real business problems.",

  aboutHighlights: [
    '4+ Years Experience',
    'Enterprise React Development',
    'TypeScript & Redux Toolkit',
    'Micro Frontend Architecture',
    'Real-time Applications',
    'Performance Optimization',
    'Playwright Testing'
  ],
  shortTermGoal: 'Want a platform where I can grow my career.',
  longTermGoal: 'To be well settled with my family and enjoy life with them.',

  // Social links from the original portfolio
  socials: [
    {
      name: 'Instagram',
      url: 'https://www.instagram.com/ajay.__.aj/',
      icon: 'FaInstagram',
    },
    {
      name: 'LinkedIn',
      url: 'https://www.linkedin.com/in/ajay-aj-474432187/',
      icon: 'FaLinkedinIn',
    },
  ],
}

// Calculate age dynamically
export const getAge = () => {
  const dob = new Date(2001, 5, 21) // June 21, 2001
  const today = new Date()
  let age = today.getFullYear() - dob.getFullYear()
  const monthDiff = today.getMonth() - dob.getMonth()
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dob.getDate())) {
    age--
  }
  return age
}
