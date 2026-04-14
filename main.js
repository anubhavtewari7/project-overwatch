const electron = require('electron');
const { app, BrowserWindow, ipcMain } = electron;
const path = require('path');
const { exec } = require('child_process');
const fs = require('fs');

let mainWindow;
const ipCache = new Map();
let isLockDownActive = false;
let isShieldActive = false;
let neutralizedTotal = 0;
let deflectedTotal = 0;
const processedPids = new Set(); 
const hostsPath = 'C:\\Windows\\System32\\drivers\\etc\\hosts';
const aegisPrefix = '# [AEGIS LOCKDOWN]';

const aegisList = [
    '0.0.0.0 doubleclick.net',
    '0.0.0.0 googleadservices.com',
    '0.0.0.0 googlesyndication.com',
    '0.0.0.0 adservice.google.com',
    '0.0.0.0 telemetry.microsoft.com',
    '0.0.0.0 vortex.data.microsoft.com',
    '0.0.0.0 settings-win.data.microsoft.com',
    '0.0.0.0 stats.g.doubleclick.net',
    '0.0.0.0 pixel.facebook.com',
    '0.0.0.0 graph.facebook.com',
    '0.0.0.0 analytics.google.com',
    '0.0.0.0 scorecardresearch.com',
    '0.0.0.0 quantserve.com',
    '0.0.0.0 adnxs.com',
    '0.0.0.0 taboola.com',
    '0.0.0.0 outbrain.com',
    '0.0.0.0 criteo.com',
    '0.0.0.0 yieldmo.com',
    '0.0.0.0 adroll.com',
    '0.0.0.0 quantcast.com',
    '0.0.0.0 liveramp.com',
    '0.0.0.0 appnexus.com',
    '0.0.0.0 rubiconproject.com',
    '0.0.0.0 pubmatic.com',
    '0.0.0.0 openx.net'
];

class HostsManager {
    static engage() {
        try {
            let content = fs.readFileSync(hostsPath, 'utf8');
            if (content.includes(aegisPrefix)) return true;
            
            const newContent = content + '\n\n' + aegisPrefix + '\n' + aegisList.join('\n') + '\n' + aegisPrefix + ' END\n';
            fs.writeFileSync(hostsPath, newContent);
            return true;
        } catch (e) {
            console.error('[AEGIS] Permission Denied: Run as Admin required.');
            return false;
        }
    }

    static disengage() {
        try {
            let content = fs.readFileSync(hostsPath, 'utf8');
            if (!content.includes(aegisPrefix)) return true;

            const regex = new RegExp(`\\n\\n${aegisPrefix}[\\s\\S]*?${aegisPrefix} END\\n`, 'g');
            const cleanContent = content.replace(regex, '');
            fs.writeFileSync(hostsPath, cleanContent);
            return true;
        } catch (e) {
            console.error('[AEGIS] Permission Denied: Run as Admin required.');
            return false;
        }
    }
}

function logArchiveThreat(info) {
    if (info.threatLevel !== 'SUSPICIOUS') return;
    const logPath = path.join(app.getPath('userData'), 'threat_archive.json');
    let archive = [];
    try {
        if (fs.existsSync(logPath)) {
            archive = JSON.parse(fs.readFileSync(logPath, 'utf8'));
        }
    } catch(e) {}
    
    const isDup = archive.some(a => a.ip === info.ip && a.processName === info.processName && (Date.now() - new Date(a.timestamp).getTime() < 60000));
    if (!isDup) {
        archive.unshift({
            ...info,
            timestamp: new Date().toISOString()
        });
        if(archive.length > 500) archive.pop();
        fs.writeFileSync(logPath, JSON.stringify(archive, null, 2));
    }
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    transparent: true,
    frame: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true
    }
  });

  mainWindow.loadFile('index.html');
}

