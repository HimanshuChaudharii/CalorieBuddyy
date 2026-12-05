import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  History,
  ImagePlus,
  Loader2,
  RefreshCw,
  ScanLine,
  Sparkles,
  Upload,
  VideoOff,
} from 'lucide-react';
import Layout from '../components/Layout';
import api, {
  classifyApiError,
  resolveMediaUrl,
  startFoodAnalysisUpload,
  validateImageFile,
} from '../api/client';
import { useToast } from '../components/Toast';

const DEFAULT_STAGES = [
  { id: 1, key: 'upload', label: 'Saving your photo', message: 'Getting your meal photo ready...' },
  { id: 2, key: 'detect', label: 'Spotting your dishes', message: 'Looking at what is on your plate...' },
  { id: 3, key: 'ingredients', label: 'Checking key ingredients', message: 'Noting the main ingredients and cooking style...' },
  { id: 4, key: 'portions', label: 'Estimating portion sizes', message: 'Estimating serving weights and portions...' },
  { id: 5, key: 'database', label: 'Looking up nutrition facts', message: 'Checking Indian & standard nutrition guides...' },
  { id: 6, key: 'calculate', label: 'Adding up calories & macros', message: 'Calculating calories, protein, carbs, and fats...' },
  { id: 7, key: 'report', label: 'Putting your summary together', message: 'Almost ready — preparing your meal card...' },
];

