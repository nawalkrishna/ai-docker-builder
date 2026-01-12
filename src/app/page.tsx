"use client";

import { useState } from "react";
import Editor from "@monaco-editor/react";
import { AlertTriangle, Info, Loader2, Play, FileJson, FileCode, CheckCircle2, ShieldCheck, ShieldAlert, Shield, Zap } from "lucide-react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export default function Home() {
  const [prompt, setPrompt] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<string>("compose");

  const handleGenerate = async () => {
    if (!prompt.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt }),
      });
      const data = await res.json();
      if (!res.ok) {
        setResult(null); 
        throw new Error(data.error || "Generation failed");
      }
      setResult(data);
      if (data.files.dockerfiles.length > 0) {
        setActiveTab(`dockerfile-${data.files.dockerfiles[0].name}`);
      } else {
        setActiveTab("compose");
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#0a0a0a] text-zinc-100 font-sans selection:bg-blue-500/30">
      {}
      <header className="border-b border-zinc-800/50 bg-[#0c0c0c]/80 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-emerald-500 to-blue-600 flex items-center justify-center shadow-lg shadow-emerald-500/20">
              <ShieldCheck className="w-5 h-5 text-white" />
            </div>
            <h1 className="text-xl font-bold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white to-zinc-400">
              AI Docker Builder <span className="text-xs font-normal text-zinc-500 pl-1">Security-First</span>
            </h1>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-xs font-medium px-2 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 uppercase tracking-wider">
              Hybrid Parser
            </span>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-6 py-8 space-y-8">
        {}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7">
            <section className="bg-zinc-900/50 border border-zinc-800 rounded-2xl p-6 shadow-xl shadow-black/20">
              <div className="flex items-center justify-between mb-4">
                <label className="text-sm font-semibold text-zinc-400 uppercase tracking-wider flex items-center gap-2">
                  <Zap className="w-4 h-4 text-amber-500" />
                  Define your Infrastructure
                </label>
                {result && (
                  <span className={cn(
                    "text-[10px] px-2 py-0.5 rounded font-bold uppercase",
                    result.usedAI ? "bg-purple-500/10 text-purple-400 border border-purple-500/20" : "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                  )}>
                    {result.usedAI ? "Resolved by AI" : "Deterministic Parse"}
                  </span>
                )}
              </div>
              <textarea
                className="w-full h-32 bg-zinc-950 border border-zinc-800 rounded-xl p-4 text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500 transition-all resize-none leading-relaxed"
                placeholder="e.g. node port 3000 with postgres (tries deterministic first)"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
              />
              <button
                onClick={handleGenerate}
                disabled={loading || !prompt.trim()}
                className="w-full mt-4 h-12 bg-emerald-600 hover:bg-emerald-500 disabled:bg-zinc-800 disabled:text-zinc-500 disabled:cursor-not-allowed text-white font-bold rounded-xl flex items-center justify-center gap-2 transition-all shadow-lg shadow-emerald-600/20 active:scale-[0.98]"
              >
                {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : "Securely Generate Configuration"}
              </button>
              {error && (
                <div className="mt-4 p-4 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400 text-sm flex gap-3">
                  <AlertTriangle className="w-5 h-5 shrink-0" />
                  <p>{error}</p>
                </div>
              )}
            </section>
          </div>

          {}
          <div className="lg:col-span-5">
            <section className={cn(
              "h-full rounded-2xl border p-6 flex flex-col justify-center gap-4 transition-all duration-500",
              result ? "bg-zinc-900/50 border-zinc-800 shadow-xl" : "bg-zinc-900/20 border-zinc-800/30 opacity-50 grayscale"
            )}>
              <div className="flex items-center gap-3">
                <div className={cn(
                  "p-3 rounded-xl",
                  result?.posture?.score > 70 ? "bg-emerald-500/20 text-emerald-500" : "bg-amber-500/20 text-amber-500"
                )}>
                  {result?.posture?.score > 70 ? <ShieldCheck className="w-8 h-8" /> : <ShieldAlert className="w-8 h-8" />}
                </div>
                <div>
                  <h3 className="font-bold text-lg leading-tight">Security Posture (heuristic)</h3>
                  <p className="text-zinc-500 text-sm font-medium uppercase tracking-tight">
                    {result ? result.posture.summary : "Awaiting Input"}
                  </p>
                </div>
              </div>

              {result && (
                <div className="space-y-3 pt-2">
                  <div className="w-full h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                    <div
                      className={cn(
                        "h-full transition-all duration-1000",
                        result.posture.score > 70 ? "bg-emerald-500" : "bg-amber-500"
                      )}
                      style={{ width: `${result.posture.score}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-xs font-bold text-zinc-400">
                    <span>{result.posture.checksPassed} / {result.posture.totalChecks} CHECKS PASSED</span>
                    <span>{result.posture.score}%</span>
                  </div>
                </div>
              )}
            </section>
          </div>
        </div>

        {}
        {result && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start animate-in fade-in slide-in-from-bottom-4 duration-700">
            {}
            <div className="lg:col-span-5 space-y-4">
              <div className="bg-zinc-900 border-2 border-amber-500/30 rounded-2xl overflow-hidden shadow-2xl shadow-amber-900/10">
                <div className="px-5 py-4 border-b border-zinc-800 bg-amber-500/10 flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-amber-500" />
                  <h3 className="text-sm font-bold uppercase tracking-wider text-amber-500">
                    Critical Security Advisory
                  </h3>
                </div>
                <div className="divide-y divide-zinc-800 max-h-[400px] overflow-y-auto">
                  {result.warnings.length > 0 ? (
                    result.warnings.map((w: any, i: number) => (
                      <div key={i} className={cn(
                        "p-5 flex gap-4 transition-colors",
                        w.level === 'critical' ? 'bg-red-500/10 hover:bg-red-500/20' : 'hover:bg-zinc-800/30'
                      )}>
                        <div className={cn(
                          "w-1.5 h-1.5 rounded-full mt-2 shrink-0",
                          w.level === 'critical' ? 'bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.5)]' :
                            w.level === 'high' ? 'bg-orange-500' : 'bg-amber-500'
                        )} />
                        <span className={cn(
                          "text-sm leading-relaxed",
                          w.level === 'critical' ? 'text-red-400 font-medium' : 'text-zinc-300'
                        )}>{w.message}</span>
                      </div>
                    ))
                  ) : (
                    <div className="p-8 text-center text-zinc-500 flex flex-col items-center gap-3">
                      <CheckCircle2 className="w-10 h-10 text-emerald-500 opacity-50" />
                      <p className="text-sm">No security violations detected in the current intent.</p>
                    </div>
                  )}
                </div>
              </div>

              <div className="p-5 bg-blue-500/5 border border-blue-500/20 rounded-2xl flex gap-4">
                <Info className="w-5 h-5 text-blue-500 shrink-0" />
                <div className="space-y-1">
                  <h4 className="text-xs font-bold text-blue-400 uppercase tracking-widest">Guidance</h4>
                  <p className="text-sm text-zinc-400 leading-relaxed">
                    Always use internal networks for data services. Our generation defaults to non-root users and minimal images to reduce attack surface.
                  </p>
                </div>
              </div>
            </div>

            {}
            <div className="lg:col-span-7">
              <div className="bg-zinc-900/50 border border-zinc-800 rounded-2xl overflow-hidden h-[600px] shadow-2xl flex flex-col">
                <div className="flex bg-zinc-950 border-b border-zinc-800">
                  <button
                    onClick={() => setActiveTab("compose")}
                    className={cn(
                      "px-6 py-4 text-xs font-bold uppercase tracking-widest border-r border-zinc-800 transition-all",
                      activeTab === "compose"
                        ? "bg-zinc-900 text-emerald-400 border-b-2 border-b-emerald-500"
                        : "text-zinc-500"
                    )}
                  >
                    docker-compose.yml
                  </button>
                  {result.files.dockerfiles.map((df: any) => (
                    <button
                      key={df.name}
                      onClick={() => setActiveTab(`dockerfile-${df.name}`)}
                      className={cn(
                        "px-6 py-4 text-xs font-bold uppercase tracking-widest border-r border-zinc-800 transition-all shrink-0",
                        activeTab === `dockerfile-${df.name}`
                          ? "bg-zinc-900 text-emerald-400 border-b-2 border-b-emerald-500"
                          : "text-zinc-500"
                      )}
                    >
                      {df.name}
                    </button>
                  ))}
                </div>

                <div className="flex-1 relative">
                  <Editor
                    height="100%"
                    language={activeTab === "compose" ? "yaml" : "dockerfile"}
                    theme="vs-dark"
                    value={
                      activeTab === "compose"
                        ? result.files.dockerCompose
                        : result.files.dockerfiles.find((f: any) => `dockerfile-${f.name}` === activeTab)?.content || ""
                    }
                    options={{
                      readOnly: true,
                      minimap: { enabled: false },
                      fontSize: 14,
                      lineNumbers: "on",
                      automaticLayout: true,
                      fontFamily: "'JetBrains Mono', monospace",
                    }}
                  />
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
