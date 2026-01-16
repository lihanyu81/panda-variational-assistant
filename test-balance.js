/**
 * Test balance/position/PnL selectors
 * Run in browser Console
 */

console.clear();
console.log('🔍 Testing balance/position/PnL selectors...\n');

// 1. Find all text elements with $
console.log('1️⃣ All elements containing $:');
const allElements = document.querySelectorAll('*');
const withDollar = [];
allElements.forEach((el) => {
  if (el.childNodes.length === 1 && el.childNodes[0].nodeType === 3) {
    const text = el.textContent.trim();
    if (text.includes('$') && text.length < 50) {
      withDollar.push({
        text,
        tag: el.tagName,
        classes: el.className,
        parent: el.parentElement?.tagName
      });
    }
  }
});
console.log('Found', withDollar.length, 'elements with $');
withDollar.forEach((item, i) => {
  console.log(`  [${i}] ${item.tag}.${item.classes}: "${item.text}"`);
});

// 2. Find position (BTC/contracts amount)
console.log('\n2️⃣ Looking for position (should show BTC amount like 0.001 or -0.005):');
const redGreen = document.querySelectorAll('.text-red, .text-green, [class*="red"], [class*="green"]');
console.log('Found', redGreen.length, 'red/green elements');
redGreen.forEach((el, i) => {
  const text = el.textContent.trim();
  if (text && text.length < 50) {
    console.log(`  [${i}] ${el.tagName}.${el.className}: "${text}"`);
  }
});

// 3. Find PnL (profit/loss percentage)
console.log('\n3️⃣ Looking for PnL (profit/loss with % or $):');
const candidates = document.querySelectorAll('span, div');
const pnlCandidates = [];
candidates.forEach((el) => {
  const text = el.textContent.trim();
  if ((text.includes('%') || text.includes('PnL') || text.includes('P&L')) && text.length < 50) {
    pnlCandidates.push({
      text,
      tag: el.tagName,
      classes: el.className
    });
  }
});
console.log('Found', pnlCandidates.length, 'potential PnL elements');
pnlCandidates.slice(0, 10).forEach((item, i) => {
  console.log(`  [${i}] ${item.tag}.${item.classes}: "${item.text}"`);
});

console.log('\n✅ Test complete!');
console.log('Please copy the output above and send to me.');
