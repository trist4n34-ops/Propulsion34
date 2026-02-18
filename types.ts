
export type LeadStatus = 'Nouveau' | 'À contacter' | 'En cours' | 'Signé' | 'Perdu';

export interface BusinessLead {
  id: string;
  name: string;
  type: string;
  address: string;
  latitude?: number;
  longitude?: number;
  potentialScore: number;
  recommendedServices: string[];
  rationale: string;
  specificDemand: string;
  dailyVolume: string;
  growthTrend: 'Stable' | 'En Croissance' | 'Forte Croissance';
  status: LeadStatus;
  isVisited?: boolean;
  isManuallyCorrected?: boolean;
  originalAddress?: string;
  painPoints: string[];
  actionPlan: string;
  estimatedROI: string;
  contactProfile: string;
  bestTimeToContact: string;
}

export interface IndividualLead {
  id: string;
  address: string;
  latitude?: number;
  longitude?: number;
  zoneName: string;
  profileType: string;
  householdInfo: string;
  estimatedAge: string;
  mailingNeed: string;
  stampPotential: 'Faible' | 'Moyen' | 'Fort';
  socialLinkPotential: boolean;
  accessDetails: string;
  status: LeadStatus;
  isVisited?: boolean;
  isManuallyCorrected?: boolean;
  originalAddress?: string;
  specificStreets: string[];
  neighborhoodType: 'Ancien' | 'Résidentiel' | 'HLM' | 'Pavillonnaire' | 'Eco-quartier';
  demographicProfile: string;
  servicePropensity: string[];
  eCommerceIntensity: 'Faible' | 'Modérée' | 'Élevée' | 'Critique';
  vulnerabilityIndex: number;
  topPriorityService: string;
  carrierMission: string;
  bestDeliverySlot: string;
  mailingFrequency: 'Occasionnelle' | 'Régulière' | 'Intense';
  preferredServices: string[];
  optimalVisitWindow: string;
}

export interface SalesTip {
  serviceName: string;
  hook?: string;
  pivotQuestion?: string;
  argument: string;
  closing?: string;
  objectionHandler: string;
  sourceUrl?: string;
}

export interface SectorAnalysis {
  sectorName: string;
  detailedAnalysis: string;
  businessSummary: string;
  individualPotential: string;
  leads: BusinessLead[];
  individualLeads: IndividualLead[];
  sources: { title: string; uri: string }[];
}
