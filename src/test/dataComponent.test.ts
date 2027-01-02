import { describe, expect, it } from 'vitest'

/**
 * Every component marks its root with `data-component="<its name>"`, so the DOM says where each part comes from (and
 * the tests and the browser's inspector can find it). A component whose root is a PuniUI component that passes no
 * data-* to the DOM wraps it in an element with `className="contents"`, which adds no box.
 */
const sources = import.meta.glob<string>(['../**/*.tsx', '!../puniui/**', '!../**/*.test.tsx'], {
  query: '?raw',
  import: 'default',
  eager: true,
})

/** Components known by another name in the DOM. */
const RENAMED: Record<string, string> = { Icon: 'BiometricsIcon' }

const COMPONENT = /^(?:export )?(?:function ([A-Z]\w*)\s*[(<]|const ([A-Z]\w*)\s*=\s*\([^)]*\)\s*(?::\s*[\w.<>]+\s*)?=>)/gm

describe('data-component', () => {
  const components = Object.entries(sources).flatMap(([path, source]) =>
    [...source.matchAll(COMPONENT)].map((match) => ({ path: path.replace('../', 'src/'), name: match[1] ?? match[2], source })),
  )

  it('finds the components', () => {
    expect(components.length).toBeGreaterThan(60)
  })

  it('every component marks its root with its name', () => {
    const missing = components
      .filter(({ name, source }) => !source.includes(`data-component="${RENAMED[name] ?? name}"`))
      .map(({ path, name }) => `${path}: ${name}`)
    expect(missing).toEqual([])
  })
})
