
import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { SectorAnalysis, SalesTip, BusinessLead, IndividualLead } from '../types';
import { getSalesTips } from '../services/geminiService';

interface DashboardProps {
  data: SectorAnalysis;
  onUpdateAnalysis: (d: SectorAnalysis) => void;
  onRefresh?: () => void;
}

const AudioButton = ({ text }: { text: string }) => {
  const [isPlaying, setIsPlaying] = useState(false);
  
  const speak = () => {
    if (isPlaying) {
      window.speechSynthesis.cancel();
      setIsPlaying(false);
      return;
    }
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'fr-FR';
    utterance.onend = () => setIsPlaying(false);
    setIsPlaying(true);
    window.speechSynthesis.speak(utterance);
  };

  return (
    <button 
      onClick={(e) => { e.stopPropagation(); speak(); }}
      className={`p-3 rounded-full transition-all ${isPlaying ? 'bg-poste-yellow text-slate-900 shadow-xl' : 'bg-white/10 text-slate-400 hover:text-white'}`}
      title="Écouter la mission (Audio Guide)"
    >
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z"></path></svg>
    </button>
  );
};

const AddressCorrection = ({ 
  currentAddress, 
  onSave, 
  onCancel 
}: { 
  currentAddress: string, 
  onSave: (newAddr: string) => void, 
  onCancel: () => void 
}) => {
  const [newAddr, setNewAddr] = useState(currentAddress);
  return (
    <div className="mt-4 p-4 glass border border-poste-yellow/30 rounded-2xl animate-fadeIn">
      <p className="text-[10px] font-black text-poste-yellow uppercase mb-2 tracking-widest">Correction Collègue Facteur</p>
      <input 
        className="w-full bg-poste-dark/50 border border-white/10 rounded-xl p-3 text-xs text-white focus:border-poste-yellow outline-none mb-3"
        value={newAddr}
        onChange={(e) => setNewAddr(e.target.value)}
        placeholder="Entrez l'adresse exacte..."
        autoFocus
      />
      <div className="flex gap-2">
        <button 
          onClick={() => onSave(newAddr)}
          className="bg-poste-yellow text-slate-900 px-4 py-2 rounded-lg text-[10px] font-black uppercase"
        >
          Valider l'adresse
        </button>
        <button 
          onClick={onCancel}
          className="text-slate-500 px-4 py-2 text-[10px] font-black uppercase"
        >
          Annuler
        </button>
      </div>
    </div>
  );
};

