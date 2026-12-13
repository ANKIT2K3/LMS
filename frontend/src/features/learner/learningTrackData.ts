export type LearningTrackColor = 'blue' | 'green' | 'purple'

export type LearningTrackSessionStatus =
  | 'completed'
  | 'registered'
  | 'available'
  | 'scheduled'

export interface LearningTrackSession {
  id: string
  title: string
  status: LearningTrackSessionStatus
}

export interface LearningTrack {
  id: string
  title: string
  description: string
  color: LearningTrackColor
  sessions: LearningTrackSession[]
}

export const learningTracks: LearningTrack[] = [
  {
    id: 'cloud-foundations',
    title: 'Cloud Foundations',
    description: 'Core cloud platforms every engineer should know.',
    color: 'blue',
    sessions: [
      { id: 'aws-reinvent-recap', title: 'AWS re:Invent Recap', status: 'registered' },
      { id: 'azure-fundamentals-bootcamp', title: 'Azure Fundamentals Bootcamp', status: 'available' },
      { id: 'kubernetes-hands-on', title: 'Kubernetes Hands-on', status: 'completed' },
    ],
  },
  {
    id: 'java-backend-engineering',
    title: 'Java Backend Engineering',
    description: 'From Spring Boot to production-ready services.',
    color: 'green',
    sessions: [
      { id: 'git-ci-essentials', title: 'Git & CI Essentials', status: 'completed' },
      { id: 'secure-coding-101', title: 'Secure Coding 101', status: 'completed' },
      { id: 'spring-boot-deep-dive', title: 'Spring Boot Deep Dive', status: 'registered' },
      { id: 'microservices-patterns', title: 'Microservices Patterns', status: 'scheduled' },
    ],
  },
  {
    id: 'consulting-skills',
    title: 'Consulting Skills',
    description: 'The human skills that make delivery land.',
    color: 'purple',
    sessions: [
      { id: 'storytelling-with-data', title: 'Storytelling with Data', status: 'completed' },
      { id: 'client-conversations', title: 'Client Conversations', status: 'registered' },
      { id: 'executive-presence', title: 'Executive Presence', status: 'scheduled' },
    ],
  },
]
