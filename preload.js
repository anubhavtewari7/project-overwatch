const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('starkAPI', {
  onNetworkUpdate: (callback) => ipcRenderer.on('network-update', (_event, value) => callback(value)),
  closeApp: () => ipcRenderer.send('close-window'),
  killProcess: (pid) => ipcRenderer.send('kill-process', pid),
  getThreatArchive: () => ipcRenderer.invoke('get-threat-archive'),
  sentinelPurge: (pids) => ipcRenderer.send('sentinel-purge', pids),
  toggleLockDown: (state) => ipcRenderer.send('toggle-lockdown', state),
  toggleShield: (state) => ipcRenderer.send('toggle-shield', state),
  onShieldStatus: (callback) => ipcRenderer.on('shield-status-result', (_event, value) => callback(value)),
  getInterceptionStats: () => ipcRenderer.invoke('get-interception-stats')
});