const LeadCard = React.memo(({ 
  lead, 
  onToggle, 
  onCorrectAddress 
}: { 
  lead: BusinessLead, 
  onToggle: (id: string) => void,
  onCorrectAddress: (id: string, newAddr: string) => void
}) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [isEditing, setIsEditing] = useState(false);

  return (
    <div className={`glass p-6 rounded-[32px] border transition-all shadow-xl animate-fadeIn ${lead.isVisited ? 'border-green-500/50 opacity-80' : 'border-white/5 hover:border-poste-yellow/20'}`}>
      <div className="flex justify-between items-start mb-4">
        <div className="flex-1 pr-4">
          <div className="flex items-center gap-3 mb-2" onClick={() => setIsExpanded(!isExpanded)}>
             <span className="bg-poste-yellow text-slate-900 text-[10px] font-black px-3 py-1 rounded-full uppercase tracking-widest">{lead.potentialScore}% Score</span>
             {lead.isVisited && <span className="text-green-400 text-[9px] font-black uppercase tracking-widest bg-green-400/10 px-2 py-0.5 rounded-md">Mission Terminée</span>}
             {lead.isManuallyCorrected && <span className="text-poste-blue text-[9px] font-black uppercase tracking-widest bg-poste-blue/10 px-2 py-0.5 rounded-md border border-poste-blue/20">Vérifié par collègue</span>}
          </div>
          <h4 className="font-black text-white text-xl tracking-tight leading-none mb-1 cursor-pointer hover:text-poste-yellow transition-colors" onClick={() => setIsExpanded(!isExpanded)}>{lead.name}</h4>
          
          <div className="flex items-center gap-2 group">
            <p className={`text-[11px] font-bold uppercase tracking-tighter ${lead.isManuallyCorrected ? 'text-poste-yellow' : 'text-slate-500'}`}>
              {lead.address}
            </p>
            <button 
              onClick={() => setIsEditing(true)}
              className="opacity-0 group-hover:opacity-100 transition-opacity p-1 text-slate-600 hover:text-poste-yellow"
              title="Signaler une mauvaise adresse"
            >
              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"></path></svg>
            </button>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <AudioButton text={`Mission pour ${lead.name}. Adresse : ${lead.address}. ${lead.actionPlan}.`} />
          <button 
            onClick={(e) => { e.stopPropagation(); onToggle(lead.id); }} 
            className={`w-14 h-14 rounded-2xl border transition-all active:scale-90 flex items-center justify-center shadow-lg ${lead.isVisited ? 'bg-green-500 text-white border-green-400' : 'bg-poste-blue/20 text-white border-poste-blue/10 hover:border-poste-blue/40'}`}
          >
            {lead.isVisited ? '✓' : <span className="text-xl font-black">?</span>}
          </button>
        </div>
      </div>

      {isEditing && (
        <AddressCorrection 
          currentAddress={lead.address} 
          onCancel={() => setIsEditing(false)} 
          onSave={(newAddr) => {
            onCorrectAddress(lead.id, newAddr);
            setIsEditing(false);
          }}
        />
      )}

      <div className="bg-poste-blue/10 p-4 rounded-2xl border border-poste-blue/20 shadow-inner group mt-4">
        <div className="flex justify-between items-center mb-1.5">
          <p className="text-poste-blue font-black uppercase text-[8px] tracking-[0.2em]">Briefing Tactique Terrain</p>
          <span className="w-2 h-2 rounded-full bg-poste-blue animate-pulse"></span>
        </div>
        <p className="text-white font-bold text-[14px] leading-snug italic">"{lead.actionPlan}"</p>
      </div>

      {isExpanded && (
        <div className="mt-5 pt-5 border-t border-white/5 space-y-4 animate-fadeIn text-[11px]">
          <div className="grid grid-cols-2 gap-4">
             <div className="bg-white/5 p-4 rounded-2xl border border-white/5">
                <p className="text-slate-500 font-black uppercase text-[8px] mb-2 tracking-widest">Analyse Besoin</p>
                <p className="text-white font-bold leading-relaxed">{lead.specificDemand}</p>
             </div>
             <div className="bg-white/5 p-4 rounded-2xl border border-white/5">
                <p className="text-slate-500 font-black uppercase text-[8px] mb-2 tracking-widest">Contact Cible</p>
                <p className="text-white font-black uppercase">{lead.contactProfile}</p>
             </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {lead.recommendedServices?.map(s => (
              <span key={s} className="bg-poste-blue/20 text-poste-blue border border-poste-blue/30 px-3 py-1.5 rounded-xl font-black uppercase text-[9px] shadow-sm">{s}</span>
            ))}
          </div>
          {lead.isManuallyCorrected && lead.originalAddress && (
             <p className="text-[9px] text-slate-700 font-medium italic">Ancienne adresse détectée : {lead.originalAddress}</p>
          )}
        </div>
      )}
      <div className="flex justify-end mt-4">
        <button onClick={() => setIsExpanded(!isExpanded)} className="text-[9px] font-black text-slate-600 uppercase tracking-widest hover:text-poste-yellow transition-colors">
          {isExpanded ? 'Réduire' : 'Voir les détails +' }
        </button>
      </div>
    </div>
  );
});

