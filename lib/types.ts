export interface InvestorSummary {
  name: string;
  title: string;
  firm: string;
  location: string;
  recentActivities: { date: string; type: string; description: string }[];
  investmentStyle: {
    stages: string[];
    sectors: string[];
    geography: string[];
    avgTicketSize: string;
    thesis: string;
  };
  riskProfile: {
    score: number;
    level: "Low" | "Medium" | "High";
    factors: string[];
    positives: string[];
  };
  notableInvestments: string[];
  linkedIn: string;
  twitter: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: number;
}
