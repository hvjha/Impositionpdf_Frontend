import React, { useState, useEffect, useCallback, useMemo, Suspense, lazy } from 'react';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import WorkflowSteps from './components/WorkflowSteps';
import UploadSection from './components/UploadSection';
import ConsoleDrawer from './components/ConsoleDrawer';
import { checkBackendHealth, getJobDetails } from './services/api';

// Code-splitting via React.lazy for optimized initial bundle loading & rapid startup
const AnalysisSection = lazy(() => import('./components/AnalysisSection'));
const ValidationSection = lazy(() => import('./components/ValidationSection'));
const CropSection = lazy(() => import('./components/CropSection'));
const ImpositionSection = lazy(() => import('./components/ImpositionSection'));
const PdfCanvasViewer = lazy(() => import('./components/PdfCanvasViewer'));
const LoginView = lazy(() => import('./components/LoginView'));
const HistoryModal = lazy(() => import('./components/HistoryModal'));
const KeylineStudioSection = lazy(() => import('./components/KeylineStudioSection'));
const MultiFileGangModal = lazy(() => import('./components/MultiFileGangModal'));
const PrepressCopilot = lazy(() => import('./components/PrepressCopilot'));

// Premium Skeleton Fallback Loader
function PrepressSuspenseFallback({ label = "Loading workflow module..." }) {
  return (
    <div className="suspense-fallback">
      <div className="suspense-spinner" />
      <p className="suspense-label">{label}</p>
    </div>
  );
}

