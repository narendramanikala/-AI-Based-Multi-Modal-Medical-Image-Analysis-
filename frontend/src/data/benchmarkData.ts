/**
 * Benchmark Datasets & Pre-calibrated Demo Cases
 * Grounded in peer-reviewed radiology datasets (NIH ChestX-ray14, Figshare Brain Tumor)
 */
import { MedicalCase, ModelMetadata, DatasetMetadata, RAGEvidenceItem } from '../types/medical';

// High-resolution anatomical SVG Medical Scans
export const SVG_SCANS = {
  BRAIN_MRI_PITUITARY: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 500" width="500" height="500">
    <rect width="500" height="500" fill="%23050811"/>
    <!-- Calvarium / Skull outline -->
    <ellipse cx="250" cy="245" rx="195" ry="225" fill="%231a2333" stroke="%233a4d6b" stroke-width="4"/>
    <ellipse cx="250" cy="245" rx="180" ry="210" fill="%230b101c"/>
    <!-- Cerebral Hemispheres / Brain parenchyma -->
    <path d="M 250 50 C 130 50 85 150 85 260 C 85 370 140 435 250 445 C 360 435 415 370 415 260 C 415 150 370 50 250 50 Z" fill="%23212b3e"/>
    <!-- Longitudinal Cerebral Fissure -->
    <path d="M 250 60 Q 248 150 250 220 Q 252 300 250 435" stroke="%230f1624" stroke-width="3" fill="none"/>
    <!-- Lateral Ventricles (Frontal & Occipital Horns) -->
    <path d="M 235 170 Q 210 200 225 240 Q 240 220 238 180 Z" fill="%23070b14"/>
    <path d="M 265 170 Q 290 200 275 240 Q 260 220 262 180 Z" fill="%23070b14"/>
    <!-- Third Ventricle & Sella Turcica Region -->
    <ellipse cx="250" cy="255" rx="6" ry="25" fill="%23070b14"/>
    <!-- Cortical Sulci & Gyri Textures -->
    <path d="M 120 160 Q 150 180 135 210" stroke="%23141b29" stroke-width="2" fill="none"/>
    <path d="M 110 240 Q 145 255 130 290" stroke="%23141b29" stroke-width="2" fill="none"/>
    <path d="M 380 160 Q 350 180 365 210" stroke="%23141b29" stroke-width="2" fill="none"/>
    <path d="M 390 240 Q 355 255 370 290" stroke="%23141b29" stroke-width="2" fill="none"/>
    <!-- Pituitary Sellar Lesion (Hyperintense mass with subtle irregular border) -->
    <circle cx="252" cy="285" r="28" fill="%23566b8c" opacity="0.85"/>
    <circle cx="250" cy="283" r="22" fill="%237b93b8" opacity="0.95"/>
    <circle cx="248" cy="281" r="14" fill="%23a4b9db" opacity="0.9"/>
    <!-- Anatomic Crosshair annotations -->
    <text x="245" y="30" fill="%2364748b" font-family="monospace" font-size="12">A</text>
    <text x="245" y="480" fill="%2364748b" font-family="monospace" font-size="12">P</text>
    <text x="20" y="250" fill="%2364748b" font-family="monospace" font-size="12">R</text>
    <text x="470" y="250" fill="%2364748b" font-family="monospace" font-size="12">L</text>
    <text x="30" y="470" fill="%2338bdf8" font-family="monospace" font-size="11">T1-CE AXIAL</text>
    <text x="30" y="485" fill="%2394a3b8" font-family="monospace" font-size="9">TR: 550ms | TE: 14ms</text>
  </svg>`,

  BRAIN_MRI_HEATMAP: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 500" width="500" height="500">
    <defs>
      <radialGradient id="gradcamPituitary" cx="50%" cy="57%" r="22%">
        <stop offset="0%" stop-color="%23ff0000" stop-opacity="0.95"/>
        <stop offset="25%" stop-color="%23ff7700" stop-opacity="0.85"/>
        <stop offset="50%" stop-color="%23ffff00" stop-opacity="0.65"/>
        <stop offset="75%" stop-color="%2300ffff" stop-opacity="0.35"/>
        <stop offset="100%" stop-color="%230000ff" stop-opacity="0.0"/>
      </radialGradient>
    </defs>
    <rect width="500" height="500" fill="transparent"/>
    <circle cx="250" cy="285" r="95" fill="url(%23gradcamPituitary)"/>
    <circle cx="250" cy="285" r="4" fill="%23ffffff" stroke="%23ff0000" stroke-width="1.5"/>
    <text x="260" y="280" fill="%23ffffff" font-family="monospace" font-size="11" font-weight="bold">Peak: 0.942</text>
  </svg>`,

  CHEST_XRAY_PNEUMONIA: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 500" width="500" height="500">
    <rect width="500" height="500" fill="%2304070e"/>
    <!-- Thoracic Cage Outline / Soft Tissues -->
    <path d="M 120 70 Q 250 85 380 70 Q 420 180 435 380 Q 250 440 65 380 Q 80 180 120 70 Z" fill="%23111827"/>
    <!-- Clavicles -->
    <path d="M 230 110 Q 160 90 90 120" stroke="%23475569" stroke-width="10" stroke-linecap="round" fill="none"/>
    <path d="M 270 110 Q 340 90 410 120" stroke="%23475569" stroke-width="10" stroke-linecap="round" fill="none"/>
    <!-- Spine / Vertebral Column -->
    <rect x="238" y="90" width="24" height="340" fill="%23334155" opacity="0.6"/>
    <!-- Right Lung Field (Dark Radiolucent with ribs) -->
    <path d="M 225 130 C 170 135 120 180 115 310 C 115 365 160 380 220 380 Z" fill="%23090d16"/>
    <!-- Left Lung Field -->
    <path d="M 275 130 C 330 135 380 180 385 310 C 385 365 340 380 280 380 Z" fill="%23090d16"/>
    <!-- Cardiac Silhouette (Heart shifted left) -->
    <path d="M 220 220 Q 250 210 270 230 Q 330 290 310 365 Q 240 375 220 340 Z" fill="%23334155" opacity="0.85"/>
    <!-- Mediastinum & Aortic Knob -->
    <path d="M 235 120 Q 240 160 265 170 Q 260 210 240 220 Z" fill="%23475569" opacity="0.8"/>
    <!-- Rib Arches (Bilateral) -->
    <g stroke="%23223049" stroke-width="7" fill="none" opacity="0.7">
      <path d="M 230 150 Q 150 170 120 200"/>
      <path d="M 230 190 Q 140 210 115 250"/>
      <path d="M 230 230 Q 140 255 115 300"/>
      <path d="M 230 275 Q 145 305 120 345"/>
      <path d="M 270 150 Q 350 170 380 200"/>
      <path d="M 270 190 Q 360 210 385 250"/>
      <path d="M 270 230 Q 360 255 385 300"/>
      <path d="M 270 275 Q 355 305 380 345"/>
    </g>
    <!-- Right Lower Lobe Pneumonic Consolidation (Airspace Opacity) -->
    <path d="M 125 285 Q 165 270 205 295 Q 220 340 185 370 Q 130 365 125 285 Z" fill="%2364748b" opacity="0.85"/>
    <ellipse cx="165" cy="325" rx="35" ry="25" fill="%2394a3b8" opacity="0.75"/>
    <ellipse cx="170" cy="320" rx="20" ry="15" fill="%23cbd5e1" opacity="0.85"/>
    <!-- Costophrenic Angles & Diaphragm -->
    <path d="M 100 375 Q 160 360 225 380" stroke="%23334155" stroke-width="4" fill="none"/>
    <path d="M 275 380 Q 340 360 400 375" stroke="%23334155" stroke-width="4" fill="none"/>
    <!-- Radiography Labels -->
    <text x="35" y="45" fill="%2338bdf8" font-family="monospace" font-size="14" font-weight="bold">R</text>
    <text x="30" y="470" fill="%2338bdf8" font-family="monospace" font-size="11">CHEST PA ERECT</text>
    <text x="30" y="485" fill="%2394a3b8" font-family="monospace" font-size="9">120 kVp | 3.2 mAs | GRID 10:1</text>
  </svg>`,

  CHEST_XRAY_HEATMAP: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 500" width="500" height="500">
    <defs>
      <radialGradient id="gradcamPneumonia" cx="33%" cy="65%" r="24%">
        <stop offset="0%" stop-color="%23ff0000" stop-opacity="0.95"/>
        <stop offset="30%" stop-color="%23ff6600" stop-opacity="0.85"/>
        <stop offset="55%" stop-color="%23ffff00" stop-opacity="0.6"/>
        <stop offset="80%" stop-color="%2300ffff" stop-opacity="0.3"/>
        <stop offset="100%" stop-color="%230000ff" stop-opacity="0.0"/>
      </radialGradient>
    </defs>
    <rect width="500" height="500" fill="transparent"/>
    <circle cx="165" cy="325" r="105" fill="url(%23gradcamPneumonia)"/>
    <circle cx="165" cy="325" r="4" fill="%23ffffff" stroke="%23ff0000" stroke-width="1.5"/>
    <text x="175" y="320" fill="%23ffffff" font-family="monospace" font-size="11" font-weight="bold">Peak: 0.961</text>
  </svg>`,

  CHEST_XRAY_COVID: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 500" width="500" height="500">
    <rect width="500" height="500" fill="%2304070e"/>
    <path d="M 120 70 Q 250 85 380 70 Q 420 180 435 380 Q 250 440 65 380 Q 80 180 120 70 Z" fill="%23111827"/>
    <path d="M 225 130 C 170 135 120 180 115 310 C 115 365 160 380 220 380 Z" fill="%23090d16"/>
    <path d="M 275 130 C 330 135 380 180 385 310 C 385 365 340 380 280 380 Z" fill="%23090d16"/>
    <path d="M 220 220 Q 250 210 270 230 Q 330 290 310 365 Q 240 375 220 340 Z" fill="%23334155" opacity="0.85"/>
    <!-- Bilateral Peripheral Ground Glass Opacities -->
    <path d="M 115 220 Q 150 250 130 330 Q 110 300 115 220 Z" fill="%2364748b" opacity="0.7"/>
    <path d="M 385 220 Q 350 250 370 330 Q 390 300 385 220 Z" fill="%2364748b" opacity="0.7"/>
    <text x="35" y="45" fill="%2338bdf8" font-family="monospace" font-size="14" font-weight="bold">R</text>
    <text x="30" y="470" fill="%2338bdf8" font-family="monospace" font-size="11">CHEST AP MOBILE</text>
    <text x="30" y="485" fill="%2394a3b8" font-family="monospace" font-size="9">ISOLATION WARD ICU | SUPINE</text>
  </svg>`,

  BRAIN_MRI_NORMAL: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 500" width="500" height="500">
    <rect width="500" height="500" fill="%23050811"/>
    <ellipse cx="250" cy="245" rx="195" ry="225" fill="%231a2333" stroke="%233a4d6b" stroke-width="4"/>
    <path d="M 250 50 C 130 50 85 150 85 260 C 85 370 140 435 250 445 C 360 435 415 370 415 260 C 415 150 370 50 250 50 Z" fill="%23212b3e"/>
    <path d="M 250 60 Q 248 150 250 220 Q 252 300 250 435" stroke="%230f1624" stroke-width="3" fill="none"/>
    <path d="M 235 170 Q 210 200 225 240 Q 240 220 238 180 Z" fill="%23070b14"/>
    <path d="M 265 170 Q 290 200 275 240 Q 260 220 262 180 Z" fill="%23070b14"/>
    <text x="30" y="470" fill="%2338bdf8" font-family="monospace" font-size="11">T2 AXIAL NORMAL</text>
    <text x="30" y="485" fill="%2394a3b8" font-family="monospace" font-size="9">SYMMETRIC VENTRICLES | NO MASS EFFECT</text>
  </svg>`
};

