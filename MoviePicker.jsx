import React, { useState, useEffect, useRef } from 'react';
import { 
  Film, Tv, Clapperboard, Ghost, Smile, Globe, Search, RefreshCw, 
  ArrowLeft, Star, PlayCircle, Languages, MessageCircle, Check, 
  Loader, Sparkles, MonitorPlay, Zap, Heart, CloudRain, Coffee, 
  Sun, Brain, Rocket, Sidebar, Settings, User, Menu, X, ExternalLink,
  Info, ChevronRight, Eye, EyeOff, Plus, Trash2, History, Command, Grid,
  MapPin, Mic, Headphones, AlertCircle
} from 'lucide-react';

// --- UTILS ---
const useClickOutside = (ref, handler) => {
  useEffect(() => {
    const listener = (event) => {
      if (!ref.current || ref.current.contains(event.target)) return;
      handler(event);
    };
    document.addEventListener("mousedown", listener);
    document.addEventListener("touchstart", listener);
    return () => {
      document.removeEventListener("mousedown", listener);
      document.removeEventListener("touchstart", listener);
    };
  }, [ref, handler]);
};

const MoviePicker = () => {
  // Steps: type -> region -> audio -> (language) -> mood -> loading -> results
  const [step, setStep] = useState('type'); 
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const sidebarRef = useRef();
  
  useClickOutside(sidebarRef, () => setSidebarOpen(false));

  const [userPreferences, setUserPreferences] = useState({
    type: '',
    region: '',
    audioMode: '', // 'Original' or 'Dubbed'
    language: '',  // Specific language if Dubbed
    mood: [],
  });

  const [watchedMovies, setWatchedMovies] = useState([]);
  const [manualEntry, setManualEntry] = useState('');
  const [recommendations, setRecommendations] = useState([]);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState('');

  const apiKey = ""; // API Key injected by environment

  // --- DATA ---
  const contentTypes = [
    { id: 'Movie', label: 'FEATURE FILM', icon: <Film size={24} />, desc: 'Cinematic Experience' },
    { id: 'TV Series', label: 'TV SERIES', icon: <Tv size={24} />, desc: 'Episodic Narratives' },
    { id: 'Anime', label: 'ANIME', icon: <Ghost size={24} />, desc: 'Japanese/Global Animation' },
    { id: 'Documentary', label: 'DOCUMENTARY', icon: <Globe size={24} />, desc: 'Real World Data' },
  ];

  const regionOptions = [
    { id: 'Global', label: 'GLOBAL / ANY', desc: 'Best from anywhere' },
    { id: 'Hollywood', label: 'HOLLYWOOD (USA)', desc: 'Western Blockbusters' },
    { id: 'Bollywood', label: 'BOLLYWOOD (INDIA)', desc: 'Indian Cinema' },
    { id: 'K-Content', label: 'K-CONTENT (KOREA)', desc: 'K-Drama & Movies' },
    { id: 'J-Content', label: 'J-CONTENT (JAPAN)', desc: 'J-Drama & Anime' },
    { id: 'C-Content', label: 'C-CONTENT (CHINA)', desc: 'C-Drama & Wuxia' },
    { id: 'European', label: 'EUROPEAN', desc: 'Spanish, French, German...' },
    { id: 'Thai', label: 'THAI', desc: 'Thai Dramas & Horror' },
  ];

  const dubLanguages = [
    "Hindi", "English", "Tamil", "Telugu", "Malayalam", "Spanish", "French"
  ];

  const moodOptions = [
    { id: 'Funny', label: 'FUNNY / COMEDY', icon: <Smile size={18} /> },
    { id: 'Horror', label: 'DARK / HORROR', icon: <Ghost size={18} /> },
    { id: 'Thriller', label: 'THRILLER', icon: <Zap size={18} /> },
    { id: 'Emotional', label: 'EMOTIONAL', icon: <CloudRain size={18} /> },
    { id: 'Relaxing', label: 'CHILL VIBE', icon: <Coffee size={18} /> },
    { id: 'Romantic', label: 'ROMANCE', icon: <Heart size={18} /> },
    { id: 'Inspiring', label: 'INSPIRING', icon: <Sun size={18} /> },
    { id: 'MindBending', label: 'MIND BENDING', icon: <Brain size={18} /> },
    { id: 'Action', label: 'ACTION', icon: <Rocket size={18} /> },
  ];

  // --- ACTIONS ---
  const addToWatched = (title) => {
    if (!title) return;
    if (!watchedMovies.includes(title)) {
      setWatchedMovies([...watchedMovies, title]);
    }
  };

  const removeFromWatched = (title) => {
    setWatchedMovies(watchedMovies.filter(t => t !== title));
  };

  const handleManualAdd = (e) => {
    e.preventDefault();
    if (manualEntry.trim()) {
      addToWatched(manualEntry.trim());
      setManualEntry('');
    }
  };

  // --- API ---
  const fetchRecommendations = async () => {
    setStep('loading');
    setAiLoading(true);
    setAiError('');

    const moodString = userPreferences.mood.join(", ");
    const excludeString = watchedMovies.length > 0 ? watchedMovies.join(", ") : "None";
    
    let audioPref = userPreferences.audioMode;
    if (userPreferences.audioMode === 'Dubbed') {
        audioPref = `Dubbed in ${userPreferences.language}`;
    } else {
        audioPref = "Original Audio with Subtitles";
    }

    // UPDATED PROMPT: Strict instructions for Poster URLs
    const prompt = `
      Act as a high-end cinematic curator API.
      USER CONTEXT: 
      - Type: ${userPreferences.type}
      - Region/Origin: ${userPreferences.region}
      - Audio Preference: ${audioPref}
      - Mood: "${moodString}"
      
      EXCLUDE LIST (Watched): [${excludeString}].
      
      TASK: Return TOP 3 fresh recommendations matching preferences.
      
      POSTER IMAGE RULE (STRICT):
      You MUST provide a working DIRECT image link for the 'poster' field.
      1. PREFERRED SOURCE: IMDb/Amazon Images. Format MUST look like: 
         "https://m.media-amazon.com/images/M/MV5..._V1_FMjpg_UX1000_.jpg"
         (Ensure it ends in .jpg and is a high-quality link).
      2. ALTERNATIVE: Wikimedia Commons (upload.wikimedia.org) direct jpg links.
      3. Do NOT use 'imdb.com/title/...' webpage links. ONLY direct image links.
      4. If you cannot find a specific working link, leave it as an empty string "".
      
      OUTPUT: STRICT JSON ARRAY only.
      [
        {
          "title": "Movie Title",
          "year": "2023",
          "rating": "8.5",
          "poster": "https://m.media-amazon.com/images/M/MV5..._V1_FMjpg_UX1000_.jpg", 
          "platforms": "Netflix, Prime Video",
          "languages": "Hindi Audio, English Subs",
          "oneLiner": "Short stylish tagline",
          "why": "Reason in Hinglish"
        }
      ]
    `;

    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-09-2025:generateContent?key=${apiKey}`;
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })
      });

      const data = await response.json();
      if (!response.ok) {
          console.error("API Error:", data);
          throw new Error(data.error?.message || 'AI unavailable');
      }
      
      let text = data.candidates[0].content.parts[0].text;
      
      // Robust JSON parsing: Find the first [ and last ]
      const jsonMatch = text.match(/\[[\s\S]*\]/);
      if (!jsonMatch) {
          throw new Error("Invalid Data Format from AI");
      }
      
      setRecommendations(JSON.parse(jsonMatch[0]));
      setStep('results');
    } catch (error) {
      console.error("Full Error:", error);
      setAiError('Connection weak. Please try again.'); // User friendly message
      // Do not reset step immediately so user can see error and retry
    } finally {
      setAiLoading(false);
    }
  };

  // --- HANDLERS ---
  const handleTypeSelect = (id) => { 
    if (id === 'Anime') {
        setUserPreferences(p => ({...p, type: id, region: 'J-Content'}));
        setStep('audio');
    } else {
        setUserPreferences(p => ({...p, type: id}));
        setStep('region');
    }
  };

  const handleRegionSelect = (id) => { setUserPreferences(p => ({...p, region: id})); setStep('audio'); };
  
  const handleAudioModeSelect = (mode) => {
    setUserPreferences(p => ({...p, audioMode: mode}));
    if (mode === 'Dubbed') {
        setStep('dubLanguage');
    } else {
        setUserPreferences(p => ({...p, language: 'Original'}));
        setStep('mood');
    }
  };

  const handleDubLangSelect = (lang) => {
    setUserPreferences(p => ({...p, language: lang}));
    setStep('mood');
  };
  
  const toggleMood = (id) => {
    setUserPreferences(p => {
      const newMood = p.mood.includes(id) ? p.mood.filter(m => m !== id) : [...p.mood, id];
      return { ...p, mood: newMood };
    });
  };

  const handleReset = () => {
    setStep('type');
    setUserPreferences({ type: '', region: '', audioMode: '', language: '', mood: [] });
    setRecommendations([]);
    setAiError('');
  };

  // --- COMPONENTS ---
  
  const StepIndicator = () => {
    if (step === 'library' || step === 'loading') return null;
    const steps = ['TYPE', 'REGION', 'AUDIO', 'MOOD', 'RESULT'];
    
    let currentIdx = 0;
    if (step === 'type') currentIdx = 0;
    else if (step === 'region') currentIdx = 1;
    else if (step === 'audio' || step === 'dubLanguage') currentIdx = 2;
    else if (step === 'mood') currentIdx = 3;
    else if (step === 'results') currentIdx = 4;
    
    return (
      <div className="hidden sm:flex items-center gap-2 text-[10px] font-mono text-neutral-500 mb-8 tracking-widest overflow-x-auto">
        {steps.map((s, idx) => (
          <div key={s} className="flex items-center gap-2 shrink-0">
            <span className={idx <= currentIdx ? 'text-[#D4FF00]' : ''}>
                {idx < currentIdx ? <Check size={10} /> : `0${idx + 1}`}
            </span>
            <span className={idx === currentIdx ? 'text-white font-bold' : ''}>{s}</span>
            {idx < steps.length - 1 && <div className="w-4 h-[1px] bg-neutral-800" />}
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="flex h-screen bg-[#050505] text-white font-sans overflow-hidden selection:bg-[#D4FF00] selection:text-black">
      
      {/* --- SIDEBAR --- */}
      <aside 
        ref={sidebarRef}
        className={`
          fixed inset-y-0 left-0 z-50 w-20 lg:w-64 bg-[#080808] border-r border-white/5 transform transition-transform duration-300 ease-in-out flex flex-col
          ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} lg:relative lg:translate-x-0
        `}
      >
        <div className="h-20 flex items-center justify-center lg:justify-start lg:px-8 border-b border-white/5">
            <div className="w-10 h-10 bg-[#D4FF00] rounded flex items-center justify-center text-black font-black text-xl">
                M
            </div>
            <span className="hidden lg:block ml-3 font-bold tracking-tighter text-xl">MOVIE<span className="text-[#D4FF00]">GENIE</span></span>
        </div>

        <nav className="flex-1 py-8 flex flex-col gap-2 lg:px-4">
          <button 
            onClick={() => { setStep('type'); setSidebarOpen(false); }}
            className={`h-12 lg:rounded-lg flex items-center justify-center lg:justify-start lg:px-4 gap-4 transition-all ${step !== 'library' ? 'text-[#D4FF00] bg-white/5' : 'text-neutral-500 hover:text-white hover:bg-white/5'}`}
          >
            <Search size={20} /> <span className="hidden lg:block font-medium tracking-wide text-sm">DISCOVER</span>
          </button>
          <button 
            onClick={() => { setStep('library'); setSidebarOpen(false); }}
            className={`h-12 lg:rounded-lg flex items-center justify-center lg:justify-start lg:px-4 gap-4 transition-all ${step === 'library' ? 'text-[#D4FF00] bg-white/5' : 'text-neutral-500 hover:text-white hover:bg-white/5'}`}
          >
            <History size={20} /> 
            <div className="hidden lg:flex flex-1 items-center justify-between">
                <span className="font-medium tracking-wide text-sm">HISTORY</span>
                {watchedMovies.length > 0 && <span className="text-[10px] font-bold bg-[#D4FF00] text-black px-1.5 rounded">{watchedMovies.length}</span>}
            </div>
          </button>
        </nav>

        <div className="p-4 border-t border-white/5 hidden lg:block">
            <div className="bg-[#111] rounded-xl p-4 border border-white/5">
                <p className="text-xs text-neutral-400 mb-2">AI MODEL</p>
                <div className="flex items-center gap-2 text-xs font-mono text-[#D4FF00]">
                    <div className="w-2 h-2 bg-[#D4FF00] rounded-full animate-pulse" />
                    GEMINI 2.0 FLASH
                </div>
            </div>
        </div>
      </aside>

      {/* --- MAIN AREA --- */}
      <main className="flex-1 flex flex-col relative bg-[#050505] bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:40px_40px]">
        
        {/* Header */}
        <header className="h-20 border-b border-white/5 flex items-center justify-between px-6 lg:px-10 bg-[#050505]/90 backdrop-blur-md sticky top-0 z-20">
          <button onClick={() => setSidebarOpen(!sidebarOpen)} className="lg:hidden text-white">
            <Menu size={24} />
          </button>
          
          <div className="hidden lg:flex items-center gap-4 text-xs font-mono text-neutral-500">
            <span>STATUS: ONLINE</span>
            <span className="text-neutral-800">|</span>
            <span>REGION: GLOBAL</span>
          </div>

          {step !== 'type' && step !== 'library' && (
             <button 
                onClick={handleReset}
                className="flex items-center gap-2 px-4 py-2 text-xs font-bold tracking-wider bg-white/5 hover:bg-[#D4FF00] hover:text-black border border-white/10 rounded-full transition-all"
             >
                <RefreshCw size={14} /> RESTART
             </button>
          )}
        </header>

        <div className="flex-1 overflow-y-auto p-6 lg:p-12 custom-scrollbar">
          <div className="max-w-5xl mx-auto">
            
            <StepIndicator />

            {/* --- ERROR DISPLAY --- */}
            {aiError && step !== 'loading' && (
                <div className="mb-6 p-4 bg-red-500/10 border border-red-500/20 rounded-lg flex items-center justify-between animate-fadeIn">
                    <div className="flex items-center gap-3 text-red-400">
                        <AlertCircle size={20} />
                        <span className="text-sm font-mono uppercase">{aiError}</span>
                    </div>
                    <button 
                        onClick={fetchRecommendations}
                        className="px-3 py-1 bg-red-500/20 hover:bg-red-500/40 text-red-300 text-xs font-bold rounded uppercase transition-colors"
                    >
                        Retry
                    </button>
                </div>
            )}

            {/* --- STEP 1: TYPE --- */}
            {step === 'type' && (
              <div className="animate-fadeIn">
                <h1 className="text-4xl md:text-6xl font-black text-white mb-4 tracking-tighter">SELECT <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#D4FF00] to-emerald-400">FORMAT</span></h1>
                <p className="text-neutral-400 max-w-lg mb-12 text-lg">Initialize recommendation protocol. Select the content type you wish to analyze.</p>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {contentTypes.map((t) => (
                    <button 
                      key={t.id} 
                      onClick={() => handleTypeSelect(t.id)}
                      className="group relative h-48 bg-[#0A0A0A] border border-white/10 hover:border-[#D4FF00] p-6 text-left flex flex-col justify-between transition-all duration-300 hover:bg-[#0F0F0F]"
                    >
                      <div className="absolute top-0 right-0 p-4 opacity-0 group-hover:opacity-100 transition-opacity">
                          <ArrowLeft className="rotate-180 text-[#D4FF00]" />
                      </div>
                      <div className="text-neutral-500 group-hover:text-[#D4FF00] transition-colors">
                        {t.icon}
                      </div>
                      <div>
                        <h3 className="text-xl font-bold tracking-wider text-white mb-1">{t.label}</h3>
                        <p className="text-xs font-mono text-neutral-500">{t.desc}</p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* --- STEP 2: REGION --- */}
            {step === 'region' && (
              <div className="animate-slideLeft">
                <button onClick={() => setStep('type')} className="flex items-center gap-2 text-neutral-500 hover:text-white mb-8 text-sm font-mono uppercase tracking-wider">
                   <ArrowLeft size={16} /> Go Back
                </button>
                
                <h1 className="text-4xl md:text-6xl font-black text-white mb-4 tracking-tighter">SELECT <span className="text-[#D4FF00]">REGION</span></h1>
                <p className="text-neutral-400 mb-12 text-lg">Which country's content are you looking for?</p>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {regionOptions.map((r) => (
                    <button
                      key={r.id}
                      onClick={() => handleRegionSelect(r.id)}
                      className="group flex flex-col p-6 bg-[#0A0A0A] border border-white/10 hover:border-[#D4FF00] transition-all duration-300 text-left"
                    >
                      <div className="flex items-center justify-between w-full mb-2">
                        <span className="text-white font-bold tracking-wide">{r.label}</span>
                        <MapPin size={16} className="text-neutral-600 group-hover:text-[#D4FF00]" />
                      </div>
                      <p className="text-xs text-neutral-500 font-mono">{r.desc}</p>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* --- STEP 3: AUDIO MODE --- */}
            {step === 'audio' && (
              <div className="animate-slideLeft">
                <button onClick={() => setStep(userPreferences.type === 'Anime' ? 'type' : 'region')} className="flex items-center gap-2 text-neutral-500 hover:text-white mb-8 text-sm font-mono uppercase tracking-wider">
                   <ArrowLeft size={16} /> Go Back
                </button>
                
                <h1 className="text-4xl md:text-6xl font-black text-white mb-4 tracking-tighter">AUDIO <span className="text-[#D4FF00]">MODE</span></h1>
                <p className="text-neutral-400 mb-12 text-lg">How do you prefer to watch?</p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-3xl">
                    <button
                      onClick={() => handleAudioModeSelect('Original')}
                      className="group relative h-40 p-8 bg-[#0A0A0A] border border-white/10 hover:bg-white hover:text-black transition-all duration-300 text-left flex flex-col justify-between"
                    >
                       <Headphones size={32} className="text-neutral-600 group-hover:text-black mb-4" />
                       <div>
                           <h3 className="text-2xl font-black tracking-tighter">ORIGINAL + SUBS</h3>
                           <p className="text-xs font-mono text-neutral-500 group-hover:text-neutral-800 mt-1">AUTHENTIC EXPERIENCE</p>
                       </div>
                    </button>

                    <button
                      onClick={() => handleAudioModeSelect('Dubbed')}
                      className="group relative h-40 p-8 bg-[#0A0A0A] border border-white/10 hover:bg-[#D4FF00] hover:text-black transition-all duration-300 text-left flex flex-col justify-between"
                    >
                       <Mic size={32} className="text-neutral-600 group-hover:text-black mb-4" />
                       <div>
                           <h3 className="text-2xl font-black tracking-tighter">DUBBED VERSION</h3>
                           <p className="text-xs font-mono text-neutral-500 group-hover:text-neutral-800 mt-1">WATCH IN YOUR LANGUAGE</p>
                       </div>
                    </button>
                </div>
              </div>
            )}

            {/* --- STEP 3.5: DUB LANGUAGE --- */}
            {step === 'dubLanguage' && (
              <div className="animate-slideLeft">
                <button onClick={() => setStep('audio')} className="flex items-center gap-2 text-neutral-500 hover:text-white mb-8 text-sm font-mono uppercase tracking-wider">
                   <ArrowLeft size={16} /> Go Back
                </button>
                
                <h1 className="text-4xl md:text-6xl font-black text-white mb-4 tracking-tighter">SELECT <span className="text-[#D4FF00]">LANGUAGE</span></h1>
                <p className="text-neutral-400 mb-12 text-lg">Which dubbed language do you prefer?</p>

                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                  {dubLanguages.map((lang) => (
                    <button
                      key={lang}
                      onClick={() => handleDubLangSelect(lang)}
                      className="p-6 border border-white/10 bg-[#0A0A0A] hover:border-[#D4FF00] hover:text-[#D4FF00] transition-all font-bold tracking-wider text-center uppercase"
                    >
                      {lang}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* --- STEP 4: MOOD --- */}
            {step === 'mood' && (
              <div className="animate-slideLeft h-full flex flex-col">
                 <button onClick={() => setStep(userPreferences.audioMode === 'Dubbed' ? 'dubLanguage' : 'audio')} className="flex items-center gap-2 text-neutral-500 hover:text-white mb-8 text-sm font-mono uppercase tracking-wider">
                   <ArrowLeft size={16} /> Go Back
                </button>

                <h1 className="text-4xl md:text-6xl font-black text-white mb-4 tracking-tighter">DEFINE <span className="text-[#D4FF00]">VIBE</span></h1>
                <p className="text-neutral-400 mb-12 text-lg">Select keywords to calibrate the algorithm.</p>

                <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mb-12">
                  {moodOptions.map((m) => {
                    const isSelected = userPreferences.mood.includes(m.id);
                    return (
                      <button
                        key={m.id}
                        onClick={() => toggleMood(m.id)}
                        className={`
                          p-4 border transition-all duration-200 flex items-center gap-3
                          ${isSelected 
                            ? 'bg-[#D4FF00] border-[#D4FF00] text-black' 
                            : 'bg-transparent border-white/10 text-neutral-400 hover:border-white/30 hover:text-white'}
                        `}
                      >
                        {m.icon}
                        <span className="font-bold text-sm tracking-wide">{m.label}</span>
                      </button>
                    );
                  })}
                </div>

                <button
                    onClick={fetchRecommendations}
                    disabled={userPreferences.mood.length === 0}
                    className="w-full py-5 bg-white text-black font-black text-xl tracking-widest hover:bg-[#D4FF00] transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-3"
                >
                    {aiLoading ? <Loader className="animate-spin" /> : <Sparkles size={24} />}
                    INITIATE SEARCH
                </button>
                {/* Error is now handled at top level of content area */}
              </div>
            )}

            {/* --- LOADING --- */}
            {step === 'loading' && (
              <div className="flex flex-col items-center justify-center h-[60vh] animate-fadeIn">
                <div className="relative w-32 h-32 mb-8 flex items-center justify-center">
                  <div className="absolute inset-0 border-2 border-white/10 rounded-full"></div>
                  <div className="absolute inset-0 border-t-2 border-[#D4FF00] rounded-full animate-spin"></div>
                  <Zap className="text-[#D4FF00] animate-pulse" size={40} />
                </div>
                <h2 className="text-2xl font-black text-white tracking-widest mb-2">PROCESSING DATA</h2>
                <div className="font-mono text-[#D4FF00] text-sm uppercase">
                  Finding {userPreferences.audioMode === 'Dubbed' ? userPreferences.language : 'Original'} Content...
                </div>
              </div>
            )}

            {/* --- RESULT --- */}
            {step === 'results' && (
              <div className="animate-slideUp pb-20">
                <div className="flex flex-col md:flex-row md:items-end justify-between mb-10 gap-4">
                  <div>
                    <div className="text-[#D4FF00] font-mono text-xs mb-2">SEARCH COMPLETE</div>
                    <h2 className="text-4xl font-black text-white tracking-tighter">TOP RECOMMENDATIONS</h2>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {userPreferences.mood.map(m => (
                       <span key={m} className="px-3 py-1 border border-white/20 rounded-full text-[10px] text-white font-mono uppercase">
                         {m}
                       </span>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  {recommendations.map((rec, idx) => {
                    const isWatched = watchedMovies.includes(rec.title);
                    return (
                    <div 
                      key={idx} 
                      className={`
                        group relative border border-white/10 bg-[#0A0A0A] hover:border-[#D4FF00]/50 transition-all duration-500
                        ${idx === 0 ? 'lg:col-span-2 flex flex-col md:flex-row' : 'flex flex-col'}
                        ${isWatched ? 'opacity-40 grayscale' : ''}
                      `}
                    >
                      {/* Poster */}
                      <div className={`
                        relative overflow-hidden bg-[#111] group
                        ${idx === 0 ? 'md:w-2/5 h-64 md:h-auto' : 'h-64 w-full'}
                      `}>
                         {/* Poster Image with improved Error Handling */}
                         <img 
                            src={rec.poster} 
                            alt={rec.title} 
                            className="w-full h-full object-cover mix-blend-overlay opacity-70 group-hover:opacity-100 group-hover:mix-blend-normal transition-all duration-700"
                            onError={(e) => { 
                                e.target.style.display = 'none'; 
                                // Show the fallback div next to this img
                                e.target.nextSibling.style.display = 'flex'; 
                            }}
                         />
                         
                         {/* Fallback Title Card (Shown if image fails) */}
                        <div 
                            className="hidden absolute inset-0 flex-col items-center justify-center bg-[#111] p-4 text-center border border-white/5"
                            style={{ display: !rec.poster ? 'flex' : 'none' }}
                        >
                            <Film className="text-white/10 mb-4" size={64} />
                            <h3 className="text-xl font-black text-white uppercase leading-none tracking-tighter mb-2">{rec.title}</h3>
                            <span className="text-[#D4FF00] font-mono text-xs">{rec.year}</span>
                        </div>

                        {/* Rating Badge */}
                        <div className="absolute top-4 left-4 bg-[#D4FF00] text-black font-bold px-2 py-1 text-xs font-mono z-10 shadow-lg shadow-black/50">
                            IMDB {rec.rating}
                        </div>
                      </div>

                      {/* Content */}
                      <div className={`p-6 md:p-8 flex flex-col justify-between ${idx === 0 ? 'md:w-3/5' : 'w-full'}`}>
                        <div>
                          <div className="flex items-center justify-between mb-2">
                             <span className="text-white/40 font-mono text-xs">{rec.year}</span>
                             {isWatched && <span className="text-green-500 text-xs font-bold flex items-center gap-1"><Check size={12}/> SEEN</span>}
                          </div>
                          <h3 className="text-2xl md:text-3xl font-black text-white mb-4 leading-none uppercase">{rec.title}</h3>
                          
                          <p className="text-[#D4FF00] font-mono text-xs mb-4 uppercase tracking-wide">
                            // {rec.oneLiner}
                          </p>
                          
                          <p className="text-neutral-400 text-sm leading-relaxed mb-6 border-l-2 border-white/10 pl-4">
                            {rec.why}
                          </p>
                        </div>

                        <div className="space-y-4">
                            <div className="grid grid-cols-2 gap-4 text-[10px] font-mono text-neutral-500 uppercase">
                                <div>
                                    <span className="block text-white/20 mb-1">PLATFORM</span>
                                    <span className="text-white">{rec.platforms}</span>
                                </div>
                                <div>
                                    <span className="block text-white/20 mb-1">AUDIO</span>
                                    <span className="text-white">{rec.languages}</span>
                                </div>
                            </div>

                            <div className="flex gap-3 pt-4 border-t border-white/5">
                                <a 
                                    href={`https://www.google.com/search?q=${encodeURIComponent(`watch ${rec.title} ${rec.year}`)}`}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="flex-1 py-3 bg-white text-black font-bold text-sm hover:bg-[#D4FF00] transition-colors flex items-center justify-center gap-2 uppercase tracking-wider"
                                >
                                    <PlayCircle size={16} /> Watch
                                </a>
                                <button 
                                    onClick={() => addToWatched(rec.title)}
                                    className="px-4 border border-white/20 text-white hover:bg-white hover:text-black transition-colors"
                                    title="Mark as Seen"
                                >
                                    <Eye size={18} />
                                </button>
                            </div>
                        </div>
                      </div>
                    </div>
                  )})}
                </div>
              </div>
            )}

            {/* --- LIBRARY --- */}
            {step === 'library' && (
              <div className="animate-fadeIn">
                <div className="mb-10 pb-6 border-b border-white/10">
                    <h1 className="text-4xl font-black text-white mb-2 tracking-tighter">WATCH <span className="text-[#D4FF00]">HISTORY</span></h1>
                    <p className="text-neutral-400 font-mono text-sm">AI will automatically exclude these titles from future scans.</p>
                </div>

                <div className="mb-10 p-1 bg-[#0A0A0A] border border-white/10 flex items-center max-w-md">
                    <input 
                        type="text" 
                        value={manualEntry}
                        onChange={(e) => setManualEntry(e.target.value)}
                        placeholder="ADD MOVIE MANUALLY..."
                        className="flex-1 bg-transparent border-none px-4 py-3 text-white focus:ring-0 outline-none font-mono text-sm placeholder:text-neutral-700 uppercase"
                    />
                    <button 
                        onClick={handleManualAdd}
                        disabled={!manualEntry.trim()}
                        className="bg-white text-black px-6 py-3 font-bold hover:bg-[#D4FF00] transition-colors disabled:opacity-50"
                    >
                        <Plus size={18} />
                    </button>
                </div>

                {watchedMovies.length === 0 ? (
                    <div className="text-center py-20 border border-dashed border-white/10 bg-[#0A0A0A]">
                        <History size={32} className="mx-auto text-neutral-700 mb-4" />
                        <p className="text-neutral-600 font-mono text-sm">NO DATA FOUND</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                        {watchedMovies.map((movie, index) => (
                            <div key={index} className="group flex items-center justify-between p-4 bg-[#0A0A0A] border border-white/5 hover:border-[#D4FF00] transition-all">
                                <span className="font-bold text-sm text-white truncate pr-2 uppercase">{movie}</span>
                                <button 
                                    onClick={() => removeFromWatched(movie)}
                                    className="text-neutral-600 hover:text-red-500 transition-colors"
                                >
                                    <Trash2 size={16} />
                                </button>
                            </div>
                        ))}
                    </div>
                )}
              </div>
            )}
          </div>
        </div>
      </main>

      <style>{`
        @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes slideLeft { from { opacity: 0; transform: translateX(10px); } to { opacity: 1; transform: translateX(0); } }
        @keyframes slideUp { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
        .animate-fadeIn { animation: fadeIn 0.5s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
        .animate-slideLeft { animation: slideLeft 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
        .animate-slideUp { animation: slideUp 0.6s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
        
        .custom-scrollbar::-webkit-scrollbar { width: 6px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: #050505; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #222; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #D4FF00; }
      `}</style>
    </div>
  );
};

export default MoviePicker;
