
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { analyzeSector } from './services/geminiService';
import { SectorAnalysis, BusinessLead, IndividualLead } from './types';
import Dashboard from './components/Dashboard';

const PRIORITY_ZIPS = [
  { code: '34990', name: 'Juvignac' },
  { code: '34880', name: 'Lavérune' },
  { code: '34430', name: 'St-Jean-de-Védas' },
  { code: '34680', name: "St-Georges-d'Orques" },
  { code: '34570', name: 'Pignan / Saussan' },
  { code: '34660', name: 'Cournonterral / Cournonsec' },
  { code: '34750', name: 'Villeneuve-lès-Maguelone' }
];

const App: React.FC = () => {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [analysis, setAnalysis] = useState<SectorAnalysis | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [userCoords, setUserCoords] = useState<{ latitude: number; longitude: number } | undefined>();
  const [globalView, setGlobalView] = useState<'home' | 'about' | 'radar'>('home');

  useEffect(() => {
    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => setUserCoords({ latitude: pos.coords.latitude, longitude: pos.coords.longitude }),
        (err) => console.log("GPS Off")
      );
    }
  }, []);

  const performAnalysis = useCallback(async (target: string, forceRefresh = false) => {
    if (!target.trim()) return;
    setLoading(true);
    setError(null);
    setGlobalView('home');
    try {
      const result = await analyzeSector({ 
        location: target, 
        coords: userCoords,
        forceRefresh 
      });

      // Appliquer les corrections d'adresses locales sauvegardées par les collègues
      const localCorrections = JSON.parse(localStorage.getItem('lp_address_corrections') || '{}');
      
      const mergedLeads = result.leads.map(l => {
        if (localCorrections[l.id]) {
          return { ...l, originalAddress: l.address, address: localCorrections[l.id], isManuallyCorrected: true };
        }
        return l;
      });

      const mergedIndividualLeads = result.individualLeads.map(l => {
        if (localCorrections[l.id]) {
          return { ...l, originalAddress: l.address, address: localCorrections[l.id], isManuallyCorrected: true };
        }
        return l;
      });

      setAnalysis({
        ...result,
        leads: mergedLeads,
        individualLeads: mergedIndividualLeads
      });
    } catch (err: any) {
      setError(err.message || "Erreur de connexion.");
    } finally {
      setLoading(false);
    }
  }, [userCoords]);

  const startRadar = () => {
    if (!userCoords) {
      alert("Le GPS est requis pour le Radar Immédiat.");
      return;
    }
    setGlobalView('radar');
    performAnalysis(`${userCoords.latitude}, ${userCoords.longitude}`, true);
  };

  return (
    <div className="min-h-screen eco-gradient pb-10">
      <header className="h-16 md:h-20 glass sticky top-0 z-50 flex items-center px-4 md:px-8 justify-between gap-4 border-b border-white/5">
        <div className="flex items-center gap-3 cursor-pointer shrink-0" onClick={() => { setAnalysis(null); setGlobalView('home'); }}>
          <div className="w-10 h-10 bg-poste-yellow rounded-xl flex items-center justify-center shadow-lg transform -rotate-3">
             <svg viewBox="0 0 24 24" className="w-6 h-6 text-slate-900" fill="currentColor"><path d="M13 10V3L4 14h7v7l9-11h-7z"/></svg>
          </div>
          <div className="hidden sm:block">
            <span className="text-[14px] font-black text-white uppercase tracking-tighter block leading-none">Propulsion 34</span>
            <span className="text-[8px] font-bold text-poste-yellow uppercase tracking-[0.2em]">Secteur Hérault Ouest</span>
          </div>
        </div>

        <div className="flex-1 max-w-md hidden sm:block">
          <input 
            type="text" 
            className="w-full bg-white/5 border border-white/10 rounded-2xl py-3 px-6 text-[12px] text-white focus:border-poste-yellow outline-none transition-all placeholder-slate-600 shadow-inner"
            placeholder="Code Postal ou Commune..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && performAnalysis(query)}
          />
        </div>

        <div className="flex items-center gap-3 shrink-0">
           <button 
             onClick={() => setGlobalView('about')}
             className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${globalView === 'about' ? 'text-poste-yellow border border-poste-yellow/30' : 'text-slate-400 border border-transparent hover:text-white'}`}
           >
             À Propos
           </button>
           <button 
             onClick={startRadar}
             className="bg-poste-blue text-white p-3 rounded-xl shadow-lg hover:scale-110 active:scale-90 transition-all group"
             title="Lancer le Radar de Proximité"
           >
             <svg className="w-6 h-6 group-hover:rotate-12 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"></path><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"></path></svg>
           </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 pt-8 md:pt-12">
        {error && <div className="mb-8 p-6 glass border-l-4 border-red-500 text-red-400 rounded-3xl font-black uppercase text-xs tracking-widest animate-fadeIn">⚠️ {error}</div>}

        {globalView === 'about' ? (
          <div className="animate-fadeIn max-w-3xl mx-auto space-y-12 py-10 pb-24">
            <div className="text-center space-y-6">
              <div className="inline-block px-4 py-1 rounded-full bg-poste-yellow/10 border border-poste-yellow/20 text-poste-yellow text-[10px] font-black uppercase tracking-widest">Version Professionnelle 2.7.0</div>
              <h2 className="text-5xl md:text-7xl font-black text-white uppercase tracking-tighter leading-tight">Expert <br/> <span className="text-poste-yellow">Terrain 34</span></h2>
              <p className="text-slate-400 font-medium text-lg leading-relaxed italic">"Un outil collaboratif pour l'Equipe 34. Signalez les erreurs, corrigez les adresses et partagez l'intelligence terrain."</p>
            </div>
            
            <div className="grid gap-8">
              <div className="glass p-10 rounded-[48px] border-l-8 border-poste-yellow space-y-6 shadow-2xl">
                <h3 className="text-2xl font-black text-white uppercase tracking-tight">Intelligence Collective</h3>
                <p className="text-slate-400 leading-relaxed text-sm font-medium">
                  L'IA Gemini 3 Pro scanne le web pour trouver les adresses, mais rien ne remplace l'oeil du facteur. 
                  <br/><br/>
                  <span className="text-white font-bold">Nouveauté Pro :</span> Vous pouvez désormais corriger une adresse directement sur la fiche prospect. Vos corrections sont sauvegardées pour aider vos collègues sur le secteur.
                </p>
              </div>

              <div className="grid md:grid-cols-2 gap-6">
                <div className="glass p-8 rounded-[40px] space-y-4 border border-white/5">
                   <div className="w-12 h-12 bg-poste-blue/20 rounded-2xl flex items-center justify-center text-poste-blue">
                     <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z"/></svg>
                   </div>
                   <h4 className="text-white font-black uppercase text-sm tracking-widest">Validation Terrain</h4>
                   <p className="text-[12px] text-slate-500 leading-relaxed">Une adresse validée par un collègue apparaît avec un badge "Vérifié par collègue" pour tout le secteur.</p>
                </div>
                <div className="glass p-8 rounded-[40px] space-y-4 border border-white/5">
                   <div className="w-12 h-12 bg-poste-yellow/20 rounded-2xl flex items-center justify-center text-poste-yellow">
                     <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24"><path d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"></path></svg>
                   </div>
                   <h4 className="text-white font-black uppercase text-sm tracking-widest">Édition Rapide</h4>
                   <p className="text-[12px] text-slate-500 leading-relaxed">Cliquez sur l'icône "crayon" à côté d'une adresse pour saisir l'emplacement exact d'une boîte aux lettres ou d'une entrée.</p>
                </div>
              </div>
            </div>
            <button onClick={() => setGlobalView('home')} className="w-full py-6 bg-poste-yellow text-slate-900 rounded-2xl text-[12px] font-black uppercase tracking-[0.2em] shadow-2xl active:scale-95 transition-all">Retour au Terrain</button>
          </div>
        ) : (
          <>
            {!analysis && !loading && (
              <div className="py-20 md:py-32 text-center animate-fadeIn space-y-12">
                <div className="space-y-4">
                  <h1 className="text-6xl md:text-9xl font-black text-white uppercase leading-[0.85] tracking-tighter">
                    Conquérir <br/> <span className="text-poste-yellow">le Secteur.</span>
                  </h1>
                  <p className="text-slate-500 font-bold uppercase tracking-[0.4em] text-[10px] md:text-[12px]">Choisissez une zone prioritaire de l'Hérault</p>
                </div>

                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 max-w-5xl mx-auto">
                  {PRIORITY_ZIPS.map(z => (
                    <button key={z.code} onClick={() => performAnalysis(z.code)} className="glass p-8 rounded-[40px] border border-white/5 hover:border-poste-yellow/40 hover:scale-105 transition-all group relative overflow-hidden active:scale-95">
                      <div className="absolute top-0 right-0 w-24 h-24 bg-poste-yellow/5 rounded-full -translate-y-12 translate-x-12 group-hover:scale-150 transition-transform"></div>
                      <div className="text-poste-yellow font-black text-xs mb-2 tracking-widest uppercase">{z.code}</div>
                      <div className="text-white font-black text-base uppercase leading-tight">{z.name}</div>
                    </button>
                  ))}
                </div>

                <div className="flex flex-col md:flex-row items-center justify-center gap-6 pt-10">
                   <div className="flex items-center gap-2 text-slate-600 font-bold uppercase text-[9px] tracking-widest">
                     <span className="w-2 h-2 rounded-full bg-green-500"></span>
                     Base de Données Validée 2026
                   </div>
                </div>
              </div>
            )}

            {loading && (
              <div className="py-48 flex flex-col items-center animate-fadeIn text-center space-y-10">
                <div className="loading-spinner shadow-2xl"></div>
                <div className="space-y-2">
                  <h3 className="text-white font-black uppercase text-[16px] tracking-[0.4em] animate-pulse">Synchronisation Terrain...</h3>
                  <p className="text-slate-500 font-bold text-[10px] uppercase tracking-widest">Fusion des données IA et des corrections collègues</p>
                </div>
              </div>
            )}

            {analysis && !loading && (
              <Dashboard 
                data={analysis}
                onUpdateAnalysis={setAnalysis}
                onRefresh={() => performAnalysis(analysis.sectorName, true)}
              />
            )}
          </>
        )}
      </main>
    </div>
  );
};

export default App;