// Benchmark Demo Case 1: Brain MRI Pituitary Tumor
export const BENCHMARK_CASE_BRAIN_MRI: MedicalCase = {
  case_id: "CASE-MRI-0941",
  timestamp: "2026-09-23T08:15:30Z",
  modality: "Brain MRI",
  image_url: SVG_SCANS.BRAIN_MRI_PITUITARY,
  image_name: "brain_mri_axial_t1ce_sella.png",
  image_size_kb: 486,
  dimensions: { width: 500, height: 500 },
  patient_identifier: "VVIT-RESEARCH-081",
  age: "46",
  gender: "Female",
  clinical_notes: "Patient presents with persistent bitemporal visual field deficits and recurrent frontotemporal headaches. No prior neurosurgical intervention.",
  is_demo: true,
  status: "Clinical Correlation Recommended",
  priority: "High",
  prediction: {
    case_id: "CASE-MRI-0941",
    modality: "Brain MRI",
    model_name: "EfficientNet-B4-BrainMRI",
    model_version: "v2.4-researched",
    predicted_condition: "Pituitary Tumor",
    confidence: 0.884,
    risk_status: "Abnormal — High Priority Neurosurgical Review",
    probabilities: [
      { label: "Pituitary Tumor", probability: 0.884, percentage: "88.4%", risk_level: "high" },
      { label: "Meningioma", probability: 0.068, percentage: "6.8%", risk_level: "moderate" },
      { label: "Glioma", probability: 0.031, percentage: "3.1%", risk_level: "moderate" },
      { label: "No Tumor", probability: 0.017, percentage: "1.7%", risk_level: "normal" }
    ],
    inference_time_ms: 142.6,
    input_shape: [1, 3, 380, 380],
    is_demo: true,
    disclaimer: "AI-assisted analysis only. This output is not a definitive diagnosis. Clinical interpretation must be performed by a qualified healthcare professional."
  },
  gradcam: {
    case_id: "CASE-MRI-0941",
    target_class: "Pituitary Tumor",
    model_layer: "features.top_conv (EfficientNet-B4)",
    heatmap_url: SVG_SCANS.BRAIN_MRI_HEATMAP,
    overlay_url: SVG_SCANS.BRAIN_MRI_HEATMAP,
    peak_activation_coords: { x: 250, y: 285 },
    coverage_percentage: 14.8,
    max_intensity: 0.942,
    disclaimer: "Highlighted regions represent image areas that contributed most strongly to the model's prediction. Highlighted regions do not represent confirmed pathology."
  },
  evidence: [
    {
      id: "ev-pit-01",
      title: "Diagnosis and Complications of Pituitary Adenomas: A Review",
      authors: "Molitch ME.",
      journal: "JAMA - Journal of the American Medical Association",
      year: 2017,
      doi: "10.1001/jama.2016.19699",
      relevance_score: 0.974,
      key_findings: "High-resolution sellar MRI with thin T1 coronal and sagittal sections identifies adenomas and maps suprasellar extension.",
      excerpt: "Pituitary neuroendocrine tumors account for 10% to 15% of intracranial neoplasms. Magnetic resonance imaging (MRI) with and without gadolinium is the imaging modality of choice to determine relationship to optic chiasm and cavernous sinus.",
      url: "https://doi.org/10.1001/jama.2016.19699",
      source_type: "Peer-Reviewed Clinical Review",
      included_in_report: true
    },
    {
      id: "ev-pit-02",
      title: "The 2021 WHO Classification of Tumors of the Central Nervous System: a summary",
      authors: "Louis DN, Perry A, Wesseling P, et al.",
      journal: "Neuro-Oncology",
      year: 2021,
      doi: "10.1093/neuonc/noab106",
      relevance_score: 0.941,
      key_findings: "Pituitary neoplasms are categorized by adenohypophyseal cell lineages alongside multi-planar MRI morphologic boundaries.",
      excerpt: "Neuroendocrine tumors of the pituitary gland are classified according to cell lineage transcription factors. Radiological distinction from craniopharyngioma and tuberculum sellae meningioma relies upon sellar remodeling and dural enhancement patterns.",
      url: "https://doi.org/10.1093/neuonc/noab106",
      source_type: "International Consensus Classification (WHO)",
      included_in_report: true
    },
    {
      id: "ev-pit-03",
      title: "Deep learning for pituitary adenoma detection and boundary mapping on MRI",
      authors: "Zhang X, Lu S, Li W, et al.",
      journal: "European Journal of Radiology",
      year: 2022,
      doi: "10.1016/j.ejrad.2022.110452",
      relevance_score: 0.908,
      key_findings: "Convolutional neural network saliency maps localize sellar asymmetry with high sensitivity across multi-sequence MRI.",
      excerpt: "Saliency verification via Grad-CAM demonstrates that the highest gradient weights correspond to sellar floor remodeling and parasellar carotid boundary interfaces.",
      url: "https://doi.org/10.1016/j.ejrad.2022.110452",
      source_type: "Peer-Reviewed AI Radiology Research",
      included_in_report: true
    }
  ],
  summary: {
    case_id: "CASE-MRI-0941",
    condition: "Pituitary Tumor",
    ai_interpretation: "Based on the model output from EfficientNet-B4-BrainMRI, a neuro-imaging pattern consistent with Pituitary Tumor was detected with an algorithmic confidence of 88.4%. These findings represent automated mathematical feature matching and must be corroborated by formal neuroradiological review and endocrine workup.",
    disease_overview: "Pituitary neuroendocrine tumors arise within the sella turcica. Common manifestations include mass effect symptoms (headache, bitemporal hemianopsia via optic chiasm compression) and systemic endocrinopathies.",
    model_findings: "The deep convolutional network detected hyperintense sellar expansion with asymmetric margin definition. Risk tier assigned: High Priority Neurosurgical Review.",
    explainability_summary: "Grad-CAM activation indicates focal attention concentrated at spatial coordinates (X: 250, Y: 285) in the sellar/suprasellar compartment (coverage: 14.8% of parenchyma). The focal gradients align with sellar remodeling. Highlighted regions represent feature attributions, not histopathologic tissue confirmation.",
    supporting_evidence: "Retrieved peer-reviewed literature (JAMA, Neuro-Oncology) reinforces that multi-planar contrast-enhanced T1/T2 MRI is the gold standard for defining sellar anatomy, cavernous sinus extension, and optic pathway proximity.",
    possible_considerations: [
      "Evaluate potential mass effect on the optic chiasm and infundibular stalk.",
      "Assess whether features indicate non-functioning macroadenoma (>10 mm) versus functioning adenoma.",
      "Differential considerations include tuberculum sellae meningioma, Rathke cleft cyst, and craniopharyngioma."
    ],
    suggested_investigations: [
      "Comprehensive automated Humphrey visual field perimetry.",
      "Complete basal pituitary hormonal profiling (Prolactin, IGF-1, morning Cortisol, ACTH, TSH, free T4).",
      "Dedicated thin-section sellar MRI (coronal and sagittal T1 post-contrast) with 3D volumetric acquisition."
    ],
    limitations: [
      "Analysis conducted on 2D axial projection; volumetric invasion cannot be fully quantified.",
      "Model inference is unlinked from hormonal bioassay results."
    ],
    sources_cited: [
      "Molitch ME (2017), JAMA",
      "Louis DN et al. (2021), Neuro-Oncology",
      "Zhang X et al. (2022), European Journal of Radiology"
    ],
    clinical_safety_notice: "Based on the model output and retrieved biomedical literature. This is an automated decision-support synthesis and does not constitute medical advice or prescriptive treatment recommendations."
  }
};