export default function ScanFoodPage() {
  const { addToast } = useToast();
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const pollRef = useRef(null);

  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [cameraOpen, setCameraOpen] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [scanSuccess, setScanSuccess] = useState(false);
  const [uploadPct, setUploadPct] = useState(0);
  const [jobState, setJobState] = useState(null);
  const [scanError, setScanError] = useState(null);
  const [recentScans, setRecentScans] = useState([]);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraOpen(false);
  };

  useEffect(() => {
    api
      .get('/api/meals/recent')
      .then(({ data }) => {
        setRecentScans((data.recent || []).filter((m) => m.source === 'ai_scan').slice(0, 4));
      })
      .catch(() => {});
    return () => {
      stopCamera();
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, []);

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      streamRef.current = stream;
      setCameraOpen(true);
      setTimeout(() => {
        if (videoRef.current) videoRef.current.srcObject = stream;
      }, 60);
    } catch {
      addToast('Camera access unavailable. Please choose an image file instead.', 'error');
    }
  };

  const captureFromCamera = () => {
    if (!videoRef.current) return;
    const canvas = document.createElement('canvas');
    canvas.width = videoRef.current.videoWidth || 640;
    canvas.height = videoRef.current.videoHeight || 480;
    canvas.getContext('2d').drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const captured = new File([blob], `camera-meal-${Date.now()}.jpg`, { type: 'image/jpeg' });
        handleFileSelected(captured);
        stopCamera();
      },
      'image/jpeg',
      0.92
    );
  };

  useEffect(() => {
    return () => {
      if (previewUrl && previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const handleFileSelected = (file) => {
    if (!file) return;
    const check = validateImageFile(file);
    if (!check.valid) {
      setScanError({
        type: 'validation',
        title: 'Unsupported or Oversized Image',
        message: check.message,
      });
      addToast(check.message, 'error');
      return;
    }
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setScanError(null);
    setScanSuccess(false);
    setJobState(null);
    setUploadPct(0);
  };

  const handleAnalyze = async () => {
    const check = validateImageFile(selectedFile);
    if (!check.valid) {
      addToast(check.message, 'error');
      return;
    }

    setAnalyzing(true);
    setScanSuccess(false);
    setScanError(null);
    setUploadPct(0);
    setJobState({
      status: 'processing',
      current_stage: 1,
      completed_stages: [],
      progress_pct: 4,
      stage_message: DEFAULT_STAGES[0].message,
      stages: DEFAULT_STAGES,
    });

    try {
      const { data } = await startFoodAnalysisUpload(selectedFile, (pct) => {
        setUploadPct(pct);
      });

      const jobId = data.job_id;
      if (pollRef.current) clearInterval(pollRef.current);

      pollRef.current = setInterval(async () => {
        try {
          const statusRes = await api.get(`/api/food/analyze/status/${jobId}`);
          const job = statusRes.data;
          setJobState(job);

          if (job.status === 'completed' && job.result) {
            clearInterval(pollRef.current);
            pollRef.current = null;
            setScanSuccess(true);
            setTimeout(() => {
              setAnalyzing(false);
              navigate('/scan/results', {
                state: {
                  analysis: job.result,
                  previewUrl,
                },
              });
            }, 850);
          } else if (job.status === 'failed') {
            clearInterval(pollRef.current);
            pollRef.current = null;
            setAnalyzing(false);
            setScanError({
              type: 'ai_failure',
              title: 'Could Not Analyze Meal Photo',
              message: job.error?.message || 'AI food analysis failed. Please try a clearer photo.',
            });
          }
        } catch (pollErr) {
          clearInterval(pollRef.current);
          pollRef.current = null;
          setAnalyzing(false);
          setScanError(classifyApiError(pollErr, 'Lost connection while analyzing food.'));
        }
      }, 300);
    } catch (err) {
      setAnalyzing(false);
      setJobState(null);
      const classified = classifyApiError(err, 'Could not start AI food analysis.');
      setScanError(classified);
      addToast(classified.message, 'error');
    }
  };

  const stages = jobState?.stages || DEFAULT_STAGES;
  const completedStages = jobState?.completed_stages || [];
  const currentStage = jobState?.current_stage || 1;
  const progressPct = Math.max(
    jobState?.progress_pct || 0,
    currentStage === 1 && uploadPct > 0 ? Math.min(14, Math.round(uploadPct * 0.14)) : 0
  );
  const activeStageObj = stages.find((s) => s.id === currentStage) || stages[0];
  const stageMessage = jobState?.stage_message || activeStageObj?.message || 'Analyzing...';

  return (
    <Layout
      title="Scan Your Food"
      subtitle="Snap or upload a photo of your meal for a quick nutrition estimate."
    >
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Main Upload / Camera / 7-Stage Pipeline Card */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="glass-card space-y-5 p-6 lg:col-span-8"
        >
          {cameraOpen ? (
            <div className="space-y-4">
              <div className="overflow-hidden rounded-2xl bg-slate-950 ring-1 ring-slate-800">
                <video ref={videoRef} autoPlay playsInline className="h-80 w-full object-cover" />
              </div>
              <div className="flex gap-3">
                <button onClick={captureFromCamera} className="btn-primary flex-1">
                  <Camera className="h-4 w-4" /> Capture Photo
                </button>
                <button onClick={stopCamera} className="btn-secondary">
                  <VideoOff className="h-4 w-4" /> Cancel
                </button>
              </div>
            </div>
          ) : (
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                if (!analyzing && e.dataTransfer.files?.[0]) {
                  handleFileSelected(e.dataTransfer.files[0]);
                }
              }}
              onClick={() => !previewUrl && !analyzing && fileInputRef.current?.click()}
              className={`relative flex min-h-[340px] flex-col items-center justify-center overflow-hidden rounded-[24px] border-2 border-dashed transition-all duration-300 ${
                previewUrl
                  ? 'border-[#FF6B2C]/75 bg-[#121315] shadow-inner'
                  : 'cursor-pointer border-slate-300 bg-[#F5F8FF] p-8 text-center hover:border-[#FF6B2C] hover:bg-orange-50/40 dark:border-[#2A2D34] dark:bg-[#121315]/90 dark:hover:border-[#FF6B2C]/60'
              }`}
            >
              {previewUrl ? (
                <>
                  <motion.img
                    key={previewUrl}
                    initial={{ opacity: 0, scale: 0.98 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.3 }}
                    src={previewUrl}
                    alt="Meal preview"
                    className="h-80 w-full object-contain"
                  />

                  {/* Viewfinder Orange Frame Corners (Always Visible on Preview) */}
                  <div className="pointer-events-none absolute inset-4 z-10">
                    <span className="absolute left-0 top-0 h-8 w-8 rounded-tl-xl border-l-[3px] border-t-[3px] border-[#FF6B2C] shadow-[0_0_14px_rgba(255,107,44,0.85)]" />
                    <span className="absolute right-0 top-0 h-8 w-8 rounded-tr-xl border-r-[3px] border-t-[3px] border-[#FF6B2C] shadow-[0_0_14px_rgba(255,107,44,0.85)]" />
                    <span className="absolute bottom-0 left-0 h-8 w-8 rounded-bl-xl border-b-[3px] border-l-[3px] border-[#FF6B2C] shadow-[0_0_14px_rgba(255,107,44,0.85)]" />
                    <span className="absolute bottom-0 right-0 h-8 w-8 rounded-br-xl border-b-[3px] border-r-[3px] border-[#FF6B2C] shadow-[0_0_14px_rgba(255,107,44,0.85)]" />
                  </div>

                  {/* Animated AI Scanning Overlay */}
                  <AnimatePresence>
                    {analyzing && (
                      <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#121315]/70 backdrop-blur-[2px]"
                      >
                        {/* Subtle Ambient Orange Radial Glow */}
                        <motion.div
                          animate={{ opacity: [0.35, 0.75, 0.35], scale: [0.96, 1.05, 0.96] }}
                          transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
                          className="pointer-events-none absolute h-56 w-56 rounded-full bg-[#FF6B2C]/25 blur-3xl"
                        />

                        {/* Sweeping Tangerine Orange Laser Beam */}
                        {!scanSuccess && (
                          <motion.div
                            animate={{ top: ['10%', '88%', '10%'] }}
                            transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
                            className="pointer-events-none absolute left-6 right-6 h-0.5 bg-gradient-to-r from-transparent via-[#FF6B2C] to-transparent shadow-[0_0_24px_4px_rgba(255,107,44,0.9)]"
                          />
                        )}

                        {/* Glowing Orange SCANNING... Pill + Stage Card */}
                        <motion.div
                          key={scanSuccess ? 'done' : currentStage}
                          initial={{ opacity: 0, scale: 0.92 }}
                          animate={{ opacity: 1, scale: 1 }}
                          className="relative z-10 max-w-xs rounded-[24px] border border-[#2A2D34] bg-[#1C1E22]/90 px-6 py-4 text-center shadow-2xl backdrop-blur-md"
                        >
                          {scanSuccess ? (
                            <>
                              <motion.div
                                initial={{ scale: 0 }}
                                animate={{ scale: 1 }}
                                transition={{ type: 'spring', stiffness: 360, damping: 18 }}
                                className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-400 ring-2 ring-emerald-400/50"
                              >
                                <CheckCircle2 className="h-7 w-7" />
                              </motion.div>
                              <p className="mt-2.5 text-sm font-extrabold text-white">
                                Nutrition Report Ready!
                              </p>
                              <p className="mt-0.5 text-[11px] text-emerald-300">
                                Opening interactive results...
                              </p>
                            </>
                          ) : (
                            <>
                              <div className="mx-auto inline-flex items-center gap-2 rounded-full bg-[#FF6B2C] px-4 py-1.5 text-xs font-extrabold uppercase tracking-widest text-white shadow-[0_0_24px_rgba(255,107,44,0.75)]">
                                <ScanLine className="h-3.5 w-3.5 animate-pulse" />
                                SCANNING...
                              </div>
                              <p className="mt-3 text-xs font-extrabold uppercase tracking-wider text-white">
                                Stage {currentStage} of 7 &middot; {activeStageObj?.label}
                              </p>
                              <p className="mt-1 text-[11px] leading-snug text-[#8E929B]">
                                {stageMessage}
                              </p>
                            </>
                          )}
                        </motion.div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </>
              ) : (
                <div className="space-y-3">
                  <motion.div
                    whileHover={{ scale: 1.05 }}
                    className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#FF6B2C]/15 text-[#FF6B2C] shadow-sm ring-1 ring-[#FF6B2C]/30"
                  >
                    <ImagePlus className="h-8 w-8" />
                  </motion.div>
                  <p className="text-base font-extrabold text-slate-900 dark:text-white">
                    Click to upload or drag &amp; drop a meal photo
                  </p>
                  <p className="text-xs text-slate-500">
                    Supported formats: JPG, PNG, WEBP (max 10 MB)
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Real 7-Stage Progress Stepper */}
          <AnimatePresence>
            {analyzing && jobState && (
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.25 }}
                className="space-y-4 rounded-2xl border border-blue-100 bg-[#F5F8FF] p-5 shadow-xs dark:border-slate-800 dark:bg-slate-800/60"
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="text-xs font-extrabold uppercase tracking-wider text-[#1677F8]">
                      {scanSuccess ? 'Analysis Complete' : 'AI Nutrition Pipeline'}
                    </span>
                    <p className="mt-0.5 text-xs font-medium text-slate-500 dark:text-slate-300">
                      {stageMessage}
                    </p>
                  </div>
                  <span className="tabular-nums rounded-full bg-white px-3 py-1 text-xs font-extrabold text-[#1677F8] shadow-xs dark:bg-slate-900">
                    {progressPct}%
                  </span>
                </div>

                {/* Animated Gradient Progress Bar */}
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-blue-100 dark:bg-slate-700">
                  <motion.div
                    className="h-full rounded-full bg-gradient-to-r from-[#1677F8] via-indigo-500 to-emerald-500"
                    initial={{ width: '4%' }}
                    animate={{ width: `${progressPct}%` }}
                    transition={{ duration: 0.4, ease: 'easeOut' }}
                  />
                </div>

                <div className="grid gap-2 sm:grid-cols-2">
                  {stages.map((st) => {
                    const isDone = completedStages.includes(st.id);
                    const isActive = !isDone && currentStage === st.id;
                    return (
                      <motion.div
                        key={st.id}
                        layout
                        className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold transition-colors ${
                          isDone
                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                            : isActive
                            ? 'bg-white text-[#1677F8] shadow-sm ring-1 ring-blue-200 dark:bg-slate-900 dark:ring-blue-800'
                            : 'text-slate-400 dark:text-slate-500'
                        }`}
                      >
                        {isDone ? (
                          <motion.span initial={{ scale: 0.5 }} animate={{ scale: 1 }}>
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                          </motion.span>
                        ) : isActive ? (
                          <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[#1677F8]" />
                        ) : (
                          <span className="h-2 w-2 shrink-0 rounded-full bg-slate-300 dark:bg-slate-600" />
                        )}
                        <span className="truncate">{st.label}</span>
                      </motion.div>
                    );
                  })}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Friendly Recovery Error State */}
          <AnimatePresence>
            {scanError && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-800 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200"
              >
                <div className="flex items-start gap-2.5">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
                  <div>
                    <p className="font-extrabold">{scanError.title || 'Could Not Complete Scan'}</p>
                    <p className="mt-0.5">{scanError.message}</p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="rounded-xl bg-white px-3 py-1.5 font-bold text-slate-700 shadow-xs transition hover:bg-slate-100"
                  >
                    Choose Photo
                  </button>
                  {selectedFile && scanError.type !== 'validation' && (
                    <button
                      type="button"
                      onClick={handleAnalyze}
                      className="rounded-xl bg-white px-3 py-1.5 font-bold text-rose-700 shadow-xs transition hover:bg-rose-100"
                    >
                      <RefreshCw className="mr-1 inline h-3 w-3" /> Retry
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => navigate('/diary')}
                    className="rounded-xl bg-rose-600 px-3 py-1.5 font-bold text-white transition hover:bg-rose-700"
                  >
                    Enter Manually
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => handleFileSelected(e.target.files?.[0])}
            className="hidden"
          />

          <div className="flex flex-wrap gap-3">
            <button type="button" onClick={cameraOpen ? stopCamera : startCamera} disabled={analyzing} className="btn-secondary flex-1">
              <Camera className="h-4 w-4 text-[#1677F8]" />
              {cameraOpen ? 'Close Camera' : 'Open Camera'}
            </button>
            <button type="button" onClick={() => fileInputRef.current?.click()} disabled={analyzing} className="btn-secondary flex-1">
              <Upload className="h-4 w-4 text-[#1677F8]" />
              Choose Image
            </button>
            <button
              type="button"
              disabled={!selectedFile || analyzing}
              onClick={handleAnalyze}
              className="btn-primary flex-1"
            >
              {analyzing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Processing...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" /> Analyze Food
                </>
              )}
            </button>
          </div>
        </motion.div>

        {/* Right: Tips + Recent Scans */}
        <div className="space-y-5 lg:col-span-4">
          <div className="glass-card p-5">
            <h3 className="font-display text-sm font-extrabold text-slate-900 dark:text-white">
              Tips for Accurate Scans
            </h3>
            <ul className="mt-3 space-y-2 text-xs text-slate-600 dark:text-slate-300">
              <li>• Take photos in bright, natural lighting.</li>
              <li>• Capture the full plate from slightly above.</li>
              <li>• Review and adjust detected items &amp; portion grams on the results screen before saving.</li>
            </ul>
          </div>

          <div className="glass-card p-5">
            <h3 className="mb-3 flex items-center gap-2 font-display text-sm font-extrabold text-slate-900 dark:text-white">
              <History className="h-4 w-4 text-[#1677F8]" />
              Recent Scans
            </h3>
            {recentScans.length === 0 ? (
              <p className="text-xs text-slate-400">No AI food scans saved yet.</p>
            ) : (
              <div className="space-y-2.5">
                {recentScans.map((scan) => (
                  <motion.div
                    key={scan.id}
                    whileHover={{ y: -2 }}
                    className="flex items-center gap-3 rounded-2xl bg-[#F5F8FF] p-2.5 transition dark:bg-slate-800/50"
                  >
                    {scan.image_url ? (
                      <img src={resolveMediaUrl(scan.image_url)} alt={scan.food_name} className="h-11 w-11 rounded-xl object-cover" />
                    ) : (
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-100 text-[#1677F8]">
                        <Camera className="h-4 w-4" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-extrabold text-slate-900 dark:text-white">{scan.food_name}</p>
                      <p className="text-[11px] text-slate-500">{scan.calories} kcal &middot; {scan.serving_grams}g</p>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
}
