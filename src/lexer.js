/**
 * Lexer for Prep
 * 
 * Tokens:
 * - BLOCK_DEF: *NAME at start of line (block definition)
 * - TEXT: plain text content
 * - ARG_REF: {ARG1}, {ARG2}, etc.
 * - BLOCK_CALL: {NAME::arg1::arg2}
 * - NEWLINE: line breaks (tracked for block parsing)
 */

const TokenType = {
  BLOCK_DEF: 'BLOCK_DEF',
  TEXT: 'TEXT',
  ARG_REF: 'ARG_REF',
  BLOCK_CALL: 'BLOCK_CALL',
  NEWLINE: 'NEWLINE',
};

function lexer(input) {
  const tokens = [];
  const lines = input.split('\n');

  for (let i = 0; i < lines.length; i++) {
    let line = lines[i];

    // Check for block definition: *NAME at start of line
    if (line.startsWith('*') && !line.startsWith('**')) {
      const blockName = line.slice(1).trim();
      tokens.push({ type: TokenType.BLOCK_DEF, value: blockName });
    }
    // Check for escaped * at start of line: ** becomes *
    else if (line.startsWith('**')) {
      const escapedLine = '*' + line.slice(2);
      tokenizeLine(escapedLine, tokens);
    }
    // Regular line
    else {
      tokenizeLine(line, tokens);
    }

    // Add newline token (except for last line)
    if (i < lines.length - 1) {
      tokens.push({ type: TokenType.NEWLINE, value: '\n' });
    }
  }

  return tokens;
}

/**
 * Split a string on :: delimiter, but respect nested braces
 * e.g., "BOLD::{ARG1}::foo" => ["BOLD", "{ARG1}", "foo"]
 */
function splitOnDelimiter(str, delimiter) {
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
    } else if (depth === 0 && str.slice(i, i + delimiter.length) === delimiter) {
      parts.push(current);
      current = '';
      i += delimiter.length;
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

function tokenizeLine(line, tokens) {
  let current = 0;
  let textBuffer = '';

  while (current < line.length) {
    const char = line[current];

    // Check for escaped brace: {{ becomes literal {
    if (char === '{' && line[current + 1] === '{') {
      textBuffer += '{';
      current += 2; // Skip both braces
      continue;
    }

    // Check for escaped closing brace: }} becomes literal }
    if (char === '}' && line[current + 1] === '}') {
      textBuffer += '}';
      current += 2;
      continue;
    }

    // Check for placeholder: {ARG1} or {BLOCK::args}
    if (char === '{') {
      // Flush text buffer
      if (textBuffer) {
        tokens.push({ type: TokenType.TEXT, value: textBuffer });
        textBuffer = '';
      }

      // Find closing brace, accounting for nested braces
      const start = current + 1;
      let end = start;
      let depth = 1;
      while (end < line.length && depth > 0) {
        if (line[end] === '{') depth++;
        else if (line[end] === '}') depth--;
        if (depth > 0) end++;
      }

      const content = line.slice(start, end);

      // Check if it's a block call (contains ::) or arg reference
      if (content.includes('::')) {
        const parts = splitOnDelimiter(content, '::');
        tokens.push({
          type: TokenType.BLOCK_CALL,
          value: {
            name: parts[0],
            args: parts.slice(1),
          },
        });
      } else if (content.match(/^ARG\d+$/)) {
        tokens.push({
          type: TokenType.ARG_REF,
          value: content,
        });
      } else {
        // Could be a block call with no args: {BLOCKNAME}
        // Or just treat as a variable/block reference
        tokens.push({
          type: TokenType.BLOCK_CALL,
          value: {
            name: content,
            args: [],
          },
        });
      }

      current = end + 1;
      continue;
    }

    // Regular character
    textBuffer += char;
    current++;
  }

  // Flush remaining text
  if (textBuffer) {
    tokens.push({ type: TokenType.TEXT, value: textBuffer });
  }
}

module.exports = { lexer, TokenType };
