export type ScenarioClaimCategory =
  | "reported_observation"
  | "unverified_claim"
  | "analysis";

export interface ScenarioSourceV1 {
  source_id: string;
  kind: "fictional_fixture" | "public_report";
  title: string;
  publisher: string;
  reference: string;
  published_at: string;
  retrieved_at: string;
  license: string;
}

export interface ScenarioClaimV1 {
  claim_id: string;
  statement: string;
  category: ScenarioClaimCategory;
  confidence: number;
  source_ids: string[];
}

export interface ScenarioEventV1 {
  schema_version: "1.0.0";
  event_id: string;
  occurred_at: string;
  raw_source_payload_included: false;
  provenance: {
    source_kind: "fictional_fixture" | "public_sources";
    normalization_note: string;
    sources: ScenarioSourceV1[];
  };
  topic: {
    domain:
      | "regional_resilience"
      | "infrastructure_resilience"
      | "ecological_stress"
      | "defensive_cybersecurity";
    tags: string[];
  };
  claims: ScenarioClaimV1[];
  open_uncertainties: string[];
  signals: {
    telemetry_gap: number;
    infrastructure_uncertainty: number;
    ecosystem_pressure: number;
  };
  simulation_targets: {
    ww3_college?: {
      enabled: boolean;
      focus: "diplomacy_and_resilience";
    };
    big_animal?: {
      enabled: boolean;
      focus: "ecology_and_societal_effects";
    };
    hacker_lab?: {
      enabled: boolean;
      mode: "isolated_defensive_tabletop";
      live_target_allowed: false;
    };
  };
}

export interface CaveReturnV1 {
  schema_version: "1.0.0";
  result_id: string;
  event_id: string;
  returned_at: string;
  outcomes: Array<{
    module_id: "ww3_college" | "big_animal" | "hacker_lab";
    status: "illustrative" | "completed" | "unavailable" | "not_run";
    summary: string;
    indicator_changes: Array<{
      indicator_id: string;
      before: number;
      after: number;
      rationale: string;
    }>;
    evidence_source_ids: string[];
    uncertainty_notes: string[];
  }>;
  cave_guidance: {
    quest_candidate_id: string;
    reflection_prompt: {
      prompt_id: string;
      text: string;
      related_claim_ids: string[];
    };
  };
}

export interface ScenarioLearningRecord {
  schemaVersion: "1.0.0";
  eventId: string;
  questId: string;
  selectedClaimId: string;
  promptId: string;
  savedAt: string;
  reflection: string;
}

export const scenarioEventFixture = {
  schema_version: "1.0.0",
  event_id: "evt-basin-resilience-01",
  occurred_at: "2026-12-02T18:00:00Z",
  raw_source_payload_included: false,
  provenance: {
    source_kind: "fictional_fixture",
    normalization_note:
      "Entirely fictional valley and reports; created for deterministic vertical-slice testing, not a live feed.",
    sources: [
      {
        source_id: "north-basin-bulletin",
        kind: "fictional_fixture",
        title: "North Basin Monitoring Bulletin",
        publisher: "North Basin Water Observatory (fictional)",
        reference: "fixture://shadow-wall/basin-resilience-01/source-a",
        published_at: "2026-12-02T18:10:00Z",
        retrieved_at: "2026-12-03T00:00:00Z",
        license: "fictional-fixture",
      },
      {
        source_id: "valley-cooperative-note",
        kind: "fictional_fixture",
        title: "Valley Cooperative Maintenance Note",
        publisher: "Valley Cooperative (fictional)",
        reference: "fixture://shadow-wall/basin-resilience-01/source-b",
        published_at: "2026-12-02T18:20:00Z",
        retrieved_at: "2026-12-03T00:00:00Z",
        license: "fictional-fixture",
      },
    ],
  },
  topic: {
    domain: "regional_resilience",
    tags: [
      "water_stress",
      "infrastructure_reliability",
      "source_literacy",
    ],
  },
  claims: [
    {
      claim_id: "stations-missed-reports",
      statement:
        "Two fictional valley telemetry stations missed scheduled reporting windows.",
      category: "reported_observation",
      confidence: 0.9,
      source_ids: ["north-basin-bulletin", "valley-cooperative-note"],
    },
    {
      claim_id: "maintenance-was-scheduled",
      statement: "A maintenance notice was published before the reporting gap.",
      category: "reported_observation",
      confidence: 0.7,
      source_ids: ["valley-cooperative-note"],
    },
    {
      claim_id: "diversion-rumor",
      statement:
        "An unverified rumor attributes the reporting gap to an upstream diversion.",
      category: "unverified_claim",
      confidence: 0.2,
      source_ids: ["north-basin-bulletin"],
    },
    {
      claim_id: "water-status-not-established",
      statement:
        "A telemetry gap alone does not establish that water availability changed.",
      category: "analysis",
      confidence: 0.95,
      source_ids: ["north-basin-bulletin", "valley-cooperative-note"],
    },
  ],
  open_uncertainties: [
    "Whether the reporting gap came from planned maintenance, hardware failure, or communications loss.",
    "Whether water availability changed; the fictional reports do not establish a diversion.",
  ],
  signals: {
    telemetry_gap: 0.65,
    infrastructure_uncertainty: 0.7,
    ecosystem_pressure: 0.25,
  },
  simulation_targets: {
    ww3_college: {
      enabled: true,
      focus: "diplomacy_and_resilience",
    },
    big_animal: {
      enabled: true,
      focus: "ecology_and_societal_effects",
    },
    hacker_lab: {
      enabled: true,
      mode: "isolated_defensive_tabletop",
      live_target_allowed: false,
    },
  },
} satisfies ScenarioEventV1;

