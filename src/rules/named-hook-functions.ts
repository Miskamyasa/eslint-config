import type {Rule} from "eslint"

type Node = Rule.Node
type CallExpression = Extract<Node, {type: "CallExpression"}>

// Built-in React hooks that accept functions as arguments
const REACT_HOOKS = new Set([
  "useActionState",
  "useCallback",
  "useEffect",
  "useEffectEvent",
  "useImperativeHandle",
  "useInsertionEffect",
  "useLayoutEffect",
  "useMemo",
  "useOptimistic",
  "useReducer",
  "useState",
  "useSyncExternalStore",
])

// Hooks whose callback may return a cleanup function
const EFFECT_HOOKS = new Set(["useEffect", "useInsertionEffect", "useLayoutEffect"])

// Supports both `useEffect(...)` and `React.useEffect(...)`
function getHookName(node: CallExpression): string | undefined {
  const {callee} = node
  if (callee.type === "Identifier") {
    return callee.name
  }
  if (callee.type === "MemberExpression" && !callee.computed && callee.property.type === "Identifier") {
    return callee.property.name
  }
  return undefined
}

function getUnnamedFunctionKind(node: {type: string, id?: unknown}): string | undefined {
  if (node.type === "ArrowFunctionExpression") {
    return "an arrow function"
  }
  if (node.type === "FunctionExpression" && !node.id) {
    return "an anonymous function"
  }
  return undefined
}

function isFunction(node: Node): boolean {
  return node.type === "ArrowFunctionExpression"
    || node.type === "FunctionExpression"
    || node.type === "FunctionDeclaration"
}

export const namedHookFunctions: Rule.RuleModule = {
  meta: {
    type: "suggestion",
    docs: {
      description: "Require named function expressions for functions passed to React hooks and for effect cleanups",
    },
    messages: {
      hookArgument: "Pass a named function expression to {{hook}}, not {{kind}}. "
        + "The name says what the function does and shows in stack traces.",
      effectCleanup: "Return a named function expression as the {{hook}} cleanup, not {{kind}}. "
        + "The name says what the function does and shows in stack traces.",
    },
    schema: [],
  },
  create(context) {
    return {
      CallExpression(node) {
        const hook = getHookName(node)
        if (!hook || !REACT_HOOKS.has(hook)) {
          return
        }
        for (const argument of node.arguments) {
          const kind = getUnnamedFunctionKind(argument)
          if (kind) {
            context.report({node: argument, messageId: "hookArgument", data: {hook, kind}})
          }
        }
      },
      ReturnStatement(node) {
        if (!node.argument) {
          return
        }
        const kind = getUnnamedFunctionKind(node.argument)
        if (!kind) {
          return
        }
        // Only returns that belong directly to the effect callback, not to nested functions
        let owner: Node | null = node.parent
        while (owner && !isFunction(owner)) {
          owner = owner.parent
        }
        const call = owner?.parent
        if (!owner || call?.type !== "CallExpression" || call.arguments[0] !== owner) {
          return
        }
        const hook = getHookName(call)
        if (hook && EFFECT_HOOKS.has(hook)) {
          context.report({node: node.argument, messageId: "effectCleanup", data: {hook, kind}})
        }
      },
    }
  },
}