export default function App() {
  // ─── Authentication State ───────────────────────────────────────────────
  const [user, setUser] = useState(() => {
    try {
      const isSessionActive = sessionStorage.getItem('prepress_session_active');
      const saved = localStorage.getItem('prepress_auth_user');
      if (isSessionActive && saved) {
        return JSON.parse(saved);
      }
      return null;
    } catch {
      return null;
    }
  });

  // ─── Workflow Stepper State ─────────────────────────────────────────────
  const [currentStep, setCurrentStep] = useState(1);
  const [maxAllowedStep, setMaxAllowedStep] = useState(1);
  const [isBackendOnline, setIsBackendOnline] = useState(true);

  // ─── Dual History Modal State ───────────────────────────────────────────
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);

  // ─── Multi-File Gang Run Modal State ────────────────────────────────────
  const [isGangModalOpen, setIsGangModalOpen] = useState(false);
  const [gangModalData, setGangModalData] = useState(null);

  const handleOpenGangModal = (data = null) => {
    if (data?.job) {
      setActiveJob(data.job);
      if (data.analysis) setAnalysisData(data.analysis);
      setGangModalData(data);
      addLog('INFO', `Multi-File Gang Run active with ${data.gangFiles?.length || data.job?.pageCount || 2} artworks.`);
    }
    setIsGangModalOpen(true);
  };

  // ─── Independent Keyline Drawing Studio State ───────────────────────────
  const [isKeylineStudioOpen, setIsKeylineStudioOpen] = useState(false);
  const [customKeylines, setCustomKeylines] = useState([]);

  // ─── Active Job State ───────────────────────────────────────────────────
  const [activeJob, setActiveJob] = useState(null);
  const [uploadedFile, setUploadedFile] = useState(null);
  const [analysisData, setAnalysisData] = useState(null);
  const [validationData, setValidationData] = useState(null);
  const [cropData, setCropData] = useState(null);
  const [impositionData, setImpositionData] = useState(null);
  const [latestOutputFileId, setLatestOutputFileId] = useState(null);
  const [initialProductType, setInitialProductType] = useState('BOX');
  const [initialSheetConfig, setInitialSheetConfig] = useState(null);

  // ─── Active Document State (Derived from activeJob, uploadedFile & analysisData) ─────
  const activeDocument = useMemo(() => {
    if (activeJob) {
      return {
        name: activeJob.originalFileName || uploadedFile?.name || 'Artwork.pdf',
        pageCount: analysisData?.pageCount || activeJob.pageCount || 1,
        fileSize: activeJob.fileSize || uploadedFile?.size || 0,
        jobId: activeJob.jobId
      };
    }
    if (uploadedFile) {
      return {
        name: uploadedFile.name,
        pageCount: analysisData?.pageCount || 1,
        fileSize: uploadedFile.size || 0
      };
    }
    return null;
  }, [activeJob, uploadedFile, analysisData]);

  // ─── Sidebar collapse state ─────────────────────────────────────────────
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  // ─── Telemetry Logs ─────────────────────────────────────────────────────
  const [logs, setLogs] = useState([
    { time: new Date().toLocaleTimeString(), type: 'INFO', message: 'Prepress Studio initialized. Ready for PDF ingestion.' }
  ]);

  const addLog = useCallback((type, message) => {
    setLogs((prev) => [
      ...prev,
      { time: new Date().toLocaleTimeString(), type, message }
    ]);
  }, []);

  // Backend Health Ping
  useEffect(() => {
    let isMounted = true;
    const verifyHealth = async () => {
      const healthy = await checkBackendHealth();
      if (isMounted) setIsBackendOnline(healthy);
    };

    verifyHealth();
    const interval = setInterval(verifyHealth, 12000);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, []);

  // Login handler
  const handleLoginSuccess = useCallback((userData) => {
    setUser(userData);
    addLog('SUCCESS', `Operator authenticated: ${userData.username} (${userData.role})`);
  }, [addLog]);

  // Step Handlers with useCallback optimization
  const handleUploadSuccess = useCallback((job, file, setupOptions = null) => {
    setActiveJob(job);
    setUploadedFile(file);
    if (setupOptions?.analysisData) {
      setAnalysisData(setupOptions.analysisData);
    }
    if (setupOptions?.productType) {
      setInitialProductType(setupOptions.productType);
    }
    if (setupOptions?.sheetConfig) {
      setInitialSheetConfig(setupOptions.sheetConfig);
    }
    addLog('SUCCESS', `PDF Uploaded: ${file.name} (Job ID: #${job.jobId}) stored in GridFS`);

    if (setupOptions?.skipToImposition && setupOptions?.sheetConfig) {
      setMaxAllowedStep(5);
      setCurrentStep(5);
      addLog('SUCCESS', `Fast-Track: Set ${setupOptions.productType} on ${setupOptions.sheetConfig.name} (${setupOptions.sheetConfig.ups} UPS)`);
    } else {
      setMaxAllowedStep(setupOptions?.sheetConfig ? 5 : 2);
      setCurrentStep(2);
      addLog('SUCCESS', `Workflow Initialized: ${setupOptions?.productType || 'Box'} configured on ${setupOptions?.sheetConfig?.name || 'Press Sheet'}. Step 02 (Analysis) started.`);
    }
  }, [addLog]);

  const handleAnalysisSuccess = useCallback((analysis) => {
    setAnalysisData(analysis);
    addLog('SUCCESS', `Preflight Analysis complete: ${analysis.pageCount || 1} pages parsed`);
    setMaxAllowedStep((prev) => (prev < 3 ? 3 : prev));
  }, [addLog]);

  const handleValidationSuccess = useCallback((validation) => {
    setValidationData(validation);
    addLog('SUCCESS', `Preflight Validation complete. Status: ${validation.valid ? 'VALIDATED' : 'WARNING'}`);
    setMaxAllowedStep((prev) => (prev < 4 ? 4 : prev));
  }, [addLog]);

  const handleCropSuccess = useCallback((cropResult) => {
    setCropData(cropResult);
    if (cropResult.outputFileId) {
      setActiveJob((prev) => ({ ...prev, outputFileId: cropResult.outputFileId, status: 'CROPPED' }));
    }
    addLog('SUCCESS', `Precision Crop applied to job`);
    setMaxAllowedStep((prev) => (prev < 5 ? 5 : prev));
  }, [addLog]);

  const handleImpositionSuccess = useCallback((res) => {
    setImpositionData(res);
    if (res.outputFileId) {
      setLatestOutputFileId(res.outputFileId);
      setActiveJob((prev) => ({ ...prev, outputFileId: res.outputFileId, status: 'COMPLETED' }));
    }
    addLog('SUCCESS', `N-Up Imposition sheet generated (Output File ID: #${res.outputFileId?.slice(-6)})`);
    setMaxAllowedStep(6);
    setCurrentStep(6);
  }, [addLog]);

  const handleReset = useCallback(() => {
    setCurrentStep(1);
    setMaxAllowedStep(1);
    setActiveJob(null);
    setUploadedFile(null);
    setAnalysisData(null);
    setValidationData(null);
    setCropData(null);
    setImpositionData(null);
    setLatestOutputFileId(null);
    addLog('INFO', 'Reset workspace. Prepared for new PDF job.');
  }, [addLog]);

  // Logout handler
  const handleLogout = useCallback(() => {
    if (window.confirm("Are you sure you want to sign out of Prepress Studio?")) {
      sessionStorage.removeItem('prepress_session_active');
      localStorage.removeItem('prepress_auth_token');
      localStorage.removeItem('prepress_auth_user');
      setUser(null);
      handleReset();
    }
  }, [handleReset]);

  // Load Job from Archives (Upload History)
  const handleLoadJob = useCallback((job) => {
    setActiveJob({
      jobId: job.jobId,
      originalFileName: job.originalFileName,
      fileSize: job.fileSize,
      status: job.status,
      outputFileId: job.outputFileId
    });
    setUploadedFile(null);
    setAnalysisData(job.analysis || null);
    setValidationData(job.validation || null);
    setCropData(job.productionConfig?.crop || null);
    setImpositionData(job.productionConfig?.imposition || null);

    addLog('SUCCESS', `Loaded archived job #${job.jobId.slice(-6).toUpperCase()}: ${job.originalFileName}`);
    if (job.outputFileId) {
      setLatestOutputFileId(job.outputFileId);
    }

    if (job.status === 'COMPLETED' && job.outputFileId) {
      setMaxAllowedStep(6);
      setCurrentStep(6);
    } else if (job.status === 'VALIDATED') {
      setMaxAllowedStep(5);
      setCurrentStep(5);
    } else if (job.status === 'ANALYZED') {
      setMaxAllowedStep(3);
      setCurrentStep(3);
    } else {
      setMaxAllowedStep(2);
      setCurrentStep(2);
    }
  }, [addLog]);

  // Inspect Output from Archives (Output History)
  const handleInspectOutput = useCallback((outputItem) => {
    setActiveJob({
      jobId: outputItem.jobId,
      originalFileName: outputItem.originalFileName,
      fileSize: outputItem.fileSize,
      status: outputItem.status || 'COMPLETED',
      outputFileId: outputItem.outputFileId
    });
    setLatestOutputFileId(outputItem.outputFileId);
    setUploadedFile(null);
    setMaxAllowedStep(6);
    setCurrentStep(6);
    addLog('SUCCESS', `Inspecting imposed output #${outputItem.outputFileId.slice(-6).toUpperCase()}`);
  }, [addLog]);

  // Reimpose Job from Output History
  const handleReimposeJob = useCallback(async (outputItem) => {
    try {
      const res = await getJobDetails(outputItem.jobId);
      if (res.success && res.job) {
        handleLoadJob(res.job);
        setMaxAllowedStep(5);
        setCurrentStep(5);
        addLog('INFO', `Opened job #${outputItem.jobId.slice(-6).toUpperCase()} in Imposition Studio`);
      }
    } catch (err) {
      addLog('ERROR', `Could not reload job for re-imposition: ${err.message}`);
    }
  }, [handleLoadJob, addLog]);

  // Memoized user info
  const userHeader = useMemo(() => user, [user]);

  // If user is not authenticated, show Login Screen via Suspense
  if (!user) {
    return (
      <Suspense fallback={<PrepressSuspenseFallback label="Loading Secure Prepress Login..." />}>
        <LoginView onLoginSuccess={handleLoginSuccess} />
      </Suspense>
    );
  }

  return (
    <div className="app-shell">
      {/* Top Navigation Header */}
      <Navbar
        isBackendOnline={isBackendOnline}
        activeJob={activeJob}
        currentStep={currentStep}
        user={userHeader}
        onReset={handleReset}
        onOpenHistory={() => setIsHistoryOpen(true)}
        onLogout={handleLogout}
        onOpenKeylineStudio={() => setIsKeylineStudioOpen((prev) => !prev)}
        isKeylineStudioOpen={isKeylineStudioOpen}
        onOpenGangModal={handleOpenGangModal}
      />

      {/* 3-Column Layout Body */}
      <div className="app-body">
        
        {/* LEFT SIDEBAR: Workflow Navigation */}
        <aside className={`app-sidebar ${sidebarCollapsed ? 'collapsed' : ''}`}>
          <WorkflowSteps
            currentStep={currentStep}
            setStep={(s) => {
              setIsKeylineStudioOpen(false);
              setCurrentStep(s);
            }}
            maxAllowedStep={maxAllowedStep}
            isCollapsed={sidebarCollapsed}
            onOpenKeylineStudio={() => setIsKeylineStudioOpen((prev) => !prev)}
            isKeylineStudioOpen={isKeylineStudioOpen}
          />
        </aside>

        {/* CENTER: Main Content Viewport */}
        <main className="app-main">
          <Suspense fallback={<PrepressSuspenseFallback label="Initializing prepress module..." />}>
            {isKeylineStudioOpen ? (
              <KeylineStudioSection
                onClose={() => setIsKeylineStudioOpen(false)}
                initialKeylines={customKeylines}
                activeJob={activeJob}
                uploadedFile={uploadedFile}
                onSendToImposition={(data) => {
                  setCustomKeylines(data.keylineElements);
                  setIsKeylineStudioOpen(false);

                  // If no activeJob exists, create a standalone job reference for imposition
                  if (!activeJob) {
                    setActiveJob({
                      jobId: `cad_${Date.now()}`,
                      originalFileName: `Keyline_CAD_Dieline_${data.sheetWidth}x${data.sheetHeight}mm`,
                      fileSize: 1024,
                      status: 'KEYLINE_READY'
                    });
                  }

                  setMaxAllowedStep((prev) => Math.max(prev, 5));
                  setCurrentStep(5);
                  addLog('SUCCESS', `Dieline transferred: ${data.keylineElements.length} keyline objects configured for Imposition sheet (${data.sheetWidth}×${data.sheetHeight}mm)`);
                }}
              />
            ) : (
              <>
                {currentStep === 1 && (
                  <UploadSection
                    onUploadSuccess={handleUploadSuccess}
                    onOpenHistory={() => setIsHistoryOpen(true)}
                    onOpenKeylineStudio={() => setIsKeylineStudioOpen(true)}
                    onOpenGangModal={handleOpenGangModal}
                  />
                )}

                {currentStep === 2 && activeJob && (
                  <AnalysisSection
                    jobId={activeJob.jobId}
                    analysisData={analysisData}
                    onAnalysisSuccess={handleAnalysisSuccess}
                    onProceedToValidation={() => {
                      setMaxAllowedStep((prev) => (prev < 3 ? 3 : prev));
                      setCurrentStep(3);
                    }}
                  />
                )}

                {currentStep === 3 && activeJob && (
                  <ValidationSection
                    jobId={activeJob.jobId}
                    validationData={validationData}
                    onValidationSuccess={handleValidationSuccess}
                    onProceedToCrop={() => {
                      setMaxAllowedStep((prev) => (prev < 4 ? 4 : prev));
                      setCurrentStep(4);
                    }}
                    onProceedToImposition={() => {
                      setMaxAllowedStep((prev) => (prev < 5 ? 5 : prev));
                      setCurrentStep(5);
                    }}
                  />
                )}

                {currentStep === 4 && activeJob && (
                  <CropSection
                    jobId={activeJob.jobId}
                    analysisData={analysisData}
                    onCropSuccess={handleCropSuccess}
                    onProceedToImposition={() => {
                      setMaxAllowedStep((prev) => (prev < 5 ? 5 : prev));
                      setCurrentStep(5);
                    }}
                  />
                )}

                {currentStep === 5 && activeJob && (
                  <ImpositionSection
                    jobId={activeJob.jobId}
                    analysisData={analysisData}
                    uploadedFile={uploadedFile}
                    activeJob={activeJob}
                    activeDocument={activeDocument}
                    onImpositionSuccess={handleImpositionSuccess}
                    onProceedToOutput={() => setCurrentStep(6)}
                    customKeylines={customKeylines}
                    onOpenKeylineStudio={() => setIsKeylineStudioOpen(true)}
                    initialProductType={initialProductType}
                    initialSheetConfig={initialSheetConfig}
                    onOpenGangModal={handleOpenGangModal}
                  />
                )}

                {currentStep === 6 && activeJob && (
                  <PdfCanvasViewer
                    jobId={activeJob.jobId}
                    outputFileId={latestOutputFileId || activeJob.outputFileId || impositionData?.outputFileId}
                    activeJob={activeJob}
                    verification={impositionData?.verification || null}
                    onReset={handleReset}
                  />
                )}
              </>
            )}
          </Suspense>
        </main>
      </div>

      {/* Telemetry Log Drawer */}
      <ConsoleDrawer logs={logs} />

      {/* Prepress RAG Copilot */}
      <Suspense fallback={null}>
        <PrepressCopilot
          activeJob={activeJob}
          analysisData={analysisData}
          impositionData={impositionData}
        />
      </Suspense>

      {/* Footer */}
      <Footer />

      {/* Dual Column History Modal (Lazy Loaded) */}
      {isHistoryOpen && (
        <Suspense fallback={<PrepressSuspenseFallback label="Loading Job Archives..." />}>
          <HistoryModal
            isOpen={isHistoryOpen}
            onClose={() => setIsHistoryOpen(false)}
            onLoadJob={handleLoadJob}
            onInspectOutput={handleInspectOutput}
            onReimposeJob={handleReimposeJob}
          />
        </Suspense>
      )}

      {/* Multi-File Gang Run Optimizer Modal (Lazy Loaded) */}
      {isGangModalOpen && (
        <Suspense fallback={<PrepressSuspenseFallback label="Loading Gang Run Optimizer..." />}>
          <MultiFileGangModal
            isOpen={isGangModalOpen}
            onClose={() => setIsGangModalOpen(false)}
            activeDocument={gangModalData?.job || activeJob || activeDocument}
            analysisData={gangModalData?.analysis || analysisData}
            initialGangFiles={gangModalData?.gangFiles || null}
            onApplyToStudio={(data) => {
              addLog('SUCCESS', `Multi-File Gang Plan applied: ${data.cols}×${data.rows} on ${data.sheetPreset} (${data.sheetWidth}×${data.sheetHeight}mm) with 3.0mm gaps.`);
              if (data.activeJob || data.job) {
                setActiveJob(data.activeJob || data.job);
              }
              if (data.analysisData || data.analysis) {
                setAnalysisData(data.analysisData || data.analysis);
              }
              if (data.sheetPreset) {
                setInitialSheetConfig({
                  name: data.sheetPreset,
                  sheetWidth: data.sheetWidth,
                  sheetHeight: data.sheetHeight,
                  cols: data.cols,
                  rows: data.rows,
                  gapX: data.gapX,
                  gapY: data.gapY,
                  upOffsets: data.upOffsets,
                  upRotations: data.upRotations,
                  multiPageGang: data.multiPageGang,
                  gangPlacements: data.gangPlacements,
                  totalUps: data.totalUps,
                  multiFiles: data.multiFiles,
                  isGangJob: true,
                  trimHeader: false,
                  trimTop: 0,
                  trimBottom: 0,
                  trimLeft: 0,
                  trimRight: 0
                });
              }
              setInitialProductType('BOX');
              setMaxAllowedStep(prev => Math.max(prev, 5));
              setCurrentStep(5);
            }}
          />
        </Suspense>
      )}
    </div>
  );
}
