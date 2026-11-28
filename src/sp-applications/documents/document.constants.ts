
export const DOCUMENT_CONFIG = {
  candidate_photo: {
    label: "Candidate Photo",
    required: true,
    maxSize: 100 * 1024,
    extensions: [".jpg", ".jpeg"],
    mimeTypes: ["image/jpeg"],
  },
  candidate_signature: {
    label: "Candidate Signature",
    required: true,
    maxSize: 100 * 1024,
    extensions: [".jpg", ".jpeg"],
    mimeTypes: ["image/jpeg"],
  },
  pan_card: {
    label: "PAN Card",
    required: true,
    maxSize: 500 * 1024,
    extensions: [".jpg", ".jpeg", ".png", ".pdf"],
    mimeTypes: ["image/jpeg", "image/png", "application/pdf"],
  },
  address_proof: {
    label: "Address Proof",
    required: true,
    maxSize: 500 * 1024,
    extensions: [".jpg", ".jpeg", ".png", ".pdf"],
    mimeTypes: ["image/jpeg", "image/png", "application/pdf"],
  },
  education_proof: {
    label: "Education Proof",
    required: true,
    maxSize: 500 * 1024,
    extensions: [".jpg", ".jpeg", ".png", ".pdf"],
    mimeTypes: ["image/jpeg", "image/png", "application/pdf"],
  },
  emp_id_card: {
    label: "Employee ID Card",
    required: true,
    maxSize: 500 * 1024,
    extensions: [".jpg", ".jpeg", ".png", ".pdf"],
    mimeTypes: ["image/jpeg", "image/png", "application/pdf"],
  },
  other_doc: {
    label: "Other Document",
    required: false,
    maxSize: 500 * 1024,
    extensions: [".jpg", ".jpeg", ".png", ".pdf"],
    mimeTypes: ["image/jpeg", "image/png", "application/pdf"],
  },
} as const;

export type DocumentType = keyof typeof DOCUMENT_CONFIG;

export const DOCUMENT_TYPES = Object.keys(
  DOCUMENT_CONFIG,
) as DocumentType[];

export const isDocumentType = (
  value: string,
): value is DocumentType => {
  return Object.prototype.hasOwnProperty.call(
    DOCUMENT_CONFIG,
    value,
  );
};

export const getDocumentStatus = (uploadedTypes: string[]) => {
  const documents = Object.fromEntries(
    DOCUMENT_TYPES.map((type) => [
      type,
      {
        uploaded: uploadedTypes.includes(type),
      },
    ]),
  );

  const uploadedCount = uploadedTypes.length;
  const mandatoryTypes = DOCUMENT_TYPES.filter(
    (type) => DOCUMENT_CONFIG[type].required,
  );

  const pendingCount = mandatoryTypes.filter(
    (type) => !uploadedTypes.includes(type),
  ).length;

  const optionalPendingCount = DOCUMENT_TYPES.filter(
    (type) => !DOCUMENT_CONFIG[type].required &&
      !uploadedTypes.includes(type),
  ).length;

  const allMandatoryUploaded = pendingCount === 0;

  return {
    totalDocuments: DOCUMENT_TYPES.length,
    uploadedCount,
    pendingCount,
    optionalPendingCount,
    allMandatoryUploaded,
    canSubmit: allMandatoryUploaded,
    documents,
  };
};