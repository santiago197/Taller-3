# Taller 3 · RNN PM2.5 Bogotá (torneo)
Objective: forecast daily PM2.5 for stations 9, 3, 13, 1 on 2026-12-07..10; deadline Sun 2026-12-06 23:59.
Branch: main (coursework repo, no feature branch) · Delivery: local files · Runner: `.venv` (Python 3.12, TF 2.18.1), `jupyter nbconvert --execute`.

## Specs
- S1 Data: "Preparar una serie de tiempo real con huecos: imputación, agregación y construcción de ventanas deslizantes." Present "porcentaje de datos faltantes por estación y año, y la estrategia de imputación elegida; ciclos diario y semanal de PM2.5 en cada estación; comportamiento en la primera quincena de diciembre de años anteriores".
- S2 Hypotheses: "tres hipótesis, escritas antes de entrenar, sobre qué estación y qué día serán más difíciles de pronosticar y por qué." Written by the group, not by the AI (professor: "el porqué de los resultados lo tienen que construir y defender ustedes").
- S3 Baselines: "Persistencia", "Semana anterior", "Media móvil" (7 days); walk-forward, "al menos los últimos 12 meses, incluido diciembre de 2025"; "tabla de MAE por horizonte (h = 1, . . . , 4) y por estación".
- S4 RNN: "al menos dos arquitecturas entre SimpleRNN, LSTM y GRU"; only recurrent, dense, Dropout, normalization; no encoder-decoder/attention. Variants table (resolution, direct vs recursive, window 7/14/28, global vs per-station, covariates, cell). "tabla con el MAE de validación (media ± desviación estándar en tres semillas) de cada variante, comparada con el mejor baseline; curvas de pérdida ... y la justificación de la decisión final."
- S5 Rules: no random splits; scaler fit on training only; ≥3 seeds; notebook runs end to end with fixed seeds and pinned versions; only info available before close.
- S6 Output: `pronostico_<grupo>.csv`, 16 rows, `estacion_id, estacion, fecha, pm25_pred` (+ optional `q10`, `q90`), validated with `validar_entrega()`.
- S7 Quantiles (optional bonus): q10/q90 via pinball loss.
- S8 Informe ≤4 pages and post-reveal analysis: written by the group; AI only supplies numbers/figures.

## Tasks
- T1 S1 · inline · env + download + EDA cells · done (smoke run OK)
- T2 S1 · inline · imputation (block-masking experiment) + daily dataset + windows · done (smoke run OK)
- T3 S3,S5 · inline · baselines + walk-forward table · done (smoke run OK)
- T4 S4,S5 · inline · RNN variants × 3 seeds · full run in progress
- T5 S6,S7 · inline · final model + quantiles + CSV + validation · code done; official CSV only when data reaches 2026-12-06
- T6 S5,S6 · inline · Sunday data refresh + end-to-end rerun · pending (user, Sun 6)

## Log
- L1 (2026-12-05) User: "Para el taller 3 ... con base en ... proyecto_extraccion_RMCAB_PM25_estudiantes.ipynb vamos a comenzar a desarrollar el taller con la recomendación que dió el profe" (AI writes code; analysis and reasoning built by the group).
- L3 Design: notebook 02 built by scratchpad builder; daily resolution; RNN walk-forward refit quarterly (cuts 2025-11-30, 2026-02-28, 2026-05-31, 2026-08-31), inner val 90 days; multi-quantile pinball head (q50 = point); OFAT variants from GRU/14d/pm+cal/global/direct. Hourly 96-step not explored. Smoke: baselines MAE persist 4.85, semana 5.24, media7 4.41 (best).
- L4 (2026-12-08) User: "Ya lo corri". Full run finished 2026-12-07 12:22 but rmcab_horario.csv was NOT refreshed (still 2026-12-05 11:12) → only ensayo CSV (origin 12-05, dates 12-06..09); no official pronostico file. Validation: recursiva 4.163±0.108, 28d 4.260±0.073, base GRU 4.283±0.051, best baseline media7 4.426.
- L5 (2026-12-09) User: "en realidad la entrega es el 11"; forecast window still 7–10 ("Si"). Refreshed raw data to 2026-12-09 14:00; notebook 02 now cuts at CORTE_INFORMACION = 2026-12-07 00:00 (252 hours dropped). Smoke run: origin 2026-12-06, validar_entrega OK (smoke CSV deleted). Full run pending (user, terminal).
- L2 Env: local `.venv` Python 3.12 + TF 2.18.1 (system Python 3.15 has no TF wheel).
