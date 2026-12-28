type Field = [
  nl: string,
  en: string,
  unit: string,
  initial: number | string,
  domain?: "signed" | "nonnegative" | "percent",
];
type Model = {
  fields: Record<string, Field>;
  targets: string[];
  outputs: string[];
  formula: string;
  scope: [string, string];
  reference: [string, string];
  compute: (
    target: string,
    v: Record<string, number>,
  ) => Record<string, number> | "index" | "singular" | "length";
};

export const advancedModels: Record<string, Model> = {
  "combined-shaft": {
    fields: {
      bending: ["Buigmoment M", "Bending moment M", "N·m", 100, "nonnegative"],
      torque: ["Torsiekoppel T", "Torque T", "N·m", 80, "nonnegative"],
      diameter: ["Asdiameter d", "Shaft diameter d", "mm", 25],
      stress: ["Von Mises-spanning σᵥ", "Von Mises stress σᵥ", "MPa", ""],
      normal: ["Buigspanning σ", "Bending stress σ", "MPa", 0],
      shear: ["Torsiespanning τ", "Torsional stress τ", "MPa", 0],
    },
    targets: ["stress", "diameter"],
    outputs: ["normal", "shear"],
    formula: "σ = 32M/(πd³) · τ = 16T/(πd³) · σᵥ = √(σ² + 3τ²) · M, T → N·mm",
    scope: [
      "Massieve ronde as, statische piekbelasting in één doorsnede. Gebruik bij maatkeuze de toelaatbare spanning inclusief veiligheidsmarge. Toets vermoeiing, kerfwerking, axiale kracht en doorbuiging apart.",
      "Solid round shaft, static peak loading at one section. For sizing enter allowable stress including the safety margin. Check fatigue, stress concentrations, axial loads and deflection separately.",
    ],
    reference: [
      "Iowa State University · ME 325",
      "https://www.engineering.iastate.edu/~gkstarns/me325/Lecture29.PDF",
    ],
    compute(target, v) {
      const b = (32000 * v.bending) / Math.PI,
        t = (16000 * v.torque) / Math.PI;
      const eq = Math.hypot(b, Math.sqrt(3) * t);
      if (target === "diameter" && eq === 0) return "singular";
      const diameter = target === "diameter" ? Math.cbrt(eq / v.stress) : v.diameter;
      const cube = diameter ** 3;
      return { diameter, stress: eq / cube, normal: b / cube, shear: t / cube };
    },
  },
  spring: {
    fields: {
      wire: ["Draaddiameter d", "Wire diameter d", "mm", 3],
      mean: ["Gemiddelde veerdiameter D", "Mean coil diameter D", "mm", 24],
      active: ["Actieve windingen n", "Active coils n", "", 8],
      modulus: ["Glijdingsmodulus G", "Shear modulus G", "MPa", 79000],
      stroke: ["Indrukking s", "Compression s", "mm", 10],
      force: ["Veerkracht F", "Spring force F", "N", 75],
      rate: ["Veerconstante k", "Spring rate k", "N/mm", 0],
      index: ["Veerindex C", "Spring index C", "", 0],
      shear: ["Schuifspanning (Wahl)", "Shear stress (Wahl)", "MPa", 0],
    },
    targets: ["force", "stroke", "wire"],
    outputs: ["rate", "index", "shear"],
    formula: "k = Gd⁴/(8D³n) · F = ks · C = D/d · K = (4C − 1)/(4C − 4) + 0.615/C · τ = 8KFD/(πd³)",
    scope: [
      "Cilindrische drukveer van ronde draad, kleine spoed, lineair vanaf vrije lengte. Deze voorselectie beperkt C tot 4–12. Controleer materiaalsterkte, bloklengte, knik en vermoeiing apart.",
      "Round-wire helical compression spring, small pitch, linear from free length. This screening tool limits C to 4–12. Check material strength, solid height, buckling and fatigue separately.",
    ],
    reference: [
      "Autodesk Inventor · Compression springs",
      "https://help.autodesk.com/cloudhelp/2023/ENU/Inventor-Help/files/GUID-B608A803-5CA2-48FE-8A44-D5F58E5F9999.htm",
    ],
    compute(target, v) {
      const scale = v.modulus / (8 * v.mean ** 3 * v.active);
      const wire = target === "wire" ? (v.force / v.stroke / scale) ** 0.25 : v.wire;
      const index = v.mean / wire;
      if (index < 4 - 1e-12 || index > 12 + 1e-12) return "index";
      const rate = scale * wire ** 4;
      const force = target === "force" ? rate * v.stroke : v.force;
      const factor = (4 * index - 1) / (4 * index - 4) + 0.615 / index;
      return {
        wire,
        rate,
        force,
        stroke: force / rate,
        index,
        shear: (8 * factor * force * v.mean) / (Math.PI * wire ** 3),
      };
    },
  },
  weld: {
    fields: {
      load: ["Langskracht F", "Longitudinal load F", "kN", 12],
      throat: ["Keelhoogte a", "Throat thickness a", "mm", 4],
      length: ["Effectieve lengte per las L", "Effective length per weld L", "mm", 100],
      welds: ["Aantal gelijke lassen n", "Number of equal welds n", "", 1],
      shear: ["Gemiddelde schuifspanning τ", "Average shear stress τ", "MPa", ""],
      area: ["Effectief keeloppervlak A", "Effective throat area A", "mm²", 0],
    },
    targets: ["shear", "throat", "length"],
    outputs: ["area"],
    formula: "A = naL · τ = 1000F/A · F [kN], A [mm²]",
    scope: [
      "Hoeklassen met gelijke a-maat en een centrische belasting evenwijdig aan de lassen. Veronderstelt gelijkmatige afschuiving. Gebruik een onderbouwde toelaatbare spanning. Geen normtoets. Controleer excentriciteit, effectieve lengte, basismateriaal en vermoeiing apart.",
      "Fillet welds of equal throat thickness under concentric loading parallel to the welds. Assumes uniform shear. Supply a justified allowable stress. No code check. Verify eccentricity, effective length, parent metal and fatigue separately.",
    ],
    reference: [
      "SCI P362 · Fillet welds",
      "https://steelconstruction.info/upload/Wiki-Files/6/6a/SCI_P362.pdf#page=89",
    ],
    compute(target, v) {
      const area = target === "shear" ? v.welds * v.throat * v.length : (1000 * v.load) / v.shear;
      return {
        area,
        shear: (1000 * v.load) / area,
        throat: target === "throat" ? area / (v.welds * v.length) : v.throat,
        length: target === "length" ? area / (v.welds * v.throat) : v.length,
      };
    },
  },
  conveyor: {
    fields: {
      payload: ["Productmassa", "Payload", "kg", 50, "nonnegative"],
      belt: [
        "Overige equivalente bewegende massa",
        "Other equivalent moving mass",
        "kg",
        20,
        "nonnegative",
      ],
      resistance: ["Totale loopweerstand R", "Total running resistance R", "N", 80, "nonnegative"],
      acceleration: ["Versnelling a", "Acceleration a", "m/s²", 0.5, "nonnegative"],
      diameter: ["Effectieve trommeldiameter D", "Effective drum diameter D", "mm", 100],
      speed: ["Bandsnelheid v", "Belt speed v", "m/s", 0.5],
      rpm: ["Trommeltoerental n", "Drum speed n", "rpm", 100],
      efficiency: ["Aandrijfrendement η", "Drive efficiency η", "%", 85, "percent"],
      force: ["Trekkracht bij versnellen F", "Tractive force during acceleration F", "N", 0],
      torque: ["Trommelkoppel bij versnellen T", "Drum torque during acceleration T", "N·m", 0],
      power: ["Trommelvermogen bij versnellen", "Drum power during acceleration", "kW", 0],
      motor: [
        "Motorasvermogen bij versnellen P",
        "Motor shaft power during acceleration P",
        "kW",
        0.1,
      ],
      runningTorque: ["Continu trommelkoppel", "Continuous drum torque", "N·m", 0],
      runningMotor: ["Continu motorasvermogen", "Continuous motor shaft power", "kW", 0],
    },
    targets: ["motor", "rpm", "speed"],
    outputs: ["force", "torque", "power", "runningTorque", "runningMotor"],
    formula: "v = πDn/60000 · F = R + ma · T = FD/2000 · P = Fv/(1000η) · D [mm], η = %/100",
    scope: [
      "Horizontaal, zonder slip, op het gekozen werkpunt. Tel band en omgerekende draaiende massa op bij de productmassa. Geef de totale loopweerstand bij die belasting op. Vermogen bij de opgegeven snelheid, continu met a = 0. Controleer losbreekkoppel, grip, inschakelduur en bedrijfsfactor apart.",
      "Horizontal, no slip, at the selected operating point. Include belt and reflected rotating inertia in the other moving mass. Enter total resistance at that load. Power at the specified speed, continuous operation with a = 0. Check breakaway torque, traction, duty cycle and service factor separately.",
    ],
    reference: [
      "Interroll · RollerDrive EC5000",
      "https://www.interroll.com/fileadmin/Downloads/User_Manuals/RollerDrive/User_Manual_EC5000_EN.pdf#page=44",
    ],
    compute(target, v) {
      const force = v.resistance + (v.payload + v.belt) * v.acceleration;
      const speed = target === "speed" ? (Math.PI * v.diameter * v.rpm) / 60000 : v.speed;
      const power = (force * speed) / 1000;
      return {
        speed,
        rpm: (60000 * speed) / (Math.PI * v.diameter),
        force,
        torque: (force * v.diameter) / 2000,
        power,
        motor: power / (v.efficiency / 100),
        runningMotor: (v.resistance * speed) / (10 * v.efficiency),
        runningTorque: (v.resistance * v.diameter) / 2000,
      };
    },
  },
  "thermal-expansion": {
    fields: {
      length: ["Beginlengte L", "Initial length L", "mm", 1000],
      alpha: ["Uitzettingscoëfficiënt α", "Expansion coefficient α", "µm/(m·K)", 12, "signed"],
      reference: ["Referentiecoëfficiënt β", "Reference coefficient β", "µm/(m·K)", 0, "signed"],
      temperature: ["Temperatuurverschil ΔT", "Temperature change ΔT", "K", 50, "signed"],
      growth: ["Lengteverandering ΔL", "Length change ΔL", "mm", 0.6, "signed"],
      final: ["Eindlengte", "Final length", "mm", 0],
      difference: ["Verschil t.o.v. referentie", "Growth relative to reference", "mm", 0],
      gap: ["Minimale thermische speling", "Minimum thermal gap", "mm", 0],
    },
    targets: ["growth", "temperature", "length"],
    outputs: ["final", "difference", "gap"],
    formula: "ΔL = αLΔT × 10⁻⁶ · δ = (α − β)LΔT × 10⁻⁶ · g = max(0, δ)",
    scope: [
      "Vrije lineaire uitzetting met constante gemiddelde coëfficiënten. Referentie met dezelfde beginlengte en ΔT, β = 0 voor een vaste aanslag. Positief verschil sluit de spleet. Voeg toleranties en montagevrijheid apart toe.",
      "Free linear expansion with constant mean coefficients. Reference has the same initial length and ΔT, β = 0 for a fixed stop. Positive relative growth closes the gap. Add tolerances and assembly clearance separately.",
    ],
    reference: [
      "OpenStax · University Physics 2, §1.3",
      "https://assets.openstax.org/oscms-prodcms/media/documents/university-physics-volume-2_-_WEB.pdf#page=23",
    ],
    compute(target, v) {
      const divisor = v.alpha * (target === "length" ? v.temperature : v.length);
      if (target !== "growth" && divisor === 0) return "singular";
      const temperature = target === "temperature" ? (1e6 * v.growth) / divisor : v.temperature;
      const length = target === "length" ? (1e6 * v.growth) / divisor : v.length;
      const growth = (v.alpha * length * temperature) / 1e6;
      const difference = ((v.alpha - v.reference) * length * temperature) / 1e6;
      if (length <= 0 || length + growth <= 0 || 1 + (v.reference * temperature) / 1e6 <= 0)
        return "length";
      return {
        growth,
        temperature,
        length,
        final: length + growth,
        difference,
        gap: Math.max(0, difference),
      };
    },
  },
};

