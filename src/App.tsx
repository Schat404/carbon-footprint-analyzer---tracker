import React, { useState, useEffect, useRef, ChangeEvent } from "react";
import { 
  FileText, 
  Sparkles, 
  TrendingUp, 
  Leaf, 
  DollarSign, 
  ShoppingBag, 
  Car, 
  Plus, 
  Trash2, 
  Upload, 
  CheckCircle, 
  Circle, 
  Zap, 
  Award, 
  RefreshCw, 
  AlertCircle, 
  X, 
  Utensils, 
  ChevronRight, 
  BookOpen, 
  CheckSquare, 
  ShieldCheck 
} from "lucide-react";
import { 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell, 
  Tooltip, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  LabelList 
} from "recharts";
import { motion, AnimatePresence } from "motion/react";
import { AnalyzedReceipt, AnalyzedItem, CategoryType, DemoTemplate } from "./types";
import { PRELOADED_RECEIPTS } from "./preloadedData";
import { calculateItemCarbon, getCarbonComparison, getProgressTier } from "./carbonUtils";

const CATEGORY_COLORS: Record<CategoryType, string> = {
  Food: "#10b981",       // Emerald / Green
  Transport: "#6366f1",  // Indigo / Purple
  Utilities: "#f59e0b",  // Amber / Orange
  Shopping: "#ec4899"    // Rose / Pink
};

const CATEGORY_ICONS: Record<CategoryType, any> = {
  Food: Utensils,
  Transport: Car,
  Utilities: Zap,
  Shopping: ShoppingBag
};

