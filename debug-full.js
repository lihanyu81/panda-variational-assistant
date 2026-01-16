/**
 * 🔧 调试脚本 - 诊断选择器问题
 * 在浏览器 Console 中复制粘贴整个脚本运行
 */

console.clear();
console.log('🔍 开始全面诊断...\n');
console.log('='.repeat(80));

// 1. 检测所有可能的买入按钮
console.log('\n📍 1. 查找买入按钮');
console.log('-'.repeat(80));

const buySelectors = [
  '[data-testid="ask-price-display"]',
  'button span[data-testid="ask-price-display"]',
  'button.enabled\\:hover\\:text-green'
];

buySelectors.forEach(sel => {
  try {
    const elem = document.querySelector(sel);
    if (elem) {
      const btn = elem.tagName === 'BUTTON' ? elem : elem.closest('button');
      console.log(`✅ 找到: ${sel}`);
      console.log('   元素:', btn);
      console.log('   文本:', btn?.textContent.trim().substring(0, 100));
      console.log('   禁用:', btn?.disabled || btn?.hasAttribute('disabled'));
      console.log('');
    }
  } catch (e) {
    console.log(`❌ ${sel} - 错误: ${e.message}`);
  }
});

// 手动查找包含"买"字的按钮
const allButtons = Array.from(document.querySelectorAll('button'));
const buyButtons = allButtons.filter(btn => btn.textContent.includes('买'));
console.log(`\n💡 所有包含"买"的按钮数量: ${buyButtons.length}`);
buyButtons.forEach((btn, i) => {
  console.log(`   按钮 ${i+1}:`, btn);
  console.log(`   文本: ${btn.textContent.trim().substring(0, 100)}`);
  console.log(`   禁用: ${btn.disabled}`);
  console.log('');
});

// 2. 检测卖出按钮
console.log('\n📍 2. 查找卖出按钮');
console.log('-'.repeat(80));

const sellButtons = allButtons.filter(btn => btn.textContent.includes('卖'));
console.log(`💡 所有包含"卖"的按钮数量: ${sellButtons.length}`);
sellButtons.forEach((btn, i) => {
  console.log(`   按钮 ${i+1}:`, btn);
  console.log(`   文本: ${btn.textContent.trim().substring(0, 100)}`);
  console.log(`   禁用: ${btn.disabled}`);
  console.log('');
});

// 3. 检测仓位
console.log('\n📍 3. 查找仓位');
console.log('-'.repeat(80));

const positionSelectors = [
  'div.justify-self-end.text-red',
  'div.justify-self-end.text-green',
  'div.col-span-1.text-ellipsis.text-nowrap',
  'div.text-red',
  'div.text-green'
];

positionSelectors.forEach(sel => {
  try {
    const elems = document.querySelectorAll(sel);
    console.log(`${sel}: 找到 ${elems.length} 个元素`);
    elems.forEach((elem, i) => {
      const text = elem.textContent.trim();
      if (text && !text.includes('$') && text.length < 20) {
        console.log(`   [${i}] ${text}`, elem);
      }
    });
  } catch (e) {
    console.log(`❌ ${sel} - 错误: ${e.message}`);
  }
});

// 4. 检测余额
console.log('\n📍 4. 查找余额');
console.log('-'.repeat(80));

const balanceElems = document.querySelectorAll('span.text-blackwhite');
console.log(`找到 ${balanceElems.length} 个 span.text-blackwhite 元素:`);
balanceElems.forEach((elem, i) => {
  const text = elem.textContent.trim();
  if (text.includes('$')) {
    console.log(`   ✅ [${i}] ${text}`, elem);
  } else {
    console.log(`   [${i}] ${text}`);
  }
});

// 5. 检测未实现盈亏
console.log('\n📍 5. 查找未实现盈亏');
console.log('-'.repeat(80));

const pnlElems = document.querySelectorAll('span.text-ellipsis.overflow-hidden');
console.log(`找到 ${pnlElems.length} 个 span.text-ellipsis.overflow-hidden 元素:`);
pnlElems.forEach((elem, i) => {
  const text = elem.textContent.trim();
  if (text.includes('$') && text.includes('%')) {
    console.log(`   ✅ [${i}] ${text}`, elem);
  } else if (text.length < 50) {
    console.log(`   [${i}] ${text}`);
  }
});

// 6. 测试完整流程
console.log('\n📍 6. 测试最佳选择器');
console.log('-'.repeat(80));

const bestSelectors = {
  买入按钮: () => {
    const span = document.querySelector('[data-testid="ask-price-display"]');
    return span ? span.closest('button') : null;
  },
  卖出按钮: () => {
    const span = document.querySelector('[data-testid="bid-price-display"]');
    return span ? span.closest('button') : null;
  },
  余额: () => {
    const spans = Array.from(document.querySelectorAll('span.text-blackwhite'));
    return spans.find(s => s.textContent.includes('$'));
  },
  仓位: () => {
    const divs = Array.from(document.querySelectorAll('div.justify-self-end'));
    return divs.find(d => {
      const text = d.textContent.trim();
      return text && !text.includes('$') && !text.includes('%') && (text.includes('-') || text.includes('+') || /^\d/.test(text));
    });
  },
  未实现盈亏: () => {
    const spans = Array.from(document.querySelectorAll('span.text-ellipsis.overflow-hidden'));
    return spans.find(s => s.textContent.includes('$') && s.textContent.includes('%'));
  }
};

Object.entries(bestSelectors).forEach(([name, finder]) => {
  const elem = finder();
  if (elem) {
    console.log(`✅ ${name}:`, elem);
    console.log(`   文本: "${elem.textContent.trim()}"`);
    if (elem.tagName === 'BUTTON') {
      console.log(`   禁用: ${elem.disabled}`);
    }
  } else {
    console.log(`❌ ${name}: 未找到`);
  }
  console.log('');
});

console.log('='.repeat(80));
console.log('\n✅ 诊断完成！');
console.log('\n💡 请将上述输出截图或复制给开发者');