export function fieldKeys(id: string, target: string) {
  const model = advancedModels[id];
  const outputs = [target, ...model.outputs];
  if (id === "conveyor") outputs.push(target === "motor" ? "rpm" : "motor");
  const inputs = Object.keys(model.fields).filter((key) => !outputs.includes(key));
  return { inputs, outputs };
}

export function evaluateAdvanced(id: string, target: string, raw: Record<string, string>) {
  const model = advancedModels[id];
  if (!Object.hasOwn(advancedModels, id) || !model.targets.includes(target))
    return { error: "mode" } as const;
  const { inputs, outputs } = fieldKeys(id, target);
  const values: Record<string, number> = {};
  const errors: Record<string, string> = {};
  for (const key of inputs) {
    const text = raw[key]?.trim().replace(",", ".") ?? "";
    const n = Number(text);
    const domain = model.fields[key][4];
    if (!/^[-+]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(text) || !Number.isFinite(n))
      errors[key] = "number";
    else if (
      Math.abs(n) > 1e12 ||
      (Math.abs(n) < 1e-12 && (n !== 0 || /[1-9]/.test(text.split(/[eE]/)[0])))
    )
      errors[key] = "range";
    else if (domain === "percent" && (n <= 0 || n > 100)) errors[key] = "percent";
    else if (domain === "nonnegative" && n < 0) errors[key] = "nonnegative";
    else if (key === "welds" && !Number.isSafeInteger(n)) errors[key] = "integer";
    else if (!domain && n <= 0) errors[key] = "positive";
    values[key] = n;
  }
  if (Object.keys(errors).length) return { errors } as const;
  const result = model.compute(target, values);
  if (typeof result === "string") return { error: result } as const;
  if (outputs.some((k) => !Number.isFinite(result[k]))) return { error: "range" } as const;
  return { result } as const;
}

