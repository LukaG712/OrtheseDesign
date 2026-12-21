export type SkillSource = 'builtin' | 'custom' | 'project' | 'junie'

export type AgentSkill = {
  id: string
  name: string
  description: string
  body: string
  source: SkillSource
  filePath?: string
}

export type CuratedUpstreamSkill = {
  id: string
  name: string
  author: string
  description: string
  installCommand: string
  repoUrl: string
}

export const CURATED_UPSTREAM_SKILLS: CuratedUpstreamSkill[] = [
  {
    id: 'orthese-design',
    name: 'Orthese Design',
    author: 'LukaG712',
    description: 'Drive Orthese Design via MCP, author compatible .frontwork-kit.json packs, and export React 19 + Tailwind + Meta Astryx.',
    installCommand: 'npx -y skills add LukaG712/OrtheseDesign',
    repoUrl: 'https://github.com/LukaG712/OrtheseDesign'
  },
  {
    id: 'boardui',
    name: 'BoardUI Design System',
    author: 'BoardUI',
    description: 'Teaches agents real BoardUI components, 400+ semantic tokens, and React Aria + Tailwind v4 patterns.',
    installCommand: 'npx -y skills add BoardUI/boardui',
    repoUrl: 'https://github.com/BoardUI/boardui'
  },
  {
    id: 'emil-kowalski',
    name: 'Emil Kowalski — Design Engineering',
    author: 'Emil Kowalski',
    description: 'Design engineering taste, spring physics, and UI polish principles by the creator of Sonner and Vaul.',
    installCommand: 'npx -y skills add emilkowalski/skills',
    repoUrl: 'https://github.com/emilkowalski/skills'
  },
  {
    id: 'transitions-dev',
    name: 'Transitions.dev — UI Motion',
    author: 'Jakub Antalik',
    description: '46 crafted CSS & UI transition recipes and motion polish guidelines for web interfaces.',
    installCommand: 'npx -y skills add Jakubantalik/transitions-dev',
    repoUrl: 'https://github.com/Jakubantalik/transitions-dev'
  },
  {
    id: 'superdesign',
    name: 'Superdesign — Product Design Agent',
    author: 'Superdesign',
    description: 'Design workflow skill that prevents generic AI-slop layouts and improves visual hierarchy.',
    installCommand: 'npx -y skills add superdesigndev/superdesign-skill',
    repoUrl: 'https://github.com/superdesigndev/superdesign-skill'
  }
]

export function toSkillSlug(name: string): string {
  return (
    name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 64) || 'custom-skill'
  )
}

export function parseSkillMarkdown(
  raw: string,
  fallbackId: string,
  source: SkillSource,
  filePath?: string
): AgentSkill {
  const normalized = raw.replace(/\r\n/g, '\n')
  const match = normalized.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/)
  let name = fallbackId
  let description = ''
  let body = normalized.trim()

  if (match) {
    const frontmatter = match[1]
    body = match[2].trim()
    for (const line of frontmatter.split('\n')) {
      const colonIdx = line.indexOf(':')
      if (colonIdx === -1) continue
      const key = line.slice(0, colonIdx).trim().toLowerCase()
      const rawVal = line.slice(colonIdx + 1).trim()
      let value = rawVal
      if (rawVal.startsWith('"') && rawVal.endsWith('"')) {
        try {
          value = String(JSON.parse(rawVal))
        } catch {
          value = rawVal.slice(1, -1)
        }
      } else {
        value = rawVal.replace(/^['"]|['"]$/g, '')
      }
      if (key === 'name' && value) name = value
      if (key === 'description' && value) description = value
    }
  }

  return {
    id: `${source}:${toSkillSlug(fallbackId)}`,
    name,
    description: description || 'Agent skill instructions (SKILL.md)',
    body,
    source,
    filePath
  }
}

export function buildSkillMarkdown(name: string, description: string, body: string): string {
  const cleanName = name.replace(/[\r\n\0]+/g, ' ').trim() || 'custom-skill'
  const cleanDesc = description.replace(/[\r\n\0]+/g, ' ').trim() || 'Custom Orthese Design agent skill.'
  const cleanBody = body.replace(/\r\n/g, '\n').trim()
  return `---\nname: ${JSON.stringify(cleanName)}\ndescription: ${JSON.stringify(cleanDesc)}\n---\n\n${cleanBody}\n`
}

const MAX_COMBINED_SKILL_CHARS = 6000

/**
 * Formats active SKILL.md bodies into a bounded system-prompt addendum for AI calls.
 */
export function buildActiveSkillsPromptBlock(skills: AgentSkill[]): string {
  if (skills.length === 0) return ''
  const parts: string[] = ['Active Agent Skills (follow these guidelines):']
  let total = parts[0].length
  for (const skill of skills) {
    const section = `\n### Skill: ${skill.name}\n${skill.body.trim()}`
    if (total + section.length > MAX_COMBINED_SKILL_CHARS) {
      const remaining = MAX_COMBINED_SKILL_CHARS - total
      if (remaining > 120) {
        parts.push(`${section.slice(0, remaining - 3)}...`)
      }
      break
    }
    parts.push(section)
    total += section.length
  }
  return parts.join('\n')
}
