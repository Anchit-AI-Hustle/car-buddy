(function (root) {
  'use strict';

  const ADAPTER_PROFILES = [
    {
      id: 'auto',
      label: 'Auto-Detect BLE Adapter',
      service: null,
      tx: null,
      rx: null,
      notes: 'Scans known ELM327 services and dynamically maps notify/write characteristics.'
    },
    {
      id: 'fff0',
      label: 'Vgate iCar Pro / Generic ELM327 (FFF0)',
      service: '0000fff0-0000-1000-8000-00805f9b34fb',
      tx: '0000fff2-0000-1000-8000-00805f9b34fb',
      rx: '0000fff1-0000-1000-8000-00805f9b34fb',
      notes: 'Most popular budget BLE 4.0 adapter service.'
    },
    {
      id: '18f0',
      label: 'Veepeak OBDCheck BLE+ / Vgate (18F0)',
      service: '000018f0-0000-1000-8000-00805f9b34fb',
      tx: '00002af1-0000-1000-8000-00805f9b34fb',
      rx: '00002af0-0000-1000-8000-00805f9b34fb',
      notes: 'Used by Veepeak OBDCheck BLE/BLE+ and newer Vgate iCar Pro models.'
    },
    {
      id: 'ffe0',
      label: 'HM-10 Transparent UART (FFE0)',
      service: '0000ffe0-0000-1000-8000-00805f9b34fb',
      tx: '0000ffe1-0000-1000-8000-00805f9b34fb',
      rx: '0000ffe1-0000-1000-8000-00805f9b34fb',
      notes: 'Single characteristic read/write/notify common on clone BLE adapters.'
    },
    {
      id: 'iss',
      label: 'OBDLink / IOS-Vlink (E7810A71)',
      service: 'e7810a71-73ae-499d-8c15-faa9aef0c3f2',
      tx: 'bef8d6c9-9c21-4c9e-b632-bd58c1009f9f',
      rx: 'bef8d6c9-9c21-4c9e-b632-bd58c1009f9f',
      notes: 'ISSC transparent serial profile used by several dual-mode adapters.'
    },
    {
      id: 'nus',
      label: 'Nordic UART Service (NUS)',
      service: '6e400001-b5a3-f393-e0a9-e50e24dcca9e',
      tx: '6e400002-b5a3-f393-e0a9-e50e24dcca9e',
      rx: '6e400003-b5a3-f393-e0a9-e50e24dcca9e',
      notes: 'Used by ESP32 and Nordic nRF52 custom OBD-II dongles.'
    }
  ];

  const OPTIONAL_SERVICES = [
    '0000fff0-0000-1000-8000-00805f9b34fb',
    '0000ffe0-0000-1000-8000-00805f9b34fb',
    '000018f0-0000-1000-8000-00805f9b34fb',
    'e7810a71-73ae-499d-8c15-faa9aef0c3f2',
    '6e400001-b5a3-f393-e0a9-e50e24dcca9e'
  ];

  class ELM327Session {
    constructor() {
      this.mode = 'simulator'; // 'simulator' | 'gatt-limited' | 'ble-live' | 'serial-live'
      this.deviceName = 'Simulator';
      this.protocol = 'Simulator (virtual ISO 15765-4 CAN)';
      this.adapterInfo = 'ELM327 v1.5 virtual simulator';
      this.profileId = 'auto';
      this.txChar = null;
      this.rxChar = null;
      this.bleDevice = null;
      this.serialPort = null;
      this.serialReader = null;
      this.serialWriter = null;
      this.rxBuffer = '';
      this.pendingResolve = null;
      this.pendingTimer = null;
      this.cmdQueue = Promise.resolve();
      this.encoder = new TextEncoder();
      this.decoder = new TextDecoder();
      this.onStateChange = null;
      this.log = [];
      this.simPresetGetter = () => root.CB.diag.PRESETS.healthy;
      this.simTick = 0;
    }

    pushLog(dir, text) {
      const entry = { ts: new Date().toLocaleTimeString(), dir, text: String(text || '').trim() };
      this.log.push(entry);
      if (this.log.length > 80) this.log.shift();
    }

    notifyChange() {
      if (typeof this.onStateChange === 'function') this.onStateChange(this.getStatus());
    }

    getStatus() {
      return {
        mode: this.mode,
        isLive: this.mode === 'ble-live' || this.mode === 'serial-live',
        isPartialGatt: this.mode === 'gatt-limited',
        deviceName: this.deviceName,
        protocol: this.protocol,
        adapterInfo: this.adapterInfo,
        profileId: this.profileId
      };
    }

    _handleIncomingChunk(text) {
      this.rxBuffer += text;
      if (this.rxBuffer.includes('>')) {
        const resp = this.rxBuffer.replace(/>/g, '').trim();
        this.rxBuffer = '';
        if (this.pendingTimer) {
          clearTimeout(this.pendingTimer);
          this.pendingTimer = null;
        }
        const resolver = this.pendingResolve;
        this.pendingResolve = null;
        if (resolver) resolver(resp);
      }
    }

    _sendRawHardware(cmd, timeoutMs) {
      return new Promise(async (resolve, reject) => {
        if (this.pendingResolve) {
          return reject(new Error('Command already in flight'));
        }
        this.rxBuffer = '';
        this.pendingResolve = resolve;
        this.pendingTimer = setTimeout(() => {
          const partial = this.rxBuffer.trim();
          this.rxBuffer = '';
          this.pendingResolve = null;
          this.pendingTimer = null;
          if (partial) resolve(partial);
          else reject(new Error('Timeout waiting for adapter response to ' + cmd));
        }, timeoutMs || 3500);

        const payload = this.encoder.encode(cmd.trim() + '\r');
        try {
          if (this.mode === 'ble-live' && this.txChar) {
            // Chunk to 20 bytes for BLE 4.0 MTU safety
            for (let i = 0; i < payload.length; i += 20) {
              const chunk = payload.slice(i, i + 20);
              if (this.txChar.properties && this.txChar.properties.writeWithoutResponse && !this.txChar.properties.write) {
                await this.txChar.writeValueWithoutResponse(chunk);
              } else {
                await this.txChar.writeValue(chunk);
              }
            }
          } else if (this.mode === 'serial-live' && this.serialWriter) {
            await this.serialWriter.write(payload);
          } else {
            clearTimeout(this.pendingTimer);
            this.pendingTimer = null;
            this.pendingResolve = null;
            reject(new Error('No live hardware transport ready'));
          }
        } catch (err) {
          clearTimeout(this.pendingTimer);
          this.pendingTimer = null;
          this.pendingResolve = null;
          reject(err);
        }
      });
    }

    sendCommand(cmd, timeoutMs) {
      const clean = String(cmd || '').trim().toUpperCase();
      if (!clean) return Promise.resolve('');
      this.cmdQueue = this.cmdQueue.then(async () => {
        this.pushLog('TX', clean);
        if (this.mode === 'ble-live' || this.mode === 'serial-live') {
          try {
            const resp = await this._sendRawHardware(clean, timeoutMs || 3500);
            this.pushLog('RX', resp || 'NO DATA');
            return resp;
          } catch (err) {
            this.pushLog('ERR', err.message);
            throw err;
          }
        }
        if (this.mode === 'gatt-limited') {
          const msg = 'GATT connected without verified TX/RX characteristic mapping. Live command blocked.';
          this.pushLog('ERR', msg);
          return msg;
        }
        const simResp = this._simulateCommand(clean);
        this.pushLog('RX', simResp);
        return simResp;
      });
      return this.cmdQueue;
    }

    _simulateCommand(cmd) {
      const preset = this.simPresetGetter();
      const diag = root.CB.diag;
      this.simTick += 0.6;
      const m = diag.jitterMetrics(preset.metrics, this.simTick);

      if (cmd === 'ATZ') return 'ELM327 v1.5 (Car Buddy Simulator)';
      if (cmd === 'ATI') return 'ELM327 v1.5 compatible simulator';
      if (cmd === 'ATE0' || cmd === 'ATL0' || cmd === 'ATS0' || cmd === 'ATH0' || cmd === 'ATSP0') return 'OK';
      if (cmd === 'ATDP') return 'AUTO, ISO 15765-4 (CAN 11/500)';
      if (cmd === 'ATRV') return m.voltage.toFixed(1) + 'V';
      if (cmd === '0100') return '4100BE3FB813';
      if (cmd === '0120') return '412080020001';
      if (cmd === '0140') return '414044000010';
      if (cmd === '0101') {
        const dtcCount = preset.dtcs.length;
        const mil = dtcCount > 0 ? 0x80 : 0x00;
        return '4101' + (mil | dtcCount).toString(16).toUpperCase().padStart(2, '0') + '076500';
      }
      if (cmd === '010C') return '410C' + Math.round(m.rpm * 4).toString(16).toUpperCase().padStart(4, '0');
      if (cmd === '010D') return '410D' + Math.round(m.speed).toString(16).toUpperCase().padStart(2, '0');
      if (cmd === '0105') return '4105' + Math.round(m.coolant + 40).toString(16).toUpperCase().padStart(2, '0');
      if (cmd === '0104') return '4104' + Math.round((m.load * 255) / 100).toString(16).toUpperCase().padStart(2, '0');
      if (cmd === '0106') return '4106' + Math.round((m.stft * 128) / 100 + 128).toString(16).toUpperCase().padStart(2, '0');
      if (cmd === '0107') return '4107' + Math.round((m.ltft * 128) / 100 + 128).toString(16).toUpperCase().padStart(2, '0');
      if (cmd === '010B') return '410B' + Math.round(m.map).toString(16).toUpperCase().padStart(2, '0');
      if (cmd === '0110') return '4110' + Math.round(m.maf * 100).toString(16).toUpperCase().padStart(4, '0');
      if (cmd === '0111') return '4111' + Math.round((m.throttle * 255) / 100).toString(16).toUpperCase().padStart(2, '0');
      if (cmd === '0142') return '4142' + Math.round(m.voltage * 1000).toString(16).toUpperCase().padStart(4, '0');
      if (cmd === '010E') return '410E' + Math.round((m.timing + 64) * 2).toString(16).toUpperCase().padStart(2, '0');
      if (cmd === '010F') return '410F' + Math.round(m.iat + 40).toString(16).toUpperCase().padStart(2, '0');
      if (cmd === '0114') return '4114' + Math.round(m.o2b1s1 * 200).toString(16).toUpperCase().padStart(2, '0') + '80';
      if (cmd === '012F') return '412F' + Math.round((m.fuelLevel * 255) / 100).toString(16).toUpperCase().padStart(2, '0');
      if (cmd === '0146') return '4146' + Math.round(m.ambient + 40).toString(16).toUpperCase().padStart(2, '0');
      if (cmd === '015C') return '415C' + Math.round(m.oilTemp + 40).toString(16).toUpperCase().padStart(2, '0');
      if (cmd === '03') {
        if (!preset.dtcs.length) return '43000000000000';
        return '43' + preset.dtcs.map((c) => {
          const tMap = { P: 0, C: 1, B: 2, U: 3 };
          const b1 = ((tMap[c[0]] || 0) << 6) | (parseInt(c[1], 16) << 4) | parseInt(c[2], 16);
          return b1.toString(16).toUpperCase().padStart(2, '0') + c.slice(3);
        }).join('');
      }
      if (cmd === '07') {
        const pd = preset.pendingDtcs || [];
        if (!pd.length) return '47000000000000';
        return '47' + pd.map((c) => {
          const tMap = { P: 0, C: 1, B: 2, U: 3 };
          const b1 = ((tMap[c[0]] || 0) << 6) | (parseInt(c[1], 16) << 4) | parseInt(c[2], 16);
          return b1.toString(16).toUpperCase().padStart(2, '0') + c.slice(3);
        }).join('');
      }
      if (cmd === '0902') {
        const vin = 'SIMCB2026CAR00001';
        return '490201' + Array.from(vin).map((ch) => ch.charCodeAt(0).toString(16).toUpperCase()).join('');
      }
      if (cmd === '04') return 'BLOCKED IN SIMULATOR MODE';
      return 'NO DATA';
    }

    async initAdapter() {
      const idResp = await this.sendCommand('ATZ', 5000).catch(() => 'ELM327');
      this.adapterInfo = idResp || 'ELM327 compatible';
      await this.sendCommand('ATE0').catch(() => {});
      await this.sendCommand('ATL0').catch(() => {});
      await this.sendCommand('ATS0').catch(() => {});
      await this.sendCommand('ATH0').catch(() => {});
      await this.sendCommand('ATSP0').catch(() => {});
      const proto = await this.sendCommand('ATDP').catch(() => 'AUTO');
      this.protocol = proto || 'AUTO';
      this.notifyChange();
      return { adapterInfo: this.adapterInfo, protocol: this.protocol };
    }

    async connectBLE(profileId) {
      if (!navigator.bluetooth) {
        throw new Error('Web Bluetooth is unavailable in this browser. Use Chrome/Edge/Brave on desktop or Android (HTTPS required).');
      }
      await this.disconnect();
      this.profileId = profileId || 'auto';
      const profile = ADAPTER_PROFILES.find((p) => p.id === this.profileId) || ADAPTER_PROFILES[0];
      const servicesToTry = profile.service ? [profile.service] : OPTIONAL_SERVICES;

      const device = await navigator.bluetooth.requestDevice({
        acceptAllDevices: true,
        optionalServices: OPTIONAL_SERVICES
      });

      this.bleDevice = device;
      this.deviceName = device.name || 'BLE OBD-II Adapter';
      device.addEventListener('gattserverdisconnected', () => {
        this.pushLog('SYS', 'BLE device disconnected');
        this._resetToSimulator();
      });

      const server = await device.gatt.connect();
      let foundTx = null;
      let foundRx = null;
      let matchedService = null;

      for (const svcUuid of servicesToTry) {
        try {
          const svc = await server.getPrimaryService(svcUuid);
          const chars = await svc.getCharacteristics();
          const prof = ADAPTER_PROFILES.find((p) => p.service === svcUuid);
          if (prof && prof.tx && prof.rx) {
            foundTx = chars.find((c) => c.uuid.toLowerCase() === prof.tx.toLowerCase()) || null;
            foundRx = chars.find((c) => c.uuid.toLowerCase() === prof.rx.toLowerCase()) || null;
          }
          if (!foundTx) {
            foundTx = chars.find((c) => c.properties.write || c.properties.writeWithoutResponse) || null;
          }
          if (!foundRx) {
            foundRx = chars.find((c) => c.properties.notify || c.properties.indicate) || null;
          }
          if (foundTx && foundRx) {
            matchedService = svcUuid;
            break;
          }
        } catch (_err) {
          // service not present on this adapter, continue probing
        }
      }

      if (!foundTx || !foundRx) {
        this.mode = 'gatt-limited';
        this.protocol = 'GATT connected (TX/RX unverified)';
        this.notifyChange();
        return {
          mode: this.mode,
          deviceName: this.deviceName,
          message: 'GATT connected to ' + this.deviceName + ', but no compatible ELM327 TX/RX characteristic pair was found. Live readings stay disabled to prevent fake data.'
        };
      }

      this.txChar = foundTx;
      this.rxChar = foundRx;
      await this.rxChar.startNotifications();
      this.rxChar.addEventListener('characteristicvaluechanged', (event) => {
        const chunk = this.decoder.decode(event.target.value);
        this._handleIncomingChunk(chunk);
      });

      this.mode = 'ble-live';
      this.pushLog('SYS', 'BLE TX/RX mapped on ' + matchedService);
      const init = await this.initAdapter();
      return {
        mode: this.mode,
        deviceName: this.deviceName,
        protocol: init.protocol,
        adapterInfo: init.adapterInfo,
        message: 'Live BLE OBD-II connected: ' + this.deviceName + ' (' + init.protocol + ')'
      };
    }

    async connectSerial(baudRate) {
      if (!navigator.serial) {
        throw new Error('Web Serial is unavailable in this browser. Use Chrome or Edge on desktop.');
      }
      await this.disconnect();
      const rate = Number(baudRate) || 38400;
      const port = await navigator.serial.requestPort();
      await port.open({ baudRate: rate });
      this.serialPort = port;
      this.deviceName = 'USB Serial (' + rate + ' baud)';
      this.serialWriter = port.writable.getWriter();
      this.serialReader = port.readable.getReader();
      this.mode = 'serial-live';
      this._readSerialLoop();
      const init = await this.initAdapter();
      return {
        mode: this.mode,
        deviceName: this.deviceName,
        protocol: init.protocol,
        adapterInfo: init.adapterInfo,
        message: 'Live USB Serial connected at ' + rate + ' baud (' + init.protocol + ')'
      };
    }

    async _readSerialLoop() {
      try {
        while (this.serialReader && this.mode === 'serial-live') {
          const { value, done } = await this.serialReader.read();
          if (done) break;
          if (value) this._handleIncomingChunk(this.decoder.decode(value));
        }
      } catch (_err) {
        // disconnected
      } finally {
        if (this.mode === 'serial-live') this._resetToSimulator();
      }
    }

    async disconnect() {
      try {
        if (this.serialReader) {
          await this.serialReader.cancel().catch(() => {});
          this.serialReader.releaseLock();
          this.serialReader = null;
        }
        if (this.serialWriter) {
          this.serialWriter.releaseLock();
          this.serialWriter = null;
        }
        if (this.serialPort) {
          await this.serialPort.close().catch(() => {});
          this.serialPort = null;
        }
        if (this.bleDevice && this.bleDevice.gatt && this.bleDevice.gatt.connected) {
          this.bleDevice.gatt.disconnect();
        }
      } catch (_e) {
        // ignore cleanup errors
      }
      this._resetToSimulator();
    }

    _resetToSimulator() {
      if (this.pendingTimer) {
        clearTimeout(this.pendingTimer);
        this.pendingTimer = null;
      }
      this.pendingResolve = null;
      this.txChar = null;
      this.rxChar = null;
      this.bleDevice = null;
      this.serialPort = null;
      this.mode = 'simulator';
      this.deviceName = 'Simulator';
      this.protocol = 'Simulator (virtual ISO 15765-4 CAN)';
      this.adapterInfo = 'ELM327 v1.5 virtual simulator';
      this.notifyChange();
    }

    async readSupportedPIDs() {
      const diag = root.CB.diag;
      const found = new Set();
      for (const base of [0x00, 0x20, 0x40]) {
        const cmd = '01' + base.toString(16).toUpperCase().padStart(2, '0');
        const resp = await this.sendCommand(cmd).catch(() => '');
        const list = diag.parseSupportedPIDs(resp, base);
        list.forEach((p) => found.add(p));
        const nextFlag = '01' + (base + 0x20).toString(16).toUpperCase().padStart(2, '0');
        if (!found.has(nextFlag)) break;
      }
      return Array.from(found);
    }

    async pollMetrics(pidList) {
      const diag = root.CB.diag;
      const list = pidList && pidList.length
        ? pidList.filter((p) => diag.PID_MAP[p])
        : diag.PID_SPECS.map((s) => s.pid);
      const out = {};
      for (const pid of list) {
        const resp = await this.sendCommand(pid, 2200).catch(() => '');
        const val = diag.decodeMode01(pid, resp);
        if (val !== null) out[diag.PID_MAP[pid].key] = val;
      }
      return out;
    }

    async readVIN() {
      const resp = await this.sendCommand('0902', 4500).catch(() => '');
      return root.CB.diag.parseVINHex(resp);
    }

    async readDTCs() {
      const resp = await this.sendCommand('03', 3500).catch(() => '');
      return root.CB.diag.parseDTCsHex(resp, '43');
    }

    async readPendingDTCs() {
      const resp = await this.sendCommand('07', 3500).catch(() => '');
      return root.CB.diag.parseDTCsHex(resp, '47');
    }

    async readReadiness() {
      const resp = await this.sendCommand('0101', 2500).catch(() => '');
      return root.CB.diag.parseReadiness(resp);
    }

    async clearDTCs() {
      if (this.mode !== 'ble-live' && this.mode !== 'serial-live') {
        throw new Error('Clear DTC (Mode 04) is disabled outside a live vehicle session.');
      }
      return this.sendCommand('04', 4500);
    }
  }

  root.CB = root.CB || {};
  root.CB.elm = {
    ADAPTER_PROFILES,
    session: new ELM327Session()
  };
})(window);
