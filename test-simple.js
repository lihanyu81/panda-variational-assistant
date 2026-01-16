/**
 * 简单测试 - 验证 content script 是否加载
 * 在浏览器 Console 中运行
 */

console.clear();
console.log('🔍 简单测试开始...\n');

// 测试 1: 检查基本元素
console.log('1️⃣ 测试买入按钮选择器');
const askSpan = document.querySelector('[data-testid="ask-price-display"]');
console.log('   找到 ask-price-display:', askSpan);
if (askSpan) {
  const buyBtn = askSpan.closest('button');
  console.log('   父按钮:', buyBtn);
  console.log('   按钮文本:', buyBtn?.textContent.trim().substring(0, 50));
  console.log('   按钮禁用:', buyBtn?.disabled);
}

console.log('\n2️⃣ 测试卖出按钮选择器');
const bidSpan = document.querySelector('[data-testid="bid-price-display"]');
console.log('   找到 bid-price-display:', bidSpan);
if (bidSpan) {
  const sellBtn = bidSpan.closest('button');
  console.log('   父按钮:', sellBtn);
  console.log('   按钮文本:', sellBtn?.textContent.trim().substring(0, 50));
  console.log('   按钮禁用:', sellBtn?.disabled);
}

console.log('\n3️⃣ 测试确认按钮');
const confirmBtn = document.querySelector('button[data-testid="submit-button"]');
console.log('   找到确认按钮:', confirmBtn);
if (confirmBtn) {
  console.log('   按钮文本:', confirmBtn.textContent.trim());
}

console.log('\n4️⃣ 测试余额');
const balances = document.querySelectorAll('span.text-blackwhite');
console.log(`   找到 ${balances.length} 个余额元素`);
balances.forEach((b, i) => {
  if (b.textContent.includes('$')) {
    console.log(`   ✅ [${i}] ${b.textContent.trim()}`);
  }
});

console.log('\n✅ 测试完成！');
console.log('如果所有元素都找到了，说明选择器正确。');
