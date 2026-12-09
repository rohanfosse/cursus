import { describe, it, expect } from 'vitest'
import { escapeHtml, applyMentions, hasMention, renderMessageContent } from '@/utils/html'

describe('escapeHtml', () => {
  it('escapes angle brackets', () => {
    expect(escapeHtml('<script>')).toBe('&lt;script&gt;')
  })

  it('escapes ampersands', () => {
    expect(escapeHtml('A & B')).toBe('A &amp; B')
  })

  it('escapes quotes', () => {
    expect(escapeHtml('"hello"')).toBe('&quot;hello&quot;')
  })

  it('returns empty string for null', () => {
    expect(escapeHtml(null)).toBe('')
  })

  it('returns empty string for undefined', () => {
    expect(escapeHtml(undefined)).toBe('')
  })
})

describe('hasMention', () => {
  it('detects @everyone', () => {
    expect(hasMention('Hello @everyone!', 'Jean')).toBe(true)
  })

  it('detects @everyone case-insensitive', () => {
    expect(hasMention('Hello @Everyone!', 'Jean')).toBe(true)
  })

  it('detects user name mention', () => {
    expect(hasMention('Hey @jean, look at this', 'Jean Dupont')).toBe(true)
  })

  it('detects last name mention', () => {
    expect(hasMention('Hey @dupont', 'Jean Dupont')).toBe(true)
  })

  it('returns false when no mention', () => {
    expect(hasMention('Hello world', 'Jean')).toBe(false)
  })

  it('returns false with empty username', () => {
    expect(hasMention('Hello @someone', '')).toBe(false)
  })
})

describe('applyMentions', () => {
  it('wraps @everyone with mention-me class', () => {
    const result = applyMentions('Hello @everyone', 'Jean')
    expect(result).toContain('class="mention-me"')
    expect(result).toContain('@everyone')
  })

  it('wraps own name with mention-me class', () => {
    const result = applyMentions('Hello @jean', 'Jean Dupont')
    expect(result).toContain('class="mention-me"')
  })

  it('wraps other names with mention-tag class', () => {
    const result = applyMentions('Hello @alice', 'Jean')
    expect(result).toContain('class="mention-tag"')
  })
})

describe('renderMessageContent', () => {
  it('piece jointe : le nom n est echappe qu une fois (Q&A.pdf)', () => {
    const result = renderMessageContent('[📎 Q&A.pdf](/uploads/qa.pdf#size=2048)')
    expect(result).toContain('data-file-name="Q&amp;A.pdf"')
    expect(result).not.toContain('&amp;amp;')
  })

  it('piece jointe : les balises du nom sont retirees, le texte garde', () => {
    const result = renderMessageContent('[📎 <b>rapport</b>.pdf](/uploads/r.pdf)')
    expect(result).toContain('data-file-name="rapport.pdf"')
    expect(result).not.toContain('<b>')
  })

  it('renders markdown bold to HTML', () => {
    const result = renderMessageContent('**bold**')
    expect(result).toContain('<strong>bold</strong>')
  })

  it('renders markdown italic', () => {
    const result = renderMessageContent('*italic*')
    expect(result).toContain('<em>italic</em>')
  })

  it('renders inline code', () => {
    const result = renderMessageContent('`code`')
    expect(result).toContain('<code>')
  })

  it('strips dangerous script tags via DOMPurify', () => {
    const result = renderMessageContent('<script>alert(1)</script>')
    expect(result).not.toContain('<script>')
  })

  it('strips onerror handlers', () => {
    const result = renderMessageContent('<img src=x onerror=alert(1)>')
    expect(result).not.toContain('onerror')
  })

  it('applies search highlighting', () => {
    const result = renderMessageContent('find the needle here', 'needle')
    expect(result).toContain('<mark class="search-highlight">needle</mark>')
  })

  it('applies mentions', () => {
    const result = renderMessageContent('Hello @everyone', '', 'Jean')
    expect(result).toContain('mention-me')
  })

  // Lumen retire (v2.343.0) : les anciennes refs `\[titre](lumen:ID)` des
  // messages archives s'affichent en texte simple, sans lien.
  it('rend les anciennes refs lumen en texte simple', () => {
    const result = renderMessageContent('Voir \\[TP Python](lumen:42)')
    expect(result).toContain('TP Python')
    expect(result).not.toContain('lumen')
  })

  it('rend aussi en texte les refs lumen avec chemin de fichier', () => {
    const result = renderMessageContent('Voir \\[main.py](lumen:42:src/main.py)')
    expect(result).toContain('main.py')
    expect(result).not.toContain('lumen')
    expect(result).not.toContain('src/main.py')
  })

  // Regression : avant v2.225.0, le pattern `📄 [Nom](doc:ID)` etait matche
  // APRES que marked ait transforme `[Nom](doc:ID)` en `<a href="doc:ID">`,
  // donc la regex ne matchait jamais et le click ouvrait `doc:8` dans le
  // navigateur. Le fix deplace le preprocessing AVANT marked.
  it('transforme 📄 [Nom](doc:8) en span doc-ref clickable', () => {
    const result = renderMessageContent('Voir 📄 [Rapport.pdf](doc:8)')
    expect(result).toContain('class="doc-ref"')
    expect(result).toContain('data-doc-id="8"')
    expect(result).toContain('>📄 Rapport.pdf<')
  })

  it('n\'emet pas de <a href="doc:..."> qui fuirait vers le navigateur', () => {
    const result = renderMessageContent('📄 [Rapport](doc:8)')
    expect(result).not.toContain('href="doc:8"')
    expect(result).not.toContain('data-url="doc:8"')
  })

  it('echappe le titre d\'une ref document (XSS)', () => {
    const result = renderMessageContent('📄 [<script>](doc:1)')
    expect(result).not.toContain('<script>')
    expect(result).toContain('&lt;script&gt;')
  })
})
