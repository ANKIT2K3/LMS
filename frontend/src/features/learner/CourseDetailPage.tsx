
import { useState } from 'react'
import {
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  Clock3,
  PlayCircle,
  Star,
  BookOpen,
  Award,
  ChevronDown,
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import './course-detail.css'

const course = {
  title: 'Advanced Java & Spring Boot',
  category: 'SOFTWARE DEVELOPMENT',
  description:
    'Master enterprise application development with Java, Spring Boot, REST APIs and modern backend architecture.',
  duration: '40 Hours',
  level: 'Advanced',
  rating: '4.9',
  progress: 35,
}

const modules = [
  { id: 1, title: 'Java Fundamentals & OOP', duration: '5 hours', completed: true },
  { id: 2, title: 'Advanced Java Concepts', duration: '6 hours', completed: true },
  { id: 3, title: 'Spring Framework Basics', duration: '7 hours', completed: false },
  { id: 4, title: 'Spring Boot & REST APIs', duration: '8 hours', completed: false },
  { id: 5, title: 'Database Integration', duration: '6 hours', completed: false },
  { id: 6, title: 'Enterprise Project & Deployment', duration: '8 hours', completed: false },
]

const skills = [
  'Core Java',
  'Object-Oriented Programming',
  'Spring Framework',
  'Spring Boot',
  'REST API Development',
  'Database Integration',
]

export function CourseDetailPage() {
  const navigate = useNavigate()
  const [saved, setSaved] = useState(false)
  const [expanded, setExpanded] = useState(true)

  const completedModules = modules.filter((module) => module.completed).length

  const continueLearning = () => {
    document.getElementById('course-modules')?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    })
  }

  return (
    <main className="course-detail">
      <button className="course-back" onClick={() => navigate(-1)}>
        <ArrowLeft size={17} />
        Back to courses
      </button>

      <section className="course-hero">
        <div className="course-hero__content">
          <span className="course-category">{course.category}</span>

          <h1>{course.title}</h1>

          <p className="course-hero__description">
            {course.description}
          </p>

          <div className="course-meta">
            <span><Clock3 size={16} /> {course.duration}</span>
            <span><Award size={16} /> {course.level}</span>
            <span><Star size={16} fill="currentColor" /> {course.rating} Rating</span>
          </div>

          <div className="course-progress">
            <div className="course-progress__heading">
              <span>Your learning progress</span>
              <strong>{course.progress}%</strong>
            </div>
            <div className="course-progress__track">
              <div style={{ width: `${course.progress}%` }} />
            </div>
            <small>{completedModules} of {modules.length} modules completed</small>
          </div>

          <div className="course-hero__actions">
            <button className="course-primary-button" onClick={continueLearning}>
              <PlayCircle size={18} />
              Continue Learning
            </button>

            <button
              className="course-save-button"
              onClick={() => setSaved((previous) => !previous)}
            >
              {saved ? <BookmarkCheck size={18} /> : <Bookmark size={18} />}
              {saved ? 'Saved' : 'Add to My List'}
            </button>
          </div>
        </div>

        <div className="course-hero__decoration" aria-hidden="true">
          <BookOpen size={112} strokeWidth={1} />
          <span>JAVA</span>
        </div>
      </section>

      <div className="course-detail__grid">
        <section className="course-modules" id="course-modules">
          <div className="course-section-heading">
            <div>
              <h2>Course Content</h2>
              <p>Explore the modules included in this course.</p>
            </div>
            <span>{modules.length} Modules</span>
          </div>

          <div className="course-module-card">
            <button
              className="course-module-card__header"
              onClick={() => setExpanded((previous) => !previous)}
              aria-expanded={expanded}
            >
              <div>
                <h3>Course Curriculum</h3>
                <p>{completedModules} of {modules.length} completed</p>
              </div>
              <ChevronDown
                size={20}
                className={expanded ? 'course-chevron course-chevron--open' : 'course-chevron'}
              />
            </button>

            {expanded && (
              <div className="course-module-list">
                {modules.map((module) => (
                  <div className="course-module" key={module.id}>
                    <div className="course-module__icon">
                      {module.completed
                        ? <CheckCircle2 size={21} />
                        : <PlayCircle size={21} />}
                    </div>

                    <div className="course-module__info">
                      <h4>{module.id}. {module.title}</h4>
                      <span><Clock3 size={13} /> {module.duration}</span>
                    </div>

                    <span className={module.completed
                      ? 'course-module__status course-module__status--done'
                      : 'course-module__status'}>
                      {module.completed ? 'Completed' : 'Not started'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        <aside className="course-skills">
          <h2>Skills You'll Gain</h2>
          <p>Key skills covered in this learning journey.</p>

          <div className="course-skills__list">
            {skills.map((skill) => (
              <span key={skill}>
                <CheckCircle2 size={16} />
                {skill}
              </span>
            ))}
          </div>

          <div className="course-skills__note">
            <Award size={22} />
            <div>
              <strong>Build your expertise</strong>
              <p>Develop practical skills for enterprise software development.</p>
            </div>
          </div>
        </aside>
      </div>
    </main>
  )
}
