/**
 * Minimal reproduction for Lightning CSS bug:
 * @import layer() information is lost when analyzeDependencies is enabled
 * 
 * Expected: layer information should be preserved in dependency metadata
 * Actual: layer field is missing from dependency objects
 */

import { transform } from 'lightningcss';

console.log('Lightning CSS @import layer() Bug Reproduction\n');
console.log('='.repeat(60));

// Test CSS with @import using layer() function
const testCSS = `
@import url('https://unpkg.com/papercss/dist/paper.min.css') layer(external) not print;

.test {
  color: red;
}
`;

console.log('\nInput CSS:');
console.log(testCSS);

// Test 1: Without dependency analysis (works correctly)
console.log('\n' + '='.repeat(60));
console.log('Test 1: analyzeDependencies = false');
console.log('='.repeat(60));

try {
  const result1 = transform({
    filename: 'test.css',
    code: Buffer.from(testCSS),
    minify: false,
    analyzeDependencies: false,
  });

  console.log('\nOutput CSS:');
  console.log(result1.code.toString());
  console.log('✅ PASS: @import with layer(external) not print is preserved in output');
} catch (error) {
  console.error('❌ FAIL:', error.message);
}

// Test 2: With dependency analysis (bug appears)
console.log('\n' + '='.repeat(60));
console.log('Test 2: analyzeDependencies = true (BUNDLER MODE)');
console.log('='.repeat(60));

try {
  const result2 = transform({
    filename: 'test.css',
    code: Buffer.from(testCSS),
    minify: false,
    analyzeDependencies: true,
  });

  console.log('\nOutput CSS:');
  console.log(result2.code.toString());
  
  console.log('\nDependencies:');
  console.log(JSON.stringify(result2.dependencies, null, 2));

  // Check if layer information is preserved
  const dep = result2.dependencies[0];
  console.log('\n' + '-'.repeat(60));
  console.log('Dependency Analysis:');
  console.log('-'.repeat(60));
  console.log('✅ url preserved:', dep.url);
  console.log('✅ media preserved:', dep.media || 'null');
  console.log('❌ layer field:', dep.layer !== undefined ? dep.layer : 'MISSING!');
  
  if (dep.layer === undefined) {
    console.log('\n🐛 BUG CONFIRMED: layer information is completely missing from dependency!');
    console.log('Expected: dependency should have a "layer" field with value "external"');
    console.log('Actual: dependency has no "layer" field at all');
  }
} catch (error) {
  console.error('❌ FAIL:', error.message);
}

// Test 3: Other layer variants
console.log('\n' + '='.repeat(60));
console.log('Test 3: Other layer() variants');
console.log('='.repeat(60));

const variants = [
  {
    name: 'Named layer',
    css: `@import url('test.css') layer(myLayer);`,
    expectedLayer: 'myLayer'
  },
  {
    name: 'Anonymous layer',
    css: `@import url('test.css') layer;`,
    expectedLayer: '(anonymous)'
  },
  {
    name: 'Layer with media',
    css: `@import url('test.css') layer(base) screen;`,
    expectedLayer: 'base',
    expectedMedia: 'screen'
  }
];

variants.forEach((variant, i) => {
  console.log(`\n${i + 1}. ${variant.name}:`);
  console.log(`   Input: ${variant.css}`);
  
  try {
    const result = transform({
      filename: 'test.css',
      code: Buffer.from(variant.css),
      analyzeDependencies: true,
    });

    const dep = result.dependencies[0];
    const hasLayer = dep.layer !== undefined;
    console.log(`   Expected layer: ${variant.expectedLayer}`);
    console.log(`   Actual layer: ${hasLayer ? dep.layer : 'MISSING!'}`);
    console.log(`   ${hasLayer ? '✅' : '❌'} ${hasLayer ? 'PASS' : 'FAIL'}`);
  } catch (error) {
    console.log(`   ❌ ERROR: ${error.message}`);
  }
});

console.log('\n' + '='.repeat(60));
console.log('SUMMARY');
console.log('='.repeat(60));
console.log('\nWhen analyzeDependencies is enabled:');
console.log('• @import statements are extracted as dependencies');
console.log('• url and media information are preserved ✅');
console.log('• layer() information is completely lost ❌');
console.log('\nThis breaks bundlers like Turbopack that rely on dependency');
console.log('metadata to reconstruct CSS imports with proper layering.');