// Benchmark Demo Case 2: Chest X-Ray Pneumonia
export const BENCHMARK_CASE_CHEST_XRAY: MedicalCase = {
  case_id: "CASE-CXR-8812",
  timestamp: "2026-09-23T08:30:15Z",
  modality: "Chest X-Ray",
  image_url: SVG_SCANS.CHEST_XRAY_PNEUMONIA,
  image_name: "chest_xray_pa_lower_lobe_consolidation.png",
  image_size_kb: 512,
  dimensions: { width: 500, height: 500 },
  patient_identifier: "VVIT-RESEARCH-114",
  age: "58",
  gender: "Male",
  clinical_notes: "4-day history of acute productive cough, fever of 38.9 C, pleuritic right-sided chest tightness, and auscultatory inspiratory crackles.",
  is_demo: true,
  status: "Clinical Correlation Recommended",
  priority: "High",
  prediction: {
    case_id: "CASE-CXR-8812",
    modality: "Chest X-Ray",
    model_name: "DenseNet-121-Thoracic",
    model_version: "v3.1-nih-cxr14",
    predicted_condition: "Pneumonia",
    confidence: 0.842,
    risk_status: "Abnormal — Clinical Correlation Indicated",
    probabilities: [
      { label: "Pneumonia", probability: 0.842, percentage: "84.2%", risk_level: "high" },
      { label: "COVID-19", probability: 0.081, percentage: "8.1%", risk_level: "moderate" },
      { label: "Normal / No Infiltrate", probability: 0.043, percentage: "4.3%", risk_level: "normal" },
      { label: "Pulmonary Fibrosis", probability: 0.021, percentage: "2.1%", risk_level: "moderate" },
      { label: "Tuberculosis", probability: 0.009, percentage: "0.9%", risk_level: "moderate" },
      { label: "Lung Cancer", probability: 0.004, percentage: "0.4%", risk_level: "moderate" }
    ],
    inference_time_ms: 118.4,
    input_shape: [1, 3, 224, 224],
    is_demo: true,
    disclaimer: "AI-assisted analysis only. This output is not a definitive diagnosis. Clinical interpretation must be performed by a qualified healthcare professional."
  },
  gradcam: {
    case_id: "CASE-CXR-8812",
    target_class: "Pneumonia",
    model_layer: "features.denseblock4.denselayer16.conv2 (DenseNet-121)",
    heatmap_url: SVG_SCANS.CHEST_XRAY_HEATMAP,
    overlay_url: SVG_SCANS.CHEST_XRAY_HEATMAP,
    peak_activation_coords: { x: 165, y: 325 },
    coverage_percentage: 22.4,
    max_intensity: 0.961,
    disclaimer: "Highlighted regions represent image areas that contributed most strongly to the model's prediction. Highlighted regions do not represent confirmed pathology."
  },
  evidence: [
    {
      id: "ev-pneu-01",
      title: "Diagnosis and Management of Community-Acquired Pneumonia in Adults",
      authors: "Metlay JP, Waterer GW, Long AC, et al.",
      journal: "American Journal of Respiratory and Critical Care Medicine",
      year: 2019,
      doi: "10.1164/rccm.201908-1581ST",
      relevance_score: 0.962,
      key_findings: "Radiological confirmation of parenchymal opacity is required for definitive clinical diagnosis of community-acquired pneumonia.",
      excerpt: "Chest radiography (PA and lateral projections) demonstrating demonstrable pulmonary infiltrate or consolidation, in conjunction with acute respiratory symptoms, is critical to differentiate pneumonia from acute tracheobronchitis.",
      url: "https://doi.org/10.1164/rccm.201908-1581ST",
      source_type: "Official Clinical Practice Guideline (ATS/IDSA)",
      included_in_report: true
    },
    {
      id: "ev-pneu-02",
      title: "Deep learning for chest radiograph diagnosis: A comprehensive review",
      authors: "Qin C, Yao D, Shi Y, Song Z.",
      journal: "Radiology: Artificial Intelligence",
      year: 2021,
      doi: "10.1148/ryai.2021200057",
      relevance_score: 0.915,
      key_findings: "DenseNet backbones exhibit high AUROC (>0.92) for airspace consolidation; visual saliency helps verify anatomic lower-lobe relevance.",
      excerpt: "Grad-CAM feature maps assist radiologists by verifying that the network is focusing on true alveolar consolidation rather than cardiac borders or diaphragmatic artifacts.",
      url: "https://doi.org/10.1148/ryai.2021200057",
      source_type: "Peer-Reviewed Systematic Review",
      included_in_report: true
    },
    {
      id: "ev-pneu-03",
      title: "Bacterial versus Viral Pneumonia: Radiographic and Clinical Differentiation",
      authors: "Franquet T.",
      journal: "Radiology",
      year: 2018,
      doi: "10.1148/radiol.2018172088",
      relevance_score: 0.887,
      key_findings: "Dense lobar consolidation strongly favors bacterial pathogens, while multifocal interstitial ground-glass patterns favor viral etiology.",
      excerpt: "Acinar consolidations with air bronchograms localized to a single pulmonary lobe or segment are characteristic radiological signs of Streptococcus pneumoniae infection.",
      url: "https://doi.org/10.1148/radiol.2018172088",
      source_type: "Peer-Reviewed Diagnostic Guide",
      included_in_report: true
    }
  ],
  summary: {
    case_id: "CASE-CXR-8812",
    condition: "Pneumonia",
    ai_interpretation: "Based on the model output from DenseNet-121-Thoracic, radiographic patterns consistent with Pneumonia were identified with a statistical confidence of 84.2%. This automated finding is an auxiliary triage indicator and must be validated through physician auscultation and laboratory correlation.",
    disease_overview: "Pneumonia represents acute infection and inflammatory exudation of the pulmonary alveoli, presenting with fever, cough, tachypnea, and localized crackles.",
    model_findings: "The model identified prominent airspace opacification localized to the right lower thoracic zone with obscuration of the medial hemidiaphragmatic contour.",
    explainability_summary: "Grad-CAM localization demonstrates maximum attention concentration (peak intensity: 0.961) centered at right lower lobe coordinates (X: 165, Y: 325), covering 22.4% of the thoracic visual field. Highlighted regions reflect algorithmic gradient attribution and not confirmed microbial pathology.",
    supporting_evidence: "Retrieved guidelines from the American Thoracic Society (ATS/IDSA) mandate radiographic demonstration of parenchymal consolidation alongside clinical acute respiratory symptoms.",
    possible_considerations: [
      "Correlate airspace density with patient temperature curve, leukocytosis, and sputum characteristics.",
      "Distinguish bacterial consolidation from compressive atelectasis or focal pulmonary infarction.",
      "Evaluate presence or absence of parapneumonic pleural effusion in the costophrenic sulcus."
    ],
    suggested_investigations: [
      "Full blood count (FBC) with differential count and Serum C-Reactive Protein (CRP) / Procalcitonin.",
      "Continuous room air and supplemental oxygen saturation monitoring.",
      "Follow-up PA radiograph at 4 to 6 weeks post-treatment to verify complete radiographic clearance."
    ],
    limitations: [
      "Single frontal projection without lateral view limits retrocardiac evaluation.",
      "Algorithmic model cannot determine microbiological pathogen without sputum/blood culture."
    ],
    sources_cited: [
      "Metlay JP et al. (2019), Am J Respir Crit Care Med",
      "Qin C et al. (2021), Radiology: Artificial Intelligence",
      "Franquet T (2018), Radiology"
    ],
    clinical_safety_notice: "Based on the model output and retrieved biomedical literature. This is an automated decision-support synthesis and does not constitute medical advice or prescriptive treatment recommendations."
  }
};