// Nominal closed and ground ends. At contact the linear spring model stops.
export function springTravel(
  wire: number,
  stroke: number,
  active: number,
  total: number,
  free: number,
) {
  if (
    ![wire, stroke, active, total, free].every((n) => Number.isFinite(n) && n > 0) ||
    total <= active
  )
    return null;
  const solid = wire * total;
  const remaining = free - solid - stroke;
  return { solid, remaining, blocked: remaining <= 1e-12 * Math.max(free, solid, stroke) };
}

// Same datum and constant expansion coefficients as the single-temperature model.
export function thermalClearance(
  length: number,
  alpha: number,
  beta: number,
  start: number,
  low: number,
  high: number,
  initialGap: number,
) {
  if (
    ![length, alpha, beta, start, low, high, initialGap].every(Number.isFinite) ||
    length <= 0 ||
    low < -273.15 ||
    start < low ||
    start > high ||
    initialGap < 0
  )
    return null;
  const changes = [low - start, high - start];
  if (changes.some((dt) => [alpha, beta].some((c) => 1 + (c * dt) / 1e6 <= 0))) return null;
  const critical = alpha >= beta ? high : low;
  const closure = ((alpha - beta) * length * (critical - start)) / 1e6;
  // Include the reference point. Treat numerical noise at contact as zero.
  const remaining = initialGap - closure;
  const roundoff =
    8 *
    Number.EPSILON *
    Math.max(
      initialGap,
      Math.abs(closure),
      (Math.abs(alpha - beta) * length * (Math.abs(critical) + Math.abs(start))) / 1e6,
      (Math.max(Math.abs(alpha), Math.abs(beta)) * length * Math.abs(critical - start)) / 1e6,
    );
  return { critical, remaining: Math.abs(remaining) <= roundoff ? 0 : remaining };
}
