
import { GoogleGenAI } from "@google/genai";
import { SectorAnalysis, SalesTip } from "../types";

const CACHE_KEY_PREFIX = 'lp_conquete_v26_final_';
const CACHE_DURATION = 1000 * 60 * 60 * 4; // 4h pour une fraîcheur extrême

export const getSalesTips = async (service: string): Promise<SalesTip[]> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  // Specific context based on the service for better AI guidance
  const serviceContexts: Record<string, string> = {
    "Collecte": "Collecte de courrier et colis directement en entreprise. Gain de temps, optimisation logistique, passage quotidien garanti.",
    "Veiller": "Veiller sur mes parents : visite de lien social par le facteur pour les seniors isolés. Réassurance familiale, compte-rendu sur smartphone.",
    "Colis": "Solutions d'envoi Colissimo/Chronopost pour les pros. Facilité de retour, livraison verte (vélo-cargo), intégration e-commerce.",
    "Ardoiz": "Tablette tactile ultra-simplifiée pour les seniors. Lien avec la famille, jeux, presse, assistance dédiée.",
    "Digiposte": "Coffre-fort numérique sécurisé. Archivage automatique des factures, bulletins de paie, documents officiels, sécurité La Poste."
  };

  const context = serviceContexts[service] || "";

  const prompt = `Tu es un Coach de Vente Senior expert pour La Poste. 
  Génère 3 scripts de vente PERCUTANTS et MODERNES pour le service : "${service}".
  Contexte du service : ${context}
  
  Chaque script doit être adapté à une situation de terrain rencontrée par un facteur.
  
  Réponds UNIQUEMENT avec un objet JSON valide :
  {
    "tips": [
      {
        "serviceName": "${service}",
        "hook": "L'accroche qui casse la glace (ex: Une observation sur le volume de colis)",
        "pivotQuestion": "La question qui révèle le besoin caché",
        "argument": "L'argument massue (Bénéfice > Fonctionnalité)",
        "closing": "La phrase de conclusion pour obtenir l'accord ou un rendez-vous",
        "objectionHandler": "Comment répondre si le client dit : 'C'est trop cher' ou 'Je n'ai pas le temps'"
      }
    ]
  }`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: { 
        tools: [{ googleSearch: {} }], 
        temperature: 0.8 // Higher temperature for more creative/varied scripts
      }
    });
    const text = response.text || "";
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) return [];
    const data = JSON.parse(jsonMatch[0]);
    return Array.isArray(data.tips) ? data.tips : [];
  } catch (e) {
    console.error("Error fetching sales tips:", e);
    return [];
  }
};

export const analyzeSector = async ({ 
  location,
  coords,
  forceRefresh = false
}: { 
  location: string; 
  coords?: { latitude: number; longitude: number };
  forceRefresh?: boolean;
}): Promise<SectorAnalysis> => {
  const safeLocation = location.replace(/[<>]/g, "").trim();
  const cacheKey = CACHE_KEY_PREFIX + safeLocation.toLowerCase().replace(/\s/g, '');
  
  if (!forceRefresh) {
    const cached = localStorage.getItem(cacheKey);
    if (cached) {
      try {
        const { timestamp, data } = JSON.parse(cached);
        if (Date.now() - timestamp < CACHE_DURATION) return data;
      } catch (e) {
        localStorage.removeItem(cacheKey);
      }
    }
  }

  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  const prompt = `Tu es un expert en intelligence territoriale pour La Poste Hérault (Equipe 34). 
  TA MISSION : Extraire UNIQUEMENT des données RÉELLES et VÉRIFIÉES pour le secteur ${safeLocation}.

  RÈGLES D'OR DE PRÉCISION (CRITIQUE) :
  1. ADRESSES : Interdiction formelle d'inventer des adresses. Utilise Google Search pour trouver le NUMÉRO DE RUE exact (ex: "14 Rue des Alizés" et non "Rue des Alizés").
  2. BANNISSEMENT : Ne cite JAMAIS d'adresses génériques comme "Place de la Mairie" ou "Mairie de..." si ce n'est pas le siège réel d'une entreprise active.
  3. ACTUALITÉ : Vérifie que les entreprises sont ouvertes en 2025/2026.
  4. LOCALISATION : Focus sur : Juvignac, Lavérune, St-Jean-de-Védas, St-Georges-d'Orques, Pignan, Saussan, Montarnaud, Villeneuve-lès-Maguelone, Cournonterral, Cournonsec.

  CONTENU REQUIS :
  - 30 Missions B2B (Commerces, PME, Artisans avec leur VRAIE adresse).
  - 30 Zones B2C (Nouveaux lotissements, résidences seniors, quartiers spécifiques).

  FORMAT JSON STRICT :
  {
    "sectorName": "${safeLocation}",
    "leads": [
      {
        "id": "id",
        "name": "NOM RÉEL DE L'ENTREPRISE",
        "type": "ACTIVITÉ",
        "address": "NUMÉRO, RUE, CP, VILLE (VÉRIFIÉ)",
        "potentialScore": 0-100,
        "specificDemand": "Besoin logistique identifié",
        "actionPlan": "Phrase tactique courte pour le facteur",
        "contactProfile": "Gérant / Logistique",
        "recommendedServices": ["Service 1", "Service 2"]
      }
    ],
    "individualLeads": [
      {
        "id": "id",
        "zoneName": "NOM RÉEL DU QUARTIER/RÉSIDENCE",
        "address": "ADRESSE PRÉCISE",
        "specificStreets": ["Rue 1", "Rue 2"],
        "topPriorityService": "Ardoiz / Veiller sur mes parents",
        "carrierMission": "Action terrain spécifique"
      }
    ]
  }

  VÉRIFIE CHAQUE SOURCE VIA GOOGLE SEARCH AVANT DE RÉPONDRE.`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-pro-preview",
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }],
        temperature: 0.1,
      },
    });

    const text = response.text || "";
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error("Erreur de parsing des données réelles.");
    
    const analysis = JSON.parse(jsonMatch[0]);
    
    const result: SectorAnalysis = {
      ...analysis,
      leads: (analysis.leads || []).map((l: any) => ({ ...l, isVisited: false })),
      individualLeads: (analysis.individualLeads || []).map((l: any) => ({ ...l, isVisited: false })),
      sources: response.candidates?.[0]?.groundingMetadata?.groundingChunks?.map((c: any) => ({
        title: c.web?.title || "Donnée source vérifiée",
        uri: c.web?.uri || ""
      })) || []
    };

    localStorage.setItem(cacheKey, JSON.stringify({ timestamp: Date.now(), data: result }));
    return result;
  } catch (e) {
    console.error(e);
    throw new Error("Impossible de valider les adresses réelles. Vérifiez votre connexion.");
  }
};
