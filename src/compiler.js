/**
 * Compiler/Renderer for Prep
 * 
 * Takes an AST and renders it, starting from the MAIN block.
 * 
 * Built-in blocks:
 * - IF::value::then[::else]        - conditional on non-empty value
 * - IFEQ::a::b::then[::else]       - conditional on equality
 * - IFNEQ::a::b::then[::else]      - conditional on inequality
 * - EACH::BLOCK::item1::item2::... - loop over items
 */

// Set of built-in block names
const BUILTINS = new Set(['IF', 'IFEQ', 'IFNEQ', 'EACH', 'EACHIDX', 'NOT']);

function render(ast, args = []) {
  if (!ast.blocks.MAIN) {
    throw new Error('No MAIN block defined');
  }

  return renderBlock(ast, 'MAIN', args);
}

function renderBlock(ast, blockName, args = []) {
  // Handle built-in blocks
  if (BUILTINS.has(blockName)) {
    return renderBuiltin(ast, blockName, args);
  }

  const block = ast.blocks[blockName];

  if (!block) {
    throw new Error(`Block "${blockName}" not found`);
  }

  let output = '';

  for (const node of block.content) {
    if (node.type === 'text') {
      output += node.value;
    } else if (node.type === 'arg') {
      // ARG indices are 1-based
      const value = args[node.index - 1];
      output += value !== undefined ? value : '';
    } else if (node.type === 'call') {
      // Resolve any ARG references or nested block calls in the arguments
      const resolvedArgs = node.args.map(arg => resolveArg(ast, arg, args));
      output += renderBlock(ast, node.name, resolvedArgs);
    }
  }

  return output;
}

/**
 * Handle built-in blocks (IF, IFEQ, IFNEQ, NOT, EACH, EACHIDX)
 */
function renderBuiltin(ast, name, args) {
  switch (name) {
    case 'IF': {
      // {IF::value::then[::else]}
      const [value, thenVal, elseVal = ''] = args;
      const condition = value !== undefined && value !== '' && value !== null;
      return condition ? thenVal : elseVal;
    }

    case 'NOT': {
      // {NOT::value::then[::else]} - opposite of IF
      const [value, thenVal, elseVal = ''] = args;
      const condition = value === undefined || value === '' || value === null;
      return condition ? thenVal : elseVal;
    }

    case 'IFEQ': {
      // {IFEQ::a::b::then[::else]}
      const [a, b, thenVal, elseVal = ''] = args;
      return a === b ? thenVal : elseVal;
    }

    case 'IFNEQ': {
      // {IFNEQ::a::b::then[::else]}
      const [a, b, thenVal, elseVal = ''] = args;
      return a !== b ? thenVal : elseVal;
    }

    case 'EACH': {
      // {EACH::BLOCK::item1::item2::...}
      const [blockName, ...items] = args;
      if (!blockName) {
        throw new Error('EACH requires a block name');
      }
      return items.map(item => renderBlock(ast, blockName, [item])).join('');
    }

    case 'EACHIDX': {
      // {EACHIDX::BLOCK::item1::item2::...}
      // Calls BLOCK with ARG1=item, ARG2=index (1-based)
      const [blockName, ...items] = args;
      if (!blockName) {
        throw new Error('EACHIDX requires a block name');
      }
      return items.map((item, idx) => renderBlock(ast, blockName, [item, String(idx + 1)])).join('');
    }

    default:
      throw new Error(`Unknown builtin: ${name}`);
  }
}

/**
 * Resolve an argument value - handles ARG references and nested block calls
 */
function resolveArg(ast, arg, parentArgs) {
  if (typeof arg !== 'string') return arg;

  // Check for exact {ARG1} style reference
  const argRefMatch = arg.match(/^\{ARG(\d+)\}$/);
  if (argRefMatch) {
    const index = parseInt(argRefMatch[1], 10);
    return parentArgs[index - 1] || '';
  }

  // Check for plain ARG1 style reference (without braces)
  const plainArgMatch = arg.match(/^ARG(\d+)$/);
  if (plainArgMatch) {
    const index = parseInt(plainArgMatch[1], 10);
    return parentArgs[index - 1] || '';
  }

  // Check for exact {BLOCK::args} style nested call
  const blockCallMatch = arg.match(/^\{([A-Z][A-Z0-9_]*)(::.*?)?\}$/);
  if (blockCallMatch) {
    const blockName = blockCallMatch[1];
    const argsStr = blockCallMatch[2] ? blockCallMatch[2].slice(2) : ''; // Remove leading ::
    const nestedArgs = argsStr ? splitNestedArgs(argsStr) : [];
    const resolvedNestedArgs = nestedArgs.map(a => resolveArg(ast, a, parentArgs));
    return renderBlock(ast, blockName, resolvedNestedArgs);
  }

  // Handle embedded references: "Hello {ARG1}" or "Hello {BLOCK::x}"
  return replaceEmbeddedRefs(ast, arg, parentArgs);
}

/**
 * Replace embedded {ARG#} and {BLOCK::...} references in a string
 * Handles nested braces correctly
 */
function replaceEmbeddedRefs(ast, str, parentArgs) {
  let result = '';
  let i = 0;

  while (i < str.length) {
    if (str[i] === '{') {
      // Find matching closing brace
      let depth = 1;
      let start = i + 1;
      let end = start;
      
      while (end < str.length && depth > 0) {
        if (str[end] === '{') depth++;
        else if (str[end] === '}') depth--;
        if (depth > 0) end++;
      }

      const content = str.slice(start, end);
      
      // Check if it's an ARG reference
      const embeddedArgMatch = content.match(/^ARG(\d+)$/);
      if (embeddedArgMatch) {
        const index = parseInt(embeddedArgMatch[1], 10);
        result += parentArgs[index - 1] || '';
      }
      // Check if it's a block call with args
      else if (content.includes('::')) {
        const parts = splitNestedArgs(content);
        const blockName = parts[0];
        const blockArgs = parts.slice(1).map(a => resolveArg(ast, a, parentArgs));
        result += renderBlock(ast, blockName, blockArgs);
      }
      // Plain block call with no args
      else if (content.match(/^[A-Z][A-Z0-9_]*$/)) {
        result += renderBlock(ast, content, []);
      }
      // Unknown pattern, return as-is
      else {
        result += '{' + content + '}';
      }

      i = end + 1;
    } else {
      result += str[i];
      i++;
    }
  }

  return result;
}

/**
 * Split nested args string on :: while respecting braces
 */
function splitNestedArgs(str) {
  const parts = [];
  let current = '';
  let depth = 0;
  let i = 0;

  while (i < str.length) {
    if (str[i] === '{') {
      depth++;
      current += str[i];
      i++;
    } else if (str[i] === '}') {
      depth--;
      current += str[i];
      i++;
    } else if (depth === 0 && str.slice(i, i + 2) === '::') {
      parts.push(current);
      current = '';
      i += 2;
    } else {
      current += str[i];
      i++;
    }
  }

  if (current) {
    parts.push(current);
  }

  return parts;
}

/**
 * Compiles a template string into a reusable render function
 */
function compile(ast) {
  return function (args = []) {
    return render(ast, args);
  };
}

module.exports = { render, renderBlock, compile };
