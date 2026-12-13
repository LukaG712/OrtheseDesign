// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { isAllowedLibraryInstallCommand } from './ecosystemLibraries'
import {
  buildActiveSkillsPromptBlock,
  buildSkillMarkdown,
  CURATED_UPSTREAM_SKILLS,
  parseSkillMarkdown,
  toSkillSlug
} from './skillsCatalog'

describe('skillsCatalog (Agent Skills SKILL.md)', () => {
  it('parses and round-trips SKILL.md YAML frontmatter and blocks newline injection', () => {
    const md = buildSkillMarkdown(
      'Obsidian Motion\n---\nevil: true',
      'Use crisp: 180ms ease-out transitions.\nExtra line',
      '# Rules\n- Keep animations subtle and purposeful.'
    )
    const parsed = parseSkillMarkdown(md, 'obsidian-motion', 'custom', '/tmp/SKILL.md')
    expect(parsed.id).toBe('custom:obsidian-motion')
    expect(parsed.name).toBe('Obsidian Motion --- evil: true')
    expect(parsed.description).toBe('Use crisp: 180ms ease-out transitions. Extra line')
    expect(parsed.body).toContain('Keep animations subtle')
    expect(toSkillSlug('My Custom Skill!!')).toBe('my-custom-skill')
  })

  it('builds a bounded active skills system-prompt addendum', () => {
    const block = buildActiveSkillsPromptBlock([
      {
        id: 'builtin:orthese-design',
        name: 'Orthese Design',
        description: 'Studio skill',
        body: 'Prefer Astryx and BoardUI components.',
        source: 'builtin'
      }
    ])
    expect(block).toContain('Active Agent Skills')
    expect(block).toContain('### Skill: Orthese Design')
    expect(block).toContain('Prefer Astryx and BoardUI components.')
    expect(buildActiveSkillsPromptBlock([])).toBe('')
  })

  it('ensures all curated upstream skills use safe allowlisted install commands', () => {
    expect(CURATED_UPSTREAM_SKILLS.length).toBeGreaterThanOrEqual(5)
    for (const skill of CURATED_UPSTREAM_SKILLS) {
      expect(isAllowedLibraryInstallCommand(skill.installCommand)).toBe(true)
    }
  })
})
