type AiWork = {
  title: string
  text: string
  link?: { label: string; url: string }
}

/** What I do with AI coding agents, each with something to show for it. */
export const aiWork: AiWork[] = [
  {
    title: 'Skills for the agents',
    text: 'I make my own. One saves Figma screens to the project, so the agent builds from the real design.',
  },
  {
    title: 'Tests that need no AI to run',
    text: 'Claude Code writes the Playwright tests and I review them. After that they run the same way every time.',
  },
  {
    title: 'This 3D desk',
    text: 'AI wrote the Blender scripts from photos and real sizes of my devices.',
    link: {
      label: 'Read the scripts',
      url: 'https://github.com/lLalvar/my-portfolio/tree/main/tools/desk',
    },
  },
]
