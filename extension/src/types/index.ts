// Shared types across popup, background, and content scripts

export type RiskLevel = "SAFE" | "MEDIUM" | "HIGH" | "SCANNING" | "ERROR" | "IDLE";

export interface PredictionResult {
  url:             string;
  is_phishing:     boolean;
  phishing_prob:   number;
  confidence:      number;
  risk_level:      RiskLevel;
  flagged_reasons: string[];
  elapsed_ms:      number;
}

export interface StoredScan {
  url:       string;
  result:    PredictionResult | null;
  status:    RiskLevel;
  timestamp: number;
  error?:    string;
}