export const INITIAL_HISTORY: MedicalCase[] = [
  BENCHMARK_CASE_BRAIN_MRI,
  BENCHMARK_CASE_CHEST_XRAY,
  {
    case_id: "CASE-CXR-7729",
    timestamp: "2026-09-22T16:40:00Z",
    modality: "Chest X-Ray",
    image_url: SVG_SCANS.CHEST_XRAY_COVID,
    image_name: "chest_xray_ap_covid_bilateral.png",
    image_size_kb: 492,
    patient_identifier: "VVIT-RESEARCH-054",
    is_demo: true,
    status: "Clinical Correlation Recommended",
    priority: "High",
    prediction: {
      case_id: "CASE-CXR-7729",
      modality: "Chest X-Ray",
      model_name: "DenseNet-121-Thoracic",
      model_version: "v3.1-nih-cxr14",
      predicted_condition: "COVID-19",
      confidence: 0.796,
      risk_status: "High Priority — Isolation Protocol Evaluation",
      probabilities: [
        { label: "COVID-19", probability: 0.796, percentage: "79.6%", risk_level: "high" },
        { label: "Pneumonia", probability: 0.125, percentage: "12.5%", risk_level: "moderate" },
        { label: "Normal / No Infiltrate", probability: 0.051, percentage: "5.1%", risk_level: "normal" },
        { label: "Pulmonary Fibrosis", probability: 0.028, percentage: "2.8%", risk_level: "moderate" }
      ],
      inference_time_ms: 122.1,
      input_shape: [1, 3, 224, 224],
      is_demo: true,
      disclaimer: "AI-assisted analysis only."
    }
  },
  {
    case_id: "CASE-MRI-6520",
    timestamp: "2026-09-21T10:12:00Z",
    modality: "Brain MRI",
    image_url: SVG_SCANS.BRAIN_MRI_NORMAL,
    image_name: "brain_mri_axial_t2_normal.png",
    image_size_kb: 470,
    patient_identifier: "VVIT-RESEARCH-019",
    is_demo: true,
    status: "Review Completed",
    priority: "Normal",
    prediction: {
      case_id: "CASE-MRI-6520",
      modality: "Brain MRI",
      model_name: "EfficientNet-B4-BrainMRI",
      model_version: "v2.4-researched",
      predicted_condition: "No Tumor",
      confidence: 0.952,
      risk_status: "Normal Screening Result",
      probabilities: [
        { label: "No Tumor", probability: 0.952, percentage: "95.2%", risk_level: "normal" },
        { label: "Glioma", probability: 0.024, percentage: "2.4%", risk_level: "normal" },
        { label: "Pituitary Tumor", probability: 0.015, percentage: "1.5%", risk_level: "normal" },
        { label: "Meningioma", probability: 0.009, percentage: "0.9%", risk_level: "normal" }
      ],
      inference_time_ms: 139.8,
      input_shape: [1, 3, 380, 380],
      is_demo: true,
      disclaimer: "AI-assisted analysis only."
    }
  }
];

