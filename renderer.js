const container = document.getElementById('globe-container');

document.getElementById('close-btn').addEventListener('click', () => {
    window.starkAPI.closeApp();
});

let isRotating = true;
const rotateBtn = document.getElementById('toggle-rotate');
rotateBtn.addEventListener('click', () => {
    isRotating = !isRotating;
    myGlobe.controls().autoRotate = isRotating;
    rotateBtn.innerText = isRotating ? 'ROTATION: ON' : 'ROTATION: OFF';
});

const myGlobe = Globe()(container)
  .backgroundColor('rgba(0,0,0,0)')
  .globeImageUrl('https://unpkg.com/three-globe/example/img/earth-blue-marble.jpg')
  .bumpImageUrl('https://unpkg.com/three-globe/example/img/earth-topology.png')
  .arcColor(d => {
      if (d.isHome) return '#00f3ff';
      if (d.threatLevel === 'TELEMETRY') return '#f3e00e';
      if (d.threatLevel === 'TRACKER') return '#ff9d00';
      if (d.threatLevel === 'HARVESTER') return '#ff2a2a';
      if (d.threatLevel === 'ROUTINE') return '#00f3ff';
      return '#ff2a2a';
  })
  .arcStroke(0.15)
  .arcDashLength(d => (d.threatLevel === 'HARVESTER' || d.threatLevel === 'TRACKER') ? 0.8 : 0.4)
  .arcDashGap(0.2)
  .arcDashInitialGap(() => Math.random())
  .arcDashAnimateTime(d => (d.threatLevel === 'HARVESTER' || d.threatLevel === 'TRACKER') ? 1000 : 2000)
  .arcsTransitionDuration(0)
  .arcLabel(d => d.isHome ? '' : `${d.org || 'Unknown'}<br/>${d.loc || ''}`)
  .pointLabel(d => d.isHome ? 'YOUR SYSTEM' : `<b>${d.org || 'Unknown'}</b><br/>${d.loc || ''}`)
  .pointColor(d => {
      if (d.isHome) return '#00f3ff';
      if (d.threatLevel === 'TELEMETRY') return '#f3e00e';
      if (d.threatLevel === 'TRACKER') return '#ff9d00';
      if (d.threatLevel === 'HARVESTER') return '#ff2a2a';
      if (d.threatLevel === 'ROUTINE') return '#00f3ff';
      return '#ff2a2a';
  })
  .pointAltitude(0.01)
  .pointRadius(0.25)
  .atmosphereColor('#00f3ff')
  .atmosphereAltitude(0.25)
  .ringColor(() => '#00f3ff')
  .ringMaxRadius(180)
  .ringPropagationSpeed(15)
  .ringRepeatPeriod(2000)
  .htmlElement(d => {
      const el = document.createElement('div');
      el.className = 'liquid-tooltip';
      const riskReason = d.threatReason || (
                         d.threatLevel === 'TELEMETRY' ? 'WINDOWS TELEMETRY' : 
                         d.threatLevel === 'TRACKER' ? 'DATA TRACKER' : 
                         d.threatLevel === 'HARVESTER' ? 'DATA HARVESTER' : 
                         d.threatLevel === 'SUSPICIOUS' ? 'UNKNOWN SENDER' : '');
      
      el.innerHTML = `
          <div class="header">TARGET LOCKED</div>
          <div class="content">
             <div><b>[${d.processName || 'Unknown'}]</b></div>
             <div>${d.org || 'Unknown'}</div>
             <div class="ip">${d.ip || ''}</div>
             <div class="loc">LAT: ${d.lat.toFixed(4)} LON: ${d.lng.toFixed(4)}</div>
             ${riskReason ? `<div class="risk-reason">${riskReason}</div>` : ''}
          </div>
      `;
      return el;
  });

window.addEventListener('resize', () => {
  myGlobe.width(container.clientWidth);
  myGlobe.height(container.clientHeight);
});

let previousConnectionCount = -1;
let currentTab = 'ACTIVE';
window.lastConnections = [];

