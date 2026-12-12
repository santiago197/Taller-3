# Taller 3 · Pronóstico de PM2.5 en Bogotá con redes recurrentes

**Grupo P005** · Santiago Rodríguez Palacio, Bryan Orozco Romero

Pronóstico de la concentración media diaria de PM2.5 (µg/m³) para el **7, 8, 9 y 10 de diciembre de 2026** en cuatro estaciones de la RMCAB: Kennedy (9), Carvajal - Sevillana (3), Puente Aranda (13) y Usaquén (1). Incluye intervalos de predicción del 80 % (`q10`, `q90`).

Solo se usa información disponible hasta el **domingo 6 de diciembre de 2026 a las 23:59**. El notebook descarta cualquier hora posterior aunque el archivo crudo la contenga (`CORTE_INFORMACION`).

## Archivos

| Archivo | Qué es |
|---|---|
| `01_extraccion_RMCAB_PM25.ipynb` | Notebook base del curso: descarga los datos horarios de la API de la RMCAB. |
| `rmcab_horario.csv` | Datos horarios crudos (salida del notebook 01). No se incluye en el zip: es idéntico a la copia congelada (mismo md5). |
| `Informe_Taller3_P005.pdf` | Informe: datos e imputación, baselines, arquitecturas comparadas y decisión final. |
| `02_modelado_PM25.ipynb` | Exploración, imputación, baselines, validación *walk-forward*, variantes recurrentes, modelo final, pronóstico y análisis posterior. |
| `entrega/rmcab_horario_hasta_2026-12-06.csv` | Copia congelada (solo lectura) de los datos con que se generó la entrega. Su md5 se imprime en la sección 1 del notebook 02. |
| `pronostico_P005.csv` | Pronóstico entregado: 16 filas, validado con `validar_entrega()`. |
| `bitacora_corridas.csv` | Una fila por corrida completa: fecha, corte, variante final y MAE de validación. |
| `cache/` | Predicciones de validación guardadas por variante (ver «Caché»). Se crea al ejecutar; no se incluye en el zip. |
| `requirements.txt` / `requirements-lock.txt` | Librerías principales / todas las dependencias con versión exacta. |

## Cómo reproducir

Probado en Windows 11 con Python 3.12 y CPU (sin GPU).

1. **Crear el entorno** (desde esta carpeta):

   ```
   py -3.12 -m venv .venv
   .venv\Scripts\python -m pip install -r requirements-lock.txt
   ```

   Con [uv](https://docs.astral.sh/uv/): `uv venv --python 3.12 .venv` y `uv pip install --python .venv -r requirements-lock.txt`.

2. **Datos.** Para reproducir exactamente la entrega no hace falta descargar nada: si existe `entrega/rmcab_horario_hasta_2026-12-06.csv`, el notebook 02 usa esa copia. Ejecutar el notebook 01 solo para actualizar `rmcab_horario.csv`. La RMCAB corrige datos pasados, así que una descarga nueva puede diferir ligeramente de la copia congelada.

3. **Ejecutar el notebook 02** de principio a fin, guardando las salidas:

   ```
   .venv\Scripts\python -m jupyter nbconvert --to notebook --execute --inplace --ExecutePreprocessor.timeout=-1 02_modelado_PM25.ipynb
   ```

   Desde cero tarda unas 4 horas en CPU: 12 variantes × 3 semillas × 4 reentrenamientos, más el modelo final.

4. **Resultado.** La sección 7 imprime `✔ Entrega válida: pronostico_P005.csv (16 filas, …)`.

## Reproducibilidad

- **Semillas fijas:** `[0, 1, 2]`. Cada entrenamiento llama a `keras.utils.set_random_seed`, y TensorFlow corre en modo determinista (`enable_op_determinism`).
- **Versiones:** la primera celda del notebook 02 imprime las versiones usadas. En otra máquina o con otro hardware los resultados pueden variar en decimales por aritmética de punto flotante.
- **Caché:** cada variante guarda sus predicciones en `cache/<clave>.npz`. La clave incluye la configuración, las semillas, el corte de datos, una huella de los datos y una huella del código, así que cualquier cambio invalida la caché automáticamente. Para recalcular todo desde cero, borrar `cache/`.
- **Entrega protegida:** si `pronostico_P005.csv` ya existe, el notebook no lo sobrescribe. Guarda la nueva ejecución en `entrega/reejecucion_P005_<fecha>.csv` e imprime la diferencia máxima con la entrega.
- **Modo de prueba:** `PRUEBA_RAPIDA=1` (variable de entorno) entrena 2 épocas con una semilla, solo para verificar que el código corre. Sus resultados no sirven para decidir. En este modo no se crea la copia congelada ni se escribe la bitácora.

## Análisis posterior a la revelación

La sección 8 del notebook 02 se ejecuta automáticamente desde el 11 de diciembre de 2026, si existe `pronostico_P005.csv`. Antes, actualizar `rmcab_horario.csv` con el notebook 01 para que incluya los días 7 a 10. El modelo sigue usando la copia congelada; solo la evaluación lee los datos nuevos.
