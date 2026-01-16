let strategyConfig = {
  running: false,
  quantity: '0.001',
  direction: '',
  maxSteps: 10,
  stepCount: 0,
  tabId: null
};

let strategyIntervalId = null;

// 监听来自 popup 的消息
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'startStrategy') {
    startStrategy(request.config);
    sendResponse({ success: true });
  } else if (request.action === 'stopStrategy') {
    stopStrategy();
    sendResponse({ success: true });
  } else if (request.action === 'getStrategyStatus') {
    sendResponse({ running: strategyConfig.running, config: strategyConfig });
  }
  return true;
});

async function startStrategy(config) {
  console.log('[Background] Starting strategy:', config);
  
  strategyConfig = {
    ...strategyConfig,
    ...config,
    running: true
  };
  
  await chrome.storage.local.set({ strategyConfig });
  
  // 立即执行一次
  await runStrategyOnce();
  
  // 每10秒执行一次
  if (strategyIntervalId) clearInterval(strategyIntervalId);
  strategyIntervalId = setInterval(runStrategyOnce, 10000);
}

function stopStrategy() {
  console.log('[Background] Stopping strategy');
  strategyConfig.running = false;
  if (strategyIntervalId) {
    clearInterval(strategyIntervalId);
    strategyIntervalId = null;
  }
  chrome.storage.local.set({ strategyConfig });
}

async function runStrategyOnce() {
  if (!strategyConfig.running) return;
  
  try {
    // 获取交易页面的 tab
    const tabs = await chrome.tabs.query({ url: '*://omni.variational.io/*' });
    if (tabs.length === 0) {
      console.log('[Background] No trading tab found');
      return;
    }
    
    const tab = tabs[0];
    strategyConfig.tabId = tab.id;
    
    // 获取页面状态
    const state = await chrome.tabs.sendMessage(tab.id, { action: 'getState' });
    
    // 计算步数
    const position = parseFloat(state.position || 0);
    const quantity = parseFloat(strategyConfig.quantity);
    if (position === 0) {
      strategyConfig.stepCount = 0;
    } else {
      strategyConfig.stepCount = Math.round(Math.abs(position) / quantity);
    }
    
    // 在 runStrategyOnce 函数中，修改 strategyState 部分：
    const strategyState = {
    stepCount: strategyConfig.stepCount,
    maxSteps: strategyConfig.maxSteps,
    direction: strategyConfig.direction,
    cooldownUntil: 0,
    now: Date.now(),
    addThreshold: strategyConfig.addThreshold || 1.5,  // 添加
    tpThreshold: strategyConfig.tpThreshold || 0.1     // 添加
    };
    
    const market = { unrealizedPnl: state.pnl };
    
    const evalResult = await chrome.tabs.sendMessage(tab.id, {
      action: 'evaluateStrategy',
      state: strategyState,
      market
    });
    
    const action = evalResult.action;
    
    console.log(`[Background] Pos: ${state.position} | PnL: ${state.pnl} | Steps: ${strategyConfig.stepCount}/${strategyConfig.maxSteps} | Action: ${action}`);
    
    // 添加日志到 storage
    await addLog(`Pos: ${state.position} | PnL: ${state.pnl} | Steps: ${strategyConfig.stepCount} | Action: ${action}`);
    
    // 执行交易
    if (action === 'BUY') {
      await addLog(`🔵 Buying ${strategyConfig.quantity}...`);
      const resp = await chrome.tabs.sendMessage(tab.id, {
        action: 'buy',
        quantity: strategyConfig.quantity
      });
      
      if (resp.success) {
        strategyConfig.stepCount++;
        await addLog(`✅ Buy success! Steps: ${strategyConfig.stepCount}`);
        await chrome.storage.local.set({ strategyConfig });
      } else {
        await addLog(`❌ Buy failed: ${resp.message}`);
      }
    } else if (action === 'SELL') {
      await addLog(`🔴 Selling ${strategyConfig.quantity}...`);
      const resp = await chrome.tabs.sendMessage(tab.id, {
        action: 'sell',
        quantity: strategyConfig.quantity
      });
      
      if (resp.success) {
        strategyConfig.stepCount = Math.max(0, strategyConfig.stepCount - 1);
        await addLog(`✅ Sell success! Steps: ${strategyConfig.stepCount}`);
        await chrome.storage.local.set({ strategyConfig });
      } else {
        await addLog(`❌ Sell failed: ${resp.message}`);
      }
    } else if (action === 'SELL_ALL') {
      await addLog(`🛑 Stop loss! Selling ${strategyConfig.quantity}...`);
      const resp = await chrome.tabs.sendMessage(tab.id, {
        action: 'sell',
        quantity: strategyConfig.quantity
      });
      
      if (resp.success) {
        strategyConfig.stepCount = Math.max(0, strategyConfig.stepCount - 1);
        await addLog(`✅ Stop loss executed! Steps: ${strategyConfig.stepCount}`);
        await chrome.storage.local.set({ strategyConfig });
      }
    }
    
  } catch (e) {
    console.error('[Background] Strategy error:', e);
    await addLog(`❌ Error: ${e.message}`);
  }
}

async function addLog(message) {
  const logs = await chrome.storage.local.get(['strategyLogs']);
  const logList = logs.strategyLogs || [];
  
  const time = new Date().toLocaleTimeString();
  logList.unshift(`[${time}] ${message}`);
  
  // 只保留最近50条
  if (logList.length > 50) logList.length = 50;
  
  await chrome.storage.local.set({ strategyLogs: logList });
}

// 扩展启动时恢复策略
chrome.runtime.onStartup.addListener(async () => {
  const data = await chrome.storage.local.get(['strategyConfig']);
  if (data.strategyConfig && data.strategyConfig.running) {
    console.log('[Background] Resuming strategy on startup');
    strategyConfig = data.strategyConfig;
    startStrategy(strategyConfig);
  }
});

// 扩展安装时初始化
chrome.runtime.onInstalled.addListener(() => {
  console.log('[Background] Extension installed');
});