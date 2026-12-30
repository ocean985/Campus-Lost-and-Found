import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import CategoryIcon from './components/CategoryIcon'
import { mailtoHref } from './format'

const icon = (category: string) => renderToStaticMarkup(createElement(CategoryIcon, { category }))

// Category and contact email are free text from the API, so anyone can type anything there.
describe('untrusted report fields', () => {
  it('shows the fallback icon for names every JavaScript object has', () => {
    for (const name of ['constructor', '__proto__', 'toString', 'hasOwnProperty'])
      expect(icon(name)).toBe(icon('something else'))
    expect(icon('Keys')).not.toBe(icon('something else'))
  })

  it('keeps extra mail fields out of the Email link', () => {
    expect(mailtoHref('a@truman.edu', 'LF-0001: Keys')).toBe('mailto:a@truman.edu?subject=LF-0001%3A%20Keys')
    expect(mailtoHref('a@truman.edu?body=hi&bcc=x', 'S')).toBe('mailto:a@truman.edu%3Fbody%3Dhi%26bcc%3Dx?subject=S')
  })
})