app.whenReady().then(() => {
  createWindow();
  setInterval(pollNetwork, 3000);

  app.on('activate', function () {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', function () {
  if (process.platform !== 'darwin') app.quit();
});

ipcMain.on('close-window', () => {
  app.quit();
});

ipcMain.on('sentinel-purge', (_event, pids) => {
    if (!pids || !pids.length) return;
    pids.forEach(pid => {
        exec(`taskkill /F /PID ${pid}`, (err) => {
            if (err) console.log(`[SENTINEL] Fail: ${pid}`);
            else {
                console.log(`[SENTINEL] Purged: ${pid}`);
                neutralizedTotal++;
            }
        });
    });
});

ipcMain.on('toggle-lockdown', (_event, state) => {
    isLockDownActive = state;
    console.log(`[SENTINEL] Lock-Down Mode: ${isLockDownActive ? 'ENGAGED' : 'DISENGAGED'}`);
});

ipcMain.on('toggle-shield', (_event, state) => {
    const success = state ? HostsManager.engage() : HostsManager.disengage();
    if (success) {
        isShieldActive = state;
        console.log(`[AEGIS] Kinetic Shield: ${isShieldActive ? 'ENGAGED' : 'DISENGAGED'}`);
    }
    _event.reply('shield-status-result', { active: isShieldActive, success });
});

ipcMain.handle('get-interception-stats', () => {
    return { count: neutralizedTotal, deflected: deflectedTotal };
});

ipcMain.on('kill-process', (_event, pid) => {
  if (!pid) return;
  exec(`taskkill /F /PID ${pid}`, (error, stdout, stderr) => {
      if (error) {
          if (stderr && stderr.includes('not found')) {
              console.log(`[OVERWATCH] Note: Process ${pid} was already terminated before the KILL command executed.`);
          } else {
              console.log(`[OVERWATCH] Kill Error for PID ${pid}: ${stderr || error.message}`);
          }
      } else {
          console.log(`[OVERWATCH] Successfully terminated PID ${pid}`);
      }
  });
});

ipcMain.handle('get-threat-archive', async () => {
    const logPath = path.join(app.getPath('userData'), 'threat_archive.json');
    try {
        if (fs.existsSync(logPath)) {
            return JSON.parse(fs.readFileSync(logPath, 'utf8'));
        }
    } catch(e) {}
    return [];
});

const safeProviders = ['amazon', 'aws', 'cloudflare', 'fastly', 'akamai', 'apple', 'zoom', 'valve', 'steam', 'github', 'discord', 'google', 'microsoft'];

const intelligenceMap = [
    { key: ['one ds', 'oneds', 'collector', 'diagtrack'], level: 'TELEMETRY', reason: 'Microsoft System Diagnostic', activity: 'Behavioral Telemetry Reporting', action: 'KILL' },
    { key: ['vortex', 'watson', 'sqm'], level: 'TELEMETRY', reason: 'Crash & Error Reporting', activity: 'System Health Data Collection', action: 'KILL' },
    { key: ['facebook', 'meta', 'graph', 'instagram'], level: 'HARVESTER', reason: 'Social Identity Mining', activity: 'Personal Identity Profiling', action: 'SINKHOLE' },
    { key: ['doubleclick', 'analytics', 'adservice', 'quantserve'], level: 'TRACKER', reason: 'User Ad Tracking', activity: 'Interaction & Interest Logging', action: 'SINKHOLE' },
    { key: ['appnexus', 'liveramp', 'broker', 'profiler'], level: 'HARVESTER', reason: 'Active Data Broker', activity: 'Real-time Ad-Bidding Profiling', action: 'SINKHOLE' },
    { key: ['bytedance', 'tiktok'], level: 'HARVESTER', reason: 'Social Engagement Profiler', activity: 'Aggressive Behavioral Mining', action: 'SINKHOLE' },
    { key: ['aws', 'amazon', 'azure', 'google cloud', 'gce'], level: 'ROUTINE', reason: 'Cloud Infrastructure', activity: 'Backend Data Transmission', action: 'IGNORE' },
    { key: ['cloudflare', 'akamai', 'fastly'], level: 'ROUTINE', reason: 'Edge Computing', activity: 'Content Delivery Optimization', action: 'IGNORE' },
    { key: ['googlesyndication', 'pubmatic', 'rubiconproject', 'openx', 'moatads', 'media.net', 'mads', 'adnxs'], level: 'HARVESTER', reason: 'Ad Exchange Network', activity: 'Ad Inventory Delivery', action: 'SINKHOLE' },
    { key: ['modmed', 'industry-ads'], level: 'HARVESTER', reason: 'Niche Ad Network', activity: 'Contextual Ad Delivery', action: 'SINKHOLE' },
    { key: ['doubleclick', 'adservice', 'googlead', 'criteo', 'taboola', 'outbrain', 'adnxs', 'smartad', 'triplelift', 'yieldmo', 'adroll', 'quantcast', 'scorecard', 'liveramp', 'appnexus'], level: 'HARVESTER', reason: 'Ad Supply Network', activity: 'Global Ad Placement', action: 'SINKHOLE' }
];

const wildcardThreats = [
    { pattern: 'adserve', level: 'TRACKER', reason: 'Ad Infrastructure', activity: 'Ad Traffic Steering', action: 'SINKHOLE' },
    { pattern: 'adsystem', level: 'TRACKER', reason: 'Inventory Mapping', activity: 'Automated Ad Placement', action: 'SINKHOLE' },
    { pattern: 'analytics', level: 'TRACKER', reason: 'User Metrics', activity: 'Behavioral Monitoring', action: 'SINKHOLE' },
    { pattern: 'pixel', level: 'TRACKER', reason: 'Conversion Tracking', activity: 'Identity Correlation', action: 'SINKHOLE' },
    { pattern: 'marketeer', level: 'HARVESTER', reason: 'Sales Profiling', activity: 'Marketing Analytics', action: 'SINKHOLE' },
    { pattern: 'click-track', level: 'TRACKER', reason: 'Click Analysis', activity: 'Engagement Harvesting', action: 'SINKHOLE' },
    { pattern: 'telemetry', level: 'TELEMETRY', reason: 'System Logging', activity: 'Diagnostic Data Dump', action: 'KILL' }
];

const browserPNames = ['chrome', 'msedge', 'firefox', 'brave', 'opera'];

function assessThreat(org, isp, processName) {
   const lowerStr = ((org || '') + " " + (isp || '') + " " + (processName || '')).toLowerCase();
   
   // 1. Check direct intelligence map
   for (let entry of intelligenceMap) {
       if (entry.key.some(k => lowerStr.includes(k))) {
           let action = entry.action;
           // Emergency safety: Never kill browser PIDs
           if (action === 'KILL' && browserPNames.some(b => lowerStr.includes(b))) {
               action = 'SINKHOLE';
           }
           return { level: entry.level, reason: entry.reason, activity: entry.activity, action };
       }
   }

   // 2. Check wildcard signatures
   for (let w of wildcardThreats) {
       if (lowerStr.includes(w.pattern)) {
           let action = w.action;
           if (action === 'KILL' && browserPNames.some(b => lowerStr.includes(b))) {
               action = 'SINKHOLE';
           }
           return { level: w.level, reason: w.reason, activity: w.activity, action };
       }
   }

   // 3. Default for safe providers
   for (let provider of safeProviders) {
      if (lowerStr.includes(provider)) return { level: 'ROUTINE', reason: 'Infrastructure', activity: 'Standard Encrypted Tunnel', action: 'IGNORE' };
   }
   
   return { level: 'SUSPICIOUS', reason: 'Unverified Origin', activity: 'Unknown Data Transfer', action: 'SINKHOLE' };
}

async function pollNetwork() {
  exec('tasklist /FO CSV /NH', (errTask, stdoutTask) => {
    const processMap = new Map();
    if (!errTask) {
      const lines = stdoutTask.split('\n');
      for (let line of lines) {
        const parts = line.split('","');
        if (parts.length >= 2) {
          processMap.set(parts[1], parts[0].replace('"', ''));
        }
      }
    }

    exec('netstat -ano', async (error, stdout, stderr) => {
      if (error) return;
      
      const ipRegex = /TCP\s+[\d\.]+:\d+\s+([\d\.]+):\d+\s+ESTABLISHED\s+(\d+)/gi;
      let match;
      const uniqueIPs = new Map();
      
      while ((match = ipRegex.exec(stdout)) !== null) {
        const ip = match[1];
        const pid = match[2];
        if (ip !== '127.0.0.1' && !ip.startsWith('192.168.') && !ip.startsWith('10.') && !ip.startsWith('172.')) {
          uniqueIPs.set(ip, { pid, processName: processMap.get(pid) || 'Unknown' });
        }
      }
      
      const ipsToResolve = [];
      const activeConnections = [];
      
      for (const [ip, data] of uniqueIPs) {
        if (ipCache.has(ip)) {
          const cached = { ...ipCache.get(ip) };
          cached.pid = data.pid;
          cached.processName = data.processName;
          const threat = assessThreat(cached.org, cached.isp, cached.processName);
          cached.threatLevel = threat.level;
          cached.threatReason = threat.reason;
          cached.threatActivity = threat.activity;
          cached.action = threat.action;
          activeConnections.push(cached);
          logArchiveThreat(cached);

          if (isLockDownActive && cached.action === 'KILL') {
              exec(`taskkill /F /PID ${cached.pid}`, (err) => {
                  if (!err) neutralizedTotal++;
              });
          }
          if (isShieldActive && cached.action === 'SINKHOLE') {
              deflectedTotal++;
          }
        } else {
          ipsToResolve.push({ip, pid: data.pid, processName: data.processName});
        }
      }
      
      if (ipsToResolve.length > 0) {
        const chunks = [];
        for (let i = 0; i < Math.min(ipsToResolve.length, 100); i += 100) {
          chunks.push(ipsToResolve.slice(i, i + 100));
        }
        
        for (const chunk of chunks) {
          try {
            const res = await fetch('http://ip-api.com/batch', {
              method: 'POST',
              body: JSON.stringify(chunk.map(c => c.ip))
            });
            const geoData = await res.json();
            
            geoData.forEach(geo => {
              if (geo.status === 'success') {
                const info = {
                  ip: geo.query,
                  lat: geo.lat,
                  lon: geo.lon,
                  city: geo.city,
                  region: geo.regionName,
                  zip: geo.zip,
                  country: geo.country,
                  org: geo.org,
                  isp: geo.isp
                };
                ipCache.set(geo.query, info);
                
                const matchReq = chunk.find(c => c.ip === geo.query);
                if (matchReq) {
                    const finalInfo = { ...info, pid: matchReq.pid, processName: matchReq.processName };
                    const threat = assessThreat(finalInfo.org, finalInfo.isp, finalInfo.processName);
                    finalInfo.threatLevel = threat.level;
                    finalInfo.threatReason = threat.reason;
                    finalInfo.threatActivity = threat.activity;
                    finalInfo.action = threat.action;
                    activeConnections.push(finalInfo);
                    logArchiveThreat(finalInfo);

                    if (isLockDownActive && finalInfo.action === 'KILL') {
                        exec(`taskkill /F /PID ${finalInfo.pid}`, (err) => {
                            if (!err) neutralizedTotal++;
                        });
                    }
                    if (isShieldActive && finalInfo.action === 'SINKHOLE') {
                        deflectedTotal++;
                    }
                }
              }
            });
          } catch (e) {
            console.error("GeoIP error:", e);
          }
        }
      }
      
      if (mainWindow) {
          if(!ipCache.has('HOME')) {
             try{
                 const res = await fetch('http://ip-api.com/json/');
                 const homeGeo = await res.json();
                 ipCache.set('HOME', { lat: homeGeo.lat, lon: homeGeo.lon });
             }catch(e){}
          }
          
        mainWindow.webContents.send('network-update', {
            home: ipCache.get('HOME'),
            connections: activeConnections
        });
      }
    });
  });
}