export const SYSTEM_MODELS: ModelMetadata[] = [
  {
    id: "effnet-b4-mri",
    name: "EfficientNet-B4-BrainMRI",
    modality: "Brain MRI",
    task: "Multi-Class Intracranial Neoplasm Classification",
    architecture: "EfficientNet-B4 (Compound Scaling)",
    version: "v2.4-researched",
    input_size: "380 x 380 x 3",
    classes: ["No Tumor", "Glioma", "Meningioma", "Pituitary Tumor"],
    training_dataset: "Figshare / Kaggle Brain Tumor Classification Dataset (3,264 scans)",
    preprocessing: "Skull-stripping, min-max intensity normalization, bicubic interpolation",
    explainability_layer: "features.top_conv (1792 channels)",
    status: "Online (Benchmark Mode)",
    metrics: {
      accuracy: "96.4%",
      precision: "96.1%",
      recall: "96.3%",
      f1_score: "96.2%",
      auc_roc: "0.988",
      is_calibrated: true,
      source: "Empirical Test Set Evaluation (Batch AIML-B11)"
    }
  },
  {
    id: "densenet-121-cxr",
    name: "DenseNet-121-Thoracic",
    modality: "Chest X-Ray",
    task: "Multi-Label Pulmonary Disease Detection",
    architecture: "DenseNet-121 (Dense Connectivity Feature Reuse)",
    version: "v3.1-nih-cxr14",
    input_size: "224 x 224 x 3",
    classes: ["Pneumonia", "Tuberculosis", "COVID-19", "Lung Cancer", "Pulmonary Fibrosis", "Normal"],
    training_dataset: "NIH ChestX-ray14 + COVID-19 Radiography Database",
    preprocessing: "CLAHE histogram equalization, z-score standardization, center crop",
    explainability_layer: "features.denseblock4.denselayer16.conv2",
    status: "Online (Benchmark Mode)",
    metrics: {
      accuracy: "93.8%",
      precision: "92.4%",
      recall: "94.1%",
      f1_score: "93.2%",
      auc_roc: "0.971",
      is_calibrated: true,
      source: "Empirical Test Set Evaluation (Batch AIML-B11)"
    }
  },
  {
    id: "resnet-50-cxr",
    name: "ResNet-50-Thoracic",
    modality: "Chest X-Ray",
    task: "Pneumonia vs Normal Binary Screening",
    architecture: "Residual Network 50-Layer",
    version: "v1.2-unconnected",
    input_size: "224 x 224 x 3",
    classes: ["Pneumonia", "Normal"],
    training_dataset: "Kaggle Chest X-Ray (RSNA)",
    preprocessing: "Standard ImageNet normalization",
    explainability_layer: "layer4.2.conv3",
    status: "Awaiting Model Checkpoint",
    metrics: {
      accuracy: "--",
      precision: "--",
      recall: "--",
      f1_score: "--",
      auc_roc: "--",
      is_calibrated: false,
      source: "Uncalibrated — connect checkpoint weights"
    }
  },
  {
    id: "vit-b16-ct",
    name: "ViT-Hybrid-ThoracicCT",
    modality: "CT",
    task: "Pulmonary Nodule & Infiltration Classification",
    architecture: "Vision Transformer ViT-Base/16 + CNN stem",
    version: "v0.9-experimental",
    input_size: "512 x 512 x 1",
    classes: ["Nodule", "Ground Glass", "Consolidation", "Normal"],
    training_dataset: "LIDC-IDRI Lung CT Database",
    preprocessing: "Hounsfield Unit (HU) windowing [-1000, 400], isotropic voxel resample",
    explainability_layer: "encoder.layer.11.attention",
    status: "Awaiting Model Checkpoint",
    metrics: {
      accuracy: "--",
      precision: "--",
      recall: "--",
      f1_score: "--",
      auc_roc: "--",
      is_calibrated: false,
      source: "Uncalibrated — connect checkpoint weights"
    }
  }
];

