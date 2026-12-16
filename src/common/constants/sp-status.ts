export const SP_STATUS = {
  ACTIVE: 1,
  TRANSFERRED: 2,
  RETIRED: 3,
  INACTIVE: 4,
  RESIGNED: 5,
} as const;

export const SP_STATUS_LABELS: Record<number, string> = {
  [SP_STATUS.ACTIVE]: 'Active',
  [SP_STATUS.TRANSFERRED]: 'Transferred',
  [SP_STATUS.RETIRED]: 'Retired',
  [SP_STATUS.INACTIVE]: 'Inactive',
  [SP_STATUS.RESIGNED]: 'Resigned',
};

export const MILESTONE_STATUS: Record<string, string> = {
    Draft: "draft",
    Submitted: "submitted",
    Discrepancy: "discrepancy",
    Approved: "approved",
    Sponsored: "sponsored",
    UrnGenerated: "urn generated",
    RegisteredForTraining: "registered for training",
    Trained: "trained",
    TrainingCompleted: "training completed",
    ConfirmedForExamination: "confirmed for examination",
    ExaminationSlotAllocated: "examination slot allocated",
    Examined: "examined",
    Licensed: "licensed",
    
    Retired: "retired",
    Inactive: "inactive",
    Resigned: "resigned",
    Transferred: "transferred"
}