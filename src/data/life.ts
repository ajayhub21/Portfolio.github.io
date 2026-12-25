import { asset } from '../lib/asset'

export interface LifePhoto {
  id: string
  src: string
  alt: string
}

const photo = (slug: string, alt: string): LifePhoto => ({ id: slug, src: asset(`images/life/${slug}.webp`), alt })

export const lifePhotos: LifePhoto[] = [
  photo('boat', 'Ajay wearing a life jacket on a boat ride along a river'),
  photo('medals', 'Ajay holding two trophies with medals around his neck'),
  photo('seaside', 'Ajay leaning on a railing by the sea on a clear day'),
  photo('bike', 'Ajay sitting on the ground next to a green motorbike'),
  photo('street', 'Ajay in a cap on a city street at dusk'),
  photo('cafe', 'Ajay seated at a café table'),
  photo('wings', 'Ajay standing in front of an illuminated wings installation'),
  photo('night', 'Ajay smiling outdoors at night'),
]
