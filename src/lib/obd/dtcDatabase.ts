import { DtcKnowledgeEntry, DiyDifficulty, Severity, SubsystemId } from "./types";

type CompactDtcTuple = [
  code: string,
  subsystem: SubsystemId,
  title: string,
  severity: Severity,
  symptoms: string,
  rootCauses: string[],
  recommendedRepairs: string[],
  efficiencyImpact: string,
  diyDifficulty: DiyDifficulty,
  estimatedCostINR: string,
  safetyVerdict: string
];

const COMPACT_DTC_LIST: CompactDtcTuple[] = [
  // Fuel & Air Metering (P01xx)
  ["P0100", "intake_airflow", "Mass Air Flow (MAF) Circuit Malfunction", "High", "Rough idle, stalling, hesitation under throttle.", ["Dirty MAF hot-wire element", "Loose intake boot", "Open or shorted MAF wiring"], ["Clean MAF sensor with dedicated MAF cleaner", "Inspect intake ducting for cracks", "Test 5V reference and ground at MAF plug"], "-12% fuel economy risk", "DIY Easy", "INR 800 - 4,500", "Safe to drive short distance; inspect soon"],
  ["P0101", "intake_airflow", "MAF Sensor Circuit Range / Performance", "High", "Sluggish acceleration, black exhaust smoke, elevated fuel trims.", ["Contaminated MAF sensor", "Post-MAF vacuum leak", "Clogged air filter"], ["Replace dirty engine air filter", "Clean MAF element", "Smoke-test intake hoses"], "-10% fuel economy risk", "DIY Easy", "INR 600 - 4,200", "Safe to drive; schedule service"],
  ["P0102", "intake_airflow", "MAF Sensor Circuit Low Input", "High", "Hard starting, stalling at idle, limp mode.", ["Unplugged MAF connector", "Blown sensor fuse", "Failed MAF element"], ["Verify MAF connector lock", "Check engine bay sensor fuse", "Replace faulty MAF sensor"], "-14% fuel economy risk", "DIY Moderate", "INR 1,500 - 5,500", "Avoid highway driving until inspected"],
  ["P0103", "intake_airflow", "MAF Sensor Circuit High Input", "High", "Rich running condition, high fuel consumption.", ["Short to voltage in MAF harness", "Failed MAF sensor"], ["Inspect harness for chafing", "Test signal voltage at idle", "Replace MAF sensor"], "-14% fuel economy risk", "DIY Moderate", "INR 1,500 - 5,500", "Inspect promptly"],
  ["P0105", "intake_airflow", "MAP / Barometric Pressure Circuit Malfunction", "Medium", "Poor throttle response, rough idle.", ["Disconnected MAP vacuum hose", "Faulty MAP sensor"], ["Check MAP vacuum line", "Test MAP sensor output vs key-on barometric pressure"], "-8% fuel economy risk", "DIY Easy", "INR 1,200 - 3,800", "Safe to drive; inspect soon"],
  ["P0106", "intake_airflow", "MAP Sensor Range / Performance", "Medium", "Surge at cruise, inconsistent idle.", ["Carbon-clogged MAP port", "Intake manifold vacuum leak"], ["Clean throttle body and MAP port", "Inspect PCV hose"], "-8% fuel economy risk", "DIY Easy", "INR 900 - 3,500", "Safe to drive"],
  ["P0107", "intake_airflow", "MAP Sensor Circuit Low Input", "Medium", "Hesitation and elevated fuel consumption.", ["Short to ground in MAP wiring", "Failed MAP sensor"], ["Check wiring harness", "Replace MAP sensor"], "-9% fuel economy risk", "DIY Moderate", "INR 1,200 - 3,800", "Safe to drive short distance"],
  ["P0108", "intake_airflow", "MAP Sensor Circuit High Input", "Medium", "Rich exhaust odor, heavy load reading at idle.", ["Vacuum leak at manifold", "Short to 5V reference"], ["Inspect manifold gasket and hoses", "Replace MAP sensor"], "-10% fuel economy risk", "DIY Moderate", "INR 1,200 - 4,000", "Inspect soon"],
  ["P0110", "intake_airflow", "Intake Air Temperature (IAT) Circuit Malfunction", "Low", "Slightly rough cold starts, mild mileage dip.", ["Loose IAT connector", "Failed IAT thermistor"], ["Reseat IAT/MAF connector", "Check resistance across IAT pins"], "-4% fuel economy risk", "DIY Easy", "INR 700 - 2,500", "Safe to drive"],
  ["P0112", "intake_airflow", "IAT Sensor Circuit Low Input", "Low", "Rich fuel mixture during cold operation.", ["Shorted IAT wiring", "Defective IAT sensor"], ["Inspect IAT harness", "Replace IAT sensor"], "-4% fuel economy risk", "DIY Easy", "INR 700 - 2,500", "Safe to drive"],
  ["P0113", "intake_airflow", "IAT Sensor Circuit High Input", "Low", "ECU assumes -40C intake air, causing rich idle.", ["Unplugged IAT plug", "Broken wire in intake loom"], ["Reconnect IAT sensor", "Repair open circuit"], "-5% fuel economy risk", "DIY Easy", "INR 500 - 2,200", "Safe to drive"],
  ["P0115", "cooling_thermal", "Engine Coolant Temp (ECT) Circuit Malfunction", "High", "Cooling fan runs constantly or fails to start, inaccurate temp gauge.", ["Failed ECT sensor", "Corroded coolant sensor connector"], ["Test ECT resistance at cold and hot temps", "Replace ECT sensor and top up coolant"], "-8% fuel economy risk", "DIY Moderate", "INR 900 - 2,800", "Monitor temperature closely"],
  ["P0116", "cooling_thermal", "ECT Sensor Circuit Range / Performance", "Medium", "Slow warm-up or erratic temperature readings.", ["Sticking thermostat", "Drifting ECT sensor", "Air pocket in cooling system"], ["Bleed cooling system", "Inspect thermostat operation", "Replace ECT sensor"], "-7% fuel economy risk", "DIY Moderate", "INR 1,200 - 3,500", "Safe to drive; monitor temp"],
  ["P0117", "cooling_thermal", "ECT Sensor Circuit Low Input", "High", "ECU sees extreme hot temp, radiator fan locked ON.", ["Shorted ECT wiring", "Internally shorted ECT sensor"], ["Inspect ECT plug for coolant intrusion", "Replace ECT sensor"], "-6% fuel economy risk", "DIY Moderate", "INR 900 - 2,800", "Inspect soon"],
  ["P0118", "cooling_thermal", "ECT Sensor Circuit High Input", "High", "Hard hot starting, rich mixture, radiator fan may not trigger.", ["Disconnected ECT plug", "Open wire", "Failed ECT sensor"], ["Reconnect ECT harness", "Replace ECT sensor"], "-10% fuel economy risk", "DIY Moderate", "INR 900 - 2,800", "Avoid heavy traffic until fixed"],
  ["P0120", "intake_airflow", "Throttle Position Sensor (TPS) A Circuit Malfunction", "High", "Limp mode, unresponsive accelerator pedal, surging.", ["Worn TPS potentiometer", "Loose throttle body plug"], ["Clean throttle body", "Inspect TPS connector", "Replace TPS or throttle assembly"], "-10% fuel economy risk", "Workshop Required", "INR 2,500 - 9,500", "Drive cautiously; risk of limp mode"],
  ["P0121", "intake_airflow", "TPS Sensor A Range / Performance", "High", "Hesitation during acceleration, erratic shifting.", ["Carbon buildup on throttle plate", "Failing TPS sensor"], ["Perform throttle body cleaning and idle relearn", "Test TPS sweep voltage"], "-8% fuel economy risk", "DIY Moderate", "INR 1,200 - 6,000", "Inspect soon"],
  ["P0122", "intake_airflow", "TPS Sensor A Circuit Low Input", "High", "Idle stuck high or poor throttle response.", ["Short to ground in TPS circuit", "Faulty TPS"], ["Check 5V supply at throttle body", "Replace TPS"], "-9% fuel economy risk", "Workshop Required", "INR 2,200 - 8,500", "Avoid highway speeds"],
  ["P0123", "intake_airflow", "TPS Sensor A Circuit High Input", "High", "High idle RPM, sudden throttle surges.", ["Open ground on TPS", "Faulty TPS"], ["Inspect ground circuit", "Replace TPS"], "-9% fuel economy risk", "Workshop Required", "INR 2,200 - 8,500", "Inspect immediately"],
  ["P0125", "cooling_thermal", "Insufficient Coolant Temp for Closed Loop Fuel Control", "Medium", "Engine stays in rich warm-up loop, poor mileage.", ["Thermostat stuck open", "Low coolant level"], ["Check coolant level", "Replace thermostat"], "-12% fuel economy risk", "DIY Moderate", "INR 1,500 - 4,000", "Safe to drive; schedule repair"],
  ["P0128", "cooling_thermal", "Coolant Thermostat Below Regulating Temperature", "High", "Slow warm-up, unstable cooling, poor cabin heater or overheating risk.", ["Thermostat stuck open or failing", "Low coolant level", "Drifting ECT sensor"], ["Inspect coolant reservoir and radiator cap", "Replace engine thermostat and flush coolant", "Verify radiator fan engagement"], "-11% fuel economy risk", "DIY Moderate", "INR 1,800 - 4,800", "Inspect soon; stop if coolant exceeds 105C"],
  ["P0130", "exhaust_emissions", "O2 Sensor Circuit Malfunction (Bank 1 Sensor 1)", "Medium", "Dropped fuel economy, rough idle once warm.", ["Aged upstream O2 sensor", "Exhaust leak before sensor", "Damaged O2 wiring"], ["Inspect upstream O2 harness", "Check live O2 B1S1 voltage oscillation", "Replace Bank 1 Sensor 1"], "-12% fuel economy risk", "DIY Moderate", "INR 3,200 - 7,500", "Safe to drive; schedule service"],
  ["P0131", "exhaust_emissions", "O2 Sensor Circuit Low Voltage (Bank 1 Sensor 1)", "Medium", "Lean hesitation, misfire under load.", ["Vacuum leak", "Low fuel pressure", "Failed O2 sensor"], ["Check fuel trims and vacuum hoses", "Test fuel pressure", "Replace O2 sensor if dead"], "-10% fuel economy risk", "DIY Moderate", "INR 2,500 - 7,500", "Safe to drive; inspect soon"],
  ["P0132", "exhaust_emissions", "O2 Sensor Circuit High Voltage (Bank 1 Sensor 1)", "Medium", "Black exhaust smoke, fuel smell.", ["Leaking fuel injector", "Short to voltage in O2 circuit", "Faulty O2 sensor"], ["Check fuel pressure regulator", "Inspect O2 wiring", "Replace upstream O2 sensor"], "-14% fuel economy risk", "DIY Moderate", "INR 3,200 - 7,500", "Inspect soon to protect catalytic converter"],
  ["P0133", "exhaust_emissions", "O2 Sensor Slow Response (Bank 1 Sensor 1)", "Medium", "Sluggish throttle transition, increased emissions.", ["Carbon-fouled O2 sensor", "Small exhaust manifold leak"], ["Check for exhaust leaks", "Replace aged upstream O2 sensor"], "-9% fuel economy risk", "DIY Moderate", "INR 3,200 - 7,500", "Safe to drive"],
  ["P0134", "exhaust_emissions", "O2 Sensor No Activity Detected (Bank 1 Sensor 1)", "High", "ECU stuck in open loop, major mileage drop.", ["Open heater or signal circuit", "Dead upstream O2 sensor"], ["Check O2 sensor fuse and connector", "Replace upstream O2 sensor"], "-15% fuel economy risk", "DIY Moderate", "INR 3,200 - 7,500", "Inspect soon"],
  ["P0135", "exhaust_emissions", "O2 Sensor Heater Circuit (Bank 1 Sensor 1)", "Medium", "Higher cold-start emissions and fuel burn.", ["Burned-out O2 heater element", "Blown O2 heater fuse"], ["Check O2 heater fuse", "Measure heater resistance (3-15 ohms)", "Replace O2 sensor"], "-6% fuel economy risk", "DIY Moderate", "INR 3,000 - 7,200", "Safe to drive"],
  ["P0136", "exhaust_emissions", "O2 Sensor Circuit Malfunction (Bank 1 Sensor 2)", "Low", "Check Engine light on; catalyst monitoring disabled.", ["Damaged downstream O2 wiring", "Failed post-cat O2 sensor"], ["Inspect underbody O2 harness", "Replace Bank 1 Sensor 2"], "-3% fuel economy risk", "DIY Moderate", "INR 3,000 - 6,800", "Safe to drive"],
  ["P0137", "exhaust_emissions", "O2 Sensor Low Voltage (Bank 1 Sensor 2)", "Low", "MIL illuminated; minimal drivability effect.", ["Exhaust leak near downstream sensor", "Failed Sensor 2"], ["Check exhaust flange gasket", "Replace downstream O2 sensor"], "-3% fuel economy risk", "DIY Moderate", "INR 3,000 - 6,800", "Safe to drive"],
  ["P0138", "exhaust_emissions", "O2 Sensor High Voltage (Bank 1 Sensor 2)", "Medium", "Rich condition or shorted downstream sensor.", ["Short to heater power inside sensor", "Running rich"], ["Inspect fuel trims first", "Replace downstream O2 sensor"], "-5% fuel economy risk", "DIY Moderate", "INR 3,000 - 6,800", "Safe to drive"],
  ["P0140", "exhaust_emissions", "O2 Sensor No Activity (Bank 1 Sensor 2)", "Low", "Failed emissions readiness monitor.", ["Open wire under chassis", "Dead downstream O2 sensor"], ["Inspect connector", "Replace Bank 1 Sensor 2"], "-2% fuel economy risk", "DIY Moderate", "INR 3,000 - 6,800", "Safe to drive"],
  ["P0141", "exhaust_emissions", "O2 Sensor Heater Circuit (Bank 1 Sensor 2)", "Low", "Emissions monitor incomplete.", ["Open heater coil inside Sensor 2", "Blown fuse"], ["Test heater continuity", "Replace Bank 1 Sensor 2"], "-2% fuel economy risk", "DIY Moderate", "INR 3,000 - 6,800", "Safe to drive"],
  ["P0170", "fuel_air", "Fuel Trim Malfunction (Bank 1)", "High", "Rough idle, hesitation, poor fuel mileage.", ["Vacuum leak", "Dirty MAF sensor", "Weak fuel pump"], ["Check STFT/LTFT values", "Inspect intake hoses and PCV", "Clean MAF"], "-12% fuel economy risk", "DIY Moderate", "INR 1,200 - 6,500", "Safe to drive short distance"],
  ["P0171", "fuel_air", "System Too Lean (Bank 1)", "High", "Rough idle, hesitation on acceleration, high positive STFT/LTFT (+15% to +25%).", ["Cracked intake boot or vacuum hose", "Stuck-open PCV valve", "Contaminated MAF sensor", "Weak fuel pump or clogged fuel filter"], ["Smoke-test intake tract and vacuum lines for leaks", "Clean MAF sensor with MAF cleaner", "Inspect PCV valve and hose", "Verify fuel rail pressure under load"], "-14% fuel economy risk", "DIY Moderate", "INR 1,500 - 6,500", "Safe for light city driving; fix soon to prevent lean misfire"],
  ["P0172", "fuel_air", "System Too Rich (Bank 1)", "High", "Fuel odor, black soot at tailpipe, negative fuel trims (-15% or lower).", ["Leaking fuel injector", "Stuck-open EVAP purge valve", "Faulty fuel pressure regulator", "Dirty air filter"], ["Inspect air filter and MAF readings", "Test EVAP purge solenoid for vacuum leak", "Check fuel injector balance"], "-18% fuel economy risk", "DIY Moderate", "INR 1,800 - 8,000", "Fix promptly to avoid catalytic converter damage"],
  ["P0174", "fuel_air", "System Too Lean (Bank 2)", "High", "Rough idle, surging, elevated positive fuel trims.", ["Common intake vacuum leak", "PCV hose leak", "Dirty MAF sensor"], ["Inspect shared intake ducting and vacuum lines", "Clean MAF sensor"], "-14% fuel economy risk", "DIY Moderate", "INR 1,500 - 6,500", "Safe for light driving; inspect soon"],
  ["P0175", "fuel_air", "System Too Rich (Bank 2)", "High", "Heavy fuel consumption, dark exhaust smoke.", ["Excess fuel pressure", "Leaking injector", "Stuck purge valve"], ["Check fuel pressure", "Test purge valve and injectors"], "-18% fuel economy risk", "DIY Moderate", "INR 1,800 - 8,000", "Inspect promptly"],
  ["P0190", "fuel_air", "Fuel Rail Pressure Sensor Circuit Malfunction", "High", "No-start or stalling under load.", ["Failed fuel rail pressure sensor", "Damaged harness"], ["Inspect rail sensor plug", "Test live fuel rail pressure PID 0123", "Replace sensor"], "-12% fuel economy risk", "Workshop Required", "INR 3,500 - 9,000", "Avoid long trips; stalling risk"],
  ["P0191", "fuel_air", "Fuel Rail Pressure Sensor Range / Performance", "High", "Hesitation under acceleration, power loss.", ["Clogged fuel filter", "Weak in-tank fuel pump", "Drifting pressure sensor"], ["Replace fuel filter", "Test fuel pump delivery pressure"], "-11% fuel economy risk", "Workshop Required", "INR 2,500 - 11,000", "Inspect promptly"],
  ["P0193", "fuel_air", "Fuel Rail Pressure Sensor Circuit High Input", "High", "Hard starting, limp mode.", ["Open ground at rail sensor", "Faulty pressure sensor"], ["Inspect connector wiring", "Replace fuel rail pressure sensor"], "-10% fuel economy risk", "Workshop Required", "INR 3,500 - 9,000", "Inspect promptly"],

  // Fuel & Air Injectors / Thermal (P02xx)
  ["P0200", "fuel_air", "Injector Circuit Malfunction", "High", "Severe misfire, shaking engine, unburned fuel.", ["Open injector coil", "Damaged injector harness", "ECU driver fault"], ["Measure resistance of each injector (11-16 ohms)", "Inspect injector wiring loom"], "-20% fuel economy risk", "Workshop Required", "INR 3,000 - 12,000", "Avoid driving; catalyst damage risk"],
  ["P0201", "fuel_air", "Injector Circuit Malfunction - Cylinder 1", "High", "Constant cylinder 1 misfire and rough vibration.", ["Failed Cylinder 1 injector", "Loose plug on Cylinder 1"], ["Inspect Cyl 1 connector", "Swap or ohm-test injector", "Replace Cyl 1 injector"], "-16% fuel economy risk", "DIY Moderate", "INR 2,800 - 7,500", "Minimize driving until fixed"],
  ["P0202", "fuel_air", "Injector Circuit Malfunction - Cylinder 2", "High", "Constant cylinder 2 misfire.", ["Failed Cylinder 2 injector", "Damaged harness"], ["Inspect Cyl 2 connector", "Ohm-test and replace injector"], "-16% fuel economy risk", "DIY Moderate", "INR 2,800 - 7,500", "Minimize driving until fixed"],
  ["P0203", "fuel_air", "Injector Circuit Malfunction - Cylinder 3", "High", "Constant cylinder 3 misfire.", ["Failed Cylinder 3 injector", "Damaged harness"], ["Inspect Cyl 3 connector", "Ohm-test and replace injector"], "-16% fuel economy risk", "DIY Moderate", "INR 2,800 - 7,500", "Minimize driving until fixed"],
  ["P0204", "fuel_air", "Injector Circuit Malfunction - Cylinder 4", "High", "Constant cylinder 4 misfire.", ["Failed Cylinder 4 injector", "Damaged harness"], ["Inspect Cyl 4 connector", "Ohm-test and replace injector"], "-16% fuel economy risk", "DIY Moderate", "INR 2,800 - 7,500", "Minimize driving until fixed"],
  ["P0217", "cooling_thermal", "Engine Coolant Over Temperature Condition", "Critical", "Coolant above 108C, steam, boiling reservoir, reduced engine power.", ["Low coolant or hose leak", "Failed radiator cooling fan", "Stuck-closed thermostat", "Failing water pump"], ["Stop engine safely and allow complete cool-down", "Check coolant level and radiator hoses for leaks", "Test cooling fan relay and thermostat", "Pressure-test cooling system"], "Severe engine head gasket risk", "Workshop Required", "INR 2,500 - 15,000", "STOP ENGINE / Inspect immediately"],
  ["P0218", "cooling_thermal", "Transmission Fluid Over Temperature", "Critical", "Harsh shifting, transmission slipping, warning chime.", ["Low ATF fluid", "Blocked transmission cooler", "Heavy towing load"], ["Allow transmission to cool", "Check ATF level and condition", "Inspect cooler lines"], "Severe gearbox wear risk", "Workshop Required", "INR 4,000 - 18,000", "STOP / Allow cooldown before driving"],
  ["P0219", "engine_core", "Engine Overspeed Condition", "Medium", "Stored event from exceeding redline RPM.", ["Missed downshift", "Aggressive revving"], ["Inspect valvetrain noise", "Clear code and monitor"], "No steady-state penalty", "DIY Easy", "INR 0 - 1,500", "Safe if engine runs smoothly"],
  ["P0230", "fuel_air", "Fuel Pump Primary Circuit Malfunction", "Critical", "Crank no-start or sudden engine cut-out.", ["Failed fuel pump relay", "Blown fuel pump fuse", "Failing in-tank pump"], ["Swap fuel pump relay", "Check fuse", "Inspect pump power feed"], "Vehicle immobile risk", "DIY Moderate", "INR 1,200 - 9,500", "Do not drive if stalling occurs"],
  ["P0234", "intake_airflow", "Turbocharger Overboost Condition", "High", "Sudden power cut (limp mode) under hard acceleration.", ["Stuck wastegate actuator", "Faulty boost control solenoid", "Split boost reference hose"], ["Inspect wastegate rod movement", "Replace boost solenoid"], "-10% efficiency & turbo stress", "Workshop Required", "INR 3,500 - 14,000", "Avoid hard acceleration"],
  ["P0299", "intake_airflow", "Turbocharger / Supercharger Underboost", "High", "Noticeable power loss, sluggish overtaking, whistling sound.", ["Split intercooler hose", "Leaking diverter valve", "Worn turbo wastegate"], ["Pressure-test charge pipes and intercooler", "Inspect boost control solenoid"], "-15% power & fuel efficiency", "Workshop Required", "INR 2,500 - 16,000", "Safe to drive gently; inspect soon"],

  // Ignition & Misfire (P03xx)
  ["P0300", "ignition_combustion", "Random / Multiple Cylinder Misfire Detected", "Critical", "Rough shaking idle, flashing MIL, hesitation, unburned fuel odor.", ["Worn spark plugs across cylinders", "Failing ignition coils", "Vacuum leak or low fuel pressure", "Weak compression"], ["Inspect and replace worn spark plugs", "Test ignition coil packs", "Check fuel trims and fuel rail pressure", "Verify vacuum hoses"], "-20% fuel economy & catalyst damage risk", "DIY Moderate", "INR 2,200 - 9,500", "If MIL is flashing, STOP driving to save catalytic converter"],
  ["P0301", "ignition_combustion", "Cylinder 1 Misfire Detected", "High", "Engine shudder at idle and acceleration.", ["Fouled Cylinder 1 spark plug", "Failed Cylinder 1 ignition coil", "Clogged Cyl 1 injector"], ["Swap ignition coil to Cylinder 2 to see if misfire moves", "Inspect Cylinder 1 spark plug gap", "Replace faulty coil or plug"], "-14% fuel economy risk", "DIY Moderate", "INR 1,200 - 4,800", "Avoid hard driving; inspect soon"],
  ["P0302", "ignition_combustion", "Cylinder 2 Misfire Detected", "High", "Rough idle, hesitation, power loss.", ["Worn Cylinder 2 spark plug", "Failed Cylinder 2 ignition coil", "Injector issue"], ["Swap Cylinder 2 coil with Cylinder 1 to isolate fault", "Inspect and replace spark plug or coil"], "-14% fuel economy risk", "DIY Moderate", "INR 1,200 - 4,800", "Avoid hard driving; inspect soon"],
  ["P0303", "ignition_combustion", "Cylinder 3 Misfire Detected", "High", "Vibration under acceleration, rough idle.", ["Worn Cylinder 3 spark plug", "Failed Cylinder 3 ignition coil"], ["Swap coil to verify", "Replace Cylinder 3 spark plug or coil"], "-14% fuel economy risk", "DIY Moderate", "INR 1,200 - 4,800", "Avoid hard driving; inspect soon"],
  ["P0304", "ignition_combustion", "Cylinder 4 Misfire Detected", "High", "Shaking engine, reduced throttle response.", ["Worn Cylinder 4 spark plug", "Failed Cylinder 4 ignition coil"], ["Swap coil to verify", "Replace Cylinder 4 spark plug or coil"], "-14% fuel economy risk", "DIY Moderate", "INR 1,200 - 4,800", "Avoid hard driving; inspect soon"],
  ["P0305", "ignition_combustion", "Cylinder 5 Misfire Detected", "High", "Rough running on 6+ cylinder engines.", ["Spark plug or coil pack failure on Cyl 5"], ["Inspect spark plug and coil on Cylinder 5"], "-12% fuel economy risk", "DIY Moderate", "INR 1,500 - 5,500", "Inspect soon"],
  ["P0306", "ignition_combustion", "Cylinder 6 Misfire Detected", "High", "Rough running on 6+ cylinder engines.", ["Spark plug or coil pack failure on Cyl 6"], ["Inspect spark plug and coil on Cylinder 6"], "-12% fuel economy risk", "DIY Moderate", "INR 1,500 - 5,500", "Inspect soon"],
  ["P0325", "ignition_combustion", "Knock Sensor 1 Circuit Malfunction", "Medium", "Retarded timing, sluggish acceleration, mild pinging.", ["Failed knock sensor", "Rodent-chewed knock sensor wire"], ["Inspect knock sensor harness under intake", "Replace knock sensor and torque to spec"], "-10% fuel economy risk", "Workshop Required", "INR 2,200 - 6,500", "Safe to drive gently; avoid low-octane fuel"],
  ["P0335", "ignition_combustion", "Crankshaft Position Sensor A Circuit", "Critical", "Sudden stalling, crank no-start, tachometer drops to zero.", ["Failed CKP sensor", "Damaged reluctor wheel or wiring"], ["Inspect CKP connector and wiring", "Replace crankshaft position sensor"], "Stalling / no-start risk", "Workshop Required", "INR 2,500 - 6,500", "Do not drive on highways; stalling hazard"],
  ["P0340", "ignition_combustion", "Camshaft Position Sensor A Circuit", "High", "Extended cranking, rough idle, stalling.", ["Failed CMP sensor", "Stretched timing chain", "Open wiring"], ["Inspect CMP connector", "Replace camshaft sensor", "Verify timing marks if persistent"], "-8% efficiency & stalling risk", "DIY Moderate", "INR 2,000 - 6,000", "Inspect promptly"],
  ["P0351", "ignition_combustion", "Ignition Coil A Primary/Secondary Circuit", "High", "Cylinder 1 dead misfire.", ["Failed coil pack A", "Corroded coil connector"], ["Test coil primary resistance", "Replace ignition coil A"], "-15% fuel economy risk", "DIY Easy", "INR 1,800 - 4,800", "Minimize driving"],
  ["P0352", "ignition_combustion", "Ignition Coil B Primary/Secondary Circuit", "High", "Cylinder 2 dead misfire.", ["Failed coil pack B", "Loose wiring"], ["Inspect connector", "Replace ignition coil B"], "-15% fuel economy risk", "DIY Easy", "INR 1,800 - 4,800", "Minimize driving"],
  ["P0353", "ignition_combustion", "Ignition Coil C Primary/Secondary Circuit", "High", "Cylinder 3 dead misfire.", ["Failed coil pack C", "Loose wiring"], ["Inspect connector", "Replace ignition coil C"], "-15% fuel economy risk", "DIY Easy", "INR 1,800 - 4,800", "Minimize driving"],
  ["P0354", "ignition_combustion", "Ignition Coil D Primary/Secondary Circuit", "High", "Cylinder 4 dead misfire.", ["Failed coil pack D", "Loose wiring"], ["Inspect connector", "Replace ignition coil D"], "-15% fuel economy risk", "DIY Easy", "INR 1,800 - 4,800", "Minimize driving"],

  // Emissions & Exhaust (P04xx)
  ["P0401", "exhaust_emissions", "EGR Flow Insufficient Detected", "Medium", "Engine ping under load, higher NOx emissions.", ["Carbon-clogged EGR valve or passages", "Failed EGR solenoid"], ["Remove and clean EGR valve and passages", "Test EGR valve actuation"], "-6% fuel economy risk", "DIY Moderate", "INR 1,500 - 6,500", "Safe to drive; schedule cleaning"],
  ["P0402", "exhaust_emissions", "EGR Flow Excessive Detected", "Medium", "Rough idle, stalling when coming to a stop.", ["EGR valve stuck open by carbon"], ["Clean or replace EGR valve"], "-8% fuel economy risk", "DIY Moderate", "INR 1,800 - 7,000", "Inspect soon"],
  ["P0410", "exhaust_emissions", "Secondary Air Injection System Malfunction", "Low", "Higher cold-start emissions.", ["Failed air pump", "Stuck check valve"], ["Check air pump fuse and hoses", "Inspect check valve"], "-2% fuel economy risk", "Workshop Required", "INR 3,500 - 12,000", "Safe to drive"],
  ["P0420", "exhaust_emissions", "Catalyst System Efficiency Below Threshold (Bank 1)", "High", "Failed PUC/emissions test, sulfur smell, downstream O2 mirrors upstream O2.", ["Degraded catalytic converter substrate", "Prior misfire or oil burning damaging catalyst", "Exhaust leak before downstream O2 sensor"], ["Fix any active misfire (P030x) or rich condition first", "Inspect exhaust pipe for leaks near O2 sensors", "Compare B1S1 vs B1S2 waveforms", "Replace catalytic converter if confirmed"], "-8% efficiency & PUC failure", "Workshop Required", "INR 12,000 - 38,000", "Safe to drive if no misfire; fix misfire first"],
  ["P0430", "exhaust_emissions", "Catalyst System Efficiency Below Threshold (Bank 2)", "High", "Emissions test failure on Bank 2.", ["Degraded Bank 2 catalyst", "Exhaust leak"], ["Check for exhaust leaks and misfires", "Evaluate Bank 2 O2 sensors"], "-8% efficiency & PUC failure", "Workshop Required", "INR 12,000 - 38,000", "Safe to drive if no misfire"],
  ["P0440", "exhaust_emissions", "Evaporative Emission Control System Malfunction", "Low", "Fuel vapor odor, Check Engine light.", ["Loose or cracked fuel filler cap", "Split EVAP vapor hose"], ["Tighten or replace fuel cap", "Inspect EVAP hoses"], "-2% fuel economy risk", "DIY Easy", "INR 400 - 3,500", "Safe to drive"],
  ["P0441", "exhaust_emissions", "EVAP System Incorrect Purge Flow", "Low", "Hard start right after refueling.", ["Stuck EVAP purge solenoid", "Blocked charcoal canister"], ["Test and replace purge solenoid valve"], "-3% fuel economy risk", "DIY Easy", "INR 1,500 - 4,500", "Safe to drive"],
  ["P0442", "exhaust_emissions", "EVAP System Small Leak Detected", "Low", "Check Engine light; no driving symptoms.", ["Worn fuel cap rubber seal", "Hairline crack in EVAP line"], ["Replace fuel cap first", "Smoke-test EVAP system if persistent"], "-2% fuel economy risk", "DIY Easy", "INR 500 - 3,000", "Safe to drive"],
  ["P0443", "exhaust_emissions", "EVAP Purge Control Valve Circuit", "Low", "MIL on; occasional rough idle.", ["Failed purge solenoid coil", "Open wiring"], ["Check fuse and connector", "Replace purge valve"], "-3% fuel economy risk", "DIY Easy", "INR 1,500 - 4,200", "Safe to drive"],
  ["P0446", "exhaust_emissions", "EVAP Vent Control Circuit Malfunction", "Low", "Fuel pump nozzle clicks off early when filling.", ["Stuck EVAP vent solenoid", "Dust-clogged vent filter"], ["Clean vent filter", "Replace EVAP vent valve"], "-2% fuel economy risk", "DIY Moderate", "INR 1,800 - 4,800", "Safe to drive"],
  ["P0455", "exhaust_emissions", "EVAP System Large Leak Detected", "Low", "Noticeable petrol smell near rear wheel.", ["Fuel cap left loose", "Disconnected EVAP hose"], ["Check fuel cap seal", "Inspect underbody EVAP lines"], "-3% fuel economy risk", "DIY Easy", "INR 400 - 3,200", "Safe to drive"],
  ["P0456", "exhaust_emissions", "EVAP System Very Small Leak Detected", "Low", "MIL on without performance impact.", ["Aging fuel cap gasket", "Pin-hole vapor leak"], ["Replace fuel cap", "Run EVAP smoke test"], "-1% fuel economy risk", "DIY Easy", "INR 500 - 2,800", "Safe to drive"],
  ["P0480", "cooling_thermal", "Cooling Fan 1 Control Circuit Malfunction", "Critical", "Engine overheats in slow traffic or with A/C on.", ["Blown cooling fan fuse or relay", "Seized radiator fan motor"], ["Check radiator fan fuse and relay immediately", "Test fan motor directly with 12V"], "Overheating risk in traffic", "DIY Moderate", "INR 1,500 - 7,500", "Avoid stop-and-go traffic; stop if temp rises"],
  ["P0481", "cooling_thermal", "Cooling Fan 2 Control Circuit Malfunction", "High", "A/C warm at idle, coolant rises in traffic.", ["Failed high-speed fan relay", "Faulty fan resistor"], ["Inspect Fan 2 relay and resistor pack"], "Thermal load increase", "DIY Moderate", "INR 1,500 - 6,500", "Monitor coolant temperature"],

  // Speed, Idle & Electrical (P05xx)
  ["P0500", "driving_efficiency", "Vehicle Speed Sensor (VSS) Malfunction", "Medium", "Speedometer drops to zero, ABS light, odd gear shifts.", ["Failed wheel or transmission speed sensor", "Damaged wiring"], ["Inspect VSS connector", "Replace speed sensor"], "-5% shift efficiency", "DIY Moderate", "INR 1,800 - 5,500", "Drive carefully without speedometer"],
  ["P0505", "engine_core", "Idle Control System Malfunction", "Medium", "Hunting idle RPM or stalling at traffic lights.", ["Carbon-clogged throttle body or IACV", "Vacuum leak"], ["Clean throttle body and IACV", "Perform idle air relearn"], "-6% city fuel economy", "DIY Easy", "INR 1,000 - 4,500", "Safe to drive; watch for stalling"],
  ["P0506", "engine_core", "Idle Control System RPM Lower Than Expected", "Medium", "Low vibrating idle, occasional stall with A/C on.", ["Dirty throttle bore", "Weak battery/alternator load"], ["Clean throttle plate", "Check charging voltage"], "-5% city efficiency", "DIY Easy", "INR 800 - 3,000", "Safe to drive"],
  ["P0507", "engine_core", "Idle Control System RPM Higher Than Expected", "Medium", "Idle stuck above 1,100 RPM.", ["Post-throttle vacuum leak", "Needs throttle body relearn"], ["Check intake hoses", "Perform ECU throttle relearn"], "-7% city fuel economy", "DIY Easy", "INR 800 - 3,000", "Safe to drive"],
  ["P0520", "engine_core", "Engine Oil Pressure Sensor Circuit", "Critical", "Oil pressure warning light on dashboard.", ["Low engine oil level", "Failed oil pressure switch", "Worn oil pump"], ["Check engine oil dipstick immediately", "Verify mechanical oil pressure before driving"], "Catastrophic engine wear risk", "Workshop Required", "INR 1,500 - 8,000", "STOP ENGINE / Check oil level immediately"],
  ["P0524", "engine_core", "Engine Oil Pressure Too Low", "Critical", "Ticking engine noise, red oil can warning.", ["Critically low oil", "Clogged oil pickup screen", "Failing oil pump"], ["Shut off engine immediately", "Check oil level", "Tow to workshop for oil pressure test"], "Severe engine seizure risk", "Workshop Required", "INR 3,500 - 25,000", "STOP ENGINE IMMEDIATELY"],
  ["P0560", "electrical_charging", "System Voltage Malfunction", "High", "Flickering lights, erratic sensor readings.", ["Loose battery terminals", "Failing alternator regulator"], ["Clean and tighten battery clamps", "Load-test battery and alternator"], "Electrical stall risk", "DIY Easy", "INR 1,000 - 8,500", "Inspect before long drives"],
  ["P0562", "electrical_charging", "System Voltage Low", "Critical", "Voltage below 12.2V while running, dim headlights, battery warning light.", ["Failing alternator or worn brushes", "Slipping or snapped serpentine belt", "Sulfated weak 12V battery", "Corroded ground strap"], ["Inspect serpentine drive belt tension", "Test alternator output at 2,000 RPM (should be 13.8-14.4V)", "Clean battery terminals and load-test battery", "Repair or replace alternator"], "Risk of sudden electrical shutdown", "Workshop Required", "INR 4,500 - 14,000", "Inspect immediately; car may stall once battery drains"],
  ["P0563", "electrical_charging", "System Voltage High", "Critical", "Voltage above 15.2V, bright flickering bulbs, risk of ECU damage.", ["Failed alternator voltage regulator"], ["Test charging voltage immediately", "Replace alternator voltage regulator"], "Risk of frying ECU and battery", "Workshop Required", "INR 4,500 - 13,500", "STOP / Do not drive above 15.5V"],

  // ECU, Transmission & Drivetrain (P06xx - P07xx)
  ["P0600", "ecu_can_bus", "Serial Communication Link Malfunction", "High", "Multiple warning lights, intermittent limp mode.", ["Low system voltage", "Corroded ECU ground", "CAN bus interference"], ["Verify 12V battery and grounds", "Inspect ECU main connector"], "Module communication loss", "Workshop Required", "INR 2,500 - 12,000", "Inspect promptly"],
  ["P0606", "ecu_can_bus", "ECM / PCM Processor Fault", "Critical", "Stalling, limp mode, no-start.", ["Unstable power supply to ECU", "Internal ECU fault"], ["Check ECU power relays and ground straps", "Reflash or diagnose ECU"], "Critical control failure", "Workshop Required", "INR 5,000 - 30,000", "Have inspected immediately"],
  ["P0620", "electrical_charging", "Generator / Alternator Control Circuit", "High", "Battery light on, inconsistent charging.", ["Broken alternator control wire", "Faulty alternator"], ["Inspect alternator plug and sense wire", "Bench-test alternator"], "Battery drain risk", "Workshop Required", "INR 3,000 - 12,500", "Inspect soon"],
  ["P0685", "electrical_charging", "ECM / PCM Power Relay Control Circuit Open", "Critical", "Intermittent no-start or sudden power cut.", ["Failing main ECU relay", "Corroded fuse box pin"], ["Replace main ECM relay", "Inspect fuse box terminals"], "No-start risk", "DIY Easy", "INR 600 - 3,000", "Replace relay promptly"],
  ["P0700", "engine_core", "Transmission Control System (MIL Request)", "High", "Transmission locked in limp gear, harsh shifts.", ["Specific TCM fault stored", "Low transmission fluid"], ["Scan TCM module for companion P07xx codes", "Check ATF level"], "-12% drivetrain efficiency", "Workshop Required", "INR 2,500 - 15,000", "Drive gently to workshop"],
  ["P0715", "engine_core", "Input / Turbine Speed Sensor Circuit", "High", "Harsh shifting or stuck in 3rd gear.", ["Failed input speed sensor", "Damaged wiring"], ["Inspect transmission harness", "Replace turbine speed sensor"], "-10% drivetrain efficiency", "Workshop Required", "INR 3,500 - 10,000", "Avoid highway speeds"],
  ["P0720", "engine_core", "Output Speed Sensor Circuit", "High", "Erratic shifts, incorrect speedometer.", ["Failed output speed sensor", "Metal shavings on sensor magnet"], ["Replace output speed sensor and inspect ATF"], "-10% drivetrain efficiency", "Workshop Required", "INR 3,500 - 10,000", "Inspect promptly"],
  ["P0730", "engine_core", "Incorrect Gear Ratio", "Critical", "Transmission slipping, high RPM without acceleration.", ["Low or burnt ATF", "Worn clutch packs", "Faulty shift solenoid"], ["Check ATF level and color immediately", "Service transmission fluid and solenoids"], "-20% efficiency & gearbox damage", "Workshop Required", "INR 6,000 - 35,000", "Minimize driving to avoid transmission damage"],
  ["P0741", "engine_core", "Torque Converter Clutch Solenoid Stuck Off", "Medium", "Higher highway RPM and reduced highway mileage.", ["Degraded ATF", "Sticking TCC solenoid"], ["Flush ATF and replace filter", "Test TCC solenoid"], "-10% highway fuel economy", "Workshop Required", "INR 4,500 - 16,000", "Safe to drive; schedule service"],
  ["P0750", "engine_core", "Shift Solenoid A Malfunction", "High", "Missing gears or delayed engagement.", ["Failed Shift Solenoid A", "Dirty ATF"], ["Change transmission fluid", "Replace Shift Solenoid A"], "-12% drivetrain efficiency", "Workshop Required", "INR 4,000 - 14,000", "Inspect promptly"],

  // VVT, DPF & Modern Powertrain (P00xx, P2xxx)
  ["P0010", "engine_core", "Camshaft Position Actuator Circuit (Bank 1)", "Medium", "Rough idle, sluggish low-end torque.", ["Low or dirty engine oil", "Failed VVT oil control solenoid"], ["Check oil level and change dirty oil", "Clean or replace VVT solenoid"], "-8% fuel economy risk", "DIY Moderate", "INR 2,200 - 6,500", "Safe to drive; check oil level"],
  ["P0011", "engine_core", "Camshaft Position Timing Over-Advanced (Bank 1)", "High", "Rattle on startup, rough idle, poor mileage.", ["Sludge-clogged VVT solenoid", "Overdue oil change", "Stretched timing chain"], ["Perform engine oil and filter change immediately", "Clean VVT solenoid screen"], "-10% fuel economy risk", "Workshop Required", "INR 2,500 - 12,000", "Check oil level now; inspect soon"],
  ["P0012", "engine_core", "Camshaft Position Timing Over-Retarded (Bank 1)", "High", "Sluggish acceleration, rough idle.", ["Low oil pressure", "Sticking VVT actuator"], ["Check oil level", "Clean/replace VVT solenoid"], "-10% fuel economy risk", "Workshop Required", "INR 2,500 - 12,000", "Inspect soon"],
  ["P0014", "engine_core", "Exhaust Camshaft Timing Over-Advanced", "Medium", "Reduced midrange power, elevated emissions.", ["Dirty engine oil", "Sticking exhaust VVT solenoid"], ["Change oil", "Replace exhaust VVT solenoid"], "-8% fuel economy risk", "DIY Moderate", "INR 2,500 - 7,500", "Safe to drive; service soon"],
  ["P0016", "engine_core", "Crankshaft / Camshaft Position Correlation", "Critical", "Hard start, metallic rattle, severe power loss.", ["Stretched or jumped timing chain/belt", "Failed cam phaser"], ["Do not rev engine", "Inspect timing chain tensioner and alignment immediately"], "Risk of valve-piston contact", "Workshop Required", "INR 8,000 - 28,000", "STOP / Inspect timing before driving"],
  ["P0030", "exhaust_emissions", "HO2S Heater Control Circuit (Bank 1 Sensor 1)", "Medium", "Slow closed-loop entry after cold start.", ["Open O2 heater circuit", "Blown O2 heater fuse"], ["Check fuse", "Replace upstream O2 sensor"], "-5% fuel economy risk", "DIY Moderate", "INR 3,000 - 7,200", "Safe to drive"],
  ["P0087", "fuel_air", "Fuel Rail / System Pressure Too Low", "Critical", "Engine cuts out under throttle, limp mode.", ["Clogged diesel/petrol fuel filter", "Failing high-pressure fuel pump", "Leaking fuel pressure regulator"], ["Replace fuel filter first", "Measure low-side and rail pressure", "Inspect HPFP"], "Sudden stall risk", "Workshop Required", "INR 3,000 - 22,000", "Avoid highway overtaking; inspect promptly"],
  ["P0088", "fuel_air", "Fuel Rail / System Pressure Too High", "High", "Knocking noise, rough idle, limp mode.", ["Sticking fuel pressure regulator", "Faulty rail pressure sensor"], ["Test pressure regulator valve", "Inspect return line"], "-10% efficiency & injector stress", "Workshop Required", "INR 3,500 - 16,000", "Inspect promptly"],
  ["P2002", "exhaust_emissions", "Diesel Particulate Filter (DPF) Efficiency Below Threshold", "High", "Reduced power, frequent regen cycles, warning light.", ["Soot-clogged DPF from short city trips", "Failed differential pressure sensor"], ["Check DPF differential pressure sensor hoses", "Run forced DPF regeneration or professional DPF cleaning"], "-15% fuel economy & limp mode risk", "Workshop Required", "INR 3,500 - 18,000", "Do not ignore; severe clogging locks engine in limp mode"],
  ["P2101", "intake_airflow", "Throttle Actuator Control Motor Range / Performance", "High", "Reduced Engine Power message, unresponsive pedal.", ["Heavy carbon deposits jamming throttle butterfly", "Failing electronic throttle body"], ["Clean electronic throttle body carefully", "Perform throttle relearn", "Replace throttle body if motor fails"], "Limp mode risk", "Workshop Required", "INR 2,500 - 14,000", "Drive cautiously; inspect immediately"],
  ["P2135", "intake_airflow", "TPS / Pedal Position Sensor A/B Voltage Correlation", "High", "Sudden drop to idle-only limp mode.", ["Failing throttle body position sensors", "Corroded connector pins"], ["Inspect throttle body connector", "Replace electronic throttle body"], "Sudden power loss risk", "Workshop Required", "INR 4,500 - 15,000", "Inspect immediately"],
  ["P2187", "fuel_air", "System Too Lean at Idle (Bank 1)", "High", "Rough idle, normal driving at highway speeds.", ["Small vacuum hose crack", "Leaking oil filler cap or PCV diaphragm"], ["Check oil cap and dipstick seal", "Smoke-test intake at idle"], "-10% city fuel economy", "DIY Moderate", "INR 1,200 - 5,500", "Safe to drive; fix soon"],
  ["P2188", "fuel_air", "System Too Rich at Idle (Bank 1)", "High", "Strong fuel smell at traffic lights.", ["Leaking EVAP purge valve", "Dripping fuel injector"], ["Test purge valve", "Check fuel trim at idle vs 2,500 RPM"], "-14% city fuel economy", "DIY Moderate", "INR 1,500 - 6,500", "Inspect soon"],
  ["P2270", "exhaust_emissions", "O2 Sensor Signal Biased/Stuck Lean (Bank 1 Sensor 2)", "Low", "Check Engine light on.", ["Exhaust leak near rear O2 sensor", "Failed Sensor 2"], ["Inspect exhaust gaskets", "Replace downstream O2 sensor"], "-3% fuel economy risk", "DIY Moderate", "INR 3,000 - 6,800", "Safe to drive"],

  // Chassis Codes (C0xxx)
  ["C0035", "mechanical_wear", "Left Front Wheel Speed Sensor Circuit", "High", "ABS and Traction Control lights illuminated.", ["Dirty tone ring", "Damaged front-left ABS sensor cable"], ["Inspect wheel sensor wire near strut", "Clean or replace LF ABS sensor"], "ABS disabled during panic braking", "DIY Moderate", "INR 1,800 - 5,500", "Brakes still work without ABS; drive cautiously in rain"],
  ["C0040", "mechanical_wear", "Right Front Wheel Speed Sensor Circuit", "High", "ABS and ESP warning lights on.", ["Broken RF ABS sensor wire", "Failed sensor"], ["Inspect RF wheel hub wiring", "Replace RF ABS sensor"], "ABS disabled", "DIY Moderate", "INR 1,800 - 5,500", "Drive cautiously; schedule repair"],
  ["C0045", "mechanical_wear", "Left Rear Wheel Speed Sensor Circuit", "High", "ABS warning light on.", ["Failed LR wheel speed sensor", "Damaged rear axle harness"], ["Inspect LR sensor wire", "Replace LR ABS sensor"], "ABS disabled", "DIY Moderate", "INR 1,800 - 5,500", "Drive cautiously; schedule repair"],
  ["C0050", "mechanical_wear", "Right Rear Wheel Speed Sensor Circuit", "High", "ABS warning light on.", ["Failed RR wheel speed sensor", "Corroded connector"], ["Inspect RR connector", "Replace RR ABS sensor"], "ABS disabled", "DIY Moderate", "INR 1,800 - 5,500", "Drive cautiously; schedule repair"],
  ["C0110", "mechanical_wear", "ABS Pump Motor Circuit Malfunction", "High", "ABS warning light; pump fails self-test.", ["Blown ABS pump fuse", "Failing ABS hydraulic motor"], ["Check high-amp ABS fuse", "Diagnose ABS module"], "ABS inactive", "Workshop Required", "INR 4,500 - 22,000", "Drive cautiously; inspect promptly"],
  ["C0242", "mechanical_wear", "PCM Indicated Traction Control Malfunction", "Medium", "ESP/TCS disabled due to active engine fault.", ["Companion engine P-code active"], ["Resolve active engine DTCs first"], "Traction control off", "DIY Easy", "INR 0 - 2,000", "Fix engine fault first"],
  ["C0550", "ecu_can_bus", "ABS / Chassis ECU Internal Malfunction", "High", "Persistent ABS/ESC lights.", ["Low battery voltage spike", "Failed ABS control unit"], ["Check battery voltage and grounds", "Inspect ABS module"], "Stability control off", "Workshop Required", "INR 6,000 - 28,000", "Inspect promptly"],

  // Body Codes (B0xxx / B1xxx)
  ["B0001", "ecu_can_bus", "Driver Frontal Stage 1 Airbag Deployment Control", "Critical", "SRS Airbag warning light illuminated.", ["Broken steering clock-spring", "Loose yellow SRS connector"], ["Do not probe airbag with multimeter", "Have workshop inspect clock-spring"], "Airbag may not deploy", "Workshop Required", "INR 3,500 - 12,000", "Safety critical: inspect SRS promptly"],
  ["B0020", "ecu_can_bus", "Left Side Airbag Deployment Control", "Critical", "SRS Airbag light on.", ["Loose under-seat yellow connector"], ["Check under-seat wiring with battery disconnected", "Workshop SRS scan"], "Side airbag disabled", "Workshop Required", "INR 1,500 - 8,000", "Safety critical: inspect promptly"],
  ["B0100", "ecu_can_bus", "Electronic Frontal Impact Sensor Fault", "Critical", "Airbag warning light on.", ["Corroded front crash sensor near radiator"], ["Inspect front bumper sensor connector", "Replace impact sensor"], "Frontal crash sensing impaired", "Workshop Required", "INR 3,000 - 9,500", "Inspect promptly"],
  ["B1000", "ecu_can_bus", "Body Control Module (BCM) Malfunction", "Medium", "Erratic central locking, wipers, or interior lights.", ["Low battery voltage", "Moisture in BCM"], ["Test 12V battery", "Inspect BCM connectors for water ingress"], "Accessory faults", "Workshop Required", "INR 3,500 - 15,000", "Safe if headlights/wipers work"],
  ["B1200", "electrical_charging", "Climate Control / Pushbutton Circuit Fault", "Low", "A/C controls unresponsive or intermittent.", ["Stuck switch", "Loose HVAC panel plug"], ["Reseat climate control harness"], "Comfort impact only", "DIY Easy", "INR 1,000 - 4,500", "Safe to drive"],
  ["B1318", "electrical_charging", "Battery Voltage Low (Body Module)", "High", "Slow cranking, dim cabin lights, multiple false codes.", ["Weak 12V battery", "Alternator undercharging"], ["Load-test 12V battery", "Check alternator output"], "No-start risk", "DIY Easy", "INR 4,000 - 7,500", "Inspect battery soon"],

  // Network / CAN Bus Codes (U0xxx)
  ["U0001", "ecu_can_bus", "High Speed CAN Communication Bus Fault", "Critical", "Multiple dashboard warning lights, gauges drop out.", ["Shorted CAN-H / CAN-L wire", "Water in connector", "Failing module pulling bus down"], ["Measure CAN bus resistance (should be ~60 ohms key-off)", "Inspect OBD port and main harness"], "Risk of limp mode / no-start", "Workshop Required", "INR 3,000 - 14,000", "Inspect immediately if gauges drop"],
  ["U0073", "ecu_can_bus", "Control Module Communication Bus A Off", "High", "Multiple warning lamps, intermittent communication loss.", ["Low battery voltage", "Damaged CAN harness"], ["Test battery voltage first", "Inspect CAN splices and grounds"], "Module offline risk", "Workshop Required", "INR 2,500 - 12,000", "Inspect promptly"],
  ["U0100", "ecu_can_bus", "Lost Communication With ECM / PCM A", "Critical", "Crank no-start or sudden stall; other modules cannot reach engine ECU.", ["Blown ECM fuse or relay", "Weak battery", "Open CAN bus wire"], ["Check ECM fuse and relay", "Inspect battery voltage and ECU ground"], "No-start / stall hazard", "Workshop Required", "INR 2,000 - 12,000", "Inspect immediately"],
  ["U0101", "ecu_can_bus", "Lost Communication With TCM (Transmission)", "High", "Gear indicator blank, stuck in fail-safe gear.", ["Blown TCM fuse", "Corroded transmission plug"], ["Check TCM fuse", "Inspect TCM connector for oil/water"], "Transmission limp mode", "Workshop Required", "INR 2,500 - 12,000", "Drive cautiously to workshop"],
  ["U0121", "ecu_can_bus", "Lost Communication With ABS Control Module", "High", "ABS, ESC, and Brake warning lights on.", ["Blown ABS fuse", "Corroded ABS connector"], ["Check ABS fuses", "Inspect ABS wiring harness"], "ABS / ESC offline", "Workshop Required", "INR 2,000 - 10,000", "Drive cautiously; inspect promptly"],
  ["U0131", "ecu_can_bus", "Lost Communication With Power Steering (EPS)", "Critical", "Heavy steering effort, EPS warning light.", ["Low alternator voltage", "Blown EPS high-amp fuse", "Failed EPS rack module"], ["Check battery/alternator voltage", "Inspect EPS fuse"], "Heavy manual steering", "Workshop Required", "INR 3,500 - 18,000", "Drive with caution; inspect immediately"],
  ["U0140", "ecu_can_bus", "Lost Communication With Body Control Module (BCM)", "Medium", "Wipers, indicators, or locks behave erratically.", ["Low voltage", "Loose BCM plug"], ["Check battery and BCM fuses"], "Body electronics affected", "Workshop Required", "INR 2,000 - 9,000", "Check lights/wipers before driving"],
  ["U0151", "ecu_can_bus", "Lost Communication With Restraints (Airbag) Module", "High", "SRS Airbag light stays on.", ["Blown SRS fuse", "Faulty airbag module"], ["Check SRS fuse", "Workshop SRS diagnostics"], "Airbags inactive", "Workshop Required", "INR 2,500 - 12,000", "Inspect promptly"],
  ["U0155", "ecu_can_bus", "Lost Communication With Instrument Panel Cluster", "Medium", "Cluster gauges freeze or reset.", ["Low battery voltage", "Loose cluster plug"], ["Test 12V battery", "Inspect cluster fuse"], "Gauge blackout risk", "Workshop Required", "INR 2,000 - 9,500", "Inspect soon"],
  ["U0401", "ecu_can_bus", "Invalid Data Received From ECM / PCM", "Medium", "ESP or cruise control disabled.", ["Active engine P-code triggering secondary U-code"], ["Diagnose and fix engine P-codes first"], "Secondary fault", "DIY Easy", "INR 0 - 2,000", "Resolve engine codes first"],
  ["U0415", "ecu_can_bus", "Invalid Data Received From ABS Module", "Medium", "Traction control warning light.", ["Wheel speed sensor fault inside ABS"], ["Scan ABS for C00xx wheel sensor codes"], "Traction control limited", "Workshop Required", "INR 1,800 - 6,500", "Inspect soon"],
];

