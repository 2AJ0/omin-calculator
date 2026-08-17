import { useState, useRef } from 'react';
import { Search, Loader2, FlaskConical, AlertCircle, Download } from 'lucide-react';
import { haptic } from '../../lib/utils';
import { saveToHistory } from '../../lib/history';
import { useAppState } from '../../context/StateContext';
import { useSettings } from '../../context/SettingsContext';

export default function MoleculeViewerMode() {
  const { molecule, updateMoleculeState } = useAppState();
  const { settings } = useSettings();
  const [query, setQuery] = useState(molecule.query);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const cid = molecule.cid;
  const moleculeName = molecule.moleculeName;

  const imageRef = useRef<HTMLImageElement>(null);

  const fetchMolecule = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!query.trim()) return;

    haptic('medium');
    setLoading(true);
    setError(null);
    updateMoleculeState({ cid: null, moleculeName: '', query });

    try {
      const res = await fetch(`https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/name/${encodeURIComponent(query.trim())}/cids/JSON`);
      if (!res.ok) {
        throw new Error('Molecule not found. Please try another name.');
      }
      const data = await res.json();
      const fetchedCid = data.IdentifierList.CID[0];
      
      updateMoleculeState({ cid: fetchedCid, moleculeName: query.trim() });
      
      saveToHistory({
        type: 'molecule',
        title: query.trim(),
        content: fetchedCid.toString(),
        solution: 'Molecule Rendered'
      });
    } catch (err: any) {
      setError(err.message || 'Error fetching molecule data');
    } finally {
      setLoading(false);
    }
  };

  const handleExport = () => {
    haptic('light');
    if (!cid) return;
    const url = `https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/cid/${cid}/PNG`;
    
    // Create a temporary link element
    const a = document.createElement('a');
    a.href = url;
    a.download = `${moleculeName || 'molecule'}_2d_structure.png`;
    a.target = "_blank"; // In case download fails due to CORS, opens in new tab
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };


  return (
    <div className="space-y-6">
      <div className="text-center md:text-left space-y-2">
        <h2 className="font-serif italic text-2xl">Molecule Viewer</h2>
        <p className="text-[10px] font-mono uppercase tracking-widest opacity-50">2D Chemical Structure Rendering Engine</p>
      </div>

      <form onSubmit={fetchMolecule} className="flex flex-col md:flex-row gap-4">
        <div className="relative flex-1">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Enter molecule name (e.g., Caffeine, Aspirin)"
            className="w-full bg-[var(--bg-secondary)] border border-[var(--border-primary)] py-4 pl-12 pr-4 text-[var(--text-primary)] font-mono focus:ring-0 focus:outline-none"
          />
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 opacity-40" />
        </div>
        <button
          type="submit"
          disabled={loading || !query.trim()}
          className="bg-[var(--text-primary)] text-[var(--bg-primary)] px-8 py-4 font-mono text-[10px] uppercase tracking-widest disabled:opacity-50 hover:opacity-90 transition-opacity whitespace-nowrap"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Render Structure'}
        </button>
      </form>

      {error && (
        <div className="p-4 border border-red-500/50 bg-red-500/10 text-red-500 flex items-center gap-3">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <p className="font-mono text-sm">{error}</p>
        </div>
      )}

      {cid && (
        <div className="border border-[var(--border-primary)] bg-[var(--bg-secondary)] p-6 animate-in fade-in slide-in-from-bottom-4">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h3 className="font-serif italic text-xl capitalize">{moleculeName}</h3>
              <p className="font-mono text-[10px] uppercase tracking-widest opacity-50">CID: {cid}</p>
            </div>
            <button
              onClick={handleExport}
              className="flex items-center gap-2 px-4 py-2 bg-[var(--bg-primary)] border border-[var(--border-primary)] text-[10px] font-mono uppercase tracking-widest hover:bg-[var(--accent-muted)] transition-colors"
            >
              <Download className="w-3 h-3" />
              Export
            </button>
          </div>

          <div className={`aspect-square md:aspect-video w-full relative flex items-center justify-center overflow-hidden border border-[var(--border-primary)]/20 ${settings.moleculeView === '3d' ? 'bg-[var(--bg-primary)]' : 'bg-white'}`}>
            {settings.moleculeView === '3d' ? (
              <iframe 
                src={`https://pubchem.ncbi.nlm.nih.gov/compound/${cid}#section=3D-Conformer&embed=true`} 
                className="w-full h-full border-0"
                title={`${moleculeName} 3D Structure`}
              />
            ) : (
              <img 
                src={`https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/cid/${cid}/PNG`} 
                alt={`${moleculeName} 2D Structure`}
                className="w-full h-full object-contain mix-blend-multiply p-8"
              />
            )}
            
            <div className={`absolute bottom-4 right-4 text-[8px] font-mono uppercase tracking-widest ${settings.moleculeView === '3d' ? 'text-[var(--text-primary)] opacity-40' : 'text-black/40'}`}>
              Source: PubChem
            </div>
          </div>
        </div>
      )}

      {!cid && !loading && !error && (
        <div className="border border-dashed border-[var(--border-primary)] p-12 flex flex-col items-center justify-center opacity-40">
          <FlaskConical className="w-12 h-12 mb-4" />
          <p className="font-mono text-sm">Enter a molecule name to start</p>
        </div>
      )}
    </div>
  );
}