const IndividualLeadCard = React.memo(({ 
  lead, 
  onToggle,
  onCorrectAddress 
}: { 
  lead: IndividualLead, 
  onToggle: (id: string) => void,
  onCorrectAddress: (id: string, newAddr: string) => void
}) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [isEditing, setIsEditing] = useState(false);

  return (
    <div className={`glass p-6 rounded-[32px] border transition-all shadow-xl animate-fadeIn ${lead.isVisited ? 'border-green-500/50 opacity-80' : 'border-white/5 hover:border-poste-blue/20'}`}>
      <div className="flex justify-between items-start">
        <div className="flex-1 pr-4">
          <div className="flex items-center gap-2 mb-2" onClick={() => setIsExpanded(!isExpanded)}>
            <span className="bg-poste-blue text-white text-[9px] font-black px-3 py-1 rounded-full uppercase tracking-widest">Particuliers</span>
            {lead.isVisited && <span className="text-green-400 text-[10px] font-black uppercase">Fait</span>}
            {lead.isManuallyCorrected && <span className="text-poste-yellow text-[9px] font-black uppercase tracking-widest">Validé</span>}
          </div>
          <h4 className="font-black text-white text-lg tracking-tight mb-0.5 cursor-pointer leading-tight" onClick={() => setIsExpanded(!isExpanded)}>{lead.zoneName}</h4>
          
          <div className="flex items-center gap-2 group">
            <p className={`text-[11px] font-bold uppercase tracking-tighter ${lead.isManuallyCorrected ? 'text-poste-yellow' : 'text-slate-500'}`}>
              {lead.address}
            </p>
            <button 
              onClick={() => setIsEditing(true)}
              className="opacity-0 group-hover:opacity-100 transition-opacity p-1 text-slate-600 hover:text-poste-yellow"
            >
              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"></path></svg>
            </button>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
           <AudioButton text={`Quartier ${lead.zoneName}. Action recommandée : ${lead.carrierMission}`} />
           <button onClick={() => onToggle(lead.id)} className={`w-12 h-12 rounded-2xl transition-all shadow-lg font-black text-xs ${lead.isVisited ? 'bg-green-500 text-white shadow-green-600/20' : 'bg-poste-blue text-white shadow-poste-blue/20 hover:scale-105 active:scale-95'}`}>
            {lead.isVisited ? '✓' : 'GO'}
          </button>
        </div>
      </div>

      {isEditing && (
        <AddressCorrection 
          currentAddress={lead.address} 
          onCancel={() => setIsEditing(false)} 
          onSave={(newAddr) => {
            onCorrectAddress(lead.id, newAddr);
            setIsEditing(false);
          }}
        />
      )}

      <div className="mt-4 bg-white/5 p-4 rounded-2xl border border-white/5 border-l-4 border-poste-yellow">
        <p className="text-[8px] font-black text-poste-yellow uppercase mb-1 tracking-[0.2em]">Mission Facteur</p>
        <p className="text-[12px] text-slate-200 font-bold italic leading-tight">"{lead.carrierMission}"</p>
      </div>

      {isExpanded && (
        <div className="mt-4 pt-4 border-t border-white/5 space-y-4 animate-fadeIn">
          <div className="flex flex-wrap gap-2">
            {lead.specificStreets?.map((s, i) => (
              <span key={i} className="text-[9px] bg-white/10 px-2.5 py-1.5 rounded-xl border border-white/5 text-slate-500 font-bold">{s}</span>
            ))}
          </div>
          <div className="flex items-center justify-between pt-2">
             <span className="text-[9px] font-black text-poste-blue uppercase tracking-widest">Priorité : {lead.topPriorityService}</span>
             <span className="text-[9px] font-black text-slate-600 uppercase tracking-widest">Quartier Vérifié 2026</span>
          </div>
        </div>
      )}
      <div className="flex justify-end mt-4">
        <button onClick={() => setIsExpanded(!isExpanded)} className="text-[9px] font-black text-slate-600 uppercase tracking-widest">
          {isExpanded ? 'Moins' : 'Rues et Détails +' }
        </button>
      </div>
    </div>
  );
});