export const DTC_DATABASE: Record<string, DtcKnowledgeEntry> = Object.fromEntries(
  COMPACT_DTC_LIST.map((row) => [
    row[0],
    {
      code: row[0],
      subsystem: row[1],
      title: row[2],
      severity: row[3],
      symptoms: row[4],
      rootCauses: row[5],
      recommendedRepairs: row[6],
      efficiencyImpact: row[7],
      diyDifficulty: row[8],
      estimatedCostINR: row[9],
      safetyVerdict: row[10],
    },
  ])
);

export const DTC_COUNT = COMPACT_DTC_LIST.length;

export function lookupDtc(rawCode: string): DtcKnowledgeEntry {
  const code = rawCode.trim().toUpperCase();
  if (DTC_DATABASE[code]) {
    return DTC_DATABASE[code];
  }

  // Intelligent prefix fallback decoder
  if (/^P030\d$/.test(code)) {
    const cyl = code[4];
    return {
      code,
      subsystem: "ignition_combustion",
      title: `Cylinder ${cyl} Misfire Detected`,
      severity: "High",
      symptoms: "Rough idle, engine vibration, hesitation under load.",
      rootCauses: [
        `Worn spark plug on cylinder ${cyl}`,
        `Failing ignition coil on cylinder ${cyl}`,
        "Fuel injector imbalance",
      ],
      recommendedRepairs: [
        `Swap ignition coil from cylinder ${cyl} to another cylinder to verify`,
        `Inspect and replace cylinder ${cyl} spark plug`,
      ],
      efficiencyImpact: "-14% fuel economy risk",
      diyDifficulty: "DIY Moderate",
      estimatedCostINR: "INR 1,500 - 5,500",
      safetyVerdict: "Avoid hard acceleration; stop if Check Engine light flashes",
    };
  }

  if (code.startsWith("P01") || code.startsWith("P02")) {
    return {
      code,
      subsystem: "fuel_air",
      title: `Fuel & Air Metering Fault (${code})`,
      severity: "Medium",
      symptoms: "Uneven idle, elevated fuel trims, reduced fuel efficiency.",
      rootCauses: [
        "Intake vacuum leak or dirty MAF/MAP sensor",
        "Fuel pressure or injector delivery deviation",
      ],
      recommendedRepairs: [
        "Inspect intake hoses and air filter",
        "Verify live STFT/LTFT and fuel rail pressure in Car Buddy",
      ],
      efficiencyImpact: "-10% fuel economy risk",
      diyDifficulty: "DIY Moderate",
      estimatedCostINR: "INR 1,500 - 6,500",
      safetyVerdict: "Safe for short trips; schedule diagnostics",
    };
  }

  if (code.startsWith("P04")) {
    return {
      code,
      subsystem: "exhaust_emissions",
      title: `Auxiliary Emissions Control Fault (${code})`,
      severity: "Medium",
      symptoms: "Check Engine light on; potential PUC/emissions readiness failure.",
      rootCauses: [
        "EVAP, EGR, or catalytic converter monitoring deviation",
        "Exhaust leak or aged oxygen sensor",
      ],
      recommendedRepairs: [
        "Inspect fuel cap, EVAP hoses, and exhaust manifold",
        "Check readiness monitors in /scan",
      ],
      efficiencyImpact: "-6% emissions & fuel efficiency risk",
      diyDifficulty: "DIY Moderate",
      estimatedCostINR: "INR 2,000 - 12,000",
      safetyVerdict: "Safe to drive; resolve before emissions test",
    };
  }

  if (code.startsWith("P05")) {
    return {
      code,
      subsystem: "electrical_charging",
      title: `Vehicle Speed, Idle, or Voltage Control Fault (${code})`,
      severity: "Medium",
      symptoms: "Unstable idle, voltage warning, or speed sensor drop.",
      rootCauses: ["Sensor circuit fault", "Battery or charging instability"],
      recommendedRepairs: [
        "Verify live charging voltage (13.6-14.4V)",
        "Inspect idle control and speed sensor connectors",
      ],
      efficiencyImpact: "-6% drivability impact",
      diyDifficulty: "DIY Moderate",
      estimatedCostINR: "INR 1,500 - 6,500",
      safetyVerdict: "Inspect promptly",
    };
  }

  if (code.startsWith("P06") || code.startsWith("U")) {
    return {
      code,
      subsystem: "ecu_can_bus",
      title: `ECU / CAN Bus Network Communication Fault (${code})`,
      severity: "High",
      symptoms: "Multiple warning lamps or intermittent module communication loss.",
      rootCauses: [
        "Weak 12V battery causing voltage sag",
        "Corroded ground or CAN bus harness fault",
      ],
      recommendedRepairs: [
        "Load-test 12V battery and inspect main ground straps",
        "Scan all ECU modules and check CAN bus wiring",
      ],
      efficiencyImpact: "Module communication degradation",
      diyDifficulty: "Workshop Required",
      estimatedCostINR: "INR 2,500 - 12,000",
      safetyVerdict: "Inspect promptly",
    };
  }

  if (code.startsWith("C")) {
    return {
      code,
      subsystem: "mechanical_wear",
      title: `Chassis / ABS / Stability Fault (${code})`,
      severity: "High",
      symptoms: "ABS or Traction Control warning light illuminated.",
      rootCauses: ["Wheel speed sensor or chassis wiring issue"],
      recommendedRepairs: [
        "Inspect wheel speed sensor cables and brake fluid level",
        "Run dedicated ABS scan",
      ],
      efficiencyImpact: "Electronic braking assist limited",
      diyDifficulty: "Workshop Required",
      estimatedCostINR: "INR 2,000 - 8,500",
      safetyVerdict: "Drive cautiously in wet conditions",
    };
  }

  if (code.startsWith("B")) {
    return {
      code,
      subsystem: "ecu_can_bus",
      title: `Body Control / Cabin System Fault (${code})`,
      severity: "Medium",
      symptoms: "Cabin electronics, lighting, or SRS warning indicator.",
      rootCauses: ["Connector fault or low 12V battery"],
      recommendedRepairs: [
        "Inspect related cabin fuse and battery voltage",
        "Consult workshop if SRS airbag light is active",
      ],
      efficiencyImpact: "Minimal fuel economy impact",
      diyDifficulty: "Workshop Required",
      estimatedCostINR: "INR 1,500 - 7,500",
      safetyVerdict: "Inspect promptly if SRS warning is active",
    };
  }

  return {
    code,
    subsystem: "engine_core",
    title: `Powertrain Diagnostic Code (${code})`,
    severity: "Medium",
    symptoms: "Check Engine light illuminated; possible drivability change.",
    rootCauses: ["Manufacturer-specific sensor or actuator deviation"],
    recommendedRepairs: [
      "Capture live freeze-frame metrics in /scan",
      "Cross-check manufacturer service manual for exact sub-circuit",
    ],
    efficiencyImpact: "-5% to -10% potential efficiency impact",
    diyDifficulty: "Workshop Required",
    estimatedCostINR: "INR 1,500 - 8,000",
    safetyVerdict: "Safe for light driving unless MIL is flashing",
  };
}
