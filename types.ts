import { SimulationNodeDatum } from 'd3';

export interface InitialInput {
  hypothesis: string;
  evidenceChunks: string;
  modelCapabilityNotes: string;
}

export interface DriftPoint {
  point: string;
  severity: 'low' | 'medium' | 'high';
}

export interface EvidenceBreakdownItem {
  type: 'supporting' | 'contradictory';
  content: string;
  weight: number; // 0-10, how strongly this piece impacts gravity
}

export interface GravityAnalysisResult {
  gravityScore: number; // 0-100
  driftMap: DriftPoint[];
  nextExperiment: string;
  evidenceBreakdown: EvidenceBreakdownItem[];
}

// For D3 Visualization
export interface NodeData extends SimulationNodeDatum { // Extend with D3's simulation node datum for 'x', 'y', 'fx', 'fy'
  id: string;
  name: string;
  type: 'hypothesis' | 'supporting' | 'contradictory' | 'next_experiment';
  weight?: number; // For evidence and next experiment nodes
  value?: number; // For gravity score bubble
}

export interface LinkData {
  source: string | NodeData; // Allow string ID or NodeData object
  target: string | NodeData; // Allow string ID or NodeData object
  type: 'supports' | 'contradicts' | 'leads_to';
}

export interface GraphData {
  nodes: NodeData[];
  links: LinkData[];
}