function renderTrafficList(connections) {
    const listEl = document.getElementById('traffic-list');
    listEl.innerHTML = '';
    connections.slice(0, 100).forEach(c => {
        const li = document.createElement('li');
        li.className = 'traffic-item';
        li.setAttribute('data-lat', c.lat);
        li.setAttribute('data-lon', c.lon);
        li.setAttribute('data-process', c.processName || 'Unknown');
        li.setAttribute('data-org', c.org || c.isp || 'Unknown Network');
        li.setAttribute('data-ip', c.ip);
        li.setAttribute('data-threat', c.threatLevel);
        li.setAttribute('data-reason', c.threatReason || '');
        li.setAttribute('data-activity', c.threatActivity || '');
        
        const isArchive = currentTab === 'ARCHIVE';
        const killBtnStr = isArchive ? `<div style="color: #ff2a2a; font-size:10px;">[ ${new Date(c.timestamp).toLocaleString()} ]</div>` : `<button class="kill-btn glow-btn" style="margin-left: 10px;" data-pid="${c.pid}">KILL</button>`;
        
        let color = '#ff2a2a';
        if (c.threatLevel === 'ROUTINE') color = '#00f3ff';
        else if (c.threatLevel === 'TELEMETRY') color = '#f3e00e';
        else if (c.threatLevel === 'TRACKER') color = '#ff9d00';

        li.innerHTML = `
            <div style="display:flex; justify-content:space-between; align-items:flex-start;">
              <div class="org" style="font-weight: bold; font-size: 1.1em; color: ${color}; margin-bottom: 2px;">[${c.processName || 'Unknown'}] ${c.org || c.isp || 'Unknown Network'}</div>
              ${killBtnStr}
            </div>
            <div class="intel" style="color: ${color}; font-size: 10px; font-weight: bold; margin-bottom: 4px; letter-spacing: 0.5px; opacity: 0.9;">INTELLIGENCE: ${c.threatActivity || 'Analyzing...'}</div>
            <div class="loc" style="color: #ccc; margin-bottom: 2px;">${c.city || 'Unknown City'}, ${c.region || ''} ${c.zip || ''}, ${c.country || ''}</div>
            <div class="ip" style="color: #aaa; font-size: 0.9em; margin-bottom: 4px;">IP: ${c.ip}</div>
            <div class="loc" style="font-family: monospace; font-size: 0.85em; color: #00f3ff; opacity: 0.8;">LAT: ${(c.lat !== undefined && c.lat !== null) ? Number(c.lat).toFixed(4) : ''} | LON: ${(c.lon !== undefined && c.lon !== null) ? Number(c.lon).toFixed(4) : ''}</div>
        `;
        listEl.appendChild(li);
    });
}

document.getElementById('tab-active').addEventListener('click', () => {
    currentTab = 'ACTIVE';
    document.getElementById('tab-active').classList.add('active-tab');
    document.getElementById('tab-archive').classList.remove('active-tab');
    renderTrafficList(window.lastConnections);
});

document.getElementById('tab-archive').addEventListener('click', async () => {
    currentTab = 'ARCHIVE';
    document.getElementById('tab-archive').classList.add('active-tab');
    document.getElementById('tab-active').classList.remove('active-tab');
    const archiveData = await window.starkAPI.getThreatArchive();
    renderTrafficList(archiveData);
});

window.starkAPI.onNetworkUpdate((data) => {
    if (!data.home || !data.connections) return;
    
    const { home, connections } = data;
    
    // Update sidebar UI
    const threatEl = document.getElementById('threat-level');
    const susConnections = connections.filter(c => c.threatLevel === 'SUSPICIOUS').length;
    threatEl.textContent = susConnections;
    if (susConnections > 5) {
        threatEl.classList.add('high');
    } else {
        threatEl.classList.remove('high');
    }

    if (connections.length !== previousConnectionCount) {
        // Draw arcs
        const arcsData = connections.map(c => ({
            startLat: home.lat,
            startLng: home.lon,
            endLat: c.lat,
            endLng: c.lon,
            isHome: false,
            org: c.org || c.isp,
            loc: `${c.city || 'Unknown City'}, ${c.country || ''}`,
            threatLevel: c.threatLevel
        }));
        myGlobe.arcsData(arcsData);
        
        // Draw points
        const pointsData = connections.map(c => ({
            lat: c.lat,
            lng: c.lon,
            isHome: false,
            org: c.org || c.isp,
            loc: `${c.city || 'Unknown City'}, ${c.country || ''}`,
            threatLevel: c.threatLevel
        }));
        pointsData.push({ lat: home.lat, lng: home.lon, isHome: true });
        myGlobe.pointsData(pointsData);
        myGlobe.ringsData([{ lat: home.lat, lng: home.lon }]);
        
        myGlobe.hexBinPointsData(pointsData)
               .hexBinPointLat(d => d.lat)
               .hexBinPointLng(d => d.lng)
               .hexBinResolution(3)
               .hexMargin(0.2)
               .hexTopColor(d => {
                   if (d.points.some(p => p.threatLevel === 'HARVESTER')) return 'rgba(255, 42, 42, 0.9)';
                   if (d.points.some(p => p.threatLevel === 'TRACKER')) return 'rgba(255, 157, 0, 0.9)';
                   if (d.points.some(p => p.threatLevel === 'TELEMETRY')) return 'rgba(243, 224, 14, 0.9)';
                   if (d.points.some(p => p.threatLevel === 'SUSPICIOUS')) return 'rgba(255, 42, 42, 0.9)';
                   return 'rgba(0, 243, 255, 0.7)';
               })
               .hexSideColor(d => {
                   if (d.points.some(p => p.threatLevel === 'HARVESTER')) return 'rgba(255, 42, 42, 0.3)';
                   if (d.points.some(p => p.threatLevel === 'TRACKER')) return 'rgba(255, 157, 0, 0.3)';
                   return 'rgba(0, 243, 255, 0.1)';
               })
               .hexAltitude(d => Math.min(0.5, d.points.length * 0.05))
               .hexBinMerge(false)
               .hexTransitionDuration(1000);
               
        previousConnectionCount = connections.length;
        window.lastConnections = connections;
        
        if (currentTab === 'ACTIVE') {
            renderTrafficList(connections);
        }
    }
});