const AICarnet = () => {
  const [note, setNote] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [reports, setReports] = useState<{id: string, text: string, type: string, time: string}[]>(() => {
    try { return JSON.parse(localStorage.getItem('lp_ai_reports') || '[]'); } catch { return []; }
  });

  const saveReport = () => {
    if (!note.trim()) return;
    setIsProcessing(true);
    setTimeout(() => {
      const type = note.toLowerCase().includes('chien') ? '⚠️ Danger' : 
                   note.toLowerCase().includes('prospect') ? '🔥 Prospect' : 
                   note.toLowerCase().includes('boîte') ? '🛠️ Maintenance' : '📝 Note';
      const newReport = { 
        id: Math.random().toString(36).substr(2, 9), 
        text: note, 
        type, 
        time: new Date().toLocaleTimeString('fr-FR', {hour: '2-digit', minute:'2-digit'}) 
      };
      const newReports = [newReport, ...reports];
      setReports(newReports);
      localStorage.setItem('lp_ai_reports', JSON.stringify(newReports));
      setNote('');
      setIsProcessing(false);
    }, 800);
  };

  return (
    <div className="space-y-6">
      <div className="glass p-8 rounded-[40px] border-2 border-poste-yellow/20 space-y-4 shadow-2xl">
        <h3 className="text-xl font-black text-white uppercase tracking-tighter">Le Carnet IA du Facteur</h3>
        <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">Notez tout : danger, boîte cassée, prospect chaud...</p>
        <div className="relative">
          <textarea 
            className="w-full bg-white/5 border border-white/10 rounded-2xl p-6 text-sm text-white placeholder-slate-700 outline-none focus:border-poste-yellow transition-all"
            rows={3}
            placeholder="Ex: 'Attention chien dangereux au 14 rue des Alizés'..."
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
          <button 
            onClick={saveReport}
            disabled={isProcessing || !note}
            className={`absolute bottom-4 right-4 p-4 rounded-2xl transition-all ${isProcessing ? 'bg-poste-yellow animate-spin' : 'bg-poste-yellow text-slate-900 shadow-xl hover:scale-110 active:scale-95'}`}
          >
            {isProcessing ? '...' : <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 5l7 7-7 7M5 5l7 7-7 7"></path></svg>}
          </button>
        </div>
      </div>

      <div className="grid gap-4">
        {reports.map(r => (
          <div key={r.id} className="glass p-5 rounded-3xl border border-white/5 flex gap-4 items-start animate-fadeIn">
            <div className="bg-white/5 px-3 py-1 rounded-full text-[10px] font-black uppercase text-poste-yellow whitespace-nowrap">{r.type}</div>
            <div className="flex-1">
              <p className="text-white text-[13px] font-medium leading-relaxed italic">"{r.text}"</p>
              <p className="text-[9px] text-slate-600 mt-2 font-black uppercase">{r.time} • Enregistré</p>
            </div>
            <button onClick={() => {
              const filtered = reports.filter(rep => rep.id !== r.id);
              setReports(filtered);
              localStorage.setItem('lp_ai_reports', JSON.stringify(filtered));
            }} className="text-slate-700 hover:text-red-500 transition-colors">✕</button>
          </div>
        ))}
      </div>
    </div>
  );
};

const Dashboard: React.FC<DashboardProps> = ({ 
  data,
  onUpdateAnalysis,
  onRefresh
}) => {
  const [activeTab, setActiveTab] = useState<'b2b' | 'b2c' | 'notes' | 'sales'>('b2b');
  const [salesTips, setSalesTips] = useState<SalesTip[]>([]);
  const [loadingTips, setLoadingTips] = useState(false);
  const [activeService, setActiveService] = useState<string | null>(null);

  const leads = useMemo(() => data?.leads || [], [data]);
  const individualLeads = useMemo(() => data?.individualLeads || [], [data]);
  const sources = useMemo(() => data?.sources || [], [data]);

  const groupedLeads = useMemo(() => {
    const groups: Record<string, BusinessLead[]> = {};
    leads.forEach(lead => {
      const cat = lead.type || 'Secteur Tertiaire';
      if (!groups[cat]) groups[cat] = [];
      groups[cat].push(lead);
    });
    return Object.keys(groups).sort().map(cat => ({
      category: cat,
      leads: groups[cat].sort((a, b) => b.potentialScore - a.potentialScore)
    }));
  }, [leads]);

  const loadTips = async (service: string) => {
    setActiveService(service);
    setLoadingTips(true);
    const tips = await getSalesTips(service);
    setSalesTips(tips);
    setLoadingTips(false);
  };

  const handleCorrectAddress = (id: string, newAddr: string, type: 'leads' | 'individualLeads') => {
    const updated = { ...data };
    updated[type] = updated[type].map(l => {
      if (l.id === id) {
        return { 
          ...l, 
          originalAddress: l.address,
          address: newAddr, 
          isManuallyCorrected: true 
        };
      }
      return l;
    });
    onUpdateAnalysis(updated);
    
    // Save to global corrections to persist across refreshes (pseudo-community)
    const corrections = JSON.parse(localStorage.getItem('lp_address_corrections') || '{}');
    corrections[id] = newAddr;
    localStorage.setItem('lp_address_corrections', JSON.stringify(corrections));
  };

  const services = [
    { id: "Collecte", icon: "📦", color: "poste-yellow" },
    { id: "Veiller", icon: "👵", color: "poste-blue" },
    { id: "Colis", icon: "🚚", color: "green-500" },
    { id: "Ardoiz", icon: "📱", color: "red-500" },
    { id: "Digiposte", icon: "🔐", color: "indigo-500" }
  ];

  return (
    <div className="space-y-8 pb-32">
      <div className="flex gap-4 items-center justify-between px-2">
        <div className="flex gap-3">
          <div className="glass p-5 rounded-[32px] border-l-4 border-poste-yellow shadow-xl min-w-[120px]">
            <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest">Secteur Actif</p>
            <p className="text-lg font-black text-white truncate">{data?.sectorName}</p>
          </div>
          <div className="glass p-5 rounded-[32px] border-l-4 border-poste-blue shadow-xl min-w-[120px]">
            <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest">Missions</p>
            <p className="text-lg font-black text-white">{leads.length + individualLeads.length}</p>
          </div>
        </div>
        {onRefresh && (
          <button onClick={onRefresh} className="glass p-5 rounded-full border border-white/10 hover:border-poste-yellow transition-all flex items-center justify-center group active:scale-95 shadow-xl bg-white/5">
            <svg className="w-6 h-6 text-poste-yellow group-hover:rotate-180 transition-transform duration-700" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"></path></svg>
          </button>
        )}
      </div>

      <nav className="flex p-2 glass rounded-[36px] sticky top-20 z-40 bg-poste-dark/90 backdrop-blur-2xl border border-white/10 shadow-2xl overflow-x-auto no-scrollbar">
        {[
          {id: 'b2b', icon: '🏢', label: 'Pro'},
          {id: 'b2c', icon: '🏠', label: 'B2C'},
          {id: 'notes', icon: '📝', label: 'Notes IA'},
          {id: 'sales', icon: '📉', label: 'Vente'},
        ].map(tab => (
          <button key={tab.id} onClick={() => setActiveTab(tab.id as any)} className={`flex-1 flex flex-col items-center justify-center gap-1 py-4 px-6 rounded-3xl text-[9px] font-black uppercase transition-all whitespace-nowrap ${activeTab === tab.id ? 'bg-poste-yellow text-slate-900 shadow-xl' : 'text-slate-500 hover:text-white hover:bg-white/5'}`}>
            <span className="text-2xl">{tab.icon}</span> <span>{tab.label}</span>
          </button>
        ))}
      </nav>

      <section className="animate-fadeIn px-1">
        {activeTab === 'b2b' && (
          <div className="space-y-12 pb-10">
            {groupedLeads.map(group => (
              <div key={group.category} className="space-y-6">
                <div className="flex items-center gap-4 px-4">
                  <h3 className="text-[11px] font-black text-poste-yellow uppercase tracking-[0.4em]">{group.category}</h3>
                  <div className="flex-1 h-px bg-white/5"></div>
                  <span className="text-[10px] text-slate-600 font-bold">{group.leads.length} Entreprises</span>
                </div>
                <div className="grid gap-6">
                  {group.leads.map(lead => (
                    <LeadCard 
                      key={lead.id} 
                      lead={lead} 
                      onToggle={(id) => {
                        const updated = {...data};
                        updated.leads = updated.leads.map(l => l.id === id ? {...l, isVisited: !l.isVisited} : l);
                        onUpdateAnalysis(updated);
                      }}
                      onCorrectAddress={(id, newAddr) => handleCorrectAddress(id, newAddr, 'leads')}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'b2c' && (
          <div className="grid gap-6 px-1 pb-10">
             {individualLeads.map(lead => (
               <IndividualLeadCard 
                key={lead.id} 
                lead={lead} 
                onToggle={(id) => {
                  const updated = {...data};
                  updated.individualLeads = updated.individualLeads.map(l => l.id === id ? {...l, isVisited: !l.isVisited} : l);
                  onUpdateAnalysis(updated);
                }} 
                onCorrectAddress={(id, newAddr) => handleCorrectAddress(id, newAddr, 'individualLeads')}
               />
             ))}
          </div>
        )}

        {activeTab === 'notes' && <AICarnet />}

        {activeTab === 'sales' && (
          <div className="space-y-8 px-2 pb-10">
            <div className="flex gap-3 overflow-x-auto no-scrollbar pb-6">
              {services.map(s => (
                <button 
                  key={s.id} 
                  onClick={() => loadTips(s.id)} 
                  className={`px-8 py-5 glass rounded-[28px] text-[11px] font-black uppercase border transition-all whitespace-nowrap shadow-lg flex items-center gap-3 ${activeService === s.id ? `border-${s.color} text-${s.color} bg-${s.color}/10 scale-105` : 'border-white/10 text-slate-500 hover:border-white/30'}`}
                >
                  <span className="text-xl">{s.icon}</span>
                  {s.id}
                </button>
              ))}
            </div>
            
            {loadingTips ? (
              <div className="py-32 flex flex-col items-center animate-fadeIn">
                <div className="loading-spinner mb-8 shadow-poste-yellow/20"></div>
                <p className="text-[11px] font-black text-slate-600 uppercase tracking-[0.4em]">Extraction de scripts hautement qualifiés...</p>
              </div>
            ) : salesTips.length > 0 ? salesTips.map((tip, i) => (
              <div key={i} className={`glass p-10 md:p-14 rounded-[56px] border border-white/5 space-y-10 shadow-2xl relative overflow-hidden group border-b-8 ${activeService ? `border-${services.find(s => s.id === activeService)?.color || 'poste-yellow'}/30` : 'border-poste-yellow/30'}`}>
                <div className="absolute top-0 right-0 p-10 opacity-[0.03] group-hover:opacity-[0.08] transition-opacity">
                   <span className="text-9xl">{services.find(s => s.id === activeService)?.icon}</span>
                </div>
                <div className="space-y-3 relative z-10">
                  <div className="flex items-center gap-3">
                    <span className={`w-3 h-3 rounded-full bg-${services.find(s => s.id === activeService)?.color || 'poste-yellow'}`}></span>
                    <p className={`font-black uppercase text-[10px] tracking-[0.5em] text-${services.find(s => s.id === activeService)?.color || 'poste-yellow'}`}>Pitch Tactique • Script #{i+1}</p>
                  </div>
                  <h4 className="text-3xl md:text-4xl font-black text-white italic leading-tight tracking-tight">"{tip.hook}"</h4>
                </div>
                
                <div className="grid md:grid-cols-2 gap-10 pt-10 border-t border-white/10 relative z-10">
                  <div className="space-y-4">
                    <p className="text-[10px] font-black text-poste-blue uppercase tracking-[0.3em]">Détecter le besoin (Pivot)</p>
                    <p className="text-[15px] md:text-[17px] text-slate-300 font-bold leading-relaxed bg-poste-blue/10 p-6 md:p-8 rounded-[32px] border border-poste-blue/20 shadow-inner">"{tip.pivotQuestion}"</p>
                  </div>
                  <div className="space-y-4">
                    <p className={`text-[10px] font-black uppercase tracking-[0.3em] text-${services.find(s => s.id === activeService)?.color || 'poste-yellow'}`}>Convaincre et Signer (Closing)</p>
                    <p className={`text-[15px] md:text-[17px] text-slate-900 font-black leading-relaxed bg-${services.find(s => s.id === activeService)?.color || 'poste-yellow'} p-6 md:p-8 rounded-[32px] shadow-2xl transform hover:rotate-1 transition-transform cursor-pointer`}>"{tip.closing}"</p>
                  </div>
                </div>
                
                <div className="bg-red-500/10 p-8 rounded-[40px] border border-red-500/20 relative z-10">
                   <div className="absolute top-4 right-8 text-red-400 font-black text-[10px] uppercase opacity-40 tracking-widest">Contrer l'objection</div>
                   <p className="text-[10px] font-black text-red-400 uppercase mb-3 tracking-widest">En cas de frein client</p>
                   <p className="text-[14px] md:text-[16px] text-slate-400 font-bold italic leading-relaxed">"{tip.objectionHandler}"</p>
                </div>
                
                <div className="flex justify-center pt-4">
                   <AudioButton text={`Accroche : ${tip.hook}. Question pivot : ${tip.pivotQuestion}. Argument : ${tip.argument}. Conclusion : ${tip.closing}`} />
                </div>
              </div>
            )) : (
              <div className="py-40 text-center animate-fadeIn space-y-8">
                <div className="w-24 h-24 bg-white/5 rounded-full flex items-center justify-center mx-auto border border-white/10">
                  <svg className="w-12 h-12 text-slate-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z"/></svg>
                </div>
                <div className="space-y-2">
                  <h4 className="text-xl font-black text-white uppercase tracking-tighter">Prêt pour la conquête ?</h4>
                  <p className="text-slate-500 font-bold uppercase text-[10px] tracking-[0.5em] italic">Sélectionnez un service ci-dessus pour obtenir vos scripts de terrain</p>
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {sources.length > 0 && activeTab !== 'sales' && (
        <div className="mt-40 pt-20 border-t border-white/5 px-8 pb-10 animate-fadeIn">
          <div className="flex items-center gap-8 mb-12 opacity-30">
            <p className="text-[11px] font-black text-slate-500 uppercase tracking-[0.6em] whitespace-nowrap">Sources Terrain Vérifiées</p>
            <div className="flex-1 h-px bg-white/10"></div>
          </div>
          <div className="flex flex-wrap gap-5">
            {sources.map((s, i) => (
              <a key={i} href={s.uri} target="_blank" rel="noopener noreferrer" className="glass px-8 py-5 rounded-2xl text-[10px] text-poste-yellow hover:bg-poste-yellow hover:text-slate-900 transition-all uppercase font-black tracking-tight flex items-center gap-4 shadow-xl border border-white/5">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"></path></svg>
                {s.title.length > 40 ? s.title.substring(0, 40) + '...' : s.title}
              </a>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
