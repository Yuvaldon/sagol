// The words of the interface (D-610). Every text of the dictionary is read against the list of terms:
//   replaced-word: a text uses a word that another one took the place of.
//   blind-term: a term that misses its own example, or stops a text it says it lets be.
//   idle-exception: a text the list excuses no longer holds the word, so the excuse goes.
// What a text means is not checked, only its words: a new thing needs its own term first.
import ts from 'typescript'
import { TERMS } from '../src/i18n/he/terms.ts'
import { I18N } from './guardrails.config.ts'
import { type Finding, findingAt, parseTs, readSource, report } from './lib/source.ts'

const FILE = `${I18N.folder}he/dictionary.ts`
const source = parseTs(FILE, readSource(FILE))

interface Text {
  readonly key: string
  readonly node: ts.StringLiteralLike
}

/** Every text of the dictionary with its key, as the app names it. */
function textsOf(node: ts.Node, prefix: string): Text[] {
  if (ts.isAsExpression(node)) return textsOf(node.expression, prefix)
  if (!ts.isObjectLiteralExpression(node)) return []
  return node.properties.flatMap((property) => {
    if (!ts.isPropertyAssignment(property)) return []
    const key = prefix + (ts.isIdentifier(property.name) || ts.isStringLiteralLike(property.name) ? property.name.text : property.name.getText(source))
    return ts.isStringLiteralLike(property.initializer) ? [{ key, node: property.initializer }] : textsOf(property.initializer, `${key}.`)
  })
}

const texts = source.statements
  .filter(ts.isVariableStatement)
  .flatMap((statement) => statement.declarationList.declarations)
  .filter((declaration) => declaration.name.getText(source) === I18N.dictionaryExport)
  .flatMap((declaration) => (declaration.initializer === undefined ? [] : textsOf(declaration.initializer, '')))
// A scan that reads nothing would pass for ever.
if (texts.length === 0) throw new Error(`${FILE} holds no "${I18N.dictionaryExport}" to read`)

const findings: Finding[] = []
for (const { word, insteadOf, stops, lets = [], except = {} } of TERMS) {
  if (!insteadOf.test(stops)) findings.push(findingAt(source, source, 'blind-term', `${word} does not stop its example "${stops}"`))
  for (const text of lets.filter((one) => insteadOf.test(one))) findings.push(findingAt(source, source, 'blind-term', `${word} stops "${text}", which it says it lets be`))
  const excused = new Set(Object.keys(except))
  for (const { key, node } of texts) {
    const found = insteadOf.exec(node.text)
    if (found === null) continue
    if (excused.delete(key)) continue
    findings.push(findingAt(source, node, 'replaced-word', `"${found[0]}" in "${key}": the word is ${word}`))
  }
  for (const key of excused) findings.push(findingAt(source, source, 'idle-exception', `"${key}" no longer needs its exception under ${word}`))
}
report('check-terms', findings, 1)
