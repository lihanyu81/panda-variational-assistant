// Chrome Extension Content Script for omni.variational.io
// Auto-trading with 2-step confirmation

const SELECTORS = {
  buyButton: '[data-testid="ask-price-display"]',
  sellButton: '[data-testid="bid-price-display"]',
  confirmButton: 'button[data-testid="submit-button"]',
  quantityInput: 'input[data-testid="quantity-input"]',
  balance: 'span.text-blackwhite'
};

let isTrading = false;
let previousState = { balance: null, position: null, pnl: null };
let defaultQuantity = '0.001';

function getPageState() {
  // Balance: find first span.text-blackwhite containing $
  const balances = document.querySelectorAll('span.text-blackwhite');
  let balanceText = '';
  for (const b of balances) {
    if (b.textContent.includes('$')) {
      balanceText = b.textContent.trim();
      break;
    }
  }
  
  // Position: 直接从 text-green 或 text-red 元素获取数量
  let positionQuantity = '';
  const posElements = document.querySelectorAll('.text-green, .text-red');
  for (const el of posElements) {
    const text = el.textContent.trim();
    // 匹配数字格式，如 0.001, -0.005
    if (/^-?\d+(\.\d+)?$/.test(text)) {
      positionQuantity = text;
      break;
    }
  }
  
  // Order value: 仓位价值
  const orderValueEl = document.querySelector('[data-testid="order-value"]');
  const orderValue = orderValueEl?.textContent.trim() || '';
  
  // PnL: find "未实现 PNL" text, then get sibling span.text-green or span.text-red
  let pnlText = '';
  const allSpans = document.querySelectorAll('span.text-blackwhite\\/80');
  for (const span of allSpans) {
    if (span.textContent.includes('未实现 PNL') || span.textContent.includes('PNL')) {
      const parent = span.closest('.flex.justify-between');
      if (parent) {
        const pnlSpan = parent.querySelector('span.text-green, span.text-red');
        if (pnlSpan) {
          pnlText = pnlSpan.textContent.trim();
          break;
        }
      }
    }
  }
  
  return {
    balance: balanceText,
    position: positionQuantity,  // 改为返回数量而不是价值
    orderValue: orderValue,      // 新增：仓位价值
    pnl: pnlText
  };
}

function getElementValue(selector) {
  const selectors = selector.split(',').map(s => s.trim());
  for (const sel of selectors) {
    try {
      const element = document.querySelector(sel);
      if (element && element.textContent.trim()) {
        return element.textContent.trim();
      }
    } catch (e) {
      console.warn('[Trade] Selector error:', sel, e.message);
    }
  }
  return null;
}