export const caveReturnFixture = {
  schema_version: "1.0.0",
  result_id: "ret-basin-resilience-01",
  event_id: "evt-basin-resilience-01",
  returned_at: "2026-12-03T00:30:00Z",
  outcomes: [
    {
      module_id: "ww3_college",
      status: "illustrative",
      summary:
        "The fictional region improves resilience when neighboring communities share maintenance schedules and backup reporting procedures.",
      indicator_changes: [
        {
          indicator_id: "regional_cooperation",
          before: 0.42,
          after: 0.58,
          rationale:
            "The scenario assumes coordination improves after the communities compare their fictional notices.",
        },
      ],
      evidence_source_ids: [
        "north-basin-bulletin",
        "valley-cooperative-note",
      ],
      uncertainty_notes: [
        "The scenario does not establish a cause for the reporting gap or a change in water availability.",
      ],
    },
    {
      module_id: "big_animal",
      status: "illustrative",
      summary:
        "A short reporting gap raises monitoring uncertainty, while the available fictional evidence does not establish an ecological disruption.",
      indicator_changes: [
        {
          indicator_id: "ecosystem_pressure",
          before: 0.25,
          after: 0.28,
          rationale:
            "The small adjustment represents uncertainty in monitoring, not a confirmed habitat change.",
        },
      ],
      evidence_source_ids: [
        "north-basin-bulletin",
        "valley-cooperative-note",
      ],
      uncertainty_notes: [
        "No population, species, or habitat measurement is supplied by the fictional event.",
      ],
    },
    {
      module_id: "hacker_lab",
      status: "illustrative",
      summary:
        "A defensive tabletop checks whether operators notice missing telemetry and follow a local escalation checklist.",
      indicator_changes: [
        {
          indicator_id: "defensive_readiness",
          before: 0.4,
          after: 0.55,
          rationale:
            "The illustrative change reflects checklist practice only; no system or live target is involved.",
        },
      ],
      evidence_source_ids: ["north-basin-bulletin"],
      uncertainty_notes: [
        "This is a fictional tabletop result and does not report on a real network.",
      ],
    },
  ],
  cave_guidance: {
    quest_candidate_id: "scenario-evidence-review",
    reflection_prompt: {
      prompt_id: "separate-evidence-from-inference",
      text: "Which details are supported by both fictional sources, and what remains uncertain after the simulations?",
      related_claim_ids: [
        "stations-missed-reports",
        "diversion-rumor",
        "water-status-not-established",
      ],
    },
  },
} satisfies CaveReturnV1;

export function isRecordForScenarioFixture(
  value: ScenarioLearningRecord | null
): value is ScenarioLearningRecord {
  return (
    value !== null &&
    value.eventId === scenarioEventFixture.event_id &&
    value.questId === caveReturnFixture.cave_guidance.quest_candidate_id &&
    value.promptId === caveReturnFixture.cave_guidance.reflection_prompt.prompt_id &&
    scenarioEventFixture.claims.some(
      (claim) =>
        claim.claim_id === value.selectedClaimId &&
        claim.category === "unverified_claim"
    )
  );
}
