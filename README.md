# 🛰️ PROJECT OVERWATCH: AEGIS UPGRADE
### Stark Industries Cyber-Security Radar & Active Defense Sentry

**Project Overwatch** is an advanced, real-time network monitoring and defense application inspired by Stark Industries' surveillance tech. It provides a visual HUD of all outbound data transmissions and features a dual-layer protection system to neutralize trackers, telemetry, and ad-delivery networks.

---

## 🛡️ THE AEGIS DEFENSE SYSTEM

The **Aegis Upgrade** introduces a surgical, non-disruptive approach to system security. Unlike standard ad-blockers, Overwatch operates on two distinct levels:

### 1. Kinetic Shield (Proactive Defense)
The **Kinetic Shield** implements a system-wide DNS sinkhole via the `HOSTS` file. 
- **Zero-Latency Blocking**: Intercepts requests for known ad networks and trackers before they reach your browser.
- **Non-Distruptive**: Stops ad injection and data leaks without closing your active tabs or windows.
- **Deflection Tracking**: Real-time visualization of "Deflected Domains" on the HUD.

### 2. Surgical Sentinel (Active Neutralization)
The **Sentinel** is an autonomous process watcher designed to neutralize dedicated background threats.
- **Precision Strikes**: Automatically terminates standalone telemetry and harvester processes (e.g., Windows DiagTrack).
- **Collateral Protection**: Built-in safety protocols ensure that browsers and user applications are **never** terminated.
- **Intelligence-Driven**: Uses a curated database of known data-broker signatures.

---

## 📟 INTERFACE FEATURES

- **Holographic Global Map**: Visualizes the geographic destination of every active connection.
- **Threat Assessment HUD**: Categorizes connections by risk level (ROUTINE, TELEMETRY, TRACKER, HARVESTER, SUSPICIOUS).
- **Threat Archive**: Maintains a local log of intercepted data-leak attempts for later analysis.
- **Stark HUD Aesthetics**: Premium, high-contrast dark mode with liquid-glass components and micro-animations.

---

## 🛠️ INSTALLATION & SETUP

### Prerequisites
- [Node.js](https://nodejs.org/) (Latest LTS)
- NPM (included with Node.js)

### Quick Start
1. **Clone the repository**:
   ```bash
   git clone https://github.com/anubhavtewari7/project-overwatch.git
   cd project-overwatch
   ```
2. **Install dependencies**:
   ```bash
   npm install
   ```
3. **Launch Overwatch**:
   ```bash
   npm start
   ```

### ⚠️ IMPORTANT: OPERATIONAL REQUIREMENTS
For the **Kinetic Shield** to successfully patch system protocols and manage the DNS sinkhole, Project Overwatch **MUST** be run with **Administrative Privileges**.

**To run as Administrator:**
- **PowerShell**: `Start-Process powershell -Verb RunAs -ArgumentList "npm start"`
- **Windows**: Right-click `boot.bat` and select **"Run as Administrator"**.

---

## ⚖️ LEGAL & ETHICAL USE
This tool is designed for educational purposes and personal system protection. Ensure you have the rights to monitor and manage the network traffic on the host machine.

**Built by Omen // Powered by Stark Industries Engineering.**
