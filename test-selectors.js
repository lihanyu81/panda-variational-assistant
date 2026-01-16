/**
 * 测试脚本 - 在浏览器 Console 中运行此脚本来测试选择器
 * 复制整个代码，粘贴到 Console 中运行
 */

console.clear();
console.log('🔍 开始测试选择器...\n');

// 选择器配置
const SELECTORS = {
  buyButton: '[data-testid="ask-price-display"]',
  sellButton: '[data-testid="bid-price-display"]',
  confirmButton: 'button[data-testid="submit-button"]',
  confirmModal: '[role="dialog"], [role="alertdialog"], .modal, div[class*="modal"]',
  balance: 'span.text-blackwhite',
  position: 'div.justify-self-end.text-red, div.justify-self-end.text-green, div.col-span-1.text-ellipsis.text-nowrap',
  pnl: 'span.text-ellipsis.overflow-hidden'
};

// 测试函数
function testSelector(name, selector) {
  const selectors = selector.split(',').map(s => s.trim());
  
  for (const sel of selectors) {
    try {
      let element = document.querySelector(sel);
      if (element) {
        // 如果不是按钮，显示父按钮信息
        const parentButton = element.tagName !== 'BUTTON' ? element.closest('button') : null;
        
        const isDisabled = element.disabled || element.hasAttribute('disabled');
        console.log(`✅ ${name}:`);
        console.log(`   Selector: ${sel}`);
        console.log(`   Element:`, element);
        console.log(`   Text: "${element.textContent.trim().substring(0, 100)}"`);
        console.log(`   Disabled: ${isDisabled}`);
        if (parentButton) {
          console.log(`   父按钮:`, parentButton);
          console.log(`   父按钮禁用: ${parentButton.disabled || parentButton.hasAttribute('disabled')}`);
        }
        console.log('');
        return true;
      }
    } catch (e) {
      console.warn(`   错误: ${e.message}`);
    }
  }
  
  console.log(`❌ ${name}: 未找到元素`);
  console.log(`   尝试的选择器: ${selector}`);
  console.log('');
  return false;
}

// 执行测试
console.log('='.repeat(60));
testSelector('买入按钮', SELECTORS.buyButton);
testSelector('卖出按钮', SELECTORS.sellButton);
testSelector('确认按钮', SELECTORS.confirmButton);
testSelector('确认弹窗', SELECTORS.confirmModal);
testSelector('余额', SELECTORS.balance);
testSelector('仓位', SELECTORS.position);
testSelector('未实现盈亏', SELECTORS.pnl);
console.log('='.repeat(60));

console.log('\n📊 测试完成！');
console.log('提示：如果某个元素未找到，请检查页面是否已完全加载。');