function waitForElement(selector, timeout = 5000) {
  return new Promise((resolve, reject) => {
    const selectors = selector.split(',').map(s => s.trim());
    
    for (const sel of selectors) {
      const element = document.querySelector(sel);
      if (element) {
        resolve(element);
        return;
      }
    }

    const observer = new MutationObserver(() => {
      for (const sel of selectors) {
        const element = document.querySelector(sel);
        if (element) {
          observer.disconnect();
          resolve(element);
          return;
        }
      }
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true
    });

    setTimeout(() => {
      observer.disconnect();
      reject(new Error('Element not found: ' + selector));
    }, timeout);
  });
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function clickElement(selector, skipDisabledCheck = false) {
  const selectors = selector.split(',').map(s => s.trim());
  const foundElements = [];
  
  for (const sel of selectors) {
    try {
      let element = document.querySelector(sel);
      if (element) {
        if (element.tagName !== 'BUTTON') {
          const parentButton = element.closest('button');
          if (parentButton) element = parentButton;
        }
        
        const isDisabled = element.disabled || element.hasAttribute('disabled');
        foundElements.push({ element, selector: sel, disabled: isDisabled });
        
        if (!skipDisabledCheck && isDisabled) {
          console.warn('[Trade] Button disabled:', sel);
          continue;
        }
        
        element.click();
        console.log('[Trade] Clicked:', sel, 'Disabled:', isDisabled);
        return element;
      }
    } catch (e) {
      console.warn('[Trade] Click error:', sel, e.message);
    }
  }
  
  // Better error message
  if (foundElements.length > 0) {
    const info = foundElements.map(f => `${f.selector} (disabled: ${f.disabled})`).join(', ');
    throw new Error(`All buttons disabled or unavailable: ${info}`);
  }
  
  throw new Error('Element not found: ' + selector);
}

function inputQuantity(quantity) {
  const input = document.querySelector(SELECTORS.quantityInput);
  if (!input) throw new Error('Quantity input not found');
  
  input.value = '';
  input.focus();
  input.value = quantity;
  input.dispatchEvent(new Event('input', { bubbles: true }));
  input.dispatchEvent(new Event('change', { bubbles: true }));
  input.blur();
  
  console.log('[Trade] Quantity entered:', quantity);
  return input;
}

function hasStateChanged(newState) {
  return previousState.balance !== newState.balance ||
         previousState.position !== newState.position ||
         previousState.pnl !== newState.pnl;
}

// Parse numeric text like "$0.03" or "-12.5%" to a Number
function parseNumberFromText(value) {
  if (typeof value === 'number') return value;
  if (typeof value !== 'string') return null;
  const cleaned = value
    .replace(/,/g, '')
    .replace(/[\$%]/g, '')
    .replace(/[^0-9+\-\.]/g, '');
  const num = parseFloat(cleaned);
  return Number.isFinite(num) ? num : null;
}

// Decide action based on current state and market
function evaluateStrategy(state = {}, market = {}) {
  const stepCount = Number(state.stepCount || 0);
  const maxSteps = Number(state.maxSteps || 0);
  const direction = (state.direction || '').toLowerCase();
  const cooldownUntil = Number(state.cooldownUntil || 0);
  const now = Number(state.now || Date.now());
  
  // 自定义阈值
  const addThreshold = Number(state.addThreshold || 1.5);  // 加仓阈值
  const tpThreshold = Number(state.tpThreshold || 0.1);    // 止盈阈值

  const pnlRaw = market.unrealizedPnl ?? market.pnl ?? market.unrealized ?? market.profit ?? market.pnL ?? '';
  const pnl = parseNumberFromText(pnlRaw);

  // Respect cooldown
  if (cooldownUntil && now < cooldownUntil) return 'HOLD';

  // 规则 1: 初始开仓 - 不需要检查PnL
  if (stepCount === 0) {
    if (!direction) return 'HOLD';
    if (direction === 'short') return 'SELL';
    if (direction === 'long') return 'BUY';
  }

  // 后续规则需要PnL数据
  if (pnl === null) return 'HOLD';

  // 规则 4: 强制止损
  if (stepCount === maxSteps && pnl <= -12) return 'SELL_ALL';

  // 规则 2: 加仓 - 使用自定义阈值
  const addPnlThreshold = -(stepCount + 1) * addThreshold;
  if (pnl <= addPnlThreshold && stepCount < maxSteps) {
    if (direction === 'short') return 'SELL';
    return 'BUY';
  }

  // 规则 3: 止盈 - 使用自定义阈值
  const tpPnlThreshold = stepCount * tpThreshold;
  if (stepCount > 0 && pnl >= tpPnlThreshold) return 'SELL';

  // 规则 5: 持有
  return 'HOLD';
}

async function executeTrade(action, quantity = null) {
  if (isTrading) {
    return { success: false, message: 'Trading in progress' };
  }

  try {
    isTrading = true;
    const qty = quantity || defaultQuantity;
    console.log('[Trade] Starting', action, 'with quantity:', qty);

    previousState = getPageState();
    console.log('[Trade] Current state:', previousState);

    // Step 1: Input quantity
    inputQuantity(qty);
    await sleep(500);  // Increased wait time for UI update

    // Step 2: Click buy/sell button (skip disabled check as we need to click it)
    const buttonSelector = action === 'buy' ? SELECTORS.buyButton : SELECTORS.sellButton;
    clickElement(buttonSelector, true);  // Skip disabled check
    console.log('[Trade] Button clicked');
    await sleep(500);

    // Step 3: Click confirm button (no modal, button is on the page)
    clickElement(SELECTORS.confirmButton, true);
    console.log('[Trade] Confirmed');
    await sleep(2000);  // Wait for trade to complete

    // Step 6: Check state change
    const newState = getPageState();
    console.log('[Trade] New state:', newState);

    if (hasStateChanged(newState)) {
      console.log('[Trade] SUCCESS');
      return { success: true, message: 'Trade successful', previousState, newState, quantity: qty };
    } else {
      console.warn('[Trade] No state change detected');
      return { success: false, message: 'No state change', previousState, newState, quantity: qty };
    }

  } catch (error) {
    console.error('[Trade] ERROR:', error);
    return { success: false, message: error.message, error: error.message };
  } finally {
    isTrading = false;
  }
}

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'ping') {
    sendResponse({ pong: true });
    return;
  }
  if (request.action === 'evaluateStrategy') {
    const action = evaluateStrategy(request.state || {}, request.market || {});
    sendResponse({ action });
    return;
  }
  if (request.action === 'buy') {
    executeTrade('buy', request.quantity).then(sendResponse);
    return true;
  }

  if (request.action === 'sell') {
    executeTrade('sell', request.quantity).then(sendResponse);
    return true;
  }

  if (request.action === 'getState') {
    sendResponse(getPageState());
  }

  if (request.action === 'updateSelectors') {
    Object.assign(SELECTORS, request.selectors);
    try {
      localStorage.setItem('trade_automation_selectors', JSON.stringify(request.selectors));
    } catch (e) {}
    sendResponse({ success: true, message: 'Selectors updated' });
  }
  
  if (request.action === 'setQuantity') {
    defaultQuantity = request.quantity;
    try {
      localStorage.setItem('trade_automation_quantity', request.quantity);
    } catch (e) {}
    sendResponse({ success: true, message: 'Quantity updated' });
  }
});

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initScript);
} else {
  initScript();
}

function initScript() {
  console.log('[Trade] Content script loaded');
  console.log('[Trade] URL:', window.location.href);
  
  setTimeout(() => {
    previousState = getPageState();
    console.log('[Trade] Initial state:', previousState);
    
    const savedSelectors = localStorage.getItem('trade_automation_selectors');
    if (savedSelectors) {
      try {
        Object.assign(SELECTORS, JSON.parse(savedSelectors));
        console.log('[Trade] Loaded saved selectors');
      } catch (e) {}
    }
    
    const savedQuantity = localStorage.getItem('trade_automation_quantity');
    if (savedQuantity) {
      defaultQuantity = savedQuantity;
      console.log('[Trade] Loaded saved quantity:', defaultQuantity);
    }
  }, 1000);
}
