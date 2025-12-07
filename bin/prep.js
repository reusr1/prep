#!/usr/bin/env node

/**
 * CLI for the Prep templating language
 * 
 * Usage:
 *   prep <file>           Render a template file
 *   prep <file> -o <out>  Render and write to output file
 *   prep <file> --ast     Show the AST instead of rendering
 *   prep <file> --tokens  Show tokens instead of rendering
 */

const fs = require('fs');
const path = require('path');
const prep = require('../src/index');

// Parse command line arguments
const args = process.argv.slice(2);

if (args.length === 0 || args.includes('--help') || args.includes('-h')) {
  console.log(`
Prep - A simple templating language

Usage:
  prep <file>              Render a template file to stdout
  prep <file> -o <out>     Render and write to output file
  prep <file> --ast        Show the parsed AST
  prep <file> --tokens     Show the lexer tokens

Options:
  -o, --output <file>  Write output to file
  --ast                Print AST instead of rendering
  --tokens             Print tokens instead of rendering
  -h, --help           Show this help message

Include other files in templates:
  {INCLUDE::path/to/file.prep}
`);
  process.exit(0);
}

const inputFile = args.find(a => !a.startsWith('-') && args[args.indexOf(a) - 1] !== '-o' && args[args.indexOf(a) - 1] !== '--output');
const outputIndex = args.findIndex(a => a === '-o' || a === '--output');
const outputFile = outputIndex !== -1 ? args[outputIndex + 1] : null;
const showAst = args.includes('--ast');
const showTokens = args.includes('--tokens');

if (!inputFile) {
  console.error('Error: No input file specified');
  process.exit(1);
}

// Resolve the input file path
const inputPath = path.resolve(process.cwd(), inputFile);

if (!fs.existsSync(inputPath)) {
  console.error(`Error: File not found: ${inputPath}`);
  process.exit(1);
}

try {
  // Read the input file
  let source = fs.readFileSync(inputPath, 'utf-8');
  
  // Process includes
  source = prep.processIncludes(source, inputPath);
  
  if (showTokens) {
    const tokens = prep.tokenize(source);
    console.log(JSON.stringify(tokens, null, 2));
    process.exit(0);
  }
  
  const ast = prep.parse(source);
  
  if (showAst) {
    console.log(JSON.stringify(ast, null, 2));
    process.exit(0);
  }
  
  // Render the template
  const output = prep.render(source);
  
  if (outputFile) {
    const outputPath = path.resolve(process.cwd(), outputFile);
    fs.writeFileSync(outputPath, output);
    console.log(`Written to: ${outputPath}`);
  } else {
    process.stdout.write(output);
  }
  
} catch (err) {
  console.error(`Error: ${err.message}`);
  process.exit(1);
}
