import galleryImageFiles from 'virtual:gallery-images'

const baseUrl = import.meta.env.BASE_URL

const toTitle = (fileName) => {
  const withoutExtension = fileName.replace(/\.[^/.]+$/, '')
  const cleaned = withoutExtension
    .replace(/^gallery-/, '')
    .replace(/-root$/, '')
    .replace(/^\d+_?/, '')
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase())

  return cleaned || 'Gallery Photo'
}

export const galleryPhotos = galleryImageFiles.map((fileName, index) => ({
  id: index + 1,
  src: `${baseUrl}images/${encodeURI(fileName)}`,
  alt: toTitle(fileName),
  caption: toTitle(fileName),
  likes: 80 + index * 17,
  date: '2026-05-10',
}))

export const instagramProfile = {
  username: 'ajay.__.aj',
  fullName: 'Ajay R',
  bio: 'Developer | Creator | Dreamer\nFrontend Developer (React.js)\nChennai, India',
  profilePic: `${baseUrl}images/ajay2.png`,
  posts: galleryPhotos.length,
  followers: '1.2K',
  following: 456,
  instagramUrl: 'https://www.instagram.com/ajay.__.aj/',
}
