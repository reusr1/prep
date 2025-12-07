/**
 * Basic tests for Prep
 */

const tpl = require('../src/index');

// Test 1: Basic example from the spec
console.log('=== Test 1: Basic Example ===');
const template1 = `*HELLO
Hello {ARG1}
*MAIN
this is a simple example of our language:
{HELLO::World}
thank you`;

const result1 = tpl.render(template1);
console.log('Input:');
console.log(template1);
console.log('\nOutput:');
console.log(result1);
console.log('---\n');

// Test 2: Multiple arguments
console.log('=== Test 2: Multiple Arguments ===');
const template2 = `*GREET
{ARG1}, {ARG2}!
*MAIN
{GREET::Hello::World}`;

const result2 = tpl.render(template2);
console.log('Output:', result2);
console.log('Expected: Hello, World!');
console.log('---\n');

// Test 3: Nested block calls
console.log('=== Test 3: Nested Blocks ===');
const template3 = `*WRAP
[{ARG1}]
*GREET
Hello {WRAP::{ARG1}}
*MAIN
{GREET::World}`;

const result3 = tpl.render(template3);
console.log('Output:', result3);
console.log('Expected: Hello [World]');
console.log('---\n');

// Test 4: Escaped braces
console.log('=== Test 4: Escaped Braces ===');
const template4 = `*MAIN
Use {{ARG1}} for variables`;

const result4 = tpl.render(template4);
console.log('Output:', result4);
console.log('Expected: Use {ARG1} for variables');
console.log('---\n');

// Test 5: Block call with no args
console.log('=== Test 5: Block Call No Args ===');
const template5 = `*SIGNATURE
Best regards,
The Team
*MAIN
Thank you for your purchase!
{SIGNATURE}`;

const result5 = tpl.render(template5);
console.log('Output:');
console.log(result5);
console.log('---\n');

// Test 5b: Escaped * at line start
console.log('=== Test 5b: Escaped Line-Start * ===');
const template5b = `*MAIN
Here is some text:
**This line starts with a star
Regular line`;

const result5b = tpl.render(template5b);
console.log('Output:');
console.log(result5b);
console.log('Expected: *This line starts with a star');
console.log('---\n');

// Test 6: Compile for reuse
console.log('=== Test 6: Compiled Template ===');
const template6 = `*ITEM
- {ARG1}
*MAIN
Shopping list:
{ITEM::Apples}
{ITEM::Bananas}
{ITEM::Milk}`;

const render6 = tpl.compile(template6);
console.log('Output:');
console.log(render6());
console.log('---\n');

// Test 7: Debug - show tokens
console.log('=== Test 7: Tokenizer Output ===');
const simpleTemplate = `*MAIN
Hello {ARG1}`;
console.log('Tokens:', JSON.stringify(tpl.tokenize(simpleTemplate), null, 2));
console.log('---\n');

// Test 8: Debug - show AST
console.log('=== Test 8: AST Output ===');
console.log('AST:', JSON.stringify(tpl.parse(simpleTemplate), null, 2));

// Test 9: IF conditional (truthy)
console.log('\n=== Test 9: IF Conditional (truthy) ===');
const template9 = `*MAIN
{IF::hello::yes it is truthy::no it is not}`;
const result9 = tpl.render(template9);
console.log('Output:', result9);
console.log('Expected: yes it is truthy');

// Test 10: IF conditional (falsy)
console.log('\n=== Test 10: IF Conditional (falsy) ===');
const template10 = `*MAIN
{IF::::yes::no}`;
const result10 = tpl.render(template10);
console.log('Output:', result10);
console.log('Expected: no');

// Test 11: IF without else
console.log('\n=== Test 11: IF Without Else ===');
const template11 = `*MAIN
Hello{IF::world:: world}!`;
const result11 = tpl.render(template11);
console.log('Output:', result11);
console.log('Expected: Hello world!');

// Test 12: IFEQ
console.log('\n=== Test 12: IFEQ ===');
const template12 = `*MAIN
{IFEQ::apple::apple::same::different}`;
const result12 = tpl.render(template12);
console.log('Output:', result12);
console.log('Expected: same');

// Test 13: IFEQ not equal
console.log('\n=== Test 13: IFEQ Not Equal ===');
const template13 = `*MAIN
{IFEQ::apple::orange::same::different}`;
const result13 = tpl.render(template13);
console.log('Output:', result13);
console.log('Expected: different');

// Test 14: IFNEQ
console.log('\n=== Test 14: IFNEQ ===');
const template14 = `*MAIN
{IFNEQ::apple::orange::they differ::they match}`;
const result14 = tpl.render(template14);
console.log('Output:', result14);
console.log('Expected: they differ');

// Test 15: EACH loop
console.log('\n=== Test 15: EACH Loop ===');
const template15 = `*ITEM
- {ARG1}
*MAIN
{EACH::ITEM::Apple::Banana::Cherry}`;
const result15 = tpl.render(template15);
console.log('Output:');
console.log(result15);
console.log('Expected:\n- Apple\n- Banana\n- Cherry');

// Test 16: Nested IF with ARG
console.log('\n=== Test 16: IF with Block ARG ===');
const template16 = `*GREET
{IF::{ARG1}::Hello {ARG1}::Hello stranger}
*MAIN
{GREET::World}
{GREET::}`;
const result16 = tpl.render(template16);
console.log('Output:');
console.log(result16);
console.log('Expected:\nHello World\nHello stranger');

// Test 17: EACH with complex block
console.log('\n=== Test 17: EACH with Complex Block ===');
const template17 = `*ROW
| {ARG1} |
*MAIN
+-------+
{EACH::ROW::One::Two::Three}+-------+`;
const result17 = tpl.render(template17);
console.log('Output:');
console.log(result17);

// Test 18: Conditional in loop
console.log('\n=== Test 18: Conditional in Loop ===');
const template18 = `*CHECK
{IFEQ::{ARG1}::special::* {ARG1} *::  {ARG1}}
*MAIN
{EACH::CHECK::normal::special::another}`;
const result18 = tpl.render(template18);
console.log('Output:');
console.log(result18);

// Test 19: NOT conditional
console.log('\n=== Test 19: NOT Conditional ===');
const template19 = `*MAIN
{NOT::::is empty::not empty}`;
const result19 = tpl.render(template19);
console.log('Output:', result19);
console.log('Expected: is empty');

// Test 20: EACHIDX with index
console.log('\n=== Test 20: EACHIDX with Index ===');
const template20 = `*NUMBERED
{ARG2}. {ARG1}
*MAIN
{EACHIDX::NUMBERED::Apple::Banana::Cherry}`;
const result20 = tpl.render(template20);
console.log('Output:');
console.log(result20);
console.log('Expected:\n1. Apple\n2. Banana\n3. Cherry');

console.log('\n✅ All tests completed!');
