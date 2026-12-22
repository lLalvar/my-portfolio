import { headingClass, pageWidthClass } from '@/components/site/styles'
import { cn } from '@/lib/utils'

const jobs = [
  {
    company: 'Shiftr',
    place: 'Remote',
    period: 'March 2025 to now',
    work: [
      'Build online stores with Next.js, with a focus on page speed and SEO',
      'Built admin and customer dashboards for a beverage distributor',
      'Added sales tracking, user roles and charts to those dashboards',
    ],
    stack: ['Next.js', 'React', 'TypeScript', 'Tailwind CSS', 'Chart.js'],
  },
  {
    company: 'LT Coding',
    place: 'Ijevan, Armenia',
    period: 'August 2023 to March 2025',
    work: [
      'Built responsive web apps with React, Next.js and Vue',
      'Worked with designers to make interfaces accessible',
      'Mentored three junior developers through code reviews',
    ],
    stack: ['React', 'Next.js', 'Vue.js', 'TypeScript', 'Tailwind CSS'],
  },
  {
    company: 'Self-employed',
    place: 'Remote',
    period: 'February 2021 to now',
    work: [
      'Built responsive web apps for clients with React and Vue',
      'Made component libraries that several projects shared',
      'Connected apps to REST APIs and other services',
    ],
    stack: ['React', 'Vue.js', 'JavaScript', 'REST APIs'],
  },
]

export default function Experience() {
  return (
    <section
      id='experience'
      aria-labelledby='experience-title'
      className='bg-background relative z-10 py-16 lg:flex lg:min-h-dvh lg:items-center lg:py-32'
    >
      <div
        className={cn(
          pageWidthClass,
          'w-full lg:grid lg:grid-cols-[1fr_2fr] lg:gap-16'
        )}
      >
        <div className='mb-10'>
          <h2 id='experience-title' className={cn(headingClass, 'mb-4')}>
            Work experience
          </h2>
          <p className='text-muted-foreground text-lg leading-7'>
            Online stores, dashboards and web apps since 2021.
          </p>
        </div>
        <ol className='border-border border-t'>
          {jobs.map((job) => (
            <li
              key={job.company}
              className='border-border grid gap-x-8 gap-y-4 border-b py-8 md:grid-cols-[1fr_2fr]'
            >
              <div>
                <h3 className='text-xl font-medium'>{job.company}</h3>
                <p className='text-muted-foreground mt-1'>{job.period}</p>
                <p className='text-muted-foreground'>{job.place}</p>
              </div>
              <div>
                <ul className='space-y-2 leading-7'>
                  {job.work.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
                <p className='text-muted-foreground mt-4'>
                  {job.stack.join(', ')}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
