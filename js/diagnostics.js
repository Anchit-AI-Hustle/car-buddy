(function (root) {
  'use strict';

  const SYSTEMS = [
    {
      id: 'engine',
      name: 'Engine Core & Load',
      desc: 'Idle stability, calculated engine load, timing advance, and overall mechanical responsiveness.',
      pids: ['010C', '0104', '010E'],
      criteria: 'Idle RPM 600 to 1000, load 10% to 45% at idle, timing -5 to +25 deg BTDC'
    },
    {
      id: 'fuel',
      name: 'Fuel & Air Delivery',
      desc: 'Short-term and long-term fuel trim corrections, mixture balance, and injector/pressure health.',
      pids: ['0106', '0107', '012F'],
      criteria: 'STFT and LTFT within -10% to +10% (ideal within +/-5%)'
    },
    {
      id: 'cooling',
      name: 'Cooling & Thermal',
      desc: 'Coolant regulation, thermostat operation, radiator fan response, and engine oil thermal stability.',
      pids: ['0105', '015C', '0146'],
      criteria: 'Warm coolant 82 to 105 C, engine oil 85 to 115 C'
    },
    {
      id: 'electrical',
      name: 'Electrical & Charging',
      desc: 'Battery rest voltage, alternator charging output, and control module power stability.',
      pids: ['0142'],
      criteria: '13.5 to 14.8 V while running, 12.4 to 12.7 V ignition on engine off'
    },
    {
      id: 'ignition',
      name: 'Ignition & Combustion',
      desc: 'Misfire monitoring, spark advance timing, coil packs, and spark plug combustion quality.',
      pids: ['010E', '010C'],
      criteria: 'No misfire DTCs, steady idle RPM without surge or hesitation'
    },
    {
      id: 'intake',
      name: 'Intake & Airflow',
      desc: 'Manifold absolute pressure, mass airflow rate, intake air temperature, and throttle linearity.',
      pids: ['010B', '0110', '010F', '0111'],
      criteria: 'MAP 22 to 55 kPa at idle, MAF smooth relative to RPM, IAT near ambient + 5 to 25 C'
    },
    {
      id: 'exhaust',
      name: 'Exhaust & Emissions',
      desc: 'Oxygen sensor switching, catalytic converter efficiency, EVAP purge integrity, and EGR flow.',
      pids: ['0114', '0106', '0107'],
      criteria: 'No catalyst, O2 heater, EVAP, or EGR fault codes'
    },
    {
      id: 'ecu',
      name: 'ECU & CAN Bus',
      desc: 'Controller communications, OBD protocol link health, and emissions readiness monitors.',
      pids: ['0100', '0101'],
      criteria: 'Clean ISO/CAN responses with no U-series communication faults'
    },
    {
      id: 'efficiency',
      name: 'Driving Efficiency',
      desc: 'Estimated fuel-economy efficiency derived from fuel trims, load, intake air, and misfire state.',
      pids: ['0104', '0106', '0107', '010D'],
      criteria: 'Minimal enrichment trim and clean closed-loop combustion'
    },
    {
      id: 'mechanical',
      name: 'Mechanical & Wear',
      desc: 'User-verified physical inspection of brakes, tires, fluids, belts, battery terminals, and suspension.',
      pids: [],
      criteria: 'All 10 inspection items verified OK with no warning or critical findings'
    }
  ];

  // Comprehensive DTC knowledge base (48+ codes) with Indian workshop INR estimates
  // Tuple fields mapped to object below for readability and safe lookups
  const DTC_DB = {
    P0100: { title: 'Mass or Volume Air Flow Circuit Malfunction', sys: 5, priority: 'High', diy: 'Moderate', min: 1500, max: 12000, desc: 'MAF sensor signal missing or out of expected range.', causes: 'Dirty MAF wire, unplugged harness, damaged intake boot, faulty MAF sensor.', action: 'Check connector seating and clean MAF element with MAF-safe cleaner before replacing.' },
    P0101: { title: 'MAF Sensor Range / Performance Problem', sys: 5, priority: 'Medium', diy: 'Easy', min: 800, max: 9000, desc: 'Airflow reading does not agree with RPM and throttle opening.', causes: 'Clogged air filter, intake vacuum leak, contaminated MAF sensor.', action: 'Inspect air filter and intake duct for cracks, then clean MAF sensor.' },
    P0102: { title: 'MAF Sensor Circuit Low Input', sys: 5, priority: 'High', diy: 'Moderate', min: 1500, max: 11000, desc: 'MAF sensor voltage is lower than expected minimum.', causes: 'Open wiring, blown fuse, failed MAF sensor.', action: 'Inspect wiring harness and 5V/12V supply at MAF connector.' },
    P0106: { title: 'MAP / Barometric Pressure Range / Performance', sys: 5, priority: 'Medium', diy: 'Moderate', min: 1500, max: 8500, desc: 'Intake manifold pressure reading is implausible for load state.', causes: 'Blocked vacuum port, leaking MAP hose, failing MAP sensor.', action: 'Compare key-on engine-off MAP against local barometric pressure (~98 to 101 kPa).' },
    P0113: { title: 'Intake Air Temperature Sensor 1 Circuit High', sys: 5, priority: 'Low', diy: 'Easy', min: 700, max: 4500, desc: 'IAT reading stuck at extreme cold (-40 C), typically an open circuit.', causes: 'Unplugged IAT connector, broken wire, faulty sensor.', action: 'Check IAT plug near airbox and verify live temperature matches ambient.' },
    P0115: { title: 'Engine Coolant Temperature Circuit Malfunction', sys: 2, priority: 'High', diy: 'Moderate', min: 1000, max: 5000, desc: 'ECT sensor signal failed or erratic, impacting fueling and fan control.', causes: 'Failed ECT sensor, corroded plug, damaged harness.', action: 'Verify coolant temperature plausibility against cold-start ambient temperature.' },
    P0118: { title: 'Engine Coolant Temperature Circuit High', sys: 2, priority: 'High', diy: 'Moderate', min: 1000, max: 5000, desc: 'ECT circuit voltage high indicating open circuit or unplugged sensor.', causes: 'Open wire, loose connector, failed ECT sensor.', action: 'Inspect connector and harness; monitor radiator fan behavior closely.' },
    P0121: { title: 'Throttle Position Sensor A Range / Performance', sys: 5, priority: 'High', diy: 'Moderate', min: 1500, max: 14000, desc: 'Throttle body feedback does not track pedal command accurately.', causes: 'Carbon buildup in throttle body, worn TPS track, harness fault.', action: 'Clean electronic throttle body and relearn idle if supported.' },
    P0128: { title: 'Coolant Thermostat Below Regulating Temperature', sys: 2, priority: 'High', diy: 'Moderate', min: 1500, max: 6500, desc: 'Engine fails to reach normal operating temperature fast enough.', causes: 'Thermostat stuck open, low coolant level, drifted ECT sensor.', action: 'Check coolant level only when engine is cold and verify warm-up curve.' },
    P0130: { title: 'O2 Sensor Circuit Malfunction (Bank 1, Sensor 1)', sys: 6, priority: 'Medium', diy: 'Moderate', min: 2500, max: 9500, desc: 'Upstream oxygen sensor signal fault causing degraded fuel control.', causes: 'Failed O2 sensor, exhaust leak near sensor, damaged wiring.', action: 'Inspect upstream O2 harness and monitor live sensor switching voltage.' },
    P0133: { title: 'O2 Sensor Slow Response (Bank 1, Sensor 1)', sys: 6, priority: 'Medium', diy: 'Moderate', min: 2500, max: 9500, desc: 'Upstream oxygen sensor reacts sluggishly between rich and lean states.', causes: 'Aged/contaminated O2 sensor, minor exhaust leak, fuel trim fault.', action: 'Check for exhaust manifold leaks and graph upstream O2 response rate.' },
    P0135: { title: 'O2 Sensor Heater Circuit (Bank 1, Sensor 1)', sys: 6, priority: 'Medium', diy: 'Moderate', min: 2000, max: 9000, desc: 'Heater element inside upstream O2 sensor failed or lost power.', causes: 'Open heater element, blown fuse, wiring damage.', action: 'Test heater fuse and O2 sensor heater resistance.' },
    P0141: { title: 'O2 Sensor Heater Circuit (Bank 1, Sensor 2)', sys: 6, priority: 'Low', diy: 'Moderate', min: 2000, max: 8500, desc: 'Downstream oxygen sensor heater circuit malfunction.', causes: 'Burned-out heater element, blown fuse, damaged wire.', action: 'Test sensor heater circuit before replacing downstream sensor.' },
    P0171: { title: 'System Too Lean (Bank 1)', sys: 1, priority: 'Medium', diy: 'Moderate', min: 1000, max: 8000, desc: 'ECU is adding substantial positive fuel trim to compensate for excess air or low fuel.', causes: 'Vacuum hose leak, cracked intake boot, dirty MAF, weak fuel pump or clogged injector.', action: 'Inspect intake plumbing and smoke-test for vacuum leaks before replacing parts.' },
    P0172: { title: 'System Too Rich (Bank 1)', sys: 1, priority: 'Medium', diy: 'Moderate', min: 1200, max: 9000, desc: 'ECU is removing significant fuel trim due to excess fuel or restricted airflow.', causes: 'Leaking injector, stuck-open purge valve, high fuel pressure, clogged air filter.', action: 'Check air filter, fuel pressure, and EVAP purge valve sealing.' },
    P0174: { title: 'System Too Lean (Bank 2)', sys: 1, priority: 'Medium', diy: 'Moderate', min: 1000, max: 9000, desc: 'Bank 2 running lean with elevated positive fuel trims.', causes: 'Intake manifold gasket leak, vacuum leak, dirty MAF, low fuel delivery.', action: 'Compare Bank 1 vs Bank 2 trims to isolate shared vs bank-specific leak.' },
    P0175: { title: 'System Too Rich (Bank 2)', sys: 1, priority: 'Medium', diy: 'Moderate', min: 1200, max: 9500, desc: 'Bank 2 fuel trims heavily negative indicating over-fueling.', causes: 'Leaking injector, O2 bias, high fuel rail pressure.', action: 'Inspect fuel trims at idle vs 2500 RPM and test injector leakdown.' },
    P0191: { title: 'Fuel Rail Pressure Sensor Range / Performance', sys: 1, priority: 'High', diy: 'Workshop', min: 2500, max: 14000, desc: 'Measured rail pressure diverges from commanded target.', causes: 'Clogged fuel filter, failing rail sensor, weak high/low pressure fuel pump.', action: 'Verify fuel filter age and pressure test fuel delivery system.' },
    P0200: { title: 'Injector Circuit Malfunction', sys: 1, priority: 'High', diy: 'Workshop', min: 1800, max: 12000, desc: 'Electrical fault detected on one or more fuel injector circuits.', causes: 'Open/shorted injector coil, rodent-chewed wiring, loose plug.', action: 'Check injector resistance and inspect engine bay harness for damage.' },
    P0217: { title: 'Engine Overtemperature Condition', sys: 2, priority: 'Critical', diy: 'Workshop', min: 2500, max: 25000, desc: 'Coolant temperature exceeded safe operating ceiling.', causes: 'Low coolant, stuck-closed thermostat, radiator fan failure, water pump issue, head gasket leak.', action: 'Stop driving safely immediately. Let engine cool before any inspection.' },
    P0234: { title: 'Turbocharger Overboost Condition', sys: 5, priority: 'High', diy: 'Workshop', min: 2500, max: 22000, desc: 'Boost pressure exceeded safe target limit.', causes: 'Stuck wastegate actuator, faulty boost control solenoid, split vacuum line.', action: 'Avoid hard acceleration and inspect wastegate/boost solenoid hoses.' },
    P0299: { title: 'Turbocharger / Supercharger Underboost', sys: 5, priority: 'High', diy: 'Workshop', min: 1800, max: 28000, desc: 'Measured boost pressure is lower than ECU target.', causes: 'Intercooler pipe leak, stuck wastegate, boost valve fault, worn turbo.', action: 'Pressure-test charge pipes and inspect intercooler hoses for oil residue or splits.' },
    P0300: { title: 'Random / Multiple Cylinder Misfire Detected', sys: 4, priority: 'High', diy: 'Moderate', min: 2000, max: 15000, desc: 'Multiple cylinders missing combustion events, risking catalyst damage.', causes: 'Worn spark plugs, failing coils, vacuum leak, clogged injectors, low compression.', action: 'Avoid heavy load or high speed. If Check Engine Light flashes, pull over safely.' },
    P0301: { title: 'Cylinder 1 Misfire Detected', sys: 4, priority: 'High', diy: 'Easy', min: 1200, max: 8500, desc: 'Repeated misfires isolated to cylinder 1.', causes: 'Spark plug, ignition coil, fuel injector, or compression issue on cylinder 1.', action: 'Inspect cylinder 1 spark plug and try coil-swap diagnostic with another cylinder.' },
    P0302: { title: 'Cylinder 2 Misfire Detected', sys: 4, priority: 'High', diy: 'Easy', min: 1200, max: 8500, desc: 'Repeated misfires isolated to cylinder 2.', causes: 'Spark plug, ignition coil, fuel injector, or compression issue on cylinder 2.', action: 'Inspect cylinder 2 spark plug and swap coil pack to confirm fault follows coil.' },
    P0303: { title: 'Cylinder 3 Misfire Detected', sys: 4, priority: 'High', diy: 'Easy', min: 1200, max: 8500, desc: 'Repeated misfires isolated to cylinder 3.', causes: 'Spark plug, ignition coil, fuel injector, or compression issue on cylinder 3.', action: 'Inspect cylinder 3 plug/coil and check injector connector.' },
    P0304: { title: 'Cylinder 4 Misfire Detected', sys: 4, priority: 'High', diy: 'Easy', min: 1200, max: 8500, desc: 'Repeated misfires isolated to cylinder 4.', causes: 'Spark plug, ignition coil, fuel injector, or compression issue on cylinder 4.', action: 'Inspect cylinder 4 plug/coil and verify fuel injector pulse.' },
    P0325: { title: 'Knock Sensor 1 Circuit Malfunction', sys: 4, priority: 'Medium', diy: 'Moderate', min: 1500, max: 6500, desc: 'ECU cannot verify engine knock/detonation signal accurately.', causes: 'Failed knock sensor, loose mounting bolt, damaged harness.', action: 'Use recommended fuel octane and inspect knock sensor connector.' },
    P0335: { title: 'Crankshaft Position Sensor A Circuit', sys: 4, priority: 'Critical', diy: 'Workshop', min: 1800, max: 8500, desc: 'Crank speed/position reference lost; engine may stall or fail to restart.', causes: 'Failed CKP sensor, damaged reluctor ring, oil-fouled connector.', action: 'Diagnose promptly to avoid sudden stalling in traffic.' },
    P0340: { title: 'Camshaft Position Sensor Circuit', sys: 4, priority: 'High', diy: 'Moderate', min: 1800, max: 9000, desc: 'Cam phase signal missing or irregular affecting timing and starting.', causes: 'Failed CMP sensor, wiring fault, stretched timing belt/chain.', action: 'Check connector and oil level; verify timing correlation if accompanied by noise.' },
    P0401: { title: 'EGR Flow Insufficient Detected', sys: 6, priority: 'Medium', diy: 'Moderate', min: 2000, max: 12000, desc: 'Exhaust gas recirculation flow below expected level.', causes: 'Carbon-clogged EGR valve/passages, stuck actuator, blocked DPFE hose.', action: 'Clean EGR valve and passages before committing to full assembly replacement.' },
    P0404: { title: 'EGR Control Circuit Range / Performance', sys: 6, priority: 'Medium', diy: 'Moderate', min: 2500, max: 14000, desc: 'EGR valve position does not match ECU command.', causes: 'Sticky carbonized pintle valve, damaged EGR motor/sensor.', action: 'Inspect EGR valve actuation with scan tool or clean carbon buildup.' },
    P0420: { title: 'Catalyst System Efficiency Below Threshold (Bank 1)', sys: 6, priority: 'Medium', diy: 'Workshop', min: 4000, max: 45000, desc: 'Downstream O2 sensor indicates reduced catalytic converter storage efficiency.', causes: 'Exhaust leak, degraded catalyst, biased O2 sensor, history of misfires.', action: 'Rule out exhaust leaks and misfires first; compare upstream vs downstream O2 waveforms.' },
    P0430: { title: 'Catalyst System Efficiency Below Threshold (Bank 2)', sys: 6, priority: 'Medium', diy: 'Workshop', min: 4000, max: 48000, desc: 'Bank 2 catalytic converter efficiency below threshold.', causes: 'Degraded Bank 2 catalyst, exhaust leak, faulty O2 sensor.', action: 'Inspect exhaust sealing and verify upstream/downstream O2 sensor accuracy.' },
    P0440: { title: 'EVAP Emission Control System Malfunction', sys: 6, priority: 'Low', diy: 'Easy', min: 400, max: 6500, desc: 'General evaporative emission vapour leak or pressure fault.', causes: 'Loose fuel cap, cracked EVAP hose, faulty purge/vent valve.', action: 'Tighten/inspect fuel cap seal first before deeper EVAP smoke testing.' },
    P0442: { title: 'EVAP Small Leak Detected', sys: 6, priority: 'Low', diy: 'Easy', min: 500, max: 7500, desc: 'Minor vapour leak (~0.04 in) detected in fuel tank vapour system.', causes: 'Worn fuel cap O-ring, hairline hose crack, sticky purge valve.', action: 'Inspect fuel cap gasket and visible purge hoses in engine bay.' },
    P0455: { title: 'EVAP Large Leak Detected', sys: 6, priority: 'Medium', diy: 'Easy', min: 500, max: 8500, desc: 'Large vapour leak detected in EVAP system.', causes: 'Missing/loose fuel cap, disconnected purge line, stuck-open vent solenoid.', action: 'Verify fuel cap clicks closed and check hose behind intake manifold.' },
    P0456: { title: 'EVAP Very Small Leak Detected', sys: 6, priority: 'Low', diy: 'Easy', min: 500, max: 6500, desc: 'Pinpoint vapour leak detected during fuel-tank pressure test.', causes: 'Dry fuel cap gasket, minor fitting weep.', action: 'Inspect fuel cap rubber ring and clear dirt from filler neck rim.' },
    P0500: { title: 'Vehicle Speed Sensor Malfunction', sys: 7, priority: 'High', diy: 'Workshop', min: 1500, max: 9000, desc: 'Speed signal unavailable to ECU, affecting ABS/shift quality/speedometer.', causes: 'Failed VSS/wheel speed sensor, wiring break, tone ring debris.', action: 'Verify if speedometer/ABS light also illuminate and scan ABS module.' },
    P0505: { title: 'Idle Air Control System Malfunction', sys: 0, priority: 'Medium', diy: 'Easy', min: 1000, max: 7500, desc: 'Engine unable to maintain steady target idle speed.', causes: 'Dirty throttle body/IAC valve, vacuum leak.', action: 'Clean throttle body and inspect intake hoses for cracks.' },
    P0507: { title: 'Idle Control System RPM Higher Than Expected', sys: 0, priority: 'Medium', diy: 'Easy', min: 800, max: 6500, desc: 'Idle RPM consistently exceeds calibrated target.', causes: 'Unmetered air leak, sticky throttle plate, needs idle relearn.', action: 'Check for vacuum leaks and clean throttle butterfly.' },
    P0562: { title: 'System Voltage Low', sys: 3, priority: 'High', diy: 'Easy', min: 2000, max: 12000, desc: 'Supply voltage dropped below minimum threshold needed for stable electronics.', causes: 'Aging battery, weak alternator output, slipping serpentine belt, loose terminals.', action: 'Load-test battery and measure alternator output at 2000 RPM with lights/AC on.' },
    P0563: { title: 'System Voltage High', sys: 3, priority: 'High', diy: 'Workshop', min: 2500, max: 14000, desc: 'Charging voltage exceeded safe limit (>15.2 V), risking ECU/battery damage.', causes: 'Failed alternator voltage regulator, poor ground reference.', action: 'Limit driving and have charging regulator checked immediately.' },
    P0606: { title: 'ECM / PCM Processor Fault', sys: 7, priority: 'Critical', diy: 'Workshop', min: 3500, max: 45000, desc: 'Internal self-check fault reported by engine control module.', causes: 'Unstable battery voltage, failed ECU ground, internal module failure.', action: 'Verify battery/alternator and grounds first before condemning ECU.' },
    P0700: { title: 'Transmission Control System Malfunction', sys: 0, priority: 'High', diy: 'Workshop', min: 3000, max: 40000, desc: 'Generic alert that transmission controller stored a specific fault code.', causes: 'Shift solenoid, fluid condition, turbine/output speed sensor, TCM fault.', action: 'Read dedicated TCM codes and check transmission fluid level/color.' },
    P0715: { title: 'Input / Turbine Speed Sensor Circuit', sys: 0, priority: 'High', diy: 'Workshop', min: 2500, max: 16000, desc: 'Transmission input shaft speed signal missing or erratic.', causes: 'Failed speed sensor, wiring damage, contaminated ATF.', action: 'Avoid aggressive driving; inspect connector and read TCM live data.' },
    P0741: { title: 'Torque Converter Clutch Stuck Off', sys: 0, priority: 'Medium', diy: 'Workshop', min: 4500, max: 45000, desc: 'Torque converter lockup clutch failing to engage efficiently on highway.', causes: 'Low/degraded ATF, TCC solenoid fault, worn valve body or converter.', action: 'Check ATF condition and fluid pressure before major rebuild.' },
    C0035: { title: 'Left Front Wheel Speed Sensor Circuit', sys: 9, priority: 'High', diy: 'Moderate', min: 1500, max: 7500, desc: 'ABS/ESC wheel speed signal missing or noisy from front-left hub.', causes: 'Damaged sensor wire, iron filings on magnetic ring, failed sensor.', action: 'Inspect sensor lead behind wheel arch; note ABS/TCS may be disabled.' },
    B0001: { title: 'Driver Frontal Stage 1 Deployment Control', sys: 9, priority: 'Critical', diy: 'Workshop', min: 2500, max: 22000, desc: 'SRS airbag circuit fault detected on driver frontal stage.', causes: 'Clockspring ribbon fault, under-seat plug, airbag module fault.', action: 'Do not probe SRS circuits with a multimeter; service at certified workshop.' },
    U0100: { title: 'Lost Communication With ECM / PCM', sys: 7, priority: 'Critical', diy: 'Workshop', min: 1500, max: 18000, desc: 'CAN bus modules stopped receiving heartbeat frames from engine ECU.', causes: 'Low battery voltage, blown main relay/fuse, corroded CAN splice, loose harness.', action: 'Check battery voltage and engine-bay fuses first; inspect CAN termination.' },
    U0121: { title: 'Lost Communication With ABS Control Module', sys: 7, priority: 'High', diy: 'Workshop', min: 1500, max: 15000, desc: 'No CAN bus response from ABS/stability control module.', causes: 'ABS fuse, corroded plug, low voltage, failed module.', action: 'Check ABS fuses and main grounds before module replacement.' }
  };

  function getDTCInfo(code) {
    const clean = String(code || '').toUpperCase().trim();
    if (DTC_DB[clean]) return Object.assign({ code: clean, known: true }, DTC_DB[clean]);
    const prefix = clean[0];
    const sys = prefix === 'C' ? 9 : prefix === 'B' ? 9 : prefix === 'U' ? 7 : 0;
    const cat = prefix === 'C' ? 'Chassis' : prefix === 'B' ? 'Body' : prefix === 'U' ? 'Network / CAN' : 'Powertrain';
    return {
      code: clean,
      known: false,
      title: 'Unlisted ' + cat + ' Fault Code',
      sys,
      priority: 'Medium',
      diy: 'Workshop',
      min: 1000,
      max: 15000,
      desc: 'Manufacturer-specific or unlisted generic OBD-II code detected by ECU.',
      causes: 'Refer to vehicle OEM service manual for exact sub-system definition.',
      action: 'Record freeze-frame data and verify with a brand-capable diagnostic scanner.'
    };
  }

  // 16 standard Mode 01 PIDs with decoders and evaluators
  const PID_SPECS = [
    { pid: '010C', key: 'rpm', name: 'Engine RPM', unit: 'rpm', ref: '600 to 1000 idle', bytes: 2, decode: (b) => Math.round(((b[0] * 256) + b[1]) / 4), eval: (v) => v > 1300 ? ['WARN', 'warn', 'High idle or throttle open'] : v < 500 ? ['CHECK', 'bad', 'Below typical idle speed'] : ['OK', 'good', 'Within idle reference'] },
    { pid: '010D', key: 'speed', name: 'Vehicle Speed', unit: 'km/h', ref: '0 stationary', bytes: 1, decode: (b) => b[0], eval: (v) => ['OK', 'good', v === 0 ? 'Stationary' : 'Moving (' + v + ' km/h)'] },
    { pid: '0105', key: 'coolant', name: 'Coolant Temp', unit: 'C', ref: '82 to 105 C warm', bytes: 1, decode: (b) => b[0] - 40, eval: (v) => v >= 108 ? ['CHECK', 'bad', 'Overheating risk'] : v >= 103 ? ['WARN', 'warn', 'Running hot'] : v < 65 ? ['WARN', 'warn', 'Cold or thermostat open'] : ['OK', 'good', 'Optimal warm range'] },
    { pid: '0104', key: 'load', name: 'Calculated Load', unit: '%', ref: '10 to 45% idle', bytes: 1, decode: (b) => Math.round((b[0] * 100) / 255), eval: (v) => v > 85 ? ['CHECK', 'bad', 'Heavy load'] : v > 55 ? ['WARN', 'warn', 'Elevated load'] : ['OK', 'good', 'Normal engine load'] },
    { pid: '0106', key: 'stft', name: 'STFT Bank 1', unit: '%', ref: '-10 to +10%', bytes: 1, decode: (b) => Number((((b[0] - 128) * 100) / 128).toFixed(1)), eval: (v) => Math.abs(v) > 12 ? ['CHECK', 'bad', 'Out of fuel trim range'] : Math.abs(v) > 7 ? ['WARN', 'warn', 'Drifting mixture'] : ['OK', 'good', 'Balanced trim'] },
    { pid: '0107', key: 'ltft', name: 'LTFT Bank 1', unit: '%', ref: '-10 to +10%', bytes: 1, decode: (b) => Number((((b[0] - 128) * 100) / 128).toFixed(1)), eval: (v) => Math.abs(v) > 10 ? ['CHECK', 'bad', 'Persistent mixture error'] : Math.abs(v) > 6 ? ['WARN', 'warn', 'Adaptation drift'] : ['OK', 'good', 'Balanced adaptation'] },
    { pid: '010B', key: 'map', name: 'Intake MAP', unit: 'kPa', ref: '22 to 55 kPa idle', bytes: 1, decode: (b) => b[0], eval: (v) => v > 70 ? ['WARN', 'warn', 'High manifold pressure'] : v < 18 ? ['WARN', 'warn', 'Abnormally low vacuum'] : ['OK', 'good', 'Healthy vacuum'] },
    { pid: '0110', key: 'maf', name: 'Mass Airflow (MAF)', unit: 'g/s', ref: '2.0 to 7.0 g/s idle', bytes: 2, decode: (b) => Number((((b[0] * 256) + b[1]) / 100).toFixed(2)), eval: (v) => v < 0.8 ? ['WARN', 'warn', 'Very low airflow reading'] : ['OK', 'good', 'Plausible idle airflow'] },
    { pid: '0111', key: 'throttle', name: 'Throttle Position', unit: '%', ref: '8 to 20% idle', bytes: 1, decode: (b) => Number(((b[0] * 100) / 255).toFixed(1)), eval: (v) => v > 30 ? ['WARN', 'warn', 'Open throttle'] : ['OK', 'good', 'Idle band'] },
    { pid: '0142', key: 'voltage', name: 'Control Module Voltage', unit: 'V', ref: '13.5 to 14.8 V running', bytes: 2, decode: (b) => Number((((b[0] * 256) + b[1]) / 1000).toFixed(2)), eval: (v) => v < 12.2 || v > 15.2 ? ['CHECK', 'bad', 'Battery/alternator alert'] : v < 13.2 ? ['WARN', 'warn', 'Low charging voltage'] : ['OK', 'good', 'Healthy charging'] },
    { pid: '010E', key: 'timing', name: 'Timing Advance', unit: 'deg', ref: '0 to +20 deg idle', bytes: 1, decode: (b) => Number(((b[0] / 2) - 64).toFixed(1)), eval: (v) => v < -8 || v > 42 ? ['WARN', 'warn', 'Unusual spark advance'] : ['OK', 'good', 'Normal timing'] },
    { pid: '010F', key: 'iat', name: 'Intake Air Temp', unit: 'C', ref: 'Ambient + 5 to 25 C', bytes: 1, decode: (b) => b[0] - 40, eval: (v) => v > 65 ? ['WARN', 'warn', 'Heat-soaked intake'] : ['OK', 'good', 'Normal intake temp'] },
    { pid: '0114', key: 'o2b1s1', name: 'O2 Bank 1 Sensor 1', unit: 'V', ref: '0.1 to 0.9 V oscillating', bytes: 2, decode: (b) => Number((b[0] / 200).toFixed(3)), eval: (v) => v > 1.1 || v < 0.02 ? ['WARN', 'warn', 'Outside narrowband range'] : ['OK', 'good', 'Active signal'] },
    { pid: '012F', key: 'fuelLevel', name: 'Fuel Tank Level', unit: '%', ref: '15 to 100%', bytes: 1, decode: (b) => Math.round((b[0] * 100) / 255), eval: (v) => v < 12 ? ['WARN', 'warn', 'Low fuel reserve'] : ['OK', 'good', 'Adequate reserve'] },
    { pid: '0146', key: 'ambient', name: 'Ambient Air Temp', unit: 'C', ref: 'Local outside temp', bytes: 1, decode: (b) => b[0] - 40, eval: (v) => ['OK', 'good', 'Reported by sensor'] },
    { pid: '015C', key: 'oilTemp', name: 'Engine Oil Temp', unit: 'C', ref: '85 to 115 C warm', bytes: 1, decode: (b) => b[0] - 40, eval: (v) => v > 125 ? ['CHECK', 'bad', 'High oil temperature'] : v > 115 ? ['WARN', 'warn', 'Elevated oil temp'] : ['OK', 'good', 'Normal oil temp'] }
  ];

  const PID_MAP = {};
  PID_SPECS.forEach((p) => { PID_MAP[p.pid] = p; });

  const CHECKLIST_ITEMS = [
    'Tires and tread depth',
    'Brake pads and rotors',
    'Engine oil level and condition',
    'Coolant level (check engine cold)',
    'Battery terminals and hold-down',
    'Engine air filter',
    'Wiper blades and washer fluid',
    'Suspension and steering play',
    'Drive / serpentine belt condition',
    'Brake fluid level and color'
  ];

  const PRESETS = {
    healthy: {
      label: 'Healthy Optimal Car',
      metrics: { rpm: 810, speed: 0, coolant: 90, load: 22, stft: 1.6, ltft: 0.8, map: 33, maf: 3.1, throttle: 11.8, voltage: 14.1, timing: 12.5, iat: 34, o2b1s1: 0.48, fuelLevel: 64, ambient: 29, oilTemp: 93 },
      dtcs: [],
      pendingDtcs: [],
      readiness: { mil: false, dtcCount: 0, monitors: { Misfire: 'Ready', 'Fuel System': 'Ready', Components: 'Ready', Catalyst: 'Ready', 'O2 Sensor': 'Ready', EVAP: 'Ready' } }
    },
    fuel: {
      label: 'Fuel & Vacuum Leak Fault',
      metrics: { rpm: 910, speed: 0, coolant: 93, load: 29, stft: 14.8, ltft: 12.5, map: 46, maf: 2.5, throttle: 14.5, voltage: 13.9, timing: 10.0, iat: 38, o2b1s1: 0.14, fuelLevel: 52, ambient: 30, oilTemp: 96 },
      dtcs: ['P0171'],
      pendingDtcs: ['P0101'],
      readiness: { mil: true, dtcCount: 1, monitors: { Misfire: 'Ready', 'Fuel System': 'Incomplete', Components: 'Ready', Catalyst: 'Ready', 'O2 Sensor': 'Ready', EVAP: 'Ready' } }
    },
    heat: {
      label: 'Overheating & Alternator Drop',
      metrics: { rpm: 960, speed: 0, coolant: 111, load: 38, stft: 3.9, ltft: 2.3, map: 40, maf: 3.2, throttle: 16.5, voltage: 11.8, timing: 8.5, iat: 52, o2b1s1: 0.51, fuelLevel: 41, ambient: 34, oilTemp: 121 },
      dtcs: ['P0128', 'P0562'],
      pendingDtcs: ['P0217'],
      readiness: { mil: true, dtcCount: 2, monitors: { Misfire: 'Ready', 'Fuel System': 'Ready', Components: 'Ready', Catalyst: 'Ready', 'O2 Sensor': 'Incomplete', EVAP: 'Ready' } }
    },
    misfire: {
      label: 'Misfire & Catalyst Warning',
      metrics: { rpm: 1090, speed: 0, coolant: 96, load: 42, stft: 9.4, ltft: 6.3, map: 44, maf: 3.4, throttle: 18.4, voltage: 13.6, timing: 4.5, iat: 42, o2b1s1: 0.78, fuelLevel: 38, ambient: 31, oilTemp: 101 },
      dtcs: ['P0300', 'P0420'],
      pendingDtcs: ['P0302'],
      readiness: { mil: true, dtcCount: 2, monitors: { Misfire: 'Incomplete', 'Fuel System': 'Ready', Components: 'Ready', Catalyst: 'Incomplete', 'O2 Sensor': 'Ready', EVAP: 'Ready' } }
    }
  };

  function statusLabel(score) {
    if (score === null || Number.isNaN(score)) return 'N/A';
    if (score >= 88) return 'Optimal';
    if (score >= 70) return 'Watch';
    if (score >= 50) return 'Warning';
    return 'Critical';
  }

  function statusClass(score) {
    if (score === null || Number.isNaN(score)) return 'muted';
    if (score >= 88) return 'positive';
    if (score >= 65) return 'warning';
    return 'critical';
  }

  function scoreColor(score) {
    if (score === null || Number.isNaN(score)) return 'var(--muted)';
    if (score >= 88) return 'var(--green)';
    if (score >= 65) return 'var(--amber)';
    return 'var(--red)';
  }

  function clamp(n, lo, hi) {
    return Math.max(lo, Math.min(hi, n));
  }

  function priorityPenalty(priority) {
    if (priority === 'Critical') return 12;
    if (priority === 'High') return 8;
    if (priority === 'Medium') return 4;
    return 2;
  }

  // Real metric-driven + unresolved-DTC + 3-state checklist scoring engine
  // Unsupported systems on a real car return null instead of assuming 100% healthy
  function computeHealth(metrics, dtcs, checks, resolvedCodes, supportedPids) {
    const resolvedSet = new Set(resolvedCodes || []);
    const activeDtcs = (dtcs || []).filter((c) => !resolvedSet.has(c));
    const hasFilter = Array.isArray(supportedPids) && supportedPids.length > 0;
    const isSup = (pid) => !hasFilter || supportedPids.includes(pid);

    const sysScores = SYSTEMS.map((sys, idx) => {
      let score = 100;
      let reported = false;
      const reasons = [];

      const sysDtcs = activeDtcs.filter((c) => getDTCInfo(c).sys === idx);
      if (sysDtcs.length > 0) {
        reported = true;
        sysDtcs.forEach((c) => {
          const info = getDTCInfo(c);
          const pen = info.priority === 'Critical' ? 42 : info.priority === 'High' ? 30 : info.priority === 'Medium' ? 20 : 10;
          score -= pen;
          reasons.push(c + ' (-' + pen + ')');
        });
      }

      if (idx === 0) { // Engine Core & Load
        if (metrics.rpm != null && isSup('010C')) {
          reported = true;
          if (metrics.rpm > 1300) { score -= 18; reasons.push('High idle RPM (-18)'); }
          else if (metrics.rpm > 1020) { score -= 10; reasons.push('Elevated idle RPM (-10)'); }
          else if (metrics.rpm < 520 && metrics.rpm > 0) { score -= 22; reasons.push('Very low idle RPM (-22)'); }
        }
        if (metrics.load != null && isSup('0104')) {
          reported = true;
          if (metrics.load > 85) { score -= 22; reasons.push('High load (-22)'); }
          else if (metrics.load > 40) { score -= 8; reasons.push('Elevated idle load (-8)'); }
        }
      } else if (idx === 1) { // Fuel & Air Delivery
        if (metrics.stft != null && isSup('0106')) {
          reported = true;
          const a = Math.abs(metrics.stft);
          if (a > 12) { score -= 28; reasons.push('STFT ' + metrics.stft + '% (-28)'); }
          else if (a > 7) { score -= 12; reasons.push('STFT drift (-12)'); }
        }
        if (metrics.ltft != null && isSup('0107')) {
          reported = true;
          const a = Math.abs(metrics.ltft);
          if (a > 10) { score -= 28; reasons.push('LTFT ' + metrics.ltft + '% (-28)'); }
          else if (a > 5) { score -= 10; reasons.push('LTFT drift (-10)'); }
        }
      } else if (idx === 2) { // Cooling & Thermal
        if (metrics.coolant != null && isSup('0105')) {
          reported = true;
          if (metrics.coolant >= 108) { score -= 48; reasons.push('Coolant ' + metrics.coolant + ' C (-48)'); }
          else if (metrics.coolant >= 103) { score -= 22; reasons.push('Warm coolant (-22)'); }
          else if (metrics.coolant < 70) { score -= 18; reasons.push('Low coolant temp (-18)'); }
        }
        if (metrics.oilTemp != null && isSup('015C')) {
          reported = true;
          if (metrics.oilTemp > 122) { score -= 18; reasons.push('Oil temp ' + metrics.oilTemp + ' C (-18)'); }
          else if (metrics.oilTemp > 115) { score -= 8; reasons.push('Warm oil (-8)'); }
        }
      } else if (idx === 3) { // Electrical & Charging
        if (metrics.voltage != null && isSup('0142')) {
          reported = true;
          if (metrics.voltage < 12.0 || metrics.voltage > 15.2) { score -= 42; reasons.push('Voltage ' + metrics.voltage + ' V (-42)'); }
          else if (metrics.voltage < 13.0) { score -= 24; reasons.push('Low charging voltage (-24)'); }
          else if (metrics.voltage < 13.5) { score -= 10; reasons.push('Borderline voltage (-10)'); }
        }
      } else if (idx === 4) { // Ignition & Combustion
        if (metrics.timing != null && isSup('010E')) {
          reported = true;
          if (metrics.timing < -5 || metrics.timing > 38) { score -= 18; reasons.push('Timing outside normal (-18)'); }
          else if (metrics.timing < 6 && metrics.rpm > 950) { score -= 10; reasons.push('Retarded idle timing (-10)'); }
        }
        if (metrics.rpm != null && isSup('010C') && metrics.rpm > 1050) {
          reported = true;
          score -= 10;
          reasons.push('Rough/elevated idle (-10)');
        }
      } else if (idx === 5) { // Intake & Airflow
        if (metrics.map != null && isSup('010B')) {
          reported = true;
          if (metrics.map > 65) { score -= 18; reasons.push('High MAP (-18)'); }
          else if (metrics.map > 43) { score -= 8; reasons.push('Slightly high idle MAP (-8)'); }
        }
        if (metrics.iat != null && isSup('010F')) {
          reported = true;
          if (metrics.iat > 60) { score -= 12; reasons.push('Hot intake air (-12)'); }
          else if (metrics.iat > 48) { score -= 5; reasons.push('Warm intake air (-5)'); }
        }
        if (metrics.throttle != null && isSup('0111')) {
          reported = true;
          if (metrics.throttle > 25) { score -= 10; reasons.push('High idle throttle (-10)'); }
        }
      } else if (idx === 6) { // Exhaust & Emissions
        if (metrics.o2b1s1 != null && isSup('0114')) {
          reported = true;
          if (metrics.o2b1s1 < 0.08 || metrics.o2b1s1 > 0.92) { score -= 16; reasons.push('O2 near rail (-16)'); }
        }
        if (metrics.stft != null && Math.abs(metrics.stft) > 10) {
          reported = true;
          score -= 10;
          reasons.push('Exhaust mixture stress (-10)');
        }
      } else if (idx === 7) { // ECU & CAN Bus
        reported = true;
        if (!hasFilter) reasons.push('Simulated bus link');
      } else if (idx === 8) { // Driving Efficiency
        if (metrics.stft != null && metrics.ltft != null) {
          reported = true;
          const trimSum = Math.abs(metrics.stft) + Math.abs(metrics.ltft);
          if (trimSum > 20) { score -= 30; reasons.push('Heavy enrichment trim (-30)'); }
          else if (trimSum > 10) { score -= 15; reasons.push('Moderate trim loss (-15)'); }
        }
        if (metrics.load != null && metrics.load > 36) {
          reported = true;
          score -= 12;
          reasons.push('Elevated base load (-12)');
        }
      } else if (idx === 9) { // Mechanical & Wear (fixed 3-state logic!)
        reported = true;
        const cMap = checks || {};
        let passed = 0, warned = 0, failed = 0;
        CHECKLIST_ITEMS.forEach((item) => {
          const st = cMap[item];
          if (st === 'pass') passed++;
          else if (st === 'warn') { warned++; score -= 7; }
          else if (st === 'fail') { failed++; score -= 18; }
        });
        if (failed > 0) reasons.push(failed + ' critical item(s) (-' + (failed * 18) + ')');
        if (warned > 0) reasons.push(warned + ' watch item(s) (-' + (warned * 7) + ')');
        if (passed > 0) reasons.push(passed + '/10 verified OK');
        if (passed === 0 && warned === 0 && failed === 0) {
          score = 92;
          reasons.push('No manual inspection logged yet');
        }
      }

      const finalScore = reported ? clamp(Math.round(score), 0, 100) : null;
      return {
        id: sys.id,
        name: sys.name,
        score: finalScore,
        reported,
        status: statusLabel(finalScore),
        cls: statusClass(finalScore),
        reasons,
        dtcCount: sysDtcs.length
      };
    });

    const valid = sysScores.filter((s) => s.score !== null);
    const baseAvg = valid.length ? valid.reduce((sum, s) => sum + s.score, 0) / valid.length : 0;
    const dtcPenalty = activeDtcs.reduce((sum, c) => sum + priorityPenalty(getDTCInfo(c).priority), 0);
    const overall = clamp(Math.round(baseAvg - dtcPenalty), 0, 100);

    return { overall, systems: sysScores, activeDtcs, allDtcs: dtcs || [] };
  }

  function buildRepairQueue(metrics, dtcs, pendingDtcs, resolvedCodes, checks) {
    const resolvedSet = new Set(resolvedCodes || []);
    const items = [];
    const seen = new Set();

    (dtcs || []).forEach((code) => {
      const info = getDTCInfo(code);
      seen.add(code);
      items.push({
        id: code,
        code,
        title: info.title,
        subsystem: SYSTEMS[info.sys] ? SYSTEMS[info.sys].name : 'Powertrain',
        priority: info.priority,
        diy: info.diy,
        min: info.min,
        max: info.max,
        desc: info.desc,
        causes: info.causes,
        action: info.action,
        source: 'Stored DTC',
        resolved: resolvedSet.has(code)
      });
    });

    (pendingDtcs || []).forEach((code) => {
      if (seen.has(code)) return;
      const info = getDTCInfo(code);
      items.push({
        id: 'PEND-' + code,
        code: code + ' (Pending)',
        title: info.title,
        subsystem: SYSTEMS[info.sys] ? SYSTEMS[info.sys].name : 'Powertrain',
        priority: info.priority === 'Critical' ? 'High' : 'Low',
        diy: info.diy,
        min: Math.round(info.min * 0.6),
        max: info.max,
        desc: 'Pending trouble code (not yet MIL-confirmed). ' + info.desc,
        causes: info.causes,
        action: info.action,
        source: 'Pending DTC',
        resolved: resolvedSet.has('PEND-' + code)
      });
    });

    // Live metric threshold alerts (if not already covered)
    if (metrics.coolant != null && metrics.coolant >= 105) {
      items.push({
        id: 'METRIC-TEMP',
        code: 'TEMP-HIGH',
        title: 'Coolant Temperature Elevated (' + metrics.coolant + ' C)',
        subsystem: 'Cooling & Thermal',
        priority: metrics.coolant >= 109 ? 'Critical' : 'High',
        diy: 'Workshop',
        min: 1000,
        max: 12000,
        desc: 'Live coolant reading exceeds normal warm regulation ceiling (82 to 105 C).',
        causes: 'Cooling fan relay, thermostat, low coolant, radiator blockage.',
        action: 'Stop safely if temperature keeps rising. Never open a hot pressurized coolant cap.',
        source: 'Metric Threshold',
        resolved: resolvedSet.has('METRIC-TEMP')
      });
    }
    if (metrics.voltage != null && metrics.voltage < 12.4) {
      items.push({
        id: 'METRIC-VOLT',
        code: 'VOLT-LOW',
        title: 'Charging Voltage Low (' + metrics.voltage + ' V)',
        subsystem: 'Electrical & Charging',
        priority: metrics.voltage < 12.0 ? 'Critical' : 'High',
        diy: 'Easy',
        min: 2000,
        max: 12000,
        desc: 'Module voltage is below running charging target (13.5 to 14.8 V).',
        causes: 'Weak battery, alternator failure, slipping belt, corroded terminals.',
        action: 'Load-test battery and check alternator output at 2000 RPM.',
        source: 'Metric Threshold',
        resolved: resolvedSet.has('METRIC-VOLT')
      });
    }
    if ((metrics.stft != null && Math.abs(metrics.stft) > 10) || (metrics.ltft != null && Math.abs(metrics.ltft) > 10)) {
      items.push({
        id: 'METRIC-TRIM',
        code: 'TRIM-HIGH',
        title: 'Fuel Trims Outside Reference (STFT ' + metrics.stft + '%, LTFT ' + metrics.ltft + '%)',
        subsystem: 'Fuel & Air Delivery',
        priority: 'Medium',
        diy: 'Moderate',
        min: 1000,
        max: 8000,
        desc: 'Closed-loop fuel adaptation exceeds +/-10% normal range.',
        causes: 'Intake vacuum leak, contaminated MAF sensor, fuel pressure drift.',
        action: 'Check intake boots and MAF sensor before replacing injectors.',
        source: 'Metric Threshold',
        resolved: resolvedSet.has('METRIC-TRIM')
      });
    }

    // Add flagged manual checks
    Object.entries(checks || {}).forEach(([label, st]) => {
      if (st === 'warn' || st === 'fail') {
        const cid = 'CHK-' + label.slice(0, 12).toUpperCase().replace(/[^A-Z0-9]/g, '');
        items.push({
          id: cid,
          code: 'MANUAL',
          title: label + (st === 'fail' ? ' (Critical)' : ' (Needs Attention)'),
          subsystem: 'Mechanical & Wear',
          priority: st === 'fail' ? 'Critical' : 'Medium',
          diy: 'Moderate',
          min: 500,
          max: st === 'fail' ? 12000 : 4500,
          desc: 'Logged during manual visual inspection.',
          causes: 'Normal wear, age, or fluid degradation.',
          action: 'Schedule inspection or replacement as part of next service.',
          source: 'Manual Check',
          resolved: resolvedSet.has(cid)
        });
      }
    });

    const rank = { Critical: 0, High: 1, Medium: 2, Low: 3 };
    items.sort((a, b) => {
      if (a.resolved !== b.resolved) return a.resolved ? 1 : -1;
      return (rank[a.priority] ?? 9) - (rank[b.priority] ?? 9);
    });

    const active = items.filter((i) => !i.resolved);
    const totalMin = active.reduce((s, i) => s + (i.min || 0), 0);
    const totalMax = active.reduce((s, i) => s + (i.max || 0), 0);

    return { items, activeCount: active.length, totalMin, totalMax };
  }

  function formatINR(num) {
    return '₹' + Math.round(num || 0).toLocaleString('en-IN');
  }

  // ---- Hex / Protocol Decoders ----

  function cleanHex(raw) {
    return String(raw || '')
      .toUpperCase()
      .replace(/SEARCHING\.\.\./g, '')
      .replace(/[\r\n> ]/g, '')
      .replace(/[^0-9A-F]/g, '');
  }

  function hexToBytes(hex) {
    const out = [];
    for (let i = 0; i + 1 < hex.length; i += 2) {
      out.push(parseInt(hex.slice(i, i + 2), 16));
    }
    return out;
  }

  function parseSupportedPIDs(raw, baseOffset) {
    const clean = cleanHex(raw);
    const header = '41' + baseOffset.toString(16).toUpperCase().padStart(2, '0');
    const idx = clean.indexOf(header);
    if (idx < 0 || clean.length < idx + 12) return [];
    const bytes = hexToBytes(clean.slice(idx + 4, idx + 12));
    const list = [];
    for (let byteIdx = 0; byteIdx < 4; byteIdx++) {
      for (let bit = 0; bit < 8; bit++) {
        if ((bytes[byteIdx] & (1 << (7 - bit))) !== 0) {
          const pidNum = baseOffset + byteIdx * 8 + bit + 1;
          list.push('01' + pidNum.toString(16).toUpperCase().padStart(2, '0'));
        }
      }
    }
    return list;
  }

  function decodeMode01(pid, raw) {
    const spec = PID_MAP[pid];
    if (!spec) return null;
    const clean = cleanHex(raw);
    const header = '41' + pid.slice(2).toUpperCase();
    const idx = clean.indexOf(header);
    if (idx < 0) return null;
    const dataHex = clean.slice(idx + 4, idx + 4 + spec.bytes * 2);
    if (dataHex.length < spec.bytes * 2) return null;
    const bytes = hexToBytes(dataHex);
    return spec.decode(bytes);
  }

  function parseDTCsHex(raw, modePrefix) {
    const prefix = modePrefix || '43';
    const text = String(raw || '').toUpperCase();
    if (!text || text.includes('NO DATA')) return [];
    const clean = cleanHex(text);
    const codes = [];
    const types = ['P', 'C', 'B', 'U'];
    let pos = 0;
    while (pos < clean.length) {
      const idx = clean.indexOf(prefix, pos);
      if (idx < 0) break;
      const body = clean.slice(idx + 2);
      // Skip optional count byte if ISO 15765-4 CAN format produces odd byte length
      let offset = 0;
      if (body.length % 4 === 2) offset = 2;
      for (let i = offset; i + 3 < body.length && i < offset + 24; i += 4) {
        const b1 = parseInt(body.slice(i, i + 2), 16);
        const b2 = body.slice(i + 2, i + 4);
        if (Number.isNaN(b1) || (b1 === 0 && b2 === '00')) continue;
        const type = types[(b1 & 0xC0) >> 6];
        const d1 = (b1 & 0x30) >> 4;
        const d2 = (b1 & 0x0F).toString(16).toUpperCase();
        const code = type + d1 + d2 + b2;
        if (!codes.includes(code)) codes.push(code);
      }
      pos = idx + 2 + offset + 12;
      break;
    }
    return codes;
  }

  function parseVINHex(raw) {
    const text = String(raw || '').toUpperCase();
    if (!text || text.includes('NO DATA')) return '';
    // Handle both multi-frame CAN (0:490201..., 1:..., 2:...) and flat hex
    const lines = text.split(/[\r\n]+/).map((l) => l.trim()).filter(Boolean);
    let hexPayload = '';
    for (const line of lines) {
      const stripped = line.replace(/^[0-9A-F]:/, '').replace(/[^0-9A-F]/g, '');
      hexPayload += stripped;
    }
    const idx = hexPayload.indexOf('490201');
    if (idx >= 0) hexPayload = hexPayload.slice(idx + 6);
    else {
      const idx2 = hexPayload.indexOf('4902');
      if (idx2 >= 0) hexPayload = hexPayload.slice(idx2 + 6);
    }
    const bytes = hexToBytes(hexPayload);
    let vin = '';
    for (const b of bytes) {
      if (b >= 32 && b <= 90) vin += String.fromCharCode(b);
    }
    vin = vin.replace(/[^A-HJ-NPR-Z0-9]/g, '');
    return vin.length >= 11 ? vin.slice(0, 17) : '';
  }

  function parseReadiness(raw) {
    const clean = cleanHex(raw);
    const idx = clean.indexOf('4101');
    if (idx < 0 || clean.length < idx + 12) return null;
    const b = hexToBytes(clean.slice(idx + 4, idx + 12));
    const mil = (b[0] & 0x80) !== 0;
    const dtcCount = b[0] & 0x7F;
    const monitors = {
      Misfire: (b[1] & 0x01) ? ((b[1] & 0x10) ? 'Incomplete' : 'Ready') : 'N/A',
      'Fuel System': (b[1] & 0x02) ? ((b[1] & 0x20) ? 'Incomplete' : 'Ready') : 'N/A',
      Components: (b[1] & 0x04) ? ((b[1] & 0x40) ? 'Incomplete' : 'Ready') : 'N/A',
      Catalyst: (b[2] & 0x01) ? ((b[3] & 0x01) ? 'Incomplete' : 'Ready') : 'N/A',
      EVAP: (b[2] & 0x04) ? ((b[3] & 0x04) ? 'Incomplete' : 'Ready') : 'N/A',
      'O2 Sensor': (b[2] & 0x20) ? ((b[3] & 0x20) ? 'Incomplete' : 'Ready') : 'N/A'
    };
    return { mil, dtcCount, monitors };
  }

  function jitterMetrics(base, t) {
    const out = Object.assign({}, base);
    if (out.rpm != null) out.rpm = Math.max(550, Math.round(out.rpm + Math.sin(t * 0.9) * 28 + Math.cos(t * 2.1) * 14));
    if (out.load != null) out.load = clamp(Math.round(out.load + Math.sin(t * 0.5) * 2.4), 5, 95);
    if (out.stft != null) out.stft = Number((out.stft + Math.sin(t * 0.7) * 1.1).toFixed(1));
    if (out.ltft != null) out.ltft = Number((out.ltft + Math.cos(t * 0.25) * 0.2).toFixed(1));
    if (out.coolant != null) out.coolant = Number((out.coolant + Math.sin(t * 0.15) * 0.4).toFixed(1));
    if (out.voltage != null) out.voltage = Number((out.voltage + Math.cos(t * 1.2) * 0.08).toFixed(2));
    if (out.map != null) out.map = Math.round(out.map + Math.sin(t * 0.8) * 1.4);
    if (out.maf != null) out.maf = Number((out.maf + Math.sin(t * 0.9) * 0.15).toFixed(2));
    if (out.iat != null) out.iat = Math.round(out.iat + Math.sin(t * 0.1) * 0.4);
    if (out.o2b1s1 != null) out.o2b1s1 = Number(clamp(0.45 + Math.sin(t * 2.6) * 0.34, 0.08, 0.92).toFixed(3));
    return out;
  }

  root.CB = root.CB || {};
  root.CB.diag = {
    SYSTEMS,
    DTC_DB,
    PID_SPECS,
    PID_MAP,
    CHECKLIST_ITEMS,
    PRESETS,
    getDTCInfo,
    statusLabel,
    statusClass,
    scoreColor,
    formatINR,
    computeHealth,
    buildRepairQueue,
    parseSupportedPIDs,
    decodeMode01,
    parseDTCsHex,
    parseVINHex,
    parseReadiness,
    jitterMetrics
  };
})(window);
