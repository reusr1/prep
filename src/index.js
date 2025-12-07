/**
 * Prep - A simple templating language
 * 
 * Syntax:
 * - *BLOCKNAME      Define a block (at start of line)
 * - {ARG1}          Reference positional argument
 * - {BLOCK::a::b}   Call a block with arguments
 * - {INCLUDE::path} Include another template file
 * - {{              Escape to literal {
 * - **              Escape to literal * (at start of line)
 * 
 * Example:
 * ```
 * *HELLO
 * Hello {ARG1}
 * *MAIN
 * {HELLO::World}
 * ```
 * 
 * Usage:
 * ```js
 * const prep = require('prep');
 * const result = prep.render(templateString);
 * const result = prep.renderFile('./template.prep');
 * ```
 */

const fs = require('fs');
const path = require('path');
const { lexer, TokenType } = require('./lexer');
const { parser } = require('./parser');
const { render, compile } = require('./compiler');

/**
 * Process includes in template source
 * Replaces {INCLUDE::path} with the contents of the referenced file
 */
function processIncludes(source, basePath, seen = new Set()) {
  const absoluteBase = path.resolve(basePath);
  
  // Prevent circular includes
  if (seen.has(absoluteBase)) {
    throw new Error(`Circular include detected: ${absoluteBase}`);
  }
  seen.add(absoluteBase);

  // Find and replace all {INCLUDE::path} directives
  const includeRegex = /\{INCLUDE::([^}]+)\}/g;
  
  return source.replace(includeRegex, (match, includePath) => {
    // Resolve relative to the current file's directory
    const currentDir = path.dirname(absoluteBase);
    const includeAbsolute = path.resolve(currentDir, includePath.trim());
    
    if (!fs.existsSync(includeAbsolute)) {
      throw new Error(`Include file not found: ${includePath} (resolved to ${includeAbsolute})`);
    }
    
    let includeContent = fs.readFileSync(includeAbsolute, 'utf-8');
    
    // Recursively process includes in the included file
    includeContent = processIncludes(includeContent, includeAbsolute, new Set(seen));
    
    return includeContent;
  });
}

/**
 * Parse and render a template string
 * @param {string} template - The template source
 * @param {string[]} args - Optional arguments to pass to MAIN
 * @returns {string} The rendered output
 */
function renderTemplate(template, args = []) {
  const tokens = lexer(template);
  const ast = parser(tokens);
  return render(ast, args);
}

/**
 * Parse and render a template file (with include support)
 * @param {string} filePath - Path to the template file
 * @param {string[]} args - Optional arguments to pass to MAIN
 * @returns {string} The rendered output
 */
function renderFile(filePath, args = []) {
  const absolutePath = path.resolve(filePath);
  
  if (!fs.existsSync(absolutePath)) {
    throw new Error(`Template file not found: ${filePath}`);
  }
  
  let source = fs.readFileSync(absolutePath, 'utf-8');
  source = processIncludes(source, absolutePath);
  
  return renderTemplate(source, args);
}

/**
 * Compile a template string into a reusable function
 * @param {string} template - The template source
 * @returns {function} A render function that accepts args
 */
function compileTemplate(template) {
  const tokens = lexer(template);
  const ast = parser(tokens);
  return compile(ast);
}

/**
 * Compile a template file into a reusable function (with include support)
 * @param {string} filePath - Path to the template file
 * @returns {function} A render function that accepts args
 */
function compileFile(filePath) {
  const absolutePath = path.resolve(filePath);
  
  if (!fs.existsSync(absolutePath)) {
    throw new Error(`Template file not found: ${filePath}`);
  }
  
  let source = fs.readFileSync(absolutePath, 'utf-8');
  source = processIncludes(source, absolutePath);
  
  return compileTemplate(source);
}

/**
 * Parse a template and return the AST (for debugging/inspection)
 * @param {string} template - The template source
 * @returns {object} The AST
 */
function parse(template) {
  const tokens = lexer(template);
  return parser(tokens);
}

/**
 * Tokenize a template (for debugging/inspection)
 * @param {string} template - The template source
 * @returns {object[]} Array of tokens
 */
function tokenize(template) {
  return lexer(template);
}

module.exports = {
  render: renderTemplate,
  renderFile,
  compile: compileTemplate,
  compileFile,
  parse,
  tokenize,
  processIncludes,
  TokenType,
};
