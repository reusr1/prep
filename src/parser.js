/**
 * Parser for Prep
 * 
 * AST Structure:
 * {
 *   blocks: {
 *     BLOCKNAME: {
 *       name: 'BLOCKNAME',
 *       content: [ ...content nodes ]
 *     }
 *   }
 * }
 * 
 * Content nodes:
 * - { type: 'text', value: 'string' }
 * - { type: 'arg', index: 1 }
 * - { type: 'call', name: 'BLOCKNAME', args: [...] }
 */

const { TokenType } = require('./lexer');

function parser(tokens) {
  const ast = {
    blocks: {},
  };

  let current = 0;
  let currentBlock = null;

  while (current < tokens.length) {
    const token = tokens[current];

    // Block definition
    if (token.type === TokenType.BLOCK_DEF) {
      currentBlock = {
        name: token.value,
        content: [],
      };
      ast.blocks[token.value] = currentBlock;
      current++;

      // Consume the newline after block definition (whitespace rule)
      if (tokens[current] && tokens[current].type === TokenType.NEWLINE) {
        current++;
      }
      continue;
    }

    // Content tokens go into current block
    if (currentBlock) {
      if (token.type === TokenType.TEXT) {
        currentBlock.content.push({
          type: 'text',
          value: token.value,
        });
      } else if (token.type === TokenType.NEWLINE) {
        currentBlock.content.push({
          type: 'text',
          value: '\n',
        });
      } else if (token.type === TokenType.ARG_REF) {
        // Extract argument index from ARG1, ARG2, etc.
        const index = parseInt(token.value.replace('ARG', ''), 10);
        currentBlock.content.push({
          type: 'arg',
          index: index,
        });
      } else if (token.type === TokenType.BLOCK_CALL) {
        currentBlock.content.push({
          type: 'call',
          name: token.value.name,
          args: token.value.args,
        });
      }
    }

    current++;
  }

  return ast;
}

module.exports = { parser };
