export interface AnalysisResult {
  overall_score: number;
  summary: string;
  skills: {
    matched: string[];
    missing: string[];
    score: number;
  };
  experience: {
    relevance: string;
    years: number;
    alignment: string;
  };
  strengths: string[];
  weaknesses: string[];
  recommendations: string[];
  keywords: {
    matched: string[];
    missing: string[];
  };
}