document.getElementById('traffic-list').addEventListener('click', (e) => {
    const li = e.target.closest('li.traffic-item');
    if (e.target.classList.contains('kill-btn')) {
        const pid = e.target.getAttribute('data-pid');
        window.starkAPI.killProcess(pid);
        e.target.innerText = 'TERMINATED';
        e.target.style.background = '#ff2a2a';
        e.target.style.color = '#fff';
        e.target.disabled = true;
    } else if (li) {
        const lat = parseFloat(li.getAttribute('data-lat'));
        const lon = parseFloat(li.getAttribute('data-lon'));
        const processName = li.getAttribute('data-process');
        const org = li.getAttribute('data-org');
        const ip = li.getAttribute('data-ip');
        const threatLevel = li.getAttribute('data-threat');
        const threatReason = li.getAttribute('data-reason');
        const threatActivity = li.getAttribute('data-activity');
        
        if (!isNaN(lat) && !isNaN(lon)) {
            myGlobe.pointOfView({ lat: lat, lng: lon, altitude: 0.25 }, 1000);
            myGlobe.htmlElementsData([{ lat, lng: lon, processName, org, ip, threatLevel, threatReason, threatActivity }]);
        }
    }
});

let isLockDownActive = false;
const sentinelBtn = document.getElementById('sentinel-purge-btn');
const interceptCountEl = document.getElementById('intercept-count');

sentinelBtn.addEventListener('click', () => {
    isLockDownActive = !isLockDownActive;
    window.starkAPI.toggleLockDown(isLockDownActive);
    
    if (isLockDownActive) {
        sentinelBtn.innerText = 'SENTINEL ACTIVE';
        sentinelBtn.classList.add('lockdown-active');
        
        // Immediate purge trigger on engagement
        const purgeTargets = window.lastConnections.filter(c => 
            c.action === 'KILL'
        );
        const pids = [...new Set(purgeTargets.map(c => c.pid))];
        if (pids.length > 0) window.starkAPI.sentinelPurge(pids);
    } else {
        sentinelBtn.innerText = 'SENTINEL PURGE';
        sentinelBtn.classList.remove('lockdown-active');
    }
});

let isShieldActive = false;
const shieldBtn = document.getElementById('shield-toggle-btn');
const deflectionCountEl = document.getElementById('deflection-count');

shieldBtn.addEventListener('click', () => {
    isShieldActive = !isShieldActive;
    window.starkAPI.toggleShield(isShieldActive);
});

window.starkAPI.onShieldStatus((data) => {
    if (data.success) {
        if (data.active) {
            shieldBtn.innerText = 'SHIELD ENGAGED';
            shieldBtn.classList.add('lockdown-active');
            document.getElementById('cache-tip').style.display = 'block';
        } else {
            shieldBtn.innerText = 'KINETIC SHIELD';
            shieldBtn.classList.remove('lockdown-active');
            document.getElementById('cache-tip').style.display = 'none';
        }
    } else {
        isShieldActive = false;
        alert('ACCESS DENIED: Kinetic Shield requires Administrator privileges to modify system protocols.');
    }
});

// Poll for interception stats
setInterval(async () => {
    const stats = await window.starkAPI.getInterceptionStats();
    if (stats) {
        if (stats.count !== undefined) interceptCountEl.innerText = stats.count;
        if (stats.deflected !== undefined) deflectionCountEl.innerText = stats.deflected;
    }
}, 2000);

myGlobe.controls().autoRotate = true;
myGlobe.controls().autoRotateSpeed = 0.8;
myGlobe.pointOfView({ altitude: 2.2 });