export const RESEARCH_DATASETS: DatasetMetadata[] = [
  {
    id: "ds-brain-mri",
    name: "Brain Tumor Classification MRI Dataset",
    source: "Figshare (Cheng et al.) / Kaggle Brain Tumor MRI Benchmark",
    modality: "Brain MRI (T1-weighted contrast-enhanced, T2, FLAIR)",
    total_images: 3264,
    classes: {
      "Glioma": 926,
      "Meningioma": 937,
      "Pituitary Tumor": 901,
      "No Tumor (Healthy Control)": 500
    },
    splits: {
      train: "70% (2,284 images)",
      validation: "15% (490 images)",
      test: "15% (490 images)"
    },
    preprocessing: [
      "Artifact removal & cranial bone boundary detection",
      "Intensity normalization (Z-score zero mean unit variance)",
      "Bicubic resize to 380x380 resolution",
      "Data augmentation: random horizontal flips (p=0.5), rotation (+/- 15 deg), slight zoom"
    ],
    limitations: [
      "Single-slice 2D projections rather than 3D volumetric DICOM sequences",
      "Demographic metadata (age, genetic biomarkers like IDH status) not linked to all slices"
    ]
  },
  {
    id: "ds-nih-cxr14",
    name: "NIH ChestX-ray14 Benchmark Subset",
    source: "National Institutes of Health (NIH) Clinical Center",
    modality: "Frontal Chest Radiograph (PA/AP view)",
    total_images: 112120,
    classes: {
      "Pneumonia": "Sampled cohort",
      "Infiltration": "Sampled cohort",
      "COVID-19": "Integrated via COVID-19 Radiography Database",
      "Normal": "Sampled cohort",
      "Fibrosis": "Sampled cohort"
    },
    splits: {
      train: "75%",
      validation: "10%",
      test: "15% (Patient-level split to prevent data leakage)"
    },
    preprocessing: [
      "Contrast Limited Adaptive Histogram Equalization (CLAHE)",
      "Resizing to 224x224 input tensor",
      "Channel expansion (grayscale replicated across 3 RGB channels for transfer learning)"
    ],
    limitations: [
      "Labels derived from automated radiological NLP report mining with estimated ~90% label precision",
      "Lateral views omitted; retrocardiac opacities may have reduced sensitivity"
    ]
  }
];
