import crypto from 'node:crypto';
import type { ResearchPaper } from '../src/types/paper.ts';
import { DEFAULT_IEEE_SETTINGS } from '../src/types/paper.ts';

export function createSamplePaper(variant: 'short' | 'long'): ResearchPaper {
  const now = new Date().toISOString();
  const isLong = variant === 'long';

  const secAbs = `sec-${crypto.randomUUID().slice(0, 8)}`;
  const secIntro = `sec-${crypto.randomUUID().slice(0, 8)}`;
  const secRelated = `sec-${crypto.randomUUID().slice(0, 8)}`;
  const secMethod = `sec-${crypto.randomUUID().slice(0, 8)}`;
  const secResults = `sec-${crypto.randomUUID().slice(0, 8)}`;
  const secDisc = `sec-${crypto.randomUUID().slice(0, 8)}`;
  const secConc = `sec-${crypto.randomUUID().slice(0, 8)}`;

  const abstractText =
    'Urban rooftop solar installations frequently experience unpredictable generation drops due to fast-moving cloud transients and localized particulate matter. In this paper, we present a lightweight edge-based forecasting framework named HelioSense that combines sky-camera luminance ratios with micro-weather telemetry to predict 15-minute photovoltaic power output. Our dataset spans 14,200 five-minute intervals collected across three campus rooftops in Pune between January 2025 and October 2025. Experimental evaluation demonstrates that HelioSense achieves a root mean square error (RMSE) of 4.18% and mean absolute error (MAE) of 2.94%, outperforming a baseline persistence model (RMSE 8.62%) while executing inference in 11.4 ms on a Raspberry Pi 4 device consuming 3.2 W.';

  const baseParagraphs: ResearchPaper['paragraphs'] = [
    {
      id: `p-${crypto.randomUUID().slice(0, 8)}`,
      sectionId: secAbs,
      originalText: abstractText,
      editedText: abstractText,
      status: 'original',
    },
    {
      id: `p-${crypto.randomUUID().slice(0, 8)}`,
      sectionId: secIntro,
      originalText:
        'In today’s fast-evolving energy landscape, solar photovoltaic (PV) adoption is rapidly playing a pivotal role in campus microgrids. However, solar power output fluctuates dramatically when cumulus clouds pass over panels, and this creates voltage stability challenges for battery inverters. Therefore, short-term forecasting is very important and very useful for battery scheduling, and in this work we delve into an affordable edge solution [1].',
      editedText:
        'In today’s fast-evolving energy landscape, solar photovoltaic (PV) adoption is rapidly playing a pivotal role in campus microgrids. However, solar power output fluctuates dramatically when cumulus clouds pass over panels, and this creates voltage stability challenges for battery inverters. Therefore, short-term forecasting is very important and very useful for battery scheduling, and in this work we delve into an affordable edge solution [1].',
      status: 'original',
    },
    {
      id: `p-${crypto.randomUUID().slice(0, 8)}`,
      sectionId: secIntro,
      originalText:
        'Many existing forecasting models rely on heavy cloud servers and satellite feeds which have latencies between 10 and 20 minutes . [2] Because campus microgrids need fast reactive dispatch decisions, running accurate inference directly on low-power edge hardware provides substantial practical benefit. Our study evaluates whether compact sensor fusion can close the accuracy gap without expensive GPU clusters.',
      editedText:
        'Many existing forecasting models rely on heavy cloud servers and satellite feeds which have latencies between 10 and 20 minutes . [2] Because campus microgrids need fast reactive dispatch decisions, running accurate inference directly on low-power edge hardware provides substantial practical benefit. Our study evaluates whether compact sensor fusion can close the accuracy gap without expensive GPU clusters.',
      status: 'original',
    },
    {
      id: `p-${crypto.randomUUID().slice(0, 8)}`,
      sectionId: secRelated,
      originalText:
        'Previous researchers have used statistical ARIMA models and deep convolutional networks to predict solar irradiance (Patel, 2023). While deep vision transformers achieve strong accuracy on high-resolution fisheye images, their memory footprint frequently exceeds 1.8 GB, making them unsuitable for microcontroller or entry-level single-board computers [3]. Furthermore, several earlier papers utilize only irradiance sensors and do not consider dust accumulation levels.',
      editedText:
        'Previous researchers have used statistical ARIMA models and deep convolutional networks to predict solar irradiance (Patel, 2023). While deep vision transformers achieve strong accuracy on high-resolution fisheye images, their memory footprint frequently exceeds 1.8 GB, making them unsuitable for microcontroller or entry-level single-board computers [3]. Furthermore, several earlier papers utilize only irradiance sensors and do not consider dust accumulation levels.',
      status: 'original',
    },
    {
      id: `p-${crypto.randomUUID().slice(0, 8)}`,
      sectionId: secMethod,
      originalText:
        'Three identical sensor nodes were deployed on Buildings A, B, and C (total rated PV capacity of 45 kW). Each node captures a 128 × 128 RGB sky patch every 60 seconds alongside ambient temperature (°C), relative humidity (%), wind speed (m/s), and PM2.5 particulate concentration (µg/m³). A two-layer gated recurrent unit (GRU) with 48 hidden units processes the sliding 30-minute sequence window.',
      editedText:
        'Three identical sensor nodes were deployed on Buildings A, B, and C (total rated PV capacity of 45 kW). Each node captures a 128 × 128 RGB sky patch every 60 seconds alongside ambient temperature (°C), relative humidity (%), wind speed (m/s), and PM2.5 particulate concentration (µg/m³). A two-layer gated recurrent unit (GRU) with 48 hidden units processes the sliding 30-minute sequence window.',
      status: 'original',
    },
    {
      id: `p-${crypto.randomUUID().slice(0, 8)}`,
      sectionId: secMethod,
      originalText:
        'The normalized sky clearness ratio is computed as C_t = (B_t - R_t) / (B_t + R_t + 0.001) (1), where B_t and R_t denote mean blue and red channel luminance values over the solar-centered region of interest. The data was split chronologically into 70% training (9,940 intervals), 15% validation (2,130 intervals), and 15% held-out testing (2,130 intervals) to strictly avoid temporal leakage [4].',
      editedText:
        'The normalized sky clearness ratio is computed as C_t = (B_t - R_t) / (B_t + R_t + 0.001) (1), where B_t and R_t denote mean blue and red channel luminance values over the solar-centered region of interest. The data was split chronologically into 70% training (9,940 intervals), 15% validation (2,130 intervals), and 15% held-out testing (2,130 intervals) to strictly avoid temporal leakage [4].',
      status: 'original',
    },
    {
      id: `p-${crypto.randomUUID().slice(0, 8)}`,
      sectionId: secResults,
      originalText:
        'Table I compares HelioSense against three established baselines over the held-out test set. It is worth noting that HelioSense reduced RMSE by 51.5% relative to persistence and by 24.3% relative to ARIMA (p < 0.01, paired Wilcoxon test). On monsoon days with rapid cloud cover changes, incorporating PM2.5 and sky clearness ratio C_t improved 15-minute accuracy noticeably compared to telemetry-only input.',
      editedText:
        'Table I compares HelioSense against three established baselines over the held-out test set. It is worth noting that HelioSense reduced RMSE by 51.5% relative to persistence and by 24.3% relative to ARIMA (p < 0.01, paired Wilcoxon test). On monsoon days with rapid cloud cover changes, incorporating PM2.5 and sky clearness ratio C_t improved 15-minute accuracy noticeably compared to telemetry-only input.',
      status: 'original',
    },
    {
      id: `p-${crypto.randomUUID().slice(0, 8)}`,
      sectionId: secConc,
      originalText:
        'In conclusion, this paper demonstrated a compact, energy-efficient forecasting pipeline capable of predicting 15-minute rooftop PV output directly on low-cost edge hardware. By fusing sky luminance ratios with local particulate and weather data, HelioSense reached 4.18% RMSE and 11.4 ms latency while drawing 3.2 W. Future work will extend testing across winter fog conditions and evaluate federated model updates across multiple campuses.',
      editedText:
        'In conclusion, this paper demonstrated a compact, energy-efficient forecasting pipeline capable of predicting 15-minute rooftop PV output directly on low-cost edge hardware. By fusing sky luminance ratios with local particulate and weather data, HelioSense reached 4.18% RMSE and 11.4 ms latency while drawing 3.2 W. Future work will extend testing across winter fog conditions and evaluate federated model updates across multiple campuses.',
      status: 'original',
    },
  ];

  if (isLong) {
    baseParagraphs.splice(
      7,
      0,
      {
        id: `p-${crypto.randomUUID().slice(0, 8)}`,
        sectionId: secDisc,
        originalText:
          'Ablation experiments revealed that removing the sky clearness ratio C_t increased test RMSE from 4.18% to 5.49%, whereas omitting PM2.5 readings degraded RMSE to 4.61% primarily during dry post-monsoon afternoons when haze builds near the horizon. Importantly, quantizing the GRU weights from 32-bit floating point to INT8 lowered peak RAM usage from 18.4 MB to 6.1 MB with less than 0.09% RMSE penalty.',
        editedText:
          'Ablation experiments revealed that removing the sky clearness ratio C_t increased test RMSE from 4.18% to 5.49%, whereas omitting PM2.5 readings degraded RMSE to 4.61% primarily during dry post-monsoon afternoons when haze builds near the horizon. Importantly, quantizing the GRU weights from 32-bit floating point to INT8 lowered peak RAM usage from 18.4 MB to 6.1 MB with less than 0.09% RMSE penalty.',
        status: 'original',
      },
      {
        id: `p-${crypto.randomUUID().slice(0, 8)}`,
        sectionId: secDisc,
        originalText:
          'Several practical deployment constraints merit attention. Bird droppings and heavy rain streaks briefly corrupted sky-camera patches in 1.7% of recorded daytime frames; a simple variance-threshold fallback automatically switched the node to weather-only forecasting during occluded intervals. Furthermore, sensor nodes required bi-weekly lens wiping to sustain consistent luminance calibration across all three rooftop sites.',
        editedText:
          'Several practical deployment constraints merit attention. Bird droppings and heavy rain streaks briefly corrupted sky-camera patches in 1.7% of recorded daytime frames; a simple variance-threshold fallback automatically switched the node to weather-only forecasting during occluded intervals. Furthermore, sensor nodes required bi-weekly lens wiping to sustain consistent luminance calibration across all three rooftop sites.',
        status: 'original',
      }
    );
  }

  const sections: ResearchPaper['sections'] = [
    { id: secAbs, order: 1, heading: 'Abstract', ieeeHeading: 'Abstract', level: 1, kind: 'abstract' },
    { id: secIntro, order: 2, heading: 'Introduction', ieeeHeading: 'I. INTRODUCTION', level: 1, kind: 'body' },
    { id: secRelated, order: 3, heading: 'Related Work', ieeeHeading: 'II. RELATED WORK', level: 1, kind: 'body' },
    { id: secMethod, order: 4, heading: 'Proposed Methodology', ieeeHeading: 'III. PROPOSED METHODOLOGY', level: 1, kind: 'body' },
    { id: secResults, order: 5, heading: 'Experimental Results', ieeeHeading: 'IV. EXPERIMENTAL RESULTS', level: 1, kind: 'body' },
    ...(isLong
      ? [
          {
            id: secDisc,
            order: 6,
            heading: 'Ablation & Discussion',
            ieeeHeading: 'V. ABLATION & DISCUSSION',
            level: 1 as const,
            kind: 'body' as const,
          },
        ]
      : []),
    {
      id: secConc,
      order: isLong ? 7 : 6,
      heading: 'Conclusion',
      ieeeHeading: isLong ? 'VI. CONCLUSION' : 'V. CONCLUSION',
      level: 1,
      kind: 'conclusion',
    },
  ];

  const wordCount = baseParagraphs
    .map((p) => p.originalText)
    .join(' ')
    .split(/\s+/)
    .filter(Boolean).length;

  return {
    id: `paper-${crypto.randomUUID()}`,
    fileName: isLong
      ? 'HelioSense_Extended_Journal_Draft_7p.docx'
      : 'HelioSense_IEEE_Draft_3p.docx',
    format: 'docx',
    fileSizeBytes: isLong ? 428600 : 194200,
    uploadedAt: now,
    updatedAt: now,
    pageCount: isLong ? 7 : 3,
    pageCountSource: 'docx-metadata',
    wordCount: isLong ? wordCount + 2150 : wordCount,
    stage: 'uploaded',
    isSample: true,
    title: isLong
      ? 'HelioSense: Extended Edge-Based Short-Term Photovoltaic Forecasting With Sky-Luminance and Particulate Fusion'
      : 'HelioSense: Lightweight Edge Forecasting of Rooftop Solar Output Using Sky Luminance Ratios',
    authors: 'Aarav Kulkarni, Meera Deshmukh, and R. S. Nair',
    affiliation: 'Department of Electrical and Computer Engineering, Pune Institute of Engineering, Pune, India',
    authorEmail: 'aarav.kulkarni@example.edu',
    abstractText,
    keywords: [
      'Edge computing',
      'Gated recurrent unit',
      'Photovoltaic forecasting',
      'Sensor fusion',
      'Smart microgrids',
    ],
    sections,
    paragraphs: baseParagraphs,
    figures: [],
    tables: [
      {
        id: `tbl-${crypto.randomUUID().slice(0, 8)}`,
        label: 'TABLE I',
        caption: '15-Minute Ahead Forecasting Accuracy and Edge Latency Comparison',
        headers: ['Model', 'RMSE (%)', 'MAE (%)', 'Latency (ms)', 'Power (W)'],
        rows: [
          ['Persistence', '8.62', '6.14', '0.2', '1.8'],
          ['ARIMA (2,1,2)', '5.52', '3.98', '4.7', '2.1'],
          ['Tiny-CNN Baseline', '4.71', '3.35', '38.6', '4.5'],
          ['HelioSense (Ours)', '4.18', '2.94', '11.4', '3.2'],
        ],
        sectionId: secResults,
        placement: 'full-width',
        source: 'extracted',
      },
    ],
    equations: [
      {
        id: `eq-${crypto.randomUUID().slice(0, 8)}`,
        number: 1,
        expression: 'C_t = (B_t - R_t) / (B_t + R_t + 0.001)',
        sectionId: secMethod,
        source: 'inline-detected',
      },
    ],
    references: [
      'J. Zhang, R. Chen, and L. Wang, "Short-term photovoltaic power prediction for distributed campus microgrids," IEEE Trans. Sustain. Energy, vol. 14, no. 2, pp. 812–821, Apr. 2023.',
      'M. Al-Hassan and K. Verma, "Latency bottlenecks in satellite-assisted irradiance forecasting," in Proc. IEEE Power & Energy Soc. Gen. Meeting, Jul. 2022, pp. 1–5.',
      'S. Patel, D. Rao, and P. Joshi, "Evaluating vision transformers on low-power edge boards for cloud motion tracking," IEEE Embedded Syst. Lett., vol. 15, no. 4, pp. 190–193, Dec. 2023.',
      'E. Morales and T. Nguyen, "Preventing temporal leakage in renewable energy forecasting benchmarks," Renewable Energy, vol. 218, pp. 119–128, Nov. 2024.',
    ],
    extractionWarnings: isLong
      ? [
          'Sample 7-page manuscript loaded so you can explore the >5-page Premium Plan workflow and demo upgrade flow.',
        ]
      : [
          'Sample 3-page manuscript loaded. It includes realistic writing-style nuances, a mixed APA citation, and punctuation spacing so you can test the real AI analyzer and editor immediately.',
        ],
    ieeeSettings: { ...DEFAULT_IEEE_SETTINGS },
  };
}
