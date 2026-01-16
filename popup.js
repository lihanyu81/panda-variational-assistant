const $ = (id) => document.getElementById(id);

async function getTab() {
  const [tab] = await chrome.tabs.query({ url: '*://omni.variational.io/*' });
  return tab;
}

async function sendMsg(action, data = {}) {
  const tab = await getTab();
  if (!tab) throw new Error('Trading tab not found');
  return chrome.tabs.sendMessage(tab.id, { action, ...data });
}

async function updateState() {
  try {
    const state = await sendMsg('getState');
    $('balance').textContent = state.balance || '-';
    $('pnl').textContent = state.pnl || '-';
    
    const posDisplay = state.position ? `${state.position} (${state.orderValue || '-'})` : '-';
    $('position').textContent = posDisplay;
    
    // 从 background 获取步数
    const status = await chrome.runtime.sendMessage({ action: 'getStrategyStatus' });
    $('steps').textContent = status.config.stepCount || 0;
    
  } catch (e) {
    console.error('Update failed:', e);
  }
}

async function updateLogs() {
  const data = await chrome.storage.local.get(['strategyLogs']);
  const logs = data.strategyLogs || [];
  
  $('log').innerHTML = '';
  logs.slice(0, 20).forEach(log => {
    const div = document.createElement('div');
    div.textContent = log;
    $('log').appendChild(div);
  });
}

$('start').addEventListener('click', async () => {
  if (!$('dir').value) {
    alert('Please select direction!');
    return;
  }
  
  const config = {
    quantity: $('qty').value,
    direction: $('dir').value,
    maxSteps: Number($('max').value),
    addThreshold: Number($('addThreshold').value) || 1.5,
    tpThreshold: Number($('tpThreshold').value) || 0.1
  };
  
  await chrome.runtime.sendMessage({ action: 'startStrategy', config });
  
  $('start').style.display = 'none';
  $('stop').style.display = 'block';
  $('log').style.display = 'block';
});

$('stop').addEventListener('click', async () => {
  await chrome.runtime.sendMessage({ action: 'stopStrategy' });
  $('start').style.display = 'block';
  $('stop').style.display = 'none';
});

// Init
(async () => {
  await updateState();
  await updateLogs();
  
  // 检查策略是否正在运行
  const status = await chrome.runtime.sendMessage({ action: 'getStrategyStatus' });
  if (status.running) {
    $('start').style.display = 'none';
    $('stop').style.display = 'block';
    $('log').style.display = 'block';
    $('qty').value = status.config.quantity;
    $('dir').value = status.config.direction;
    $('max').value = status.config.maxSteps;
    $('addThreshold').value = status.config.addThreshold || 1.5;
    $('tpThreshold').value = status.config.tpThreshold || 0.1;
  }
  
  setInterval(updateState, 3000);
  setInterval(updateLogs, 2000);
})();