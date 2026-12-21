import { DrivePowerCalc, TransmissionCalc } from "@/components/quick-drive";
import { MacrosCalc } from "@/components/calculators/macros-calc";
import { lazy, type ComponentType } from "react";
const FitTolerancesCalc = lazy(() =>
  import("@/components/calculators/fit-tolerances-calc").then((m) => ({
    default: m.FitTolerancesCalc,
  })),
);
const KeywaysCalc = lazy(() =>
  import("@/components/calculators/keyways-calc").then((m) => ({ default: m.KeywaysCalc })),
);
const BucklingCalc = lazy(() =>
  import("@/components/calculators/buckling-calc").then((m) => ({ default: m.BucklingCalc })),
);
const UnitsCalc = lazy(() =>
  import("@/components/toolkit/eenheden-calc").then((m) => ({ default: m.EenhedenCalc })),
);
const PneumaticCylinderCalc = lazy(() =>
  import("@/components/calculators/pneumatic-cylinder-calc").then((m) => ({
    default: m.PneumaticCylinderCalc,
  })),
);
const MotorSpecificationCalc = lazy(() =>
  import("@/components/toolkit/motor-calc").then((m) => ({ default: m.MotorCalc })),
);
const BeamDeflectionCalc = lazy(() =>
  import("@/components/calculators/beam-deflection-calc").then((m) => ({
    default: m.BeamDeflectionCalc,
  })),
);
const BearingLifeCalc = lazy(() =>
  import("@/components/calculators/bearing-life-calc").then((m) => ({
    default: m.BearingLifeCalc,
  })),
);
const BoltedJointCalc = lazy(() =>
  import("@/components/calculators/bolted-joint-calc").then((m) => ({
    default: m.BoltedJointCalc,
  })),
);
const EdgesCalc = lazy(() =>
  import("@/components/calculators/edges-calc").then((m) => ({ default: m.EdgesCalc })),
);
const Iso2768Calc = lazy(() =>
  import("@/components/calculators/iso2768-calc").then((m) => ({ default: m.Iso2768Calc })),
);
const BearingFitsCalc = lazy(() =>
  import("@/components/calculators/bearing-fits-calc").then((m) => ({
    default: m.BearingFitsCalc,
  })),
);
const SeegerGroovesCalc = lazy(() =>
  import("@/components/calculators/seeger-grooves-calc").then((m) => ({
    default: m.SeegerGroovesCalc,
  })),
);
const FastenersCalc = lazy(() =>
  import("@/components/calculators/fasteners-calc").then((m) => ({ default: m.FastenersCalc })),
);
const OringGroovesCalc = lazy(() =>
  import("@/components/calculators/o-ring-grooves-calc").then((m) => ({
    default: m.OringGroovesCalc,
  })),
);
const ShaftDiameterCalc = lazy(() =>
  import("@/components/calculators/shaft-diameter-calc").then((m) => ({
    default: m.ShaftDiameterCalc,
  })),
);
const CadResourcesCalc = lazy(() =>
  import("@/components/calculators/cad-resources-calc").then((m) => ({
    default: m.CadResourcesCalc,
  })),
);
function registerModels(Model: ComponentType<{ id: string }>, ids: string[]) {
  return Object.fromEntries(ids.map((id) => [id, () => <Model id={id} />]));
}

/** Maps a live tool's id (see lib/tools.ts) to its calculator component. */
export const CALCULATOR_REGISTRY: Record<string, ComponentType> = {
  "drive-power": DrivePowerCalc,
  transmission: TransmissionCalc,
  "fit-tolerances": FitTolerancesCalc,
  keyways: KeywaysCalc,
  buckling: BucklingCalc,
  units: UnitsCalc,
  "pneumatic-cylinder": PneumaticCylinderCalc,
  "motor-specification": MotorSpecificationCalc,
  "beam-deflection": BeamDeflectionCalc,
  "bearing-life": BearingLifeCalc,
  "bolted-joint": BoltedJointCalc,
  edges: EdgesCalc,
  "iso-2768": Iso2768Calc,
  "bearing-fits": BearingFitsCalc,
  "seeger-grooves": SeegerGroovesCalc,
  fasteners: FastenersCalc,
  "o-ring-grooves": OringGroovesCalc,
  "shaft-diameter": ShaftDiameterCalc,
  ...registerModels(
    lazy(() =>
      import("@/components/calculators/design-tools").then((m) => ({ default: m.DesignTool })),
    ),
    ["tolerance-stack", "material-weight", "threads", "profile-selector", "pneumatic-flow"],
  ),
  ...registerModels(
    lazy(() =>
      import("@/components/calculators/advanced-tools").then((m) => ({ default: m.AdvancedTool })),
    ),
    ["combined-shaft", "spring", "weld", "conveyor", "thermal-expansion"],
  ),
  measurement: lazy(() =>
    import("@/components/calculators/measurement").then((m) => ({ default: m.Measurement })),
  ),
  roughness: lazy(() =>
    import("@/components/calculators/roughness").then((m) => ({ default: m.Roughness })),
  ),
  machining: lazy(() =>
    import("@/components/calculators/machining").then((m) => ({ default: m.Machining })),
  ),
  "bolt-circle": lazy(() =>
    import("@/components/calculators/machining").then((m) => ({ default: m.BoltCircle })),
  ),
  taper: lazy(() =>
    import("@/components/calculators/machining").then((m) => ({ default: m.Taper })),
  ),
  "thread-id": lazy(() =>
    import("@/components/calculators/thread-id").then((m) => ({ default: m.ThreadId })),
  ),
  "bolt-length": lazy(() =>
    import("@/components/calculators/bolt-length").then((m) => ({ default: m.BoltLength })),
  ),
  "cad-resources": CadResourcesCalc,
  macros: MacrosCalc,
};
