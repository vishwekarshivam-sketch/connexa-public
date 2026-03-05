#!/usr/bin/env node
import fs from 'node:fs'
import path from 'node:path'

const ROOT = process.cwd()
const STRICT = process.argv.includes('--strict')
const TARGET_DIRS = ['src/app', 'src/components']
const FILE_EXTENSIONS = new Set(['.ts', '.tsx', '.js', '.jsx'])

const BANNED_PATTERNS = [
  { label: 'profile', re: /\bprofile(s)?\b/i },
  { label: 'match', re: /\bmatch(es|ed|ing)?\b/i },
  { label: 'chat', re: /\bchat(s|ted|ting)?\b/i },
  { label: 'oops', re: /\boops\b/i },
]

const IGNORED_PATH_PARTS = [
  '/api/',
  '/test/',
  '/tests/',
  '/__tests__/',
  '.test.',
  '.spec.',
  '.d.ts',
]

const IGNORE_STRING_RE = [
  /^https?:\/\//i,
  /^\/[a-z0-9/_-]+$/i,
  /^[a-z0-9_.:/#-]+$/i,
  /^[A-Z0-9_:-]+$/,
  /^@\/[a-z0-9/_-]+$/i,
  /^\.{1,2}\/[a-z0-9/_-]+$/i,
]

function walk(dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true })
  const files = []
  for (const entry of entries) {
    const abs = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      files.push(...walk(abs))
      continue
    }
    const ext = path.extname(entry.name)
    if (FILE_EXTENSIONS.has(ext)) files.push(abs)
  }
  return files
}

function shouldSkipFile(absPath) {
  const normalized = absPath.replaceAll('\\', '/')
  return IGNORED_PATH_PARTS.some((part) => normalized.includes(part))
}

function getLineNumber(text, index) {
  let line = 1
  for (let i = 0; i < index; i += 1) {
    if (text.charCodeAt(i) === 10) line += 1
  }
  return line
}

function normalizeSnippet(value) {
  return value.replace(/\s+/g, ' ').trim()
}

function shouldIgnoreSnippet(value) {
  if (!value) return true
  if (value.length < 3) return true
  if (value.length > 160) return true
  if (!/[a-z]/i.test(value)) return true
  if (value.includes('{') || value.includes('}')) return true
  if (value.includes('=>')) return true
  if (value.includes('&&') || value.includes('||')) return true
  if (value.includes('===') || value.includes('!==')) return true
  if (value.includes('?') && value.includes(':')) return true
  if (value.includes('from(') || value.includes('.from(')) return true
  if (value.includes('className=') || value.includes('id=')) return true
  if (!/\s/.test(value) && (value.includes('/') || value.includes('?') || value.includes('='))) return true
  return IGNORE_STRING_RE.some((re) => re.test(value))
}

function extractCandidates(text) {
  const out = []

  // JSX text nodes
  const jsxTextRe = />\s*([^<>{}\n][^<>{}\n]*)\s*</g
  for (const match of text.matchAll(jsxTextRe)) {
    const raw = normalizeSnippet(match[1] || '')
    if (raw) out.push({ text: raw, index: match.index ?? 0, source: 'jsx' })
  }

  // Plain quoted strings (single/double quotes only)
  const strRe = /(['"])([^\\\n\r]|\\.){3,160}?\1/g
  for (const match of text.matchAll(strRe)) {
    const quoted = match[0] || ''
    const inner = quoted.slice(1, -1)
    const raw = normalizeSnippet(inner)
    if (raw) out.push({ text: raw, index: match.index ?? 0, source: 'string' })
  }

  return out
}

function scanFile(absPath) {
  const text = fs.readFileSync(absPath, 'utf8')
  const findings = []
  const candidates = extractCandidates(text)

  for (const c of candidates) {
    if (shouldIgnoreSnippet(c.text)) continue
    const hasWhitespace = /\s/.test(c.text)
    const isSingleWordBanned = BANNED_PATTERNS.some((banned) => banned.re.test(c.text))
    if (c.source === 'string' && !hasWhitespace && !isSingleWordBanned) continue

    for (const banned of BANNED_PATTERNS) {
      if (banned.label === 'match' && /\bdoes not match\b/i.test(c.text)) continue
      if (banned.re.test(c.text)) {
        findings.push({
          file: absPath,
          line: getLineNumber(text, c.index),
          rule: `banned:${banned.label}`,
          snippet: c.text,
        })
      }
    }

    if (c.text.includes('!') && /[a-z]/i.test(c.text) && (hasWhitespace || c.source === 'jsx')) {
      findings.push({
        file: absPath,
        line: getLineNumber(text, c.index),
        rule: 'punctuation:exclamation',
        snippet: c.text,
      })
    }
  }

  return findings
}

function main() {
  const files = TARGET_DIRS
    .map((rel) => path.join(ROOT, rel))
    .filter((abs) => fs.existsSync(abs))
    .flatMap((abs) => walk(abs))
    .filter((abs) => !shouldSkipFile(abs))

  const findings = files.flatMap((file) => scanFile(file))

  if (findings.length === 0) {
    console.log('copy:check passed: no banned user-facing copy found.')
    process.exit(0)
  }

  const headline = STRICT
    ? `copy:check failed: ${findings.length} finding(s).`
    : `copy:check found ${findings.length} issue(s) (non-strict mode).`
  console.error(headline)
  for (const finding of findings) {
    const rel = path.relative(ROOT, finding.file)
    console.error(`- ${rel}:${finding.line} [${finding.rule}] ${finding.snippet}`)
  }
  process.exit(STRICT ? 1 : 0)
}

main()
