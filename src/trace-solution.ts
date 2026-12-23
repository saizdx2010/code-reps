import ts from 'typescript'
import { compileSolution } from './compile-solution.ts'
import { decodeFiles } from './project-files.ts'
import { stepLimit, valueLimit, variableLimit, type RecordedStep, type Recording } from './trace-recording.ts'

/** Read data properties only. Never call the learner's getters, toJSON or string conversion methods. */
function snapshot(value: unknown, depth = 0, seen = new Set<object>()): string {
  const clip = (text: string) => (text.length > valueLimit ? text.slice(0, valueLimit - 1) + '…' : text)
  if (typeof value === 'string') return clip(JSON.stringify(value.slice(0, valueLimit + 1)))
  if (typeof value === 'function') return '[function]'
  if (typeof value === 'bigint') return clip(value + 'n')
  if (value === null || typeof value !== 'object') return clip(String(value))
  if (seen.has(value)) return '[circular]'
  if (depth >= 3) return '…'
  seen.add(value)
  const show = (item: unknown) => snapshot(item, depth + 1, seen)
  const parts: string[] = []
  let start = '{',
    end = '}'
  if (value instanceof Map || value instanceof Set) {
    start = value instanceof Map ? 'Map {' : 'Set {'
    const entries = value instanceof Map ? Map.prototype.entries.call(value) : Set.prototype.values.call(value)
    for (const item of entries) {
      if (parts.length === 8) {
        parts.push('…')
        break
      }
      parts.push(value instanceof Map ? show(item[0]) + ' → ' + show(item[1]) : show(item))
    }
  } else {
    const list = Array.isArray(value)
    if (list) {
      start = '['
      end = ']'
    }
    const keys = list ? Array.from({ length: Math.min(value.length, 9) }, (_, i) => String(i)) : Object.keys(value)
    for (const key of keys) {
      if (parts.length === 8) {
        parts.push('…')
        break
      }
      const property = Object.getOwnPropertyDescriptor(value, key)
      const text = !property ? '[empty]' : 'value' in property ? show(property.value) : '[accessor]'
      parts.push(list ? text : key + ': ' + text)
    }
  }
  seen.delete(value)
  return clip(start + parts.join(', ') + end)
}

// Bindings are read through thunks so shadowed names in the temporal dead zone can be skipped safely.
function instrument(hook: string): ts.TransformerFactory<ts.SourceFile> {
  return context => file => {
    const f = context.factory
    let names: string[] = []
    function bind(name: ts.BindingName) {
      if (ts.isIdentifier(name)) {
        if (name.text.length > 100) return
        names = [...names.filter(item => item !== name.text), name.text].slice(-variableLimit)
      } else for (const element of name.elements) if (ts.isBindingElement(element)) bind(element.name)
    }
    function probe(node: ts.Node) {
      const { line, character } = file.getLineAndCharacterOfPosition(node.getStart(file))
      const end = file.getLineAndCharacterOfPosition(node.getEnd())
      const endColumn =
        end.line === line ? end.character : file.text.slice(node.getStart(file), node.getEnd()).search(/[\r\n\u2028\u2029]/) + character
      return f.createCallExpression(f.createIdentifier(hook), undefined, [
        f.createNumericLiteral(line),
        f.createNumericLiteral(character),
        f.createNumericLiteral(endColumn),
        ...names.flatMap(name => [
          f.createStringLiteral(name),
          f.createArrowFunction(undefined, undefined, [], undefined, undefined, f.createIdentifier(name)),
        ]),
      ])
    }
    function visit(node: ts.Node): ts.Node {
      const outer = names
      if (ts.isFunctionLike(node)) for (const param of node.parameters) bind(param.name)
      if (ts.isCatchClause(node) && node.variableDeclaration) bind(node.variableDeclaration.name)
      if (
        (ts.isForStatement(node) || ts.isForInStatement(node) || ts.isForOfStatement(node)) &&
        node.initializer &&
        ts.isVariableDeclarationList(node.initializer)
      )
        for (const declaration of node.initializer.declarations) bind(declaration.name)
      let result: ts.Node
      if (ts.isBlock(node) || ts.isSourceFile(node) || ts.isCaseClause(node) || ts.isDefaultClause(node)) {
        const statements: ts.Statement[] = []
        for (const statement of node.statements) {
          if (
            !ts.isSourceFile(node) &&
            !ts.isBlock(statement) &&
            !ts.isFunctionDeclaration(statement) &&
            !ts.isTypeAliasDeclaration(statement) &&
            !ts.isInterfaceDeclaration(statement) &&
            !(ts.isExpressionStatement(statement) && ts.isStringLiteral(statement.expression))
          )
            statements.push(f.createExpressionStatement(probe(statement)))
          statements.push(visit(statement) as ts.Statement)
          if (ts.isVariableStatement(statement)) for (const declaration of statement.declarationList.declarations) bind(declaration.name)
        }
        if (ts.isCaseClause(node)) result = f.updateCaseClause(node, node.expression, statements)
        else if (ts.isDefaultClause(node)) result = f.updateDefaultClause(node, statements)
        else result = ts.isBlock(node) ? f.updateBlock(node, statements) : f.updateSourceFile(node, statements)
      } else {
        result = ts.visitEachChild(
          node,
          child => {
            const visited = visit(child)
            if (ts.isArrowFunction(node) && child === node.body && !ts.isBlock(child))
              return f.createBlock([f.createExpressionStatement(probe(child)), f.createReturnStatement(visited as ts.Expression)])
            if (
              !ts.isBlock(child) &&
              ((ts.isIterationStatement(node, false) && node.statement === child) ||
                (ts.isIfStatement(node) && (child === node.thenStatement || child === node.elseStatement)))
            )
              return f.createBlock([f.createExpressionStatement(probe(child)), visited as ts.Statement])
            return visited
          },
          context,
        )
      }
      names = outer
      return result
    }
    return visit(file) as ts.SourceFile
  }
}

/** One isolated replay. Only immutable text snapshots cross the worker boundary. */
export async function traceSolution(code: string, functionName: string, input: unknown[]): Promise<Recording> {
  if (decodeFiles(code)) throw new Error('Tracing needs a single TypeScript file.')
  let hook = '__codeRepsTrace'
  while (code.includes(hook)) hook += '_'
  const output = compileSolution(code, functionName, false, { trace: instrument(hook) })
  const steps: RecordedStep[] = []
  let truncated = false
  const record = (line: number, column: number, end: number, ...bindings: unknown[]) => {
    if (steps.length >= stepLimit) {
      truncated = true
      return
    }
    const vars: Record<string, string> = Object.create(null)
    for (let i = 0; i < bindings.length; i += 2) {
      try {
        vars[bindings[i] as string] = snapshot((bindings[i + 1] as () => unknown)())
      } catch {
        /* Uninitialized or unreadable. */
      }
    }
    steps.push({ line, column, end, vars })
  }
  const solve = new Function(hook, output + '\nreturn typeof ' + functionName + ' === "function" ? ' + functionName + ' : undefined')(
    record,
  )
  if (typeof solve !== 'function') throw new Error('Define a function named ' + functionName + '.')
  let value: unknown
  try {
    value = await solve(...structuredClone(input))
  } catch (error) {
    return { steps, truncated, outcome: 'Threw ' + (error instanceof Error ? error.message.slice(0, valueLimit) : snapshot(error)) }
  }
  let display: string
  try {
    display = snapshot(value)
  } catch {
    display = '[unreadable value]'
  }
  return { steps, truncated, outcome: 'Returned ' + display }
}