export default function App() {
  // State elements
  const [receipts, setReceipts] = useState<AnalyzedReceipt[]>(() => {
    const saved = localStorage.getItem("expense_analyzer_receipts");
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (err) {
        console.error("Failed to parse saved receipts, defaulting to demo data.");
      }
    }
    return PRELOADED_RECEIPTS;
  });

  const [completedInsights, setCompletedInsights] = useState<string[]>(() => {
    const saved = localStorage.getItem("expense_analyzer_completed_insights");
    return saved ? JSON.parse(saved) : [];
  });

  const [activeReceiptId, setActiveReceiptId] = useState<string | null>(
    receipts.length > 0 ? receipts[0].id : null
  );

  // Form input states
  const [textInput, setTextInput] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageError, setImageError] = useState<string | null>(null);
  const [templates, setTemplates] = useState<DemoTemplate[]>([]);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>("");

  // Loading and Error management
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisStatus, setAnalysisStatus] = useState("");
  const [apiError, setApiError] = useState<string | null>(null);
  const [customTitle, setCustomTitle] = useState("");

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Save receipts & completed insights state locally on changes
  useEffect(() => {
    localStorage.setItem("expense_analyzer_receipts", JSON.stringify(receipts));
  }, [receipts]);

  useEffect(() => {
    localStorage.setItem("expense_analyzer_completed_insights", JSON.stringify(completedInsights));
  }, [completedInsights]);

  // Fetch mock templates from express server on load
  useEffect(() => {
    fetch("/api/templates")
      .then((res) => {
        if (!res.ok) throw new Error("Templates endpoint not fully loaded yet");
        return res.json();
      })
      .then((data) => setTemplates(data))
      .catch((err) => {
        console.log("Using local fallback templates for frontend client.", err);
        // Fallback templates in case of backend spin-up timing
        setTemplates([
          {
            id: "groceries",
            title: "Grocery Receipt (Whole Foods)",
            description: "Organic food, milk, red meat, and paper towels",
            text: `WHOLE FOODS MARKET - STORE #10404\nORGANIC BEEF RIBEYE STEAK   1    24.99     24.99 [Food]\nORGANIC WHOLE MILK 1GAL     1     6.49      6.49 [Food]\nAMY'S MARGHERITA PIZZA      2     8.99     17.98 [Food]\nSPINACH PREPACK BAG         1     3.99      3.99 [Food]\nBOUNTY PAPER TOWELS 2PK     1     5.99      5.99 [Shopping]\nORGANIC HONEY CRISP APPLES  1.5  3.99/lb    5.99 [Food]`
          },
          {
            id: "utility_bill",
            title: "Electricity & Gas Utility Statement",
            description: "Residential utility bill showing electric and gas expenditure",
            text: `CONSOLIDATED UTILITY SERVICE\nSTATEMENT DATE: 2026-06-15\nRESIDENTIAL ELECTRICITY   410 kWh     $0.165/kWh  $67.65   [Utilities]\nRESIDENTIAL NATURAL GAS   24 Therms   $1.15/Therm $27.60   [Utilities]\nMUNICIPAL SOLID WASTE FEE   1 Unit    $14.50      $14.50   [Utilities]`
          }
        ]);
      });
  }, []);

  // Autofill templates
  const handleTemplateChange = (id: string) => {
    setSelectedTemplateId(id);
    const selected = templates.find((t) => t.id === id);
    if (selected) {
      setTextInput(selected.text);
      if (!customTitle) {
        setCustomTitle(`Parsed ${selected.title}`);
      }
    } else {
      setTextInput("");
    }
  };

  // Drag and drop image upload handlers
  const handleImageUpload = (file: File) => {
    if (!file.type.startsWith("image/")) {
      setImageError("Format unsupported. Please upload a receipt or bill snapshot (PNG, JPG, or WEBP).");
      return;
    }
    setImageFile(file);
    setImageError(null);

    const reader = new FileReader();
    reader.onload = () => {
      setImagePreview(reader.result as string);
    };
    reader.onerror = () => {
      setImageError("Failed to render preview of target image.");
    };
    reader.readAsDataURL(file);
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleImageUpload(e.target.files[0]);
    }
  };

  // Convert File to Base64 specifically for Gemini payload
  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => {
        const baseString = reader.result as string;
        // Strip the data:image/... prefix to get only base64 data bytes
        const base64Bytes = baseString.substring(baseString.indexOf(",") + 1);
        resolve(base64Bytes);
      };
      reader.onerror = (error) => reject(error);
    });
  };

  // Trigger Gemini Analysis Call
  const handleAnalyze = async () => {
    setIsAnalyzing(true);
    setApiError(null);
    setAnalysisStatus("Decompressing assets...");

    try {
      let imageBase64 = "";
      let imageMimeType = "";

      if (imageFile) {
        setAnalysisStatus("Preparing snapshot format...");
        imageBase64 = await fileToBase64(imageFile);
        imageMimeType = imageFile.type;
      }

      setAnalysisStatus("Submitting to structural parsing pipeline...");

      const nameToUse = customTitle.trim() || (imageFile ? `Snapshot File Analysis` : selectedTemplateId ? `Parsed Template Record` : `Custom Added Log`);

      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: textInput,
          imageBase64,
          imageMimeType
        }),
      });

      setAnalysisStatus("Organizing structural response output...");
      const data = await res.json();

      if (!res.ok || data.success === false) {
        throw new Error(data.error || "Failed to complete structural OCR or analysis on document contents.");
      }

      // Format payload from backend schema
      const docTitle = nameToUse;
      const parsedReceipt: AnalyzedReceipt = {
        id: `receipt_${Date.now()}`,
        title: docTitle,
        invoice_date: data.metadata?.invoice_date || new Date().toISOString().split("T")[0],
        total_cost: Number(data.metadata?.total_cost || 0),
        items: data.items || [],
        parsedAt: new Date().toISOString(),
        rawTextUsed: textInput || "[Analyzed from Snapshot Image Only]"
      };

      setReceipts((prev) => [parsedReceipt, ...prev]);
      setActiveReceiptId(parsedReceipt.id);

      // Clean form inputs
      setTextInput("");
      setCustomTitle("");
      setImageFile(null);
      setImagePreview(null);
      setSelectedTemplateId("");
      if (fileInputRef.current) fileInputRef.current.value = "";

    } catch (err: any) {
      console.error(err);
      setApiError(err.message || "Something went wrong during Gemini processing.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Delete a receipt record
  const handleDeleteReceipt = (id: string) => {
    const updated = receipts.filter((r) => r.id !== id);
    setReceipts(updated);
    if (activeReceiptId === id) {
      setActiveReceiptId(updated.length > 0 ? updated[0].id : null);
    }
  };

  // Clear all parsed records
  const handleResetAll = () => {
    if (confirm("Are you sure you want to delete all logs and reset mock templates? This local persistence data will be permanent.")) {
      setReceipts(PRELOADED_RECEIPTS);
      setCompletedInsights([]);
      setActiveReceiptId(PRELOADED_RECEIPTS[0].id);
    }
  };

  // Complete / toggle savings insight challenge
  const handleToggleInsight = (insightText: string) => {
    setCompletedInsights((prev) => {
      if (prev.includes(insightText)) {
        return prev.filter((item) => item !== insightText);
      } else {
        return [...prev, insightText];
      }
    });
  };

  // Compute calculated values across our logs
  const totalCostOverall = receipts.reduce((sum, r) => sum + r.total_cost, 0);

  // Calculate total Carbon Footprint (kg CO2e) Overall
  const totalCarbonOverall = receipts.reduce((sum, r) => {
    return sum + r.items.reduce((rSum, item) => rSum + calculateItemCarbon(item), 0);
  }, 0);

  // Carbon equivalent prevented in total via completed quest challenges (each counts as 15 kg CO2e)
  const totalCarbonPrevented = completedInsights.length * 15;

  // Compute category carbon distributions
  const categoryCarbonTotals = receipts.reduce((acc, r) => {
    r.items.forEach((item) => {
      const carbon = calculateItemCarbon(item);
      acc[item.category] = (acc[item.category] || 0) + carbon;
    });
    return acc;
  }, { Food: 0, Transport: 0, Utilities: 0, Shopping: 0 } as Record<CategoryType, number>);

  // Compute chart representation array based on carbon footprint values
  const categoryChartData = Object.entries(categoryCarbonTotals).map(([name, value]) => ({
    name,
    value: Math.round((value as number) * 10) / 10,
    color: CATEGORY_COLORS[name as CategoryType]
  })).filter(item => item.value > 0);

  // List all items and unique insights for the Quest list
  const allParsedItems: { item: AnalyzedItem; docTitle: string }[] = [];
  receipts.forEach((r) => {
    r.items.forEach((item) => {
      allParsedItems.push({ item, docTitle: r.title });
    });
  });

  // Unique insights list for Actionable Quest Board
  const uniqueInsights = Array.from(new Set(allParsedItems.map((entry) => entry.item.micro_insight)));

  const activeReceipt = receipts.find((r) => r.id === activeReceiptId);

  // Sustainability Index Calculation
  // Award 15xp per challenge completed in the Quest Board
  const totalXP = completedInsights.length * 15;
  const currentLevel = Math.floor(totalXP / 100) + 1;
  const progressToNextLevel = totalXP % 100;

  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-300 font-sans selection:bg-blue-600 selection:text-white pb-16">
      {/* Header Bar */}
      <header className="border-b border-zinc-800 bg-zinc-950/80 backdrop-blur sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 py-3 flex flex-col sm:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-3">
            {/* Window dot-controls */}
            <div className="hidden md:flex gap-1.5 mr-1">
              <div className="w-2 h-2 rounded-full bg-red-500/80"></div>
              <div className="w-2 h-2 rounded-full bg-yellow-500/80"></div>
              <div className="w-2 h-2 rounded-full bg-green-500/80"></div>
            </div>
            
            <div className="p-1.5 rounded bg-blue-500/10 border border-blue-500/20 text-blue-400">
              <Leaf id="logo-icon" className="w-4 h-4 animate-pulse" />
            </div>
            <div>
              <h1 className="text-base font-semibold tracking-tight text-white flex items-center gap-2">
                projects / <span className="text-emerald-400 font-mono">carbon-footprint-sentry</span>
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded text-emerald-400 bg-emerald-500/10 border border-emerald-500/20">
                  Carbon Intelligence
                </span>
              </h1>
              <p className="text-xs text-zinc-500">AI-powered carbon footprint tracker and personal climate mentor</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex flex-col items-end text-right">
              <span className="text-[10px] uppercase font-bold tracking-wider text-zinc-500">Sustainability Tier</span>
              <span className="text-xs font-mono font-medium text-emerald-400">
                Lvl {currentLevel} ({getProgressTier(currentLevel).title}) • {totalXP} XP
              </span>
            </div>
            <div className="w-16 bg-zinc-800 h-1.5 rounded-full overflow-hidden self-center border border-zinc-700">
              <div 
                className="bg-emerald-400 h-full rounded-full transition-all duration-500" 
                style={{ width: `${progressToNextLevel}%` }}
              />
            </div>
            <button 
              onClick={handleResetAll}
              className="ml-3 px-2.5 py-1 rounded bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-rose-400 border border-zinc-800 hover:border-zinc-750 transition-all text-xs font-mono flex items-center gap-1.5"
              title="Delete all parsed documents and restore default templates data"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Reset
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 pt-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Column: Input, Pipeline & Quest Level KPI (cols: 5) */}
        <section className="lg:col-span-5 space-y-6 flex flex-col">
          
          {/* Quick Metrics Bento Card */}
          <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-4 grid grid-cols-2 gap-4">
            <div className="p-3 bg-zinc-900/50 rounded border border-zinc-800/80">
              <div className="flex items-center justify-between">
                <span className="text-[10px] uppercase font-bold tracking-wider text-emerald-500">Carbon Footprint</span>
                <Leaf className="w-3.5 h-3.5 text-emerald-400" />
              </div>
              <div className="mt-1 text-lg font-bold tracking-tight text-white font-mono">
                {totalCarbonOverall.toFixed(1)} <span className="text-xs text-zinc-500 font-sans font-medium">kg CO₂e</span>
              </div>
              <p className="text-[10px] text-zinc-500 mt-1 font-mono">Based on {receipts.length} logged activities</p>
            </div>

            <div className="p-3 bg-zinc-900/50 rounded border border-zinc-800/80">
              <div className="flex items-center justify-between">
                <span className="text-[10px] uppercase font-bold tracking-wider text-blue-400">Footprint Avoided</span>
                <Zap className="w-3.5 h-3.5 text-blue-400 animate-pulse" />
              </div>
              <div className="mt-1 text-lg font-bold tracking-tight text-white font-mono">
                {totalCarbonPrevented.toFixed(0)} <span className="text-xs text-zinc-500 font-sans font-medium">kg CO₂e</span>
              </div>
              <p className="text-[10px] text-zinc-500 mt-1 font-mono">Through {completedInsights.length} committed actions</p>
            </div>
          </div>

          {/* Core Parser Widget */}
          <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-5 relative overflow-hidden flex-1 flex flex-col">
            <div className="flex items-center gap-2 mb-3 pb-2 border-b border-zinc-800">
              <Sparkles className="w-4 h-4 text-emerald-400" />
              <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-400">Carbon Source Parsing Input</h2>
            </div>
            
            <p className="text-xs text-zinc-400 mb-4 leading-relaxed">
              Scan utility bills, retail receipts, transit logs, or input raw lifestyle logs. Gemini parses each item & activity into structured CO₂ equivalent emissions data.
            </p>

            <div className="space-y-4 flex-1 flex flex-col">
              
              {/* Template Selectors */}
              <div>
                <label className="block text-[10px] uppercase font-bold tracking-wider text-zinc-500 mb-1">Preset Lifestyle & Bill Logs</label>
                <select
                  value={selectedTemplateId}
                  onChange={(e) => handleTemplateChange(e.target.value)}
                  className="w-full bg-zinc-900 border border-zinc-800 rounded px-2.5 py-2 text-xs text-zinc-200 focus:outline-none focus:border-blue-500 transition-colors font-mono"
                >
                  <option value="">-- Choose a preset activity log below to test --</option>
                  {templates.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title} ({t.description})
                    </option>
                  ))}
                </select>
              </div>

              {/* Custom Title Designation */}
              <div>
                <label className="block text-[10px] uppercase font-bold tracking-wider text-zinc-500 mb-1">Activity Title / Custom Label</label>
                <input
                  type="text"
                  placeholder="e.g. Weekly Groceries, Gas Commute, Power Bill"
                  value={customTitle}
                  onChange={(e) => setCustomTitle(e.target.value)}
                  className="w-full bg-zinc-900 border border-zinc-800 rounded px-2.5 py-1.5 text-xs text-zinc-200 placeholder:text-zinc-650 focus:outline-none focus:border-blue-500 transition-colors font-mono"
                />
              </div>

              {/* Raw Invoice Text Area */}
              <div className="flex-1 flex flex-col min-h-[140px]">
                <label className="block text-[10px] uppercase font-bold tracking-wider text-zinc-500 mb-1">Logged Activities / Bill Lines Text</label>
                <textarea
                  placeholder="Paste invoice line items here, or input manual amounts..."
                  value={textInput}
                  onChange={(e) => setTextInput(e.target.value)}
                  className="w-full flex-1 min-h-[120px] bg-zinc-900 border border-zinc-800 rounded p-2.5 text-xs text-zinc-300 placeholder:text-zinc-650 font-mono focus:outline-none focus:border-blue-500 transition-colors resize-none leading-relaxed"
                />
              </div>

              {/* Document Image Capture Upload */}
              <div>
                <label className="block text-[10px] uppercase font-bold tracking-wider text-zinc-500 mb-1">Bill or Receipt Image (OCR Carbon Translation)</label>
                <div 
                  onClick={() => fileInputRef.current?.click()}
                  className={`border border-dashed rounded p-3 flex flex-col items-center justify-center gap-1.5 cursor-pointer transition-all duration-200 ${
                    imagePreview 
                      ? "border-blue-500/50 bg-blue-500/5" 
                      : "border-zinc-800 hover:border-zinc-700 hover:bg-zinc-900"
                  }`}
                >
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileChange}
                    accept="image/*"
                    className="hidden"
                  />
                  {imagePreview ? (
                    <div className="flex items-center gap-3 w-full">
                      <img 
                        src={imagePreview} 
                        alt="Uploaded snapshot thumbnail" 
                        referrerPolicy="no-referrer"
                        className="w-10 h-10 rounded bg-zinc-900 object-cover border border-zinc-800 flex-shrink-0"
                      />
                      <div className="overflow-hidden flex-1">
                        <p className="text-xs font-mono truncate text-blue-400">{imageFile?.name}</p>
                        <p className="text-[9px] text-zinc-500">{(imageFile!.size / 1024).toFixed(1)} KB • Image Loaded</p>
                      </div>
                      <button 
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setImageFile(null);
                          setImagePreview(null);
                          if (fileInputRef.current) fileInputRef.current.value = "";
                        }}
                        className="p-1 text-zinc-400 hover:text-rose-450"
                        title="Remove snapshot image"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <>
                      <Upload className="w-4 h-4 text-zinc-500" />
                      <div className="text-center">
                        <p className="text-xs font-medium text-zinc-350">Drag & drop or browse photos</p>
                        <p className="text-[9px] text-zinc-550 mt-0.5">Supports PNG, JPG, or WEBP snapshots</p>
                      </div>
                    </>
                  )}
                </div>
                {imageError && (
                  <p className="text-xs text-rose-400 mt-1.5 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5" />
                    {imageError}
                  </p>
                )}
              </div>

              {/* Submit Button Trigger */}
              <button
                disabled={isAnalyzing || (!textInput.trim() && !imageFile)}
                onClick={handleAnalyze}
                className={`w-full py-2.5 px-4 rounded font-bold tracking-tight text-xs text-center flex items-center justify-center gap-2 transition-all ${
                  isAnalyzing
                    ? "bg-blue-600/25 text-blue-400 border border-blue-500/20 cursor-wait"
                    : !textInput.trim() && !imageFile
                    ? "bg-zinc-900 text-zinc-600 border border-zinc-905 cursor-not-allowed"
                    : "bg-blue-600 hover:bg-blue-500 text-white font-bold hover:shadow-lg hover:shadow-blue-500/10 cursor-pointer"
                }`}
              >
                {isAnalyzing ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin text-blue-400" />
                    <span className="font-mono">{analysisStatus}</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5" />
                    Compute Gemini Analysis
                  </>
                )}
              </button>

              {apiError && (
                <div className="bg-rose-500/10 border border-rose-500/25 p-3 rounded flex items-start gap-2 text-xs font-mono">
                  <AlertCircle className="w-3.5 h-3.5 text-rose-400 mt-0.5 flex-shrink-0" />
                  <p className="text-rose-350 leading-relaxed">{apiError}</p>
                </div>
              )}

            </div>
          </div>
        </section>

        {/* Right Column: Visual Dashboard, Historical Timeline & Active Document Specs (cols: 7) */}
        <section className="lg:col-span-7 space-y-6">
          
          {/* visual metrics & allocation summary */}
          <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-5">
            <div className="flex items-center justify-between mb-4 pb-2 border-b border-zinc-805">
              <div className="flex items-center gap-2">
                <Leaf className="w-4 h-4 text-emerald-400 font-sans" />
                <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-400">Emissions Dispersion by Category (kg CO₂e)</h2>
              </div>
            </div>

            {receipts.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
                
                {/* Responsive Chart */}
                <div className="h-40 flex items-center justify-center relative select-none">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={categoryChartData}
                        cx="50%"
                        cy="50%"
                        innerRadius={48}
                        outerRadius={64}
                        paddingAngle={3}
                        dataKey="value"
                      >
                        {categoryChartData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip 
                        contentStyle={{ background: "#18181b", border: "1px solid #27272a", borderRadius: "4px" }}
                        labelStyle={{ color: "#a1a1aa" }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                    <span className="text-[8px] uppercase tracking-wider text-zinc-500 font-bold">Total CO₂e</span>
                    <span className="text-sm font-mono font-bold text-white">{totalCarbonOverall.toFixed(1)} kg</span>
                  </div>
                </div>

                {/* Categories Breakdown side list */}
                <div className="space-y-2 font-mono">
                  {(Object.keys(CATEGORY_COLORS) as CategoryType[]).map((cat) => {
                    const amt = categoryCarbonTotals[cat];
                    const pct = totalCarbonOverall > 0 ? (amt / totalCarbonOverall) * 100 : 0;
                    const CatIcon = CATEGORY_ICONS[cat];

                    return (
                      <div key={cat} className="flex justify-between items-center text-[11px]">
                        <div className="flex items-center gap-2">
                          <span 
                            className="p-1 px-1.5 rounded" 
                            style={{ backgroundColor: `${CATEGORY_COLORS[cat]}15`, color: CATEGORY_COLORS[cat] }}
                          >
                            <CatIcon className="w-3.5 h-3.5" />
                          </span>
                          <span className="text-zinc-400 font-medium">{cat}</span>
                        </div>
                        <div className="text-right text-zinc-200">
                          <span className="font-semibold">{amt.toFixed(1)} kg</span>
                          <span className="text-[10px] text-zinc-500 ml-1.5">({pct.toFixed(0)}%)</span>
                        </div>
                      </div>
                    );
                  })}
                </div>

              </div>
            ) : (
              <div className="h-40 flex flex-col items-center justify-center text-center">
                <p className="text-xs text-zinc-500 font-mono">No report documents found in active state directory.</p>
              </div>
            )}
          </div>

          {/* Interactive Quest Challenges Board */}
          <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-5 relative overflow-hidden">
            <div className="flex items-center justify-between mb-3 border-b border-zinc-805">
              <div className="flex items-center gap-2">
                <Leaf className="w-4 h-4 text-emerald-400" />
                <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-400">Active Sustainability Challenges</h2>
              </div>
              <span className="text-[9px] font-mono px-2 py-0.5 rounded border border-blue-500/20 text-blue-400 bg-blue-500/5">
                Quest Reward +15 XP / Commit
              </span>
            </div>
            
            <p className="text-xs text-zinc-400 mb-3 leading-relaxed">
              Gemini extracts micro-insights from each bill item. Commit to these actions in your daily life to level up your sustainability ranking.
            </p>

            {uniqueInsights.length > 0 ? (
              <div className="max-h-52 overflow-y-auto pr-1 space-y-2.5 custom-scrollbar font-mono">
                {uniqueInsights.slice(0, 5).map((insightText, i) => {
                  const isDone = completedInsights.includes(insightText);
                  
                  // find item matching this insight
                  const record = allParsedItems.find(x => x.item.micro_insight === insightText);
                  const itemName = record?.item.name || "Item";
                  const itemCat = record?.item.category || "Food";

                  return (
                    <div 
                      key={i}
                      onClick={() => handleToggleInsight(insightText)}
                      className={`p-2.5 rounded border transition-all cursor-pointer flex items-start gap-2.5 select-none text-[11px] ${
                        isDone 
                          ? "bg-zinc-900 border-zinc-800 opacity-60" 
                          : "bg-zinc-900/50 border-zinc-800 hover:border-zinc-750 hover:bg-zinc-900/90"
                      }`}
                    >
                      <button className="mt-0.5 text-blue-400 flex-shrink-0">
                        {isDone ? (
                          <CheckCircle className="w-3.5 h-3.5 fill-emerald-500/10 text-emerald-400" />
                        ) : (
                          <Circle className="w-3.5 h-3.5 text-zinc-650" />
                        )}
                      </button>

                      <div className="flex-1">
                        <p className={`${isDone ? "line-through text-zinc-550" : "text-zinc-200"}`}>
                          {insightText}
                        </p>
                        <div className="flex items-center gap-2 mt-1.5">
                          <span className="text-[9px] text-zinc-500">
                            Challenge from: {itemName}
                          </span>
                          <span 
                            className="text-[8px] px-1.5 py-0.2 rounded font-mono uppercase font-bold" 
                            style={{ backgroundColor: `${CATEGORY_COLORS[itemCat as CategoryType]}15`, color: CATEGORY_COLORS[itemCat as CategoryType] }}
                          >
                            {itemCat}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="py-6 text-center text-xs text-zinc-500 font-mono">
                Parsed recommendations will populate here automatically. Use templates to spin up immediately.
              </div>
            )}
          </div>

          {/* Historical Timeline & Details Split Block */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
            
            {/* Master: Documents List (cols: 5) */}
            <div className="md:col-span-12 lg:col-span-5 bg-zinc-950 border border-zinc-800 rounded-xl p-4 flex flex-col h-[380px]">
              <h3 className="text-[10px] font-bold uppercase text-zinc-500 tracking-wider mb-3 font-mono">
                Emissions History Log ({receipts.length})
              </h3>

              <div className="flex-1 overflow-y-auto space-y-2 pr-1 custom-scrollbar">
                {receipts.map((r) => {
                  const isActive = r.id === activeReceiptId;
                  const rCarbonOutput = r.items.reduce((sum, item) => sum + calculateItemCarbon(item), 0);
                  
                  return (
                    <div
                      key={r.id}
                      onClick={() => setActiveReceiptId(r.id)}
                      className={`p-2.5 rounded border transition-all cursor-pointer flex justify-between items-start ${
                        isActive
                          ? "bg-zinc-900 border-emerald-500/50 shadow-inner"
                          : "bg-zinc-900/30 border-zinc-850 hover:border-zinc-750 hover:bg-zinc-900/50"
                      }`}
                    >
                      <div className="overflow-hidden flex-1 select-none font-mono">
                        <h4 className={`text-[11px] font-medium truncate ${isActive ? "text-emerald-400" : "text-zinc-350"}`}>
                          {r.title}
                        </h4>
                        <p className="text-[9px] text-zinc-500 mt-1 font-mono">
                          {r.invoice_date || "Unknown Date"}
                        </p>
                      </div>
                      <div className="text-right ml-2 flex flex-col items-end shrink-0 font-mono">
                        <span className="text-[11px] font-bold text-emerald-400">
                          {rCarbonOutput.toFixed(1)} kg
                        </span>
                        {r.total_cost > 0 && (
                          <span className="text-[9px] text-zinc-500 mt-0.5">
                            ${r.total_cost.toFixed(0)} spent
                          </span>
                        )}
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteReceipt(r.id);
                          }}
                          className="mt-1 p-0.5 text-zinc-650 hover:text-rose-450 transition-colors"
                          title="Remove report archive"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  );
                })}

                {receipts.length === 0 && (
                  <div className="py-12 text-center text-xs text-zinc-600 font-mono">
                    Your analysis timeline log is empty. Try typing or uploading a bill snapshot.
                  </div>
                )}
              </div>
            </div>

            {/* Detail: Active Receipt Particulars (cols: 7) */}
            <div className="md:col-span-12 lg:col-span-7 bg-zinc-950 border border-zinc-800 rounded-xl p-4 flex flex-col h-[380px] overflow-hidden">
              {activeReceipt ? (
                <div className="flex flex-col h-full overflow-hidden">
                  
                  {/* Detail Header */}
                  {(() => {
                    const activeReceiptCarbon = activeReceipt.items.reduce((sum, item) => sum + calculateItemCarbon(item), 0);
                    const comparison = getCarbonComparison(activeReceiptCarbon);
                    return (
                      <>
                        <div className="border-b border-zinc-805 pb-2.5 flex justify-between items-start gap-2 flex-shrink-0">
                          <div>
                            <h3 className="text-xs font-bold text-white truncate max-w-[200px] font-mono">
                              {activeReceipt.title}
                            </h3>
                            <div className="flex items-center gap-2 mt-0.5 text-[9px] font-mono text-zinc-500">
                              <span>Date: {activeReceipt.invoice_date || "Unknown"}</span>
                              <span>•</span>
                              <span>Cost: ${activeReceipt.total_cost.toFixed(2)}</span>
                            </div>
                          </div>
                          <div className="text-right">
                            <span className="text-xs font-mono font-bold text-emerald-400">
                              {activeReceiptCarbon.toFixed(1)} kg CO₂e
                            </span>
                            <p className="text-[8px] text-zinc-500 font-mono mt-0.5">Estimated Footprint</p>
                          </div>
                        </div>

                        {/* Comparative Equivalence Bubble */}
                        <div className="bg-emerald-500/5 p-2 rounded border border-emerald-550/20 text-[10px] text-zinc-300 mt-2 flex items-center gap-2 leading-relaxed font-mono shrink-0">
                          <span className="text-base flex-shrink-0">{comparison.icon}</span>
                          <p>
                            Equates to: <span className="text-zinc-300 font-semibold">{comparison.text}</span>
                          </p>
                        </div>
                      </>
                    );
                  })()}

                  {/* Items list inside detail */}
                  <div className="flex-1 overflow-y-auto py-2.5 space-y-2 pr-1 custom-scrollbar">
                    {activeReceipt.items.map((item, idx) => {
                      const CatIcon = CATEGORY_ICONS[item.category as CategoryType] || FileText;
                      const itemCarbon = calculateItemCarbon(item);

                      return (
                        <div key={idx} className="p-2.5 bg-zinc-900/50 rounded border border-zinc-850 text-[11px] font-mono">
                          <div className="flex justify-between items-start gap-2">
                            <div className="flex items-start gap-2">
                              <span 
                                className="p-1 rounded flex-shrink-0" 
                                style={{ backgroundColor: `${CATEGORY_COLORS[item.category as CategoryType]}15`, color: CATEGORY_COLORS[item.category as CategoryType] }}
                              >
                                <CatIcon className="w-3 h-3" />
                              </span>
                              <div>
                                <h5 className="font-semibold text-zinc-200">{item.name}</h5>
                                <div className="flex items-center gap-2 mt-0.5 text-[9px] text-zinc-550">
                                  <span>Qty: {item.quantity} {item.unit}</span>
                                  <span>•</span>
                                  <span className="text-emerald-400 font-semibold">{itemCarbon.toFixed(1)} kg CO₂e</span>
                                </div>
                              </div>
                            </div>

                            <span 
                              className="text-[8px] font-mono px-1.5 py-0.2 rounded font-bold uppercase" 
                              style={{ 
                                borderColor: `${CATEGORY_COLORS[item.category as CategoryType]}20`, 
                                color: CATEGORY_COLORS[item.category as CategoryType],
                                backgroundColor: `${CATEGORY_COLORS[item.category as CategoryType]}10`
                              }}
                            >
                              {item.category}
                            </span>
                          </div>

                          {/* Insight quote */}
                          <div className="mt-1.5 bg-zinc-950 p-2 rounded border border-zinc-850 text-zinc-400 leading-relaxed text-[10px] flex gap-2 items-start">
                            <Sparkles className="w-3 h-3 text-blue-400 mt-0.5 flex-shrink-0" />
                            <p className="font-sans">{item.micro_insight}</p>
                          </div>
                        </div>
                      );
                    })}

                    {activeReceipt.items.length === 0 && (
                      <div className="py-12 text-center text-xs text-zinc-650 font-mono">
                        No line items parsed inside this report document.
                      </div>
                    )}
                  </div>

                  {/* Bottom details toggle metadata */}
                  {activeReceipt.rawTextUsed && (
                    <div className="border-t border-zinc-900 pt-2 flex-shrink-0">
                      <details className="group">
                        <summary className="text-[9px] text-zinc-500 cursor-pointer select-none outline-none hover:text-zinc-350 transition-colors flex items-center gap-1 font-mono">
                          <ChevronRight className="w-2.5 h-2.5 group-open:rotate-90 transition-transform" />
                          RAW_API_OUTPUT_SCHEMA_STREAM
                        </summary>
                        <pre className="mt-1.5 p-2 bg-zinc-950 rounded text-[9px] text-zinc-500 leading-relaxed font-mono overflow-x-auto max-h-20 border border-zinc-850">
                          {activeReceipt.rawTextUsed}
                        </pre>
                      </details>
                    </div>
                  )}

                </div>
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-zinc-500 text-center text-xs font-mono">
                  <FileText className="w-8 h-8 text-zinc-700 mb-1.5" />
                  <p>Click a repository node to output structural data and green advisor advice stream.</p>
                </div>
              )}
            </div>

          </div>

        </section>

      </main>
    </div>
  );
}